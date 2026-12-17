# 🚉 學習中央車站 — 逐步使用與替換教材指南

這個專案採用**「模板與教材分離」**設計，不需要安裝任何開發環境或編譯工具：
- **本機開啟**：直接用滑鼠雙擊 `index.html` 就能在瀏覽器開啟！
- **免費上線**：把整個資料夾直接部署到 GitHub Pages、Firebase Hosting（`*.web.app`）或 Cloudflare Pages 即可分享給學生。

---

## 📁 專案資料夾結構

```text
learning-station/
├── index.html                  ← 主頁面（雙擊即可開啟）
├── css/style.css               ← 車站月台視覺樣式
├── js/
│   ├── storage.js              ← 學習進度、錯題本、自訂路線儲存（localStorage）
│   └── app.js                  ← 主互動引擎（翻卡、語音、測驗、錯題、匯入）
├── data/                       ← ★ 你唯一需要改動的「教材區」
│   ├── registry.js             ← 教材註冊中心（不用改）
│   ├── platform-english.js     ← 範例 1：英語月台（en-US 語音）
│   ├── platform-japanese.js    ← 範例 2：日語月台（ja-JP 語音）
│   └── platform-science.js     ← 範例 3：學科月台（zh-TW 國中生物）
├── PROMPT_TEMPLATE.md          ← 給 AI 轉換教材用的標準提示詞
└── GUIDE.md                    ← 本教學文件
```

---

## 🛠️ 如何把你自己的教材套用進來？（4 步驟）

### 第 1 步：把教材轉成標準 JSON
1. 打開 [PROMPT_TEMPLATE.md](./PROMPT_TEMPLATE.md)（或直接在網頁右上角按 **「➕ 匯入教材 JSON」→「📋 複製給 AI 的標準轉換提示詞」**）。
2. 把提示詞貼給 AI，並附上你的講義文字、Word 內容、PDF 或重點筆記。
3. **人工快速檢查** AI 產出的題目、選項、`answer`（注意：`0` 是第 1 個選項、`1` 是第 2 個選項，依此類推）與解析是否正確。

### 第 2 步：在網頁上直接貼上預覽（免寫程式）
1. 打開 `index.html`，點擊右上角的 **「➕ 匯入教材 JSON」**。
2. 貼上 AI 產出的 JSON，點擊 **「⚡ 立即載入到車站大廳」**。
3. 確認翻卡、語音朗讀、四選一測驗與解析都滿意後，繼續下一步。

### 第 3 步：變成網站的永久教材檔
1. 在同一個匯入視窗中，點擊 **「💾 下載為永久教材檔 (.js)」**（例如會下載 `platform-my-course.js`）。
2. 把下載的檔案放進 `data/` 資料夾裡。
3. 打開 `index.html`，找到第 2 區「載入各月台教材檔」，多加上一行：
   ```html
   <script src="data/platform-my-course.js"></script>
   ```
   （如果不想顯示原本的範例英語／日語／自然，也可以直接把那三行 `<script>` 刪掉！）

### 第 4 步：免費發佈成公開網址（像 `*.web.app`）
這裡提供兩種最簡單的免費方式：

* **方式 A：GitHub Pages（最推薦新手）**
  1. 到 GitHub 建立一個免費公開 Repository（例如 `my-learning-station`）。
  2. 把整個 `learning-station` 資料夾裡的所有檔案上傳上去。
  3. 進入該專案的 **Settings → Pages → Branch 選 `main` → Save**，等 1 分鐘就會得到免費公開網址 `https://你的帳號.github.io/my-learning-station/`。

* **方式 B：Firebase Hosting（就是 `*.web.app` 網址）**
  1. 到 [Firebase Console](https://console.firebase.google.com/) 建立免費專案。
  2. 在本機資料夾執行 `npm install -g firebase-tools`、`firebase login`、`firebase init hosting`（Public directory 填 `.`）。
  3. 執行 `firebase deploy`，幾秒內就能獲得 `https://你的專案名.web.app/` 網址！

---

## 🔊 常用語音語系代碼（`lang` 欄位）

| 語言 | 填寫代碼 |
| :--- | :--- |
| 繁體中文（台灣） | `"zh-TW"` |
| 美式英語 | `"en-US"` |
| 英式英語 | `"en-GB"` |
| 日語 | `"ja-JP"` |
| 韓語 | `"ko-KR"` |
| 法語 / 德語 / 西語 | `"fr-FR"` / `"de-DE"` / `"es-ES"` |
