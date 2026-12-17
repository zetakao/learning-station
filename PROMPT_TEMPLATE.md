# 📋 AI 教材轉換標準提示詞範本

將以下整段提示詞複製貼給 AI（例如 ChatGPT、Gemini、Claude 或直接在目前對話中貼給我），並在最下方附上你的教材內容即可。

---

```text
請嚴格依據我提供的教材內容，幫我轉換成「學習中央車站」相容的 JSON 格式。

規則：
1. 只能根據我提供的教材出題與整理重點，不要加入超綱或教材未提及的內容。
2. 每個單元請整理 5～10 張重點翻卡（flashcards）與 5～10 題四選一選擇題（questions）。
3. 只輸出合法的 JSON 物件，不要加其他前後說明文字。
4. answer 欄位為正確選項的索引值（0 代表第一個選項，1 代表第二個，2 代表第三個，3 代表第四個）。
5. lang 請依教材主要朗讀語言填寫（例如 "zh-TW"、"en-US"、"ja-JP"、"ko-KR"）。

JSON 結構規範：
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
      "description": "本單元學習重點簡介",
      "flashcards": [
        {
          "id": "u1-fc1",
          "front": "正面關鍵字、單字或概念名稱",
          "subfront": "音標、假名、公式或考點標籤（選填）",
          "back": "背面定義、重點解釋或中文意思",
          "example": "例句或記憶口訣（選填）",
          "exampleTranslation": "例句中文翻譯或易錯提醒（選填）"
        }
      ],
      "questions": [
        {
          "id": "u1-q1",
          "question": "題目敘述",
          "audioText": "若題目有需要外語語音朗讀的句子請填這欄，否則可省略此欄位",
          "options": ["選項A", "選項B", "選項C", "選項D"],
          "answer": 0,
          "explanation": "簡短清楚的答題解析"
        }
      ]
    }
  ]
}

以下是我要轉換的教材內容：
【請在此貼上你的講義、課文或筆記】
```
