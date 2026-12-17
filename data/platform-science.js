/**
 * 範例教材 3：學科月台 - 國中自然（生物重點）
 * 語系：zh-TW（展示純學科／中文講義也能直接套用同一套模板！）
 */
window.STATION_REGISTRY.register({
  id: "science-bio",
  platformNumber: "2A",
  platformGroup: "學科月台",
  lineColor: "#059669",
  icon: "🧬",
  title: "自然科：細胞與光合作用",
  subtitle: "展示如何將課本講義轉成翻卡重點與段考闖關題庫",
  lang: "zh-TW",
  units: [
    {
      id: "sci-u1",
      title: "第 1 站：認識細胞構造",
      description: "動植物細胞的共同構造與差異比較",
      flashcards: [
        {
          id: "sci-u1-fc1",
          front: "細胞核（Nucleus）",
          subfront: "細胞的生命中樞",
          back: "內含遺傳物質（DNA），負責控制細胞的各種生理活動與遺傳特徵。",
          example: "記憶口訣：細胞核就像公司的總經理，掌握藍圖並下達指令。",
          exampleTranslation: "考點提醒：人類成熟的紅血球沒有細胞核。"
        },
        {
          id: "sci-u1-fc2",
          front: "粒線體（Mitochondria）",
          subfront: "細胞的發電廠",
          back: "進行呼吸作用的主要場所，能分解養分並產生細胞所需的能量。",
          example: "記憶口訣：需要大量能量的肌肉細胞，粒線體數量特別多。",
          exampleTranslation: "考點提醒：動物與植物細胞「都有」粒線體！"
        },
        {
          id: "sci-u1-fc3",
          front: "細胞壁與葉綠體",
          subfront: "植物細胞的特有特徵",
          back: "細胞壁位於細胞膜外圍，具支持與保護作用；葉綠體含有葉綠素，可進行光合作用。",
          example: "記憶口訣：動物細胞沒有細胞壁，也沒有葉綠體。",
          exampleTranslation: "考點提醒：植物的「表皮細胞」通常不含葉綠體，保衛細胞才含有葉綠體。"
        }
      ],
      questions: [
        {
          id: "sci-u1-q1",
          question: "下列哪一種細胞構造被稱為「細胞的發電廠」，且同時存在於動物與植物細胞中？",
          options: [
            "葉綠體",
            "細胞壁",
            "粒線體",
            "中心體"
          ],
          answer: 2,
          explanation: "粒線體負責進行呼吸作用產生能量，無論動物細胞或植物細胞都需要能量，因此兩者皆具有粒線體。"
        },
        {
          id: "sci-u1-q2",
          question: "觀察洋蔥表皮細胞與口腔皮膜細胞時，最容易用來區分兩者屬於植物或動物的構造是？",
          options: [
            "有沒有細胞膜",
            "有沒有細胞核",
            "有沒有細胞壁",
            "有沒有細胞質"
          ],
          answer: 2,
          explanation: "洋蔥表皮細胞屬於植物細胞，具有細胞壁（形狀較規則）；口腔皮膜細胞屬於動物細胞，沒有細胞壁。注意洋蔥表皮沒有葉綠體，不能靠葉綠體區分。"
        },
        {
          id: "sci-u1-q3",
          question: "關於細胞膜的功能，下列敘述何者正確？",
          options: [
            "內含遺傳物質 DNA",
            "控制物質進出細胞的門戶",
            "能將光能轉換為化學能",
            "只存在於動物細胞，植物細胞沒有"
          ],
          answer: 1,
          explanation: "細胞膜位於細胞質外圍，負責區隔細胞內外並控制物質進出；植物細胞一樣有細胞膜（在細胞壁的內側）。"
        }
      ]
    }
  ]
});
