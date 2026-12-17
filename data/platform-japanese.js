/**
 * 範例教材 2：日語月台 - 日語基礎會話
 * 語系：ja-JP（支援日語語音朗讀與假名標註）
 */
window.STATION_REGISTRY.register({
  id: "japanese-basic",
  platformNumber: "1B",
  platformGroup: "外語月台",
  lineColor: "#e11d48",
  icon: "⛩️",
  title: "日語生存會話",
  subtitle: "日常問候、點餐與問路必學基礎表達（含假名與發音）",
  lang: "ja-JP",
  units: [
    {
      id: "ja-u1",
      title: "第 1 站：基本招呼與禮貌用語",
      description: "初次見面、道謝與不好意思的正確使用時機",
      flashcards: [
        {
          id: "ja-u1-fc1",
          front: "すみません",
          subfront: "su-mi-ma-sen",
          back: "不好意思／借過／請問一下",
          example: "すみません、駅はどこですか。",
          exampleTranslation: "不好意思，請問車站在哪裡？"
        },
        {
          id: "ja-u1-fc2",
          front: "ありがとうございます",
          subfront: "a-ri-ga-to-u go-za-i-ma-su",
          back: "非常謝謝您（禮貌形）",
          example: "手伝ってくれてありがとうございます。",
          exampleTranslation: "非常謝謝您幫忙。"
        },
        {
          id: "ja-u1-fc3",
          front: "お願いします",
          subfront: "おねがいします (o-ne-ga-i-shi-ma-su)",
          back: "拜託了／請給我這個",
          example: "コーヒーを一つお願いします。",
          exampleTranslation: "請給我一杯咖啡。"
        }
      ],
      questions: [
        {
          id: "ja-u1-q1",
          question: "在日本餐廳想叫服務生或向路人問路前，最萬用的開場白是哪一句？",
          audioText: "すみません",
          options: [
            "おはようございます",
            "すみません",
            "いただきます",
            "おやすみなさい"
          ],
          answer: 1,
          explanation: "「すみません」同時具備不好意思、道歉、叫住對方與輕微道謝的功能，是日本旅遊最實用的萬用句。"
        },
        {
          id: "ja-u1-q2",
          question: "點餐時說「ラーメンを一つお願いします」，意思是？",
          audioText: "ラーメンを一つお願いします",
          options: [
            "請問拉麵多少錢？",
            "這碗拉麵非常好吃",
            "請給我一碗拉麵",
            "我不要加蔥"
          ],
          answer: 2,
          explanation: "「名詞 + を + 數量 + お願いします」就是點餐時「請給我幾個某物品」的標準句型。"
        }
      ]
    }
  ]
});
