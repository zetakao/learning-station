/**
 * 學習中央車站 - 雲端與 AI 後端設定檔
 * 
 * ⚠️ 安全提醒：
 * 這裡「絕對不要」放 Gemini API Key！
 * Gemini API Key 只會安全存放在後端代理（Cloudflare Worker）的環境密鑰裡。
 * 這裡放的 Firebase Web Config 屬於公開識別資訊，真正的權限把關由後端驗證 Google 登入 Token 執行。
 */
window.STATION_CONFIG = {
  // 1. 你的小型後端代理網址（部署 Cloudflare Worker 後填入，例如：
  //    "https://learning-station-api.你的帳號.workers.dev/api/generate-course"）
  backendUrl: "",

  // 2. 管理者 Gmail（只有這個 Google 帳號登入後，介面才會顯示「🤖 AI 生課」按鈕；
  //    同時後端代理也會再次加密驗證這個 Email，雙重防護！）
  adminEmail: "",

  // 3. （選填）Firebase 專案設定（填入後即啟用 Google 帳號登入）
  //    可在 Firebase Console -> 專案設定 -> 您的應用程式 取得
  firebaseConfig: null
  /* 範例格式：
  firebaseConfig: {
    apiKey: "AIzaSy...",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project",
    storageBucket: "your-project.firebasestorage.app",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef"
  }
  */
};
