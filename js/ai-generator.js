/**
 * 多檔 PDF／圖片 AI 自動生課模組（搭配方案 B 小型後端代理＋Google 管理者登入）
 * 支援一次上傳「多個 PDF」與「多張圖片」合併生成同一門課程！
 */
(function () {
  const MAX_TOTAL_MB = 20; // 後端單次請求總大小建議上限（避免超過 Worker 請求大小限制）
  const selectedFiles = []; // 存放使用者加入的所有 PDF / 圖片 File 物件
  let currentUser = null;   // 若啟用 Firebase Auth，記錄登入中的 Google 使用者
  let firebaseAuth = null;
  let lastGeneratedCourse = null;

  const els = {
    btnAuth: document.getElementById("btn-auth"),
    btnAiGen: document.getElementById("btn-ai-gen"),
    modalAiGen: document.getElementById("modal-ai-gen"),
    aiAuthBanner: document.getElementById("ai-auth-banner"),
    inputBackendUrl: document.getElementById("input-backend-url"),
    dropzone: document.getElementById("ai-dropzone"),
    fileInput: document.getElementById("input-ai-files"),
    fileList: document.getElementById("ai-file-list"),
    fileSummary: document.getElementById("ai-file-summary"),
    selectPlatform: document.getElementById("select-ai-platform"),
    wrapNewPlatform: document.getElementById("wrap-ai-new-platform"),
    inputNewPlatform: document.getElementById("input-ai-new-platform"),
    inputCourseTitle: document.getElementById("input-ai-title"),
    selectLang: document.getElementById("select-ai-lang"),
    textareaInstruction: document.getElementById("textarea-ai-instruction"),
    btnGenerate: document.getElementById("btn-ai-generate"),
    feedback: document.getElementById("ai-gen-feedback"),
    btnDownloadLast: document.getElementById("btn-ai-download-last")
  };

  if (!els.modalAiGen) return;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function getConfiguredBackendUrl() {
    const cfg = window.STATION_CONFIG || {};
    const saved = localStorage.getItem("learning_station_backend_url") || "";
    return (els.inputBackendUrl && els.inputBackendUrl.value.trim()) || saved || cfg.backendUrl || "";
  }

  function isCloudAuthEnabled() {
    const cfg = window.STATION_CONFIG || {};
    return Boolean(cfg.firebaseConfig && cfg.firebaseConfig.apiKey && window.firebase && window.firebase.auth);
  }

  function isAdminUser() {
    const cfg = window.STATION_CONFIG || {};
    if (!isCloudAuthEnabled()) {
      // 尚未啟用雲端登入（本機測試模式）：開放顯示按鈕方便預覽介面
      return true;
    }
    if (!currentUser || !currentUser.email) return false;
    if (!cfg.adminEmail) return true;
    return currentUser.email.toLowerCase() === cfg.adminEmail.toLowerCase();
  }

  function updateAdminVisibility() {
    const cloudEnabled = isCloudAuthEnabled();

    if (els.btnAuth) {
      els.btnAuth.classList.toggle("hidden", !cloudEnabled);
      if (currentUser) {
        els.btnAuth.textContent = `👤 ${currentUser.displayName || currentUser.email}（登出）`;
      } else {
        els.btnAuth.textContent = "🔑 Google 登入";
      }
    }

    if (els.btnAiGen) {
      // 若啟用雲端登入，只有管理者帳號登入後才看得到「🤖 AI 生課」按鈕！
      els.btnAiGen.classList.toggle("hidden", !isAdminUser());
    }

    updateAuthBanner();
  }

  function updateAuthBanner() {
    if (!els.aiAuthBanner) return;
    const cfg = window.STATION_CONFIG || {};
    const backendUrl = getConfiguredBackendUrl();

    if (isCloudAuthEnabled()) {
      if (currentUser && isAdminUser()) {
        els.aiAuthBanner.className = "ai-status-banner ok";
        els.aiAuthBanner.innerHTML = `✅ 已通過管理者驗證：<strong>${escapeHtml(currentUser.email)}</strong>${backendUrl ? "（後端代理已就緒）" : "（請於下方填入後端代理網址）"}`;
      } else {
        els.aiAuthBanner.className = "ai-status-banner warn";
        els.aiAuthBanner.innerHTML = `🔒 請先以管理者 Google 帳號（${escapeHtml(cfg.adminEmail || "指定帳號")}）登入後再生成課程。`;
      }
    } else {
      els.aiAuthBanner.className = "ai-status-banner info";
      els.aiAuthBanner.innerHTML =
        `🛠️ 目前為<strong>本機預覽模式</strong>：你可以先試用多檔 PDF／圖片加入清單。若要正式呼叫 Gemini 自動生課並限制僅你本人可用，請依 <code>backend/DEPLOY_BACKEND.md</code> 部署免費 Cloudflare Worker 並在 <code>js/config.js</code> 填入設定。`;
    }
  }

  function populatePlatformSelect() {
    const groups = window.STATION_APP ? window.STATION_APP.getAllPlatformGroups() : ["外語月台", "學科月台"];
    els.selectPlatform.innerHTML = "";

    groups.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g;
      opt.textContent = `現有月台：${g}`;
      els.selectPlatform.appendChild(opt);
    });

    const newOpt = document.createElement("option");
    newOpt.value = "__NEW__";
    newOpt.textContent = "➕ 新增一個新月台...";
    els.selectPlatform.appendChild(newOpt);

    els.wrapNewPlatform.classList.add("hidden");
    els.inputNewPlatform.value = "";
  }

  function showFeedback(message, type) {
    els.feedback.textContent = message;
    els.feedback.classList.remove("hidden", "ok", "err");
    els.feedback.classList.add(type === "ok" ? "ok" : "err");
  }

  function renderFileList() {
    els.fileList.innerHTML = "";
    const totalBytes = selectedFiles.reduce((sum, f) => sum + f.size, 0);
    const totalMB = totalBytes / (1024 * 1024);

    if (selectedFiles.length === 0) {
      els.fileSummary.textContent = "尚未加入檔案（可同時選取多個 PDF 與多張圖片，也支援分批追加）";
      return;
    }

    const pdfCount = selectedFiles.filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")).length;
    const imgCount = selectedFiles.length - pdfCount;
    els.fileSummary.textContent = `已加入 ${selectedFiles.length} 個檔案（PDF ${pdfCount} 份、圖片 ${imgCount} 張，合計 ${totalMB.toFixed(2)} MB / 建議上限 ${MAX_TOTAL_MB} MB）`;

    selectedFiles.forEach((file, idx) => {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const row = document.createElement("div");
      row.className = "ai-file-item";
      row.innerHTML = `
        <div class="ai-file-meta">
          <span class="file-type-badge ${isPdf ? "pdf" : "img"}">${isPdf ? "PDF" : "圖片"}</span>
          <span class="ai-file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</span>
          <span class="ai-file-size">${formatSize(file.size)}</span>
        </div>
        <button type="button" class="chip-del-btn" title="移除此檔案">✕</button>
      `;
      row.querySelector("button").addEventListener("click", () => {
        selectedFiles.splice(idx, 1);
        renderFileList();
      });
      els.fileList.appendChild(row);
    });
  }

  function addFiles(fileListObj) {
    const incoming = Array.from(fileListObj || []);
    let skipped = 0;

    incoming.forEach((file) => {
      const lower = file.name.toLowerCase();
      const isPdf = file.type === "application/pdf" || lower.endsWith(".pdf");
      const isImg = file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(lower);
      if (!isPdf && !isImg) {
        skipped += 1;
        return;
      }
      // 避免重複加入完全同檔名同大小的檔案
      const exists = selectedFiles.some((f) => f.name === file.name && f.size === file.size);
      if (!exists) {
        selectedFiles.push(file);
      }
    });

    if (skipped > 0) {
      showFeedback(`⚠️ 已略過 ${skipped} 個不支援的檔案（僅支援 PDF 與圖片檔）。`, "err");
    } else {
      els.feedback.classList.add("hidden");
    }
    renderFileList();
  }

  function openModal() {
    els.feedback.classList.add("hidden");
    els.btnDownloadLast.classList.add("hidden");
    lastGeneratedCourse = null;
    populatePlatformSelect();

    const cfg = window.STATION_CONFIG || {};
    const saved = localStorage.getItem("learning_station_backend_url") || "";
    els.inputBackendUrl.value = saved || cfg.backendUrl || "";

    updateAuthBanner();
    renderFileList();
    els.modalAiGen.classList.remove("hidden");
  }

  function closeModal() {
    els.modalAiGen.classList.add("hidden");
  }

  async function handleGenerate() {
    if (selectedFiles.length === 0) {
      showFeedback("❌ 請至少上傳 1 份 PDF 或 1 張課本／講義圖片。", "err");
      return;
    }

    const totalMB = selectedFiles.reduce((s, f) => s + f.size, 0) / (1024 * 1024);
    if (totalMB > MAX_TOTAL_MB) {
      showFeedback(`❌ 檔案總大小為 ${totalMB.toFixed(1)} MB，超過建議上限 ${MAX_TOTAL_MB} MB。建議先壓縮圖片或拆分單元。`, "err");
      return;
    }

    const backendUrl = getConfiguredBackendUrl();
    if (!backendUrl) {
      showFeedback("❌ 尚未設定後端代理網址（Backend URL）。請先依照 backend/DEPLOY_BACKEND.md 部署免費 Cloudflare Worker 並填入網址。", "err");
      return;
    }

    localStorage.setItem("learning_station_backend_url", backendUrl);

    let targetPlatform = els.selectPlatform.value;
    if (targetPlatform === "__NEW__") {
      const newName = els.inputNewPlatform.value.trim();
      if (!newName) {
        showFeedback("❌ 請輸入新月台名稱！", "err");
        return;
      }
      targetPlatform = newName;
    }

    // 取得管理者 Google 登入的 Firebase ID Token（若有啟用）
    let idToken = "";
    if (isCloudAuthEnabled()) {
      if (!currentUser || !isAdminUser()) {
        showFeedback("🔒 請先以管理者 Google 帳號登入，才能呼叫後端生成課程。", "err");
        return;
      }
      idToken = await currentUser.getIdToken();
    }

    const formData = new FormData();
    selectedFiles.forEach((file) => {
      formData.append("files", file, file.name);
    });
    formData.append("platformGroup", targetPlatform);
    formData.append("courseTitle", els.inputCourseTitle.value.trim());
    formData.append("lang", els.selectLang.value);
    formData.append("instruction", els.textareaInstruction.value.trim());

    els.btnGenerate.disabled = true;
    els.btnGenerate.textContent = "⏳ AI 正在分析多份教材並生成課程中...";
    els.btnDownloadLast.classList.add("hidden");
    showFeedback(`🚀 已送出 ${selectedFiles.length} 個檔案給後端代理（Gemini 分析中，約需 15～45 秒）...`, "ok");

    try {
      const headers = {};
      if (idToken) {
        headers["Authorization"] = `Bearer ${idToken}`;
      }

      const res = await fetch(backendUrl, {
        method: "POST",
        headers,
        body: formData
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || `後端回傳錯誤（HTTP ${res.status}）`);
      }

      const course = payload.course || payload;
      if (!course || !course.id || !course.title || !Array.isArray(course.units)) {
        throw new Error("後端回傳的課程 JSON 格式不完整，請再試一次。");
      }

      // 套用使用者選擇或新建的月台
      course.platformGroup = targetPlatform;
      window.STATION_STORAGE.addCustomPlatform(targetPlatform);
      window.STATION_REGISTRY.register(course);
      window.STATION_STORAGE.saveCustomCourse(course);
      window.STATION_STORAGE.setCourseOverride(course.id, {
        platformGroup: targetPlatform,
        platformNumber: course.platformNumber || ""
      });

      lastGeneratedCourse = course;
      if (window.STATION_APP) {
        window.STATION_APP.refreshLobby();
      }

      const unitCount = course.units.length;
      const qCount = course.units.reduce((s, u) => s + (u.questions ? u.questions.length : 0), 0);
      const fcCount = course.units.reduce((s, u) => s + (u.flashcards ? u.flashcards.length : 0), 0);

      showFeedback(
        `🎉 生成成功！已建立「${course.title}」（${unitCount} 個站點、${fcCount} 張翻卡、${qCount} 題測驗）並放入「${targetPlatform}」！`,
        "ok"
      );
      els.btnDownloadLast.classList.remove("hidden");
    } catch (err) {
      showFeedback(`❌ 生成失敗：${err.message}`, "err");
    } finally {
      els.btnGenerate.disabled = false;
      els.btnGenerate.textContent = "✨ 開始由 AI 生成課程";
    }
  }

  function downloadLastCourseJs() {
    if (!lastGeneratedCourse) return;
    const safeId = String(lastGeneratedCourse.id).replace(/[^a-zA-Z0-9_-]/g, "-");
    const jsContent = `/**\n * AI 自動生成教材：${lastGeneratedCourse.title}\n * 放入 data/ 資料夾後，在 index.html 加入：\n * <script src="data/platform-${safeId}.js"></script>\n */\nwindow.STATION_REGISTRY.register(${JSON.stringify(lastGeneratedCourse, null, 2)});\n`;
    const blob = new Blob([jsContent], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `platform-${safeId}.js`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function initFirebaseAuthIfConfigured() {
    const cfg = window.STATION_CONFIG || {};
    if (!isCloudAuthEnabled()) {
      updateAdminVisibility();
      return;
    }

    try {
      if (!window.firebase.apps.length) {
        window.firebase.initializeApp(cfg.firebaseConfig);
      }
      firebaseAuth = window.firebase.auth();
      firebaseAuth.onAuthStateChanged((user) => {
        currentUser = user || null;
        updateAdminVisibility();
      });

      els.btnAuth.addEventListener("click", async () => {
        if (currentUser) {
          await firebaseAuth.signOut();
        } else {
          const provider = new window.firebase.auth.GoogleAuthProvider();
          try {
            await firebaseAuth.signInWithPopup(provider);
          } catch (err) {
            alert(`Google 登入失敗：${err.message}`);
          }
        }
      });
    } catch (err) {
      console.warn("初始化 Firebase Auth 失敗：", err);
      updateAdminVisibility();
    }
  }

  function bindEvents() {
    els.btnAiGen.addEventListener("click", openModal);

    els.modalAiGen.querySelectorAll('[data-close-modal="true"]').forEach((el) => {
      el.addEventListener("click", closeModal);
    });

    els.selectPlatform.addEventListener("change", () => {
      const isNew = els.selectPlatform.value === "__NEW__";
      els.wrapNewPlatform.classList.toggle("hidden", !isNew);
      if (isNew) els.inputNewPlatform.focus();
    });

    els.fileInput.addEventListener("change", (e) => {
      addFiles(e.target.files);
      e.target.value = "";
    });

    // 支援直接拖曳多個 PDF 與圖片進來
    ["dragenter", "dragover"].forEach((evt) => {
      els.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropzone.classList.add("dragover");
      });
    });

    ["dragleave", "drop"].forEach((evt) => {
      els.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropzone.classList.remove("dragover");
      });
    });

    els.dropzone.addEventListener("drop", (e) => {
      if (e.dataTransfer && e.dataTransfer.files) {
        addFiles(e.dataTransfer.files);
      }
    });

    els.inputBackendUrl.addEventListener("change", () => {
      localStorage.setItem("learning_station_backend_url", els.inputBackendUrl.value.trim());
      updateAuthBanner();
    });

    els.btnGenerate.addEventListener("click", handleGenerate);
    els.btnDownloadLast.addEventListener("click", downloadLastCourseJs);
  }

  bindEvents();
  initFirebaseAuthIfConfigured();
})();
