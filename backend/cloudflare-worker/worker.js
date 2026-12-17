/**
 * 學習中央車站 — 方案 B 安全後端代理（Cloudflare Worker，完全零依賴、免費方案免綁卡）
 *
 * 功能：
 * 1. 將 GEMINI_API_KEY 安全存放在 Cloudflare Worker Secrets（前端完全看不到）
 * 2. 加密驗證 Firebase Google 登入的 ID Token（RS256），且嚴格比對 email === ADMIN_EMAIL
 * 3. 接收一次上傳的「多個 PDF 與多張圖片」，合併送交 Gemini API 生成單一標準課程 JSON
 *
 * 需於 Cloudflare Worker 設定的環境變數（Secrets / Variables）：
 * - GEMINI_API_KEY       (Secret) Google AI Studio 申請的 Gemini API Key
 * - ADMIN_EMAIL          (Variable) 唯一允許使用生課功能的管理者 Gmail
 * - FIREBASE_PROJECT_ID  (Variable) 你的 Firebase 專案 ID（用於驗證 Google 登入 Token）
 * - ALLOWED_ORIGIN       (Variable, 選填) 允許的前端網址，例如 https://yourname.github.io（未設則預設 *）
 */

const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

let cachedJwks = null;
let cachedJwksFetchedAt = 0;

function corsHeaders(env, request) {
  const origin = request.headers.get("Origin") || "*";
  const allowed = env.ALLOWED_ORIGIN && env.ALLOWED_ORIGIN !== "*" ? env.ALLOWED_ORIGIN : origin;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400"
  };
}

function jsonResponse(data, status, env, request) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(env, request)
    }
  });
}

function base64UrlToUint8Array(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function getFirebaseJwks() {
  const now = Date.now();
  if (cachedJwks && now - cachedJwksFetchedAt < 3600 * 1000) {
    return cachedJwks;
  }
  const res = await fetch(FIREBASE_JWKS_URL);
  if (!res.ok) throw new Error("無法取得 Google 公鑰憑證");
  const json = await res.json();
  cachedJwks = json.keys || [];
  cachedJwksFetchedAt = now;
  return cachedJwks;
}

/**
 * 加密驗證 Firebase Auth ID Token 並確認是否為唯一管理者
 */
async function verifyAdminFirebaseToken(token, env) {
  if (!env.FIREBASE_PROJECT_ID || !env.ADMIN_EMAIL) {
    throw new Error("後端尚未設定 FIREBASE_PROJECT_ID 或 ADMIN_EMAIL");
  }

  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("無效的登入憑證格式");

  const header = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[1])));
  const signature = base64UrlToUint8Array(parts[2]);

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("不支援的憑證簽章演算法");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`;
  if (payload.aud !== env.FIREBASE_PROJECT_ID || payload.iss !== expectedIssuer) {
    throw new Error("憑證專案來源不符");
  }
  if (!payload.exp || payload.exp < nowSec) {
    throw new Error("登入憑證已過期，請重新登入 Google 帳號");
  }

  const keys = await getFirebaseJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("找不到對應的 Google 簽章公鑰");

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, signature, signingInput);
  if (!valid) throw new Error("登入憑證簽章驗證失敗");

  if (!payload.email || payload.email_verified !== true) {
    throw new Error("此 Google 帳號尚未驗證電子郵件");
  }

  if (payload.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) {
    const err = new Error("權限不足：只有指定管理者本人可以使用 AI 生成課程功能");
    err.status = 403;
    throw err;
  }

  return payload;
}

function buildGeminiPrompt({ platformGroup, courseTitle, lang, instruction, fileNames }) {
  return `你是一位專業的數位教材設計師。請「嚴格依據我上傳的所有教材檔案（共 ${fileNames.length} 個檔案：${fileNames.join("、")}）」整合設計成一門完整的「學習中央車站」互動課程。

規則：
1. 請綜合讀取所有上傳的 PDF 與圖片內容，整合為「同一門課程」，並合理拆分成 2～5 個循序漸進的停靠站點（units）。
2. 嚴格依據教材內容出題，不可編造教材以外的知識。
3. 每個單元請產出 5～10 張重點翻卡（flashcards）與 4～8 題四選一選擇題（questions）。
4. answer 欄位為正確選項的索引值（0～3 整數）。
5. 只輸出純粹、合法的 JSON 物件，不要加任何說明文字。
6. 目標月台：${platformGroup || "我的自訂月台"}；主要語音語系：${lang || "zh-TW"}${courseTitle ? `；指定課程名稱：${courseTitle}` : ""}。
${instruction ? `7. 老師額外要求：${instruction}` : ""}

輸出 JSON 格式範例：
{
  "id": "course-unique-slug",
  "platformNumber": "3A",
  "platformGroup": "${platformGroup || "我的自訂月台"}",
  "lineColor": "#7c3aed",
  "icon": "📘",
  "title": "${courseTitle || "依教材自動命名的課程標題"}",
  "subtitle": "一句話簡述本門課程涵蓋的範圍",
  "lang": "${lang || "zh-TW"}",
  "units": [
    {
      "id": "u1",
      "title": "第 1 站：單元標題",
      "description": "本單元重點說明",
      "flashcards": [
        {
          "id": "u1-fc1",
          "front": "單字、句型或關鍵概念",
          "subfront": "假名、音標或重點提示（選填）",
          "back": "中文釋義或重點解析",
          "example": "例句或記憶口訣（選填）",
          "exampleTranslation": "例句翻譯或考點提醒（選填）"
        }
      ],
      "questions": [
        {
          "id": "u1-q1",
          "question": "四選一題目",
          "audioText": "若需朗讀外語句子請填此欄，否則可省略",
          "options": ["選項A", "選項B", "選項C", "選項D"],
          "answer": 0,
          "explanation": "清楚簡短的解析"
        }
      ]
    }
  ]
}`;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env, request) });
    }

    const url = new URL(request.url);
    if (request.method !== "POST" || !url.pathname.endsWith("/api/generate-course")) {
      return jsonResponse({ error: "Not Found" }, 404, env, request);
    }

    // 1. 嚴格驗證管理者 Google 登入憑證
    const authHeader = request.headers.get("Authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return jsonResponse({ error: "未提供管理者登入憑證，請先以 Google 帳號登入" }, 401, env, request);
    }

    try {
      await verifyAdminFirebaseToken(token, env);
    } catch (authErr) {
      return jsonResponse({ error: authErr.message }, authErr.status || 401, env, request);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ error: "後端尚未設定 GEMINI_API_KEY Secret" }, 500, env, request);
    }

    // 2. 讀取一次上傳的多份 PDF 與圖片
    try {
      const formData = await request.formData();
      const files = formData.getAll("files").filter((item) => item && typeof item.arrayBuffer === "function");
      if (files.length === 0) {
        return jsonResponse({ error: "請至少上傳一個 PDF 或圖片檔案" }, 400, env, request);
      }

      const platformGroup = String(formData.get("platformGroup") || "我的自訂月台");
      const courseTitle = String(formData.get("courseTitle") || "");
      const lang = String(formData.get("lang") || "zh-TW");
      const instruction = String(formData.get("instruction") || "");

      const parts = [];
      const fileNames = [];

      for (const file of files) {
        const mimeType = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");
        const buf = await file.arrayBuffer();
        parts.push({
          inline_data: {
            mime_type: mimeType,
            data: arrayBufferToBase64(buf)
          }
        });
        fileNames.push(file.name || "unnamed");
      }

      parts.push({
        text: buildGeminiPrompt({ platformGroup, courseTitle, lang, instruction, fileNames })
      });

      // 3. 呼叫 Gemini API（使用 gemini-2.5-flash，原生支援多 PDF + 多圖理解與 JSON 輸出）
      const geminiEndpoint =
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

      const geminiRes = await fetch(geminiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3
          }
        })
      });

      const geminiJson = await geminiRes.json();
      if (!geminiRes.ok) {
        const msg = (geminiJson.error && geminiJson.error.message) || "呼叫 Gemini API 失敗";
        return jsonResponse({ error: msg }, 502, env, request);
      }

      const textOut =
        geminiJson.candidates &&
        geminiJson.candidates[0] &&
        geminiJson.candidates[0].content &&
        geminiJson.candidates[0].content.parts &&
        geminiJson.candidates[0].content.parts[0] &&
        geminiJson.candidates[0].content.parts[0].text;

      if (!textOut) {
        return jsonResponse({ error: "Gemini 未回傳有效內容" }, 502, env, request);
      }

      const course = JSON.parse(textOut);
      return jsonResponse({ course }, 200, env, request);
    } catch (err) {
      return jsonResponse({ error: `處理教材時發生錯誤：${err.message}` }, 500, env, request);
    }
  }
};
