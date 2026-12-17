/**
 * 範例教材 1：英語月台 - 實用旅遊英語
 * 語系：en-US（支援單字與例句語音朗讀）
 */
window.STATION_REGISTRY.register({
  id: "english-travel",
  platformNumber: "1A",
  platformGroup: "外語月台",
  lineColor: "#2563eb",
  icon: "✈️",
  title: "實用旅遊英語",
  subtitle: "機場報到、飯店入住與餐廳點餐必備高頻句型",
  lang: "en-US",
  units: [
    {
      id: "en-u1",
      title: "第 1 站：機場報到與通關",
      description: "辦理登機手續、選擇座位與海關常見問答",
      flashcards: [
        {
          id: "en-u1-fc1",
          front: "boarding pass",
          subfront: "/ˈbɔːr.dɪŋ pæs/",
          back: "登機證",
          example: "Please have your passport and boarding pass ready.",
          exampleTranslation: "請準備好您的護照和登機證。"
        },
        {
          id: "en-u1-fc2",
          front: "aisle seat",
          subfront: "/aɪl siːt/",
          back: "靠走道座位",
          example: "Could I have an aisle seat instead of a window seat?",
          exampleTranslation: "請問我可以換成靠走道的座位，而不是靠窗座位嗎？"
        },
        {
          id: "en-u1-fc3",
          front: "carry-on luggage",
          subfront: "/ˈkær.i.ɑːn ˈlʌɡ.ɪdʒ/",
          back: "隨身行李（手提行李）",
          example: "You are allowed one piece of carry-on luggage.",
          exampleTranslation: "您可以攜帶一件隨身行李。"
        },
        {
          id: "en-u1-fc4",
          front: "purpose of your visit",
          subfront: "海關必問句型",
          back: "您此行的目的",
          example: "What is the purpose of your visit? — Sightseeing.",
          exampleTranslation: "您此行的目的是什麼？—— 觀光旅遊。"
        }
      ],
      questions: [
        {
          id: "en-u1-q1",
          question: "在機場櫃檯報到時，想要「靠窗座位」，哪一句最自然有禮貌？",
          audioText: "Could I have a window seat, please?",
          options: [
            "Could I have a window seat, please?",
            "Where is the baggage claim area?",
            "I would like to check out right now.",
            "My luggage is too heavy for the train."
          ],
          answer: 0,
          explanation: "「Could I have a window seat, please?」是詢問靠窗座位最標準的禮貌用法；若是靠走道則用 aisle seat。"
        },
        {
          id: "en-u1-q2",
          question: "英文中的「carry-on luggage」指的是哪一種行李？",
          audioText: "carry-on luggage",
          options: [
            "需要付超重費的超大行李",
            "可以帶上機艙的隨身手提行李",
            "遺失在轉盤上的行李",
            "免稅店購買的託運包裹"
          ],
          answer: 1,
          explanation: "carry-on luggage 指可帶上機艙的隨身行李；託運行李則是 checked luggage / checked baggage。"
        },
        {
          id: "en-u1-q3",
          question: "海關官員問你「What is the purpose of your visit?」，如果你是來旅遊的，最適合回答？",
          audioText: "What is the purpose of your visit?",
          options: [
            "For five days.",
            "At the Grand Hotel.",
            "Sightseeing and vacation.",
            "Yes, I have a boarding pass."
          ],
          answer: 2,
          explanation: "purpose of your visit 是在問入境目的，回答 Sightseeing（觀光）或 Vacation（度假）最貼切。"
        }
      ]
    },
    {
      id: "en-u2",
      title: "第 2 站：餐廳點餐與結帳",
      description: "候位、點餐、詢問推薦菜色與結帳用語",
      flashcards: [
        {
          id: "en-u2-fc1",
          front: "A table for two, please.",
          subfront: "餐廳帶位常用句",
          back: "請問有兩位的位置嗎？",
          example: "Hi, we don't have a reservation. A table for two, please.",
          exampleTranslation: "你好，我們沒有訂位，請問有兩位的位置嗎？"
        },
        {
          id: "en-u2-fc2",
          front: "What do you recommend?",
          subfront: "詢問招牌菜",
          back: "請問您推薦什麼菜？",
          example: "Everything looks delicious. What do you recommend?",
          exampleTranslation: "每道菜看起來都很好吃，請問您推薦什麼？"
        },
        {
          id: "en-u2-fc3",
          front: "Check, please.",
          subfront: "結帳常用說法（美式）",
          back: "麻煩買單／結帳。",
          example: "Excuse me, could we have the check, please?",
          exampleTranslation: "不好意思，可以幫我們結帳嗎？"
        }
      ],
      questions: [
        {
          id: "en-u2-q1",
          question: "走進餐廳想告訴服務生「我們總共有三位」，應該說？",
          audioText: "A table for three, please.",
          options: [
            "Three menus, please.",
            "A table for three, please.",
            "We want three checks, please.",
            "Could I have three orders to go?"
          ],
          answer: 1,
          explanation: "告知用餐人數時，最道地的說法是「A table for + 數字, please.」。"
        },
        {
          id: "en-u2-q2",
          question: "餐點想改成「外帶」，在美式英語中最常見的說法是？",
          audioText: "I'd like to get this to go.",
          options: [
            "For here, please.",
            "To go, please.",
            "On the house, please.",
            "All you can eat, please."
          ],
          answer: 1,
          explanation: "「For here」是內用，「To go」（美式）或「Takeaway」（英式／澳式）才是外帶。"
        }
      ]
    }
  ]
});
