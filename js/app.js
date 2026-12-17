/**
 * 學習中央車站 - 主互動引擎
 * 功能：月台大廳、路線單元圖、3D 翻轉字卡、Web Speech 語音朗讀、四選一闖關測驗、錯題月台、JSON 即時匯入
 */
(function () {
  const PASS_THRESHOLD = 80;
  const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"];

  const appState = {
    currentView: "lobby",
    selectedGroup: "ALL",
    activeCourseId: null,
    activeUnitId: null,
    ttsRate: 1.0,
    // 翻卡狀態
    fcIndex: 0,
    fcFlipped: false,
    // 測驗狀態
    quizMode: "unit", // "unit" | "mistakes"
    quizItems: [],    // [{ key, courseId, courseTitle, unitId, unitTitle, lang, questionObj }]
    quizIndex: 0,
    quizCorrectCount: 0,
    quizAnswered: false,
    quizMistakesThisRun: []
  };

  // DOM 參照
  const views = {
    lobby: document.getElementById("view-lobby"),
    course: document.getElementById("view-course"),
    flashcards: document.getElementById("view-flashcards"),
    quiz: document.getElementById("view-quiz"),
    mistakes: document.getElementById("view-mistakes")
  };

  const els = {
    btnHome: document.getElementById("btn-home"),
    btnMistakes: document.getElementById("btn-mistakes"),
    btnManagePlatforms: document.getElementById("btn-manage-platforms"),
    btnImport: document.getElementById("btn-import"),
    mistakeBadge: document.getElementById("mistake-badge"),

    statCleared: document.getElementById("stat-cleared"),
    statMistakes: document.getElementById("stat-mistakes"),
    statMastered: document.getElementById("stat-mastered"),
    platformTabs: document.getElementById("platform-tabs"),
    platformsContainer: document.getElementById("platforms-container"),

    courseBanner: document.getElementById("course-banner"),
    unitsContainer: document.getElementById("units-container"),

    // 翻卡 DOM
    btnFcBack: document.getElementById("btn-fc-back"),
    fcCounter: document.getElementById("fc-counter"),
    btnTtsRate: document.getElementById("btn-tts-rate"),
    fcUnitTitle: document.getElementById("fc-unit-title"),
    flashcard: document.getElementById("flashcard"),
    fcFrontText: document.getElementById("fc-front-text"),
    fcSubfrontText: document.getElementById("fc-subfront-text"),
    btnSpeakFront: document.getElementById("btn-speak-front"),
    fcBackText: document.getElementById("fc-back-text"),
    fcExampleBox: document.getElementById("fc-example-box"),
    fcExampleText: document.getElementById("fc-example-text"),
    fcExampleTrans: document.getElementById("fc-example-trans"),
    btnSpeakExample: document.getElementById("btn-speak-example"),
    btnFcPrev: document.getElementById("btn-fc-prev"),
    btnFcMaster: document.getElementById("btn-fc-master"),
    btnFcFlip: document.getElementById("btn-fc-flip"),
    btnFcNext: document.getElementById("btn-fc-next"),
    btnFcToQuiz: document.getElementById("btn-fc-to-quiz"),

    // 測驗 DOM
    btnQuizBack: document.getElementById("btn-quiz-back"),
    quizModeTag: document.getElementById("quiz-mode-tag"),
    quizProgressText: document.getElementById("quiz-progress-text"),
    quizProgressBar: document.getElementById("quiz-progress-bar"),
    quizCard: document.getElementById("quiz-card"),
    quizSourceLabel: document.getElementById("quiz-source-label"),
    btnSpeakQuestion: document.getElementById("btn-speak-question"),
    quizQuestionText: document.getElementById("quiz-question-text"),
    quizOptions: document.getElementById("quiz-options"),
    quizExplanation: document.getElementById("quiz-explanation"),
    expStatus: document.getElementById("exp-status"),
    expMistakeNote: document.getElementById("exp-mistake-note"),
    expText: document.getElementById("exp-text"),
    btnQuizNext: document.getElementById("btn-quiz-next"),

    quizSummary: document.getElementById("quiz-summary"),
    summaryIcon: document.getElementById("summary-icon"),
    summaryTitle: document.getElementById("summary-title"),
    summarySubtitle: document.getElementById("summary-subtitle"),
    summaryPercent: document.getElementById("summary-percent"),
    summaryCorrect: document.getElementById("summary-correct"),
    btnSummaryRetry: document.getElementById("btn-summary-retry"),
    btnSummaryMistakes: document.getElementById("btn-summary-mistakes"),
    btnSummaryBack: document.getElementById("btn-summary-back"),

    // 錯題月台 DOM
    btnClearMistakes: document.getElementById("btn-clear-mistakes"),
    btnStartMistakeQuiz: document.getElementById("btn-start-mistake-quiz"),
    mistakesList: document.getElementById("mistakes-list"),

    // 匯入彈窗 DOM
    modalImport: document.getElementById("modal-import"),
    btnCopyPrompt: document.getElementById("btn-copy-prompt"),
    inputJsonFile: document.getElementById("input-json-file"),
    btnLoadSampleJson: document.getElementById("btn-load-sample-json"),
    textareaJson: document.getElementById("textarea-json"),
    selectImportPlatform: document.getElementById("select-import-platform"),
    wrapImportNewPlatform: document.getElementById("wrap-import-new-platform"),
    inputImportNewPlatform: document.getElementById("input-import-new-platform"),
    inputImportPlatformNum: document.getElementById("input-import-platform-num"),
    importFeedback: document.getElementById("import-feedback"),
    btnImportApply: document.getElementById("btn-import-apply"),
    btnImportDownloadJs: document.getElementById("btn-import-download-js"),
    customCoursesSection: document.getElementById("custom-courses-section"),
    customCoursesList: document.getElementById("custom-courses-list"),

    // 月台管理彈窗 DOM
    modalPlatforms: document.getElementById("modal-platforms"),
    inputNewPlatformName: document.getElementById("input-new-platform-name"),
    btnAddPlatform: document.getElementById("btn-add-platform"),
    platformManageFeedback: document.getElementById("platform-manage-feedback"),
    managePlatformsList: document.getElementById("manage-platforms-list"),
    manageCoursesList: document.getElementById("manage-courses-list"),
    btnResetOverrides: document.getElementById("btn-reset-overrides")
  };

  /* ==================== 工具函式 ==================== */
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function speakText(text, lang) {
    if (!text) return;
    if (!("speechSynthesis" in window)) {
      alert("您的瀏覽器目前不支援內建語音朗讀功能（Web Speech API）。");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const targetLang = lang || "zh-TW";
    utter.lang = targetLang;
    utter.rate = appState.ttsRate;

    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length) {
      const exact = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
      const prefix = voices.find((v) =>
        v.lang.toLowerCase().startsWith(targetLang.split("-")[0].toLowerCase())
      );
      if (exact || prefix) {
        utter.voice = exact || prefix;
      }
    }
    window.speechSynthesis.speak(utter);
  }

  function getEffectiveCourse(rawCourse) {
    if (!rawCourse) return null;
    const override = window.STATION_STORAGE.getCourseOverride(rawCourse.id);
    if (!override) return rawCourse;
    return {
      ...rawCourse,
      platformGroup: override.platformGroup || rawCourse.platformGroup,
      platformNumber:
        override.platformNumber !== undefined && override.platformNumber !== ""
          ? override.platformNumber
          : rawCourse.platformNumber
    };
  }

  function getAllEffectiveCourses() {
    return window.STATION_REGISTRY.getAll().map(getEffectiveCourse);
  }

  function getAllPlatformGroups() {
    const groups = [];
    getAllEffectiveCourses().forEach((c) => {
      const g = c.platformGroup || "精選月台";
      if (!groups.includes(g)) groups.push(g);
    });
    window.STATION_STORAGE.getCustomPlatforms().forEach((g) => {
      if (g && !groups.includes(g)) groups.push(g);
    });
    return groups;
  }

  function getActiveCourse() {
    return getEffectiveCourse(window.STATION_REGISTRY.getById(appState.activeCourseId));
  }

  function getActiveUnit() {
    const course = getActiveCourse();
    if (!course) return null;
    return (course.units || []).find((u) => u.id === appState.activeUnitId) || null;
  }

  function switchView(viewName) {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    appState.currentView = viewName;
    Object.keys(views).forEach((name) => {
      views[name].classList.toggle("active", name === viewName);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    updateHeaderBadges();
  }

  function updateHeaderBadges() {
    const count = window.STATION_STORAGE.getMistakes().length;
    els.mistakeBadge.textContent = String(count);
    els.mistakeBadge.classList.toggle("zero", count === 0);
  }

  /* ==================== 視圖 1：車站大廳 ==================== */
  function renderLobby() {
    const courses = getAllEffectiveCourses();
    let totalUnits = 0;
    let clearedUnits = 0;

    courses.forEach((course) => {
      (course.units || []).forEach((unit) => {
        totalUnits += 1;
        const prog = window.STATION_STORAGE.getUnitProgress(course.id, unit.id);
        if (prog && prog.cleared) clearedUnits += 1;
      });
    });

    els.statCleared.textContent = `${clearedUnits} / ${totalUnits}`;
    els.statMistakes.textContent = String(window.STATION_STORAGE.getMistakes().length);
    els.statMastered.textContent = String(window.STATION_STORAGE.getMasteredCount());

    // 整理所有月台分類（含使用者自訂的空月台）
    const groups = getAllPlatformGroups();

    if (appState.selectedGroup !== "ALL" && !groups.includes(appState.selectedGroup)) {
      appState.selectedGroup = "ALL";
    }

    // 渲染篩選頁籤
    els.platformTabs.innerHTML = "";
    const allTabs = [{ key: "ALL", label: `全部月台 (${courses.length})` }].concat(
      groups.map((g) => ({
        key: g,
        label: `${g} (${courses.filter((c) => (c.platformGroup || "精選月台") === g).length})`
      }))
    );

    allTabs.forEach((t) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tab-btn ${appState.selectedGroup === t.key ? "active" : ""}`;
      btn.textContent = t.label;
      btn.addEventListener("click", () => {
        appState.selectedGroup = t.key;
        renderLobby();
      });
      els.platformTabs.appendChild(btn);
    });

    // 依月台分組渲染卡片
    const visibleGroups = appState.selectedGroup === "ALL" ? groups : [appState.selectedGroup];
    els.platformsContainer.innerHTML = "";

    visibleGroups.forEach((groupName) => {
      const groupCourses = courses.filter((c) => (c.platformGroup || "精選月台") === groupName);
      const section = document.createElement("div");
      section.className = "platform-group";

      section.innerHTML = `
        <div class="platform-group-header">
          <h2 class="platform-group-title">🚉 ${escapeHtml(groupName)}</h2>
          <span class="platform-group-count">${groupCourses.length} 條路線</span>
        </div>
        <div class="routes-grid"></div>
      `;

      const grid = section.querySelector(".routes-grid");

      if (groupCourses.length === 0) {
        const emptyBox = document.createElement("div");
        emptyBox.className = "empty-platform-card";
        emptyBox.innerHTML = `
          <p>這個月台目前還沒有課程，你可以直接匯入新教材到此月台，或把現有課程搬移過來。</p>
          <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
            <button type="button" class="btn-outline-sm" data-empty-import="true">➕ 匯入教材到此月台</button>
            <button type="button" class="btn-outline-sm" data-empty-move="true">🔀 搬移現有課程過來</button>
          </div>
        `;
        emptyBox.querySelector('[data-empty-import="true"]').addEventListener("click", () => {
          openImportModal(groupName);
        });
        emptyBox.querySelector('[data-empty-move="true"]').addEventListener("click", openPlatformsModal);
        section.replaceChild(emptyBox, grid);
        els.platformsContainer.appendChild(section);
        return;
      }

      groupCourses.forEach((course) => {
        const units = course.units || [];
        const cleared = units.filter((u) => {
          const p = window.STATION_STORAGE.getUnitProgress(course.id, u.id);
          return p && p.cleared;
        }).length;
        const pct = units.length ? Math.round((cleared / units.length) * 100) : 0;
        const color = course.lineColor || "#2563eb";

        const card = document.createElement("article");
        card.className = "route-card";
        card.tabIndex = 0;
        card.innerHTML = `
          <div class="route-stripe" style="background:${escapeHtml(color)}"></div>
          <div class="route-card-body">
            <div class="route-top">
              <span class="platform-sign" style="background:${escapeHtml(color)}">
                月台 ${escapeHtml(course.platformNumber || "1")}
              </span>
              <div class="route-card-actions-inline">
                <button type="button" class="btn-card-move" title="調整這門課的所屬月台">🔀 換月台</button>
                <span class="route-lang-tag">🔊 ${escapeHtml(course.lang || "zh-TW")}</span>
              </div>
            </div>
            <div class="route-title-row">
              <span class="route-icon">${escapeHtml(course.icon || "📘")}</span>
              <h3>${escapeHtml(course.title)}</h3>
            </div>
            <p class="route-subtitle">${escapeHtml(course.subtitle || "")}</p>
            <div class="route-progress-meta">
              <span>站點進度：${cleared} / ${units.length} 站</span>
              <span>${pct}%</span>
            </div>
            <div class="mini-progress-track">
              <div class="mini-progress-fill" style="width:${pct}%; background:${escapeHtml(color)}"></div>
            </div>
            <div class="route-cta" style="color:${escapeHtml(color)}">
              <span>進入月台選擇單元</span>
              <span>→</span>
            </div>
          </div>
        `;

        card.querySelector(".btn-card-move").addEventListener("click", (e) => {
          e.stopPropagation();
          openPlatformsModal();
        });

        const openCourse = () => {
          appState.activeCourseId = course.id;
          renderCourseView();
          switchView("course");
        };
        card.addEventListener("click", openCourse);
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openCourse();
          }
        });

        grid.appendChild(card);
      });

      els.platformsContainer.appendChild(section);
    });
  }

  /* ==================== 視圖 2：路線站點圖 ==================== */
  function renderCourseView() {
    const course = getActiveCourse();
    if (!course) {
      switchView("lobby");
      return;
    }

    const color = course.lineColor || "#2563eb";
    els.courseBanner.style.background = `linear-gradient(135deg, ${color}, #0f172a)`;
    els.courseBanner.innerHTML = `
      <div class="course-banner-top">
        <span class="banner-badge">${escapeHtml(course.platformGroup || "月台")} • ${escapeHtml(course.platformNumber || "")}</span>
        <span class="banner-badge">🔊 語音語系：${escapeHtml(course.lang || "zh-TW")}</span>
      </div>
      <h1>${escapeHtml(course.icon || "📘")} ${escapeHtml(course.title)}</h1>
      <p>${escapeHtml(course.subtitle || "")}</p>
    `;

    els.unitsContainer.innerHTML = "";
    const units = course.units || [];

    units.forEach((unit, index) => {
      const prog = window.STATION_STORAGE.getUnitProgress(course.id, unit.id);
      const fcCount = (unit.flashcards || []).length;
      const qCount = (unit.questions || []).length;

      const card = document.createElement("div");
      card.className = "unit-stop-card";

      const badgeHtml = prog && prog.cleared
        ? `<span class="cleared-pill">🏆 已通關（最高 ${prog.bestPercent}%）</span>`
        : prog
          ? `<span class="pill-info">最高紀錄 ${prog.bestPercent}%</span>`
          : "";

      card.innerHTML = `
        <div class="unit-stop-left">
          <div class="stop-dot" style="background:${escapeHtml(color)}">${index + 1}</div>
          <div class="unit-stop-info">
            <h3>${escapeHtml(unit.title)} ${badgeHtml}</h3>
            <p>${escapeHtml(unit.description || "")}</p>
          </div>
        </div>
        <div class="unit-stop-actions">
          ${fcCount > 0 ? `<button type="button" class="btn-outline" data-mode="flashcards">🃏 重點翻卡 (${fcCount})</button>` : ""}
          ${qCount > 0 ? `<button type="button" class="btn-primary" data-mode="quiz">🎯 闖關測驗 (${qCount}題)</button>` : ""}
        </div>
      `;

      const fcBtn = card.querySelector('[data-mode="flashcards"]');
      if (fcBtn) {
        fcBtn.addEventListener("click", () => startFlashcards(course.id, unit.id));
      }

      const quizBtn = card.querySelector('[data-mode="quiz"]');
      if (quizBtn) {
        quizBtn.addEventListener("click", () => startUnitQuiz(course.id, unit.id));
      }

      els.unitsContainer.appendChild(card);
    });
  }

  /* ==================== 視圖 3：重點翻卡 ==================== */
  function startFlashcards(courseId, unitId) {
    appState.activeCourseId = courseId;
    appState.activeUnitId = unitId;
    appState.fcIndex = 0;
    appState.fcFlipped = false;
    renderFlashcard();
    switchView("flashcards");
  }

  function renderFlashcard() {
    const course = getActiveCourse();
    const unit = getActiveUnit();
    if (!course || !unit || !unit.flashcards || !unit.flashcards.length) {
      switchView("course");
      return;
    }

    const cards = unit.flashcards;
    const card = cards[appState.fcIndex];
    const cardLang = card.lang || course.lang || "zh-TW";

    els.fcUnitTitle.textContent = `${course.title} — ${unit.title}`;
    els.fcCounter.textContent = `${appState.fcIndex + 1} / ${cards.length}`;
    els.flashcard.classList.toggle("flipped", appState.fcFlipped);

    els.fcFrontText.textContent = card.front || "";
    els.fcSubfrontText.textContent = card.subfront || "";
    els.fcSubfrontText.classList.toggle("hidden", !card.subfront);

    els.fcBackText.textContent = card.back || "";
    const hasExample = Boolean(card.example || card.exampleTranslation);
    els.fcExampleBox.classList.toggle("hidden", !hasExample);
    els.fcExampleText.textContent = card.example || "";
    els.fcExampleTrans.textContent = card.exampleTranslation || "";
    els.btnSpeakExample.classList.toggle("hidden", !card.example);

    // 標記熟練狀態
    const cardId = card.id || `idx-${appState.fcIndex}`;
    const mastered = window.STATION_STORAGE.isCardMastered(course.id, cardId);
    els.btnFcMaster.textContent = mastered ? "★ 已標記熟練" : "☆ 標記已熟練";
    els.btnFcMaster.classList.toggle("mastered", mastered);

    // 綁定語音按鈕
    els.btnSpeakFront.onclick = (e) => {
      e.stopPropagation();
      speakText(card.front, cardLang);
    };
    els.btnSpeakExample.onclick = (e) => {
      e.stopPropagation();
      speakText(card.example, cardLang);
    };

    els.btnFcPrev.disabled = appState.fcIndex === 0;
    els.btnFcNext.disabled = appState.fcIndex === cards.length - 1;
    els.btnFcToQuiz.classList.toggle("hidden", !(unit.questions && unit.questions.length));
  }

  function flipFlashcard() {
    appState.fcFlipped = !appState.fcFlipped;
    els.flashcard.classList.toggle("flipped", appState.fcFlipped);
  }

  /* ==================== 視圖 4：闖關測驗與錯題重練 ==================== */
  function startUnitQuiz(courseId, unitId) {
    const course = window.STATION_REGISTRY.getById(courseId);
    if (!course) return;
    const unit = (course.units || []).find((u) => u.id === unitId);
    if (!unit || !unit.questions || !unit.questions.length) return;

    appState.activeCourseId = courseId;
    appState.activeUnitId = unitId;
    appState.quizMode = "unit";
    appState.quizItems = unit.questions.map((q) => ({
      key: `${course.id}::${unit.id}::${q.id || q.question}`,
      courseId: course.id,
      courseTitle: course.title,
      unitId: unit.id,
      unitTitle: unit.title,
      lang: q.lang || course.lang || "zh-TW",
      questionObj: q
    }));

    beginQuizSession(`🎯 ${unit.title}`);
  }

  function startMistakeQuiz() {
    const mistakes = window.STATION_STORAGE.getMistakes();
    if (!mistakes.length) return;

    appState.quizMode = "mistakes";
    appState.quizItems = mistakes.map((m) => ({ ...m }));
    beginQuizSession("📕 錯題複習特快車");
  }

  function beginQuizSession(modeLabel) {
    appState.quizIndex = 0;
    appState.quizCorrectCount = 0;
    appState.quizAnswered = false;
    appState.quizMistakesThisRun = [];

    els.quizModeTag.textContent = modeLabel;
    els.quizCard.classList.remove("hidden");
    els.quizSummary.classList.add("hidden");

    renderQuizQuestion();
    switchView("quiz");
  }

  function renderQuizQuestion() {
    const total = appState.quizItems.length;
    const item = appState.quizItems[appState.quizIndex];
    const q = item.questionObj;

    appState.quizAnswered = false;
    els.quizProgressText.textContent = `第 ${appState.quizIndex + 1} / ${total} 題`;
    els.quizProgressBar.style.width = `${Math.round((appState.quizIndex / total) * 100)}%`;

    els.quizSourceLabel.textContent = `${item.courseTitle} • ${item.unitTitle}`;
    els.quizQuestionText.textContent = q.question;

    // 若題目有 audioText 則優先朗讀 audioText，否則也可朗讀題目文字
    const speakContent = q.audioText || (item.lang === "zh-TW" ? q.question : "");
    if (speakContent) {
      els.btnSpeakQuestion.classList.remove("hidden");
      els.btnSpeakQuestion.textContent = q.audioText ? "🔊 聆聽題目語音" : "🔊 朗讀題目";
      els.btnSpeakQuestion.onclick = () => speakText(speakContent, item.lang);
    } else {
      els.btnSpeakQuestion.classList.add("hidden");
    }

    els.quizOptions.innerHTML = "";
    (q.options || []).forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.innerHTML = `
        <span class="option-key">${OPTION_LABELS[idx] || idx + 1}</span>
        <span>${escapeHtml(optText)}</span>
      `;
      btn.addEventListener("click", () => handleAnswer(idx));
      els.quizOptions.appendChild(btn);
    });

    els.quizExplanation.classList.add("hidden");
    els.quizExplanation.classList.remove("is-correct", "is-wrong");
  }

  function handleAnswer(selectedIndex) {
    if (appState.quizAnswered) return;
    appState.quizAnswered = true;

    const item = appState.quizItems[appState.quizIndex];
    const q = item.questionObj;
    const isCorrect = selectedIndex === q.answer;

    const buttons = els.quizOptions.querySelectorAll(".option-btn");
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.answer) {
        btn.classList.add("correct");
      } else if (idx === selectedIndex && !isCorrect) {
        btn.classList.add("wrong");
      }
    });

    let mistakeNote = "";
    if (isCorrect) {
      appState.quizCorrectCount += 1;
      if (appState.quizMode === "mistakes") {
        window.STATION_STORAGE.removeMistake(item.key);
        mistakeNote = "✨ 答對了！已自動移出錯題月台";
      }
    } else {
      appState.quizMistakesThisRun.push(item);
      window.STATION_STORAGE.addMistake(item);
      mistakeNote = "📕 已自動收錄至錯題月台";
    }

    updateHeaderBadges();

    els.expStatus.textContent = isCorrect ? "✅ 答對了！" : "❌ 答錯了，看看解析：";
    els.expMistakeNote.textContent = mistakeNote;
    els.expMistakeNote.classList.toggle("hidden", !mistakeNote);
    els.expText.textContent = q.explanation || `正確答案是：${q.options[q.answer]}`;

    els.quizExplanation.classList.remove("hidden");
    els.quizExplanation.classList.toggle("is-correct", isCorrect);
    els.quizExplanation.classList.toggle("is-wrong", !isCorrect);

    const isLast = appState.quizIndex === appState.quizItems.length - 1;
    els.btnQuizNext.textContent = isLast ? "查看結算成績 →" : "下一題 →";
  }

  function showQuizSummary() {
    const total = appState.quizItems.length;
    const correct = appState.quizCorrectCount;
    const percent = total ? Math.round((correct / total) * 100) : 0;
    const passed = percent >= PASS_THRESHOLD;

    els.quizProgressBar.style.width = "100%";
    els.quizCard.classList.add("hidden");
    els.quizSummary.classList.remove("hidden");

    if (appState.quizMode === "unit") {
      window.STATION_STORAGE.saveUnitResult(
        appState.activeCourseId,
        appState.activeUnitId,
        percent,
        PASS_THRESHOLD
      );
      els.summaryIcon.textContent = passed ? "🏆" : "🚆";
      els.summaryTitle.textContent = passed ? "恭喜通關本站！" : "差一點就通關了！";
      els.summarySubtitle.textContent = passed
        ? `正確率達 ${PASS_THRESHOLD}% 以上，已為你蓋上本站通關印章！`
        : `達 ${PASS_THRESHOLD}% 即可獲得通關印章，答錯的題目已幫你收錄進錯題月台。`;
      els.btnSummaryBack.textContent = "返回路線圖";
    } else {
      els.summaryIcon.textContent = correct === total ? "🎉" : "💪";
      els.summaryTitle.textContent = correct === total ? "錯題全數消滅！" : "完成本輪錯題複習";
      els.summarySubtitle.textContent = `本次共消滅了 ${correct} 題錯題，剩下的錯題可隨時再來挑戰！`;
      els.btnSummaryBack.textContent = "返回錯題月台";
    }

    els.summaryPercent.textContent = `${percent}%`;
    els.summaryCorrect.textContent = `${correct} / ${total}`;

    const hasRemainingMistakes = window.STATION_STORAGE.getMistakes().length > 0;
    els.btnSummaryMistakes.classList.toggle(
      "hidden",
      !(appState.quizMistakesThisRun.length > 0 && hasRemainingMistakes)
    );
  }

  /* ==================== 視圖 5：錯題月台 ==================== */
  function renderMistakesView() {
    const mistakes = window.STATION_STORAGE.getMistakes();
    els.btnStartMistakeQuiz.disabled = mistakes.length === 0;
    els.btnClearMistakes.classList.toggle("hidden", mistakes.length === 0);

    if (!mistakes.length) {
      els.mistakesList.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🎉</div>
          <h3>目前沒有待複習的錯題！</h3>
          <p>去各個月台挑戰闖關測驗吧，只要有答錯的題目，系統都會自動幫你整理到這裡。</p>
        </div>
      `;
      return;
    }

    els.mistakesList.innerHTML = "";
    mistakes.forEach((m) => {
      const q = m.questionObj;
      const correctText = (q.options && q.options[q.answer]) || "";
      const div = document.createElement("article");
      div.className = "mistake-item";
      div.innerHTML = `
        <div class="mistake-top">
          <span class="mistake-source">${escapeHtml(m.courseTitle)} • ${escapeHtml(m.unitTitle)}（錯 ${m.wrongCount || 1} 次）</span>
          <button type="button" class="btn-outline-sm" data-remove="true">✓ 我已學會，移除</button>
        </div>
        <p class="mistake-q">${escapeHtml(q.question)}</p>
        <p class="mistake-ans">正解：${escapeHtml(correctText)}</p>
        <p class="mistake-exp">${escapeHtml(q.explanation || "")}</p>
      `;

      div.querySelector('[data-remove="true"]').addEventListener("click", () => {
        window.STATION_STORAGE.removeMistake(m.key);
        updateHeaderBadges();
        renderMistakesView();
      });

      els.mistakesList.appendChild(div);
    });
  }

  /* ==================== 匯入自訂教材 JSON 彈窗 ==================== */
  const AI_CONVERSION_PROMPT = `請嚴格依據我提供的教材內容，幫我轉換成「學習中央車站」相容的 JSON 格式（不要加入教材以外的知識，不要輸出 Markdown 說明文字，只輸出合法的 JSON 物件）。

JSON 結構規範如下：
{
  "id": "my-course-01",
  "platformNumber": "3A",
  "platformGroup": "我的自訂月台",
  "lineColor": "#7c3aed",
  "icon": "📚",
  "title": "課程名稱",
  "subtitle": "一句話簡介本教材範圍",
  "lang": "zh-TW",
  "units": [
    {
      "id": "u1",
      "title": "第 1 站：單元標題",
      "description": "本單元學習重點",
      "flashcards": [
        {
          "id": "u1-fc1",
          "front": "正面關鍵字或單字",
          "subfront": "音標、假名或重點分類標籤（選填）",
          "back": "背面定義或中文解釋",
          "example": "例句或記憶口訣（選填）",
          "exampleTranslation": "例句翻譯或考點提醒（選填）"
        }
      ],
      "questions": [
        {
          "id": "u1-q1",
          "question": "題目敘述",
          "audioText": "若需語音朗讀外語句子請填這裡，否則可省略",
          "options": ["選項A", "選項B", "選項C", "選項D"],
          "answer": 0,
          "explanation": "簡短清楚的解析（answer 為正確選項的索引，0 代表第一個選項）"
        }
      ]
    }
  ]
}

以下是我要轉換的教材內容：
（請在這裡貼上你的講義、筆記或課文）`;

  const SAMPLE_IMPORT_JSON = {
    id: "history-taiwan-demo",
    platformNumber: "3A",
    platformGroup: "我的自訂月台",
    lineColor: "#7c3aed",
    icon: "🏯",
    title: "台灣史精選重點（匯入範例）",
    subtitle: "示範如何透過 JSON 一鍵新增全新學習月台",
    lang: "zh-TW",
    units: [
      {
        id: "tw-u1",
        title: "第 1 站：大航海時代的台灣",
        description: "荷蘭與西班牙時期的重要據點與貿易",
        flashcards: [
          {
            id: "tw-fc1",
            front: "熱蘭遮城（安平古堡）",
            subfront: "1624 年・台南安平",
            back: "荷蘭東印度公司在台灣建立的貿易與統治中心。",
            example: "記憶點：荷蘭人以大員（今安平）為基地，從事轉口貿易。",
            exampleTranslation: "同時期在台南市區也建有普羅民遮城（赤崁樓）。"
          },
          {
            id: "tw-fc2",
            front: "聖薩爾瓦多城與聖多明哥城",
            subfront: "西班牙時期・北台灣",
            back: "西班牙分別於雞籠（基隆和平島）與淡水建立的城堡，後由荷蘭人驅逐。",
            example: "記憶點：南荷蘭、北西班牙，1642 年荷蘭北上趕走西班牙。",
            exampleTranslation: "淡水紅毛城的前身即為聖多明哥城。"
          }
        ],
        questions: [
          {
            id: "tw-q1",
            question: "十七世紀荷蘭東印度公司進駐台灣南部後，最初建立作為貿易與行政中心的城堡是？",
            options: [
              "聖薩爾瓦多城",
              "熱蘭遮城",
              "億載金城",
              "鳳山縣舊城"
            ],
            answer: 1,
            explanation: "荷蘭人於 1624 年在台南大員建立熱蘭遮城（今安平古堡），作為統治與轉口貿易中心。"
          },
          {
            id: "tw-q2",
            question: "下列哪一個歷史敘述符合十七世紀北台灣的發展？",
            options: [
              "鄭成功最先在基隆登陸建城",
              "西班牙人曾在基隆與淡水建立據點",
              "荷蘭人從未統治過台灣北部",
              "清朝在 1624 年便已將台灣納入版圖"
            ],
            answer: 1,
            explanation: "西班牙人自 1626 年起先後佔領基隆（聖薩爾瓦多城）與淡水（聖多明哥城），直到 1642 年被荷蘭人驅逐。"
          }
        ]
      }
    ]
  };

  function populateImportPlatformSelect(preselectGroup) {
    const groups = getAllPlatformGroups();
    els.selectImportPlatform.innerHTML = "";

    const defaultOpt = document.createElement("option");
    defaultOpt.value = "__JSON__";
    defaultOpt.textContent = "（依照 JSON 內容原本設定）";
    els.selectImportPlatform.appendChild(defaultOpt);

    groups.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g;
      opt.textContent = `現有月台：${g}`;
      els.selectImportPlatform.appendChild(opt);
    });

    const newOpt = document.createElement("option");
    newOpt.value = "__NEW__";
    newOpt.textContent = "➕ 新增一個新月台...";
    els.selectImportPlatform.appendChild(newOpt);

    if (preselectGroup && groups.includes(preselectGroup)) {
      els.selectImportPlatform.value = preselectGroup;
    } else {
      els.selectImportPlatform.value = "__JSON__";
    }
    els.wrapImportNewPlatform.classList.add("hidden");
    els.inputImportNewPlatform.value = "";
    els.inputImportPlatformNum.value = "";
  }

  function applyImportPlatformChoice(course) {
    const choice = els.selectImportPlatform.value;
    if (choice === "__NEW__") {
      const newName = els.inputImportNewPlatform.value.trim();
      if (!newName) {
        throw new Error("你選擇了「新增一個新月台」，請輸入新月台名稱！");
      }
      window.STATION_STORAGE.addCustomPlatform(newName);
      course.platformGroup = newName;
    } else if (choice && choice !== "__JSON__") {
      course.platformGroup = choice;
    }

    const customNum = els.inputImportPlatformNum.value.trim();
    if (customNum) {
      course.platformNumber = customNum;
    }
    return course;
  }

  function openImportModal(preselectGroup) {
    els.importFeedback.classList.add("hidden");
    populateImportPlatformSelect(typeof preselectGroup === "string" ? preselectGroup : null);
    renderCustomCoursesList();
    els.modalImport.classList.remove("hidden");
  }

  function closeImportModal() {
    els.modalImport.classList.add("hidden");
  }

  /* ==================== 管理月台與課程分類彈窗 ==================== */
  function openPlatformsModal() {
    els.platformManageFeedback.classList.add("hidden");
    els.inputNewPlatformName.value = "";
    renderPlatformsModal();
    els.modalPlatforms.classList.remove("hidden");
  }

  function closePlatformsModal() {
    els.modalPlatforms.classList.add("hidden");
  }

  function showPlatformManageFeedback(message, isOk) {
    els.platformManageFeedback.textContent = message;
    els.platformManageFeedback.classList.remove("hidden", "ok", "err");
    els.platformManageFeedback.classList.add(isOk ? "ok" : "err");
  }

  function renderPlatformsModal() {
    const courses = getAllEffectiveCourses();
    const groups = getAllPlatformGroups();
    const customPlatforms = window.STATION_STORAGE.getCustomPlatforms();

    // 1. 渲染現有月台清單
    els.managePlatformsList.innerHTML = "";
    groups.forEach((g) => {
      const count = courses.filter((c) => (c.platformGroup || "精選月台") === g).length;
      const chip = document.createElement("span");
      chip.className = "platform-tag-chip";
      chip.innerHTML = `<span>🚉 ${escapeHtml(g)}（${count} 門課）</span>`;

      if (customPlatforms.includes(g) && count === 0) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "chip-del-btn";
        delBtn.title = "刪除空月台";
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", () => {
          window.STATION_STORAGE.deleteCustomPlatform(g);
          showPlatformManageFeedback(`已刪除空月台「${g}」。`, true);
          renderPlatformsModal();
          renderLobby();
        });
        chip.appendChild(delBtn);
      }
      els.managePlatformsList.appendChild(chip);
    });

    // 2. 渲染各課程的月台歸屬設定列
    els.manageCoursesList.innerHTML = "";
    courses.forEach((course) => {
      const row = document.createElement("div");
      row.className = "manage-course-row";

      const titleSpan = document.createElement("div");
      titleSpan.className = "manage-course-title";
      titleSpan.textContent = `${course.icon || "📘"} ${course.title}`;

      const controls = document.createElement("div");
      controls.className = "manage-course-controls";

      const select = document.createElement("select");
      select.className = "select-input";
      select.setAttribute("aria-label", `選擇 ${course.title} 的所屬月台`);
      groups.forEach((g) => {
        const opt = document.createElement("option");
        opt.value = g;
        opt.textContent = g;
        if ((course.platformGroup || "精選月台") === g) opt.selected = true;
        select.appendChild(opt);
      });

      const numInput = document.createElement("input");
      numInput.type = "text";
      numInput.className = "text-input input-num-sm";
      numInput.value = course.platformNumber || "";
      numInput.placeholder = "編號";
      numInput.title = "月台編號（如 1A、2B）";

      select.addEventListener("change", () => {
        window.STATION_STORAGE.setCourseOverride(course.id, {
          platformGroup: select.value
        });
        showPlatformManageFeedback(`✅ 已將「${course.title}」移至「${select.value}」`, true);
        renderPlatformsModal();
        renderLobby();
      });

      numInput.addEventListener("change", () => {
        window.STATION_STORAGE.setCourseOverride(course.id, {
          platformNumber: numInput.value.trim() || course.platformNumber
        });
        showPlatformManageFeedback(`✅ 已更新「${course.title}」的月台編號`, true);
        renderLobby();
      });

      controls.appendChild(select);
      controls.appendChild(numInput);
      row.appendChild(titleSpan);
      row.appendChild(controls);
      els.manageCoursesList.appendChild(row);
    });
  }

  function showImportFeedback(message, isOk) {
    els.importFeedback.textContent = message;
    els.importFeedback.classList.remove("hidden", "ok", "err");
    els.importFeedback.classList.add(isOk ? "ok" : "err");
  }

  function parseAndValidateCourseJson(rawText) {
    const trimmed = (rawText || "").trim();
    if (!trimmed) {
      throw new Error("請先貼上 JSON 內容或上傳 .json 檔案。");
    }
    let data;
    try {
      data = JSON.parse(trimmed);
    } catch (e) {
      throw new Error(`JSON 格式語法有誤：${e.message}`);
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("最外層必須是一個 JSON 物件 { ... }。");
    }
    if (!data.id || !data.title) {
      throw new Error("缺少必要欄位：id（路線代碼）或 title（課程名稱）。");
    }
    if (!Array.isArray(data.units) || data.units.length === 0) {
      throw new Error("units 必須是非空陣列，且至少包含一個單元。");
    }
    data.units.forEach((u, i) => {
      if (!u.id || !u.title) {
        throw new Error(`第 ${i + 1} 個單元缺少 id 或 title。`);
      }
      const hasFc = Array.isArray(u.flashcards) && u.flashcards.length > 0;
      const hasQ = Array.isArray(u.questions) && u.questions.length > 0;
      if (!hasFc && !hasQ) {
        throw new Error(`單元「${u.title}」至少要有 flashcards 或 questions 其中一項。`);
      }
      if (hasQ) {
        u.questions.forEach((q, qi) => {
          if (!q.question || !Array.isArray(q.options) || q.options.length < 2) {
            throw new Error(`單元「${u.title}」第 ${qi + 1} 題缺少題目或選項。`);
          }
          if (typeof q.answer !== "number" || q.answer < 0 || q.answer >= q.options.length) {
            throw new Error(`單元「${u.title}」第 ${qi + 1} 題的 answer 索引超出選項範圍。`);
          }
        });
      }
    });
    return data;
  }

  function renderCustomCoursesList() {
    const list = window.STATION_STORAGE.getCustomCourses();
    els.customCoursesSection.classList.toggle("hidden", list.length === 0);
    els.customCoursesList.innerHTML = "";
    list.forEach((c) => {
      const row = document.createElement("div");
      row.className = "custom-course-row";
      row.innerHTML = `
        <span>${escapeHtml(c.icon || "📘")} <strong>${escapeHtml(c.title)}</strong>（${escapeHtml(c.id)}）</span>
        <button type="button" class="btn-text-danger">移除</button>
      `;
      row.querySelector("button").addEventListener("click", () => {
        window.STATION_STORAGE.deleteCustomCourse(c.id);
        alert("已移除自訂路線，將重新整理畫面套用變更。");
        window.location.reload();
      });
      els.customCoursesList.appendChild(row);
    });
  }

  /* ==================== 事件綁定與啟動 ==================== */
  function bindEvents() {
    els.btnHome.addEventListener("click", () => {
      renderLobby();
      switchView("lobby");
    });

    document.querySelectorAll('[data-action="go-lobby"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        renderLobby();
        switchView("lobby");
      });
    });

    els.btnMistakes.addEventListener("click", () => {
      renderMistakesView();
      switchView("mistakes");
    });

    els.btnManagePlatforms.addEventListener("click", openPlatformsModal);
    els.btnImport.addEventListener("click", () => openImportModal());

    // 翻卡控制
    els.btnFcBack.addEventListener("click", () => {
      renderCourseView();
      switchView("course");
    });

    els.flashcard.addEventListener("click", flipFlashcard);
    els.btnFcFlip.addEventListener("click", flipFlashcard);

    els.btnFcPrev.addEventListener("click", () => {
      if (appState.fcIndex > 0) {
        appState.fcIndex -= 1;
        appState.fcFlipped = false;
        renderFlashcard();
      }
    });

    els.btnFcNext.addEventListener("click", () => {
      const unit = getActiveUnit();
      if (unit && appState.fcIndex < unit.flashcards.length - 1) {
        appState.fcIndex += 1;
        appState.fcFlipped = false;
        renderFlashcard();
      }
    });

    els.btnFcMaster.addEventListener("click", () => {
      const course = getActiveCourse();
      const unit = getActiveUnit();
      if (!course || !unit) return;
      const card = unit.flashcards[appState.fcIndex];
      const cardId = card.id || `idx-${appState.fcIndex}`;
      window.STATION_STORAGE.toggleCardMastered(course.id, cardId);
      renderFlashcard();
    });

    els.btnTtsRate.addEventListener("click", () => {
      appState.ttsRate = appState.ttsRate === 1.0 ? 0.75 : 1.0;
      els.btnTtsRate.textContent = `🔊 語速：${appState.ttsRate === 1.0 ? "1.0x" : "0.75x 慢速"}`;
    });

    els.btnFcToQuiz.addEventListener("click", () => {
      startUnitQuiz(appState.activeCourseId, appState.activeUnitId);
    });

    // 鍵盤快速鍵（翻卡頁專用）
    document.addEventListener("keydown", (e) => {
      const modalAiGen = document.getElementById("modal-ai-gen");
      if (
        appState.currentView !== "flashcards" ||
        !els.modalImport.classList.contains("hidden") ||
        !els.modalPlatforms.classList.contains("hidden") ||
        (modalAiGen && !modalAiGen.classList.contains("hidden"))
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        flipFlashcard();
      } else if (e.key === "ArrowLeft") {
        els.btnFcPrev.click();
      } else if (e.key === "ArrowRight") {
        els.btnFcNext.click();
      }
    });

    // 測驗控制
    els.btnQuizBack.addEventListener("click", () => {
      if (appState.quizMode === "mistakes") {
        renderMistakesView();
        switchView("mistakes");
      } else {
        renderCourseView();
        switchView("course");
      }
    });

    els.btnQuizNext.addEventListener("click", () => {
      if (appState.quizIndex < appState.quizItems.length - 1) {
        appState.quizIndex += 1;
        renderQuizQuestion();
      } else {
        showQuizSummary();
      }
    });

    els.btnSummaryRetry.addEventListener("click", () => {
      if (appState.quizMode === "mistakes") {
        startMistakeQuiz();
      } else {
        startUnitQuiz(appState.activeCourseId, appState.activeUnitId);
      }
    });

    els.btnSummaryMistakes.addEventListener("click", () => {
      startMistakeQuiz();
    });

    els.btnSummaryBack.addEventListener("click", () => {
      if (appState.quizMode === "mistakes") {
        renderMistakesView();
        switchView("mistakes");
      } else {
        renderCourseView();
        switchView("course");
      }
    });

    // 錯題月台控制
    els.btnStartMistakeQuiz.addEventListener("click", startMistakeQuiz);
    els.btnClearMistakes.addEventListener("click", () => {
      if (confirm("確定要清空所有已收錄的錯題嗎？")) {
        window.STATION_STORAGE.clearAllMistakes();
        updateHeaderBadges();
        renderMistakesView();
      }
    });

    // 匯入彈窗控制
    els.modalImport.querySelectorAll('[data-close-modal="true"]').forEach((el) => {
      el.addEventListener("click", closeImportModal);
    });

    els.selectImportPlatform.addEventListener("change", () => {
      const isNew = els.selectImportPlatform.value === "__NEW__";
      els.wrapImportNewPlatform.classList.toggle("hidden", !isNew);
      if (isNew) els.inputImportNewPlatform.focus();
    });

    // 月台管理彈窗控制
    els.modalPlatforms.querySelectorAll('[data-close-modal="true"]').forEach((el) => {
      el.addEventListener("click", closePlatformsModal);
    });

    els.btnAddPlatform.addEventListener("click", () => {
      const name = els.inputNewPlatformName.value.trim();
      if (!name) {
        showPlatformManageFeedback("❌ 請先輸入新月台名稱。", false);
        return;
      }
      if (getAllPlatformGroups().includes(name)) {
        showPlatformManageFeedback(`⚠️ 月台「${name}」已經存在了！`, false);
        return;
      }
      window.STATION_STORAGE.addCustomPlatform(name);
      els.inputNewPlatformName.value = "";
      showPlatformManageFeedback(`✅ 已新增「${name}」！現在可以把課程移過去或匯入新教材了。`, true);
      renderPlatformsModal();
      renderLobby();
    });

    els.inputNewPlatformName.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        els.btnAddPlatform.click();
      }
    });

    els.btnResetOverrides.addEventListener("click", () => {
      if (confirm("確定要將所有課程還原回原本教材檔設定的預設月台分類嗎？")) {
        window.STATION_STORAGE.resetAllOverrides();
        showPlatformManageFeedback("已還原所有課程的預設月台分類。", true);
        renderPlatformsModal();
        renderLobby();
      }
    });

    els.btnCopyPrompt.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(AI_CONVERSION_PROMPT);
        showImportFeedback("✅ 已複製「給 AI 的標準轉換提示詞」！直接貼給任何 AI 並附上你的教材即可。", true);
      } catch {
        els.textareaJson.value = AI_CONVERSION_PROMPT;
        showImportFeedback("已將提示詞填入下方文字框，請直接全選複製。", true);
      }
    });

    els.btnLoadSampleJson.addEventListener("click", () => {
      els.textareaJson.value = JSON.stringify(SAMPLE_IMPORT_JSON, null, 2);
      showImportFeedback("✨ 已填入「台灣史精選重點」範例 JSON，你可以直接按「立即載入」體驗！", true);
    });

    els.inputJsonFile.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        els.textareaJson.value = String(reader.result || "");
        showImportFeedback(`已讀取檔案「${file.name}」，請點擊下方按鈕載入。`, true);
      };
      reader.readAsText(file, "UTF-8");
      e.target.value = "";
    });

    els.btnImportApply.addEventListener("click", () => {
      try {
        const course = applyImportPlatformChoice(parseAndValidateCourseJson(els.textareaJson.value));
        window.STATION_REGISTRY.register(course);
        window.STATION_STORAGE.saveCustomCourse(course);
        window.STATION_STORAGE.setCourseOverride(course.id, {
          platformGroup: course.platformGroup || "我的自訂月台",
          platformNumber: course.platformNumber || ""
        });
        showImportFeedback(
          `✅ 成功載入路線「${course.title}」到「${course.platformGroup || "精選月台"}」！`,
          true
        );
        appState.selectedGroup = "ALL";
        renderLobby();
        populateImportPlatformSelect(course.platformGroup);
        renderCustomCoursesList();
      } catch (err) {
        showImportFeedback(`❌ ${err.message}`, false);
      }
    });

    els.btnImportDownloadJs.addEventListener("click", () => {
      try {
        const course = applyImportPlatformChoice(parseAndValidateCourseJson(els.textareaJson.value));
        const safeId = String(course.id).replace(/[^a-zA-Z0-9_-]/g, "-");
        const jsContent = `/**\n * 自訂教材：${course.title}\n * 放入 data/ 資料夾後，在 index.html 加入：\n * <script src="data/platform-${safeId}.js"></script>\n */\nwindow.STATION_REGISTRY.register(${JSON.stringify(course, null, 2)});\n`;
        const blob = new Blob([jsContent], { type: "application/javascript;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `platform-${safeId}.js`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showImportFeedback(
          `💾 已下載「platform-${safeId}.js」（月台：${course.platformGroup || "預設"}）！放進 data/ 資料夾並在 index.html 載入即可永久生效。`,
          true
        );
      } catch (err) {
        showImportFeedback(`❌ ${err.message}`, false);
      }
    });
  }

  function init() {
    // 載入使用者先前透過「匯入教材 JSON」存於瀏覽器的自訂路線
    window.STATION_STORAGE.getCustomCourses().forEach((course) => {
      window.STATION_REGISTRY.register(course);
    });

    // 預載語音清單（部分瀏覽器需觸發一次 getVoices）
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    bindEvents();
    updateHeaderBadges();
    renderLobby();
  }

  // 供 ai-generator.js 等擴充模組呼叫的公開介面
  window.STATION_APP = {
    getAllPlatformGroups,
    refreshLobby: () => {
      renderLobby();
      updateHeaderBadges();
    }
  };

  init();
})();
