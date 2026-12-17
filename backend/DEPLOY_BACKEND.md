# 🔒 方案 B 部署指南：免費後端代理＋只有你本人能用的 AI 多檔生課

這套架構全程**免費、免綁信用卡、且完全免安裝 Node.js** 也能在瀏覽器後台貼上完成部署！

## 架構原理（為什麼這樣最安全？）
1. **網站前台（GitHub Pages / Netlify / Firebase Hosting）**：完全公開給全班學生或你的手機平板使用，**程式碼裡沒有任何 Gemini API Key**。
2. **Google 帳號登入（Firebase Authentication 免費方案）**：
   - 一般學生不需要登入就能學習，或登入後只會同步自己的學習進度，**看不到「🤖 AI 生課」按鈕**。
   - 只有你設定的 `ADMIN_EMAIL`（你的 Gmail）登入後，才會出現「🤖 AI 生課」按鈕。
3. **後端代理（Cloudflare Worker 免費方案，每天 10 萬次免費呼叫）**：
   - 真正保管 `GEMINI_API_KEY` 的地方。
   - 每次收到 PDF／圖片生課請求時，會用 Google 官方公鑰加密驗證請求者的 Firebase Google 登入憑證（JWT），**只要 Email 不是你本人就直接回傳 `403 權限不足`**！

---

## 逐步設定（共 3 大步）

### 第 1 步：開啟 Firebase 免費專案並啟用 Google 登入
1. 前往 [Firebase Console](https://console.firebase.google.com/)，建立一個免費專案（Spark 方案，免綁卡）。
2. 左側選單點 **Authentication（驗證）→ 開始使用 → Sign-in method → 啟用「Google」**。
3. 到 **Authentication → Settings → 授權網域**，把你之後發佈的網站網域加進去（例如 `你的帳號.github.io` 或 `xxx.netlify.app`）。
4. 點左上角齒輪 **專案設定 → 您的應用程式 → 新增網頁應用程式 (`</>`)**，複製 `firebaseConfig` 物件與 `projectId`。

### 第 2 步：在 Cloudflare 免費部署 `worker.js`（免裝指令工具！）
1. 前往 [Cloudflare Dashboard](https://dash.cloudflare.com/) 免費註冊登入。
2. 左側點 **Workers & Pages → Create → Create Worker**，取名為 `learning-station-api` → Deploy。
3. 點 **Edit code**，把本專案 `backend/cloudflare-worker/worker.js` 的內容完整貼進去，點 **Deploy**。
4. 回到該 Worker 的 **Settings → Variables and Secrets**，新增以下 4 個設定：
   * `GEMINI_API_KEY`（選 **Secret / Encrypt**）：填入你在 [Google AI Studio](https://aistudio.google.com/) 申請的 Key。
   * `ADMIN_EMAIL`：填入**你本人的 Gmail**（例如 `myname@gmail.com`）。
   * `FIREBASE_PROJECT_ID`：填入第 1 步的 Firebase `projectId`。
   * `ALLOWED_ORIGIN`：填入你發佈後的前端網址（例如 `https://yourname.github.io`）。
5. 記下 Worker 的網址，後面加上 `/api/generate-course`，就是你的後端代理網址：
   `https://learning-station-api.你的帳號.workers.dev/api/generate-course`

### 第 3 步：連結前端網站
1. 打開 `index.html`，把最下方這兩行 Firebase SDK 的註解 `<!-- ... -->` 拿掉：
   ```html
   <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
   <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
   ```
2. 打開 `js/config.js`，填入你的 `backendUrl`、`adminEmail` 與 `firebaseConfig`。
3. 重新上傳網站即可！從此以後：
   - **別人打開網站**：看不到 AI 生課按鈕，就算試圖攻擊後端也會被擋下。
   - **你登入自己的 Google 帳號**：立即出現 **「🤖 AI 生課（多檔）」**，可隨時拖曳多份 PDF 與多張圖片生成新課程！
