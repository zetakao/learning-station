/**
 * 本機學習進度、錯題本與自訂教材儲存模組（localStorage）
 */
(function () {
  const STORAGE_KEY = "learning_station_state_v1";

  function createDefaultState() {
    return {
      unitScores: {},       // { "courseId::unitId": { bestPercent, cleared, attempts } }
      masteredCards: {},    // { "courseId::cardId": true }
      mistakes: [],         // [{ key, courseId, courseTitle, unitId, unitTitle, lang, questionObj }]
      customCourses: [],    // 使用者透過「匯入教材 JSON」暫存於瀏覽器的路線
      customPlatforms: [],  // 使用者在網頁上新增的自訂月台名稱
      courseOverrides: {}   // { "courseId": { platformGroup, platformNumber } }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return {
        unitScores: parsed.unitScores || {},
        masteredCards: parsed.masteredCards || {},
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        customCourses: Array.isArray(parsed.customCourses) ? parsed.customCourses : [],
        customPlatforms: Array.isArray(parsed.customPlatforms) ? parsed.customPlatforms : [],
        courseOverrides: parsed.courseOverrides || {}
      };
    } catch (err) {
      console.warn("讀取學習紀錄失敗，將使用預設狀態：", err);
      return createDefaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn("寫入本機學習紀錄失敗：", err);
    }
  }

  window.STATION_STORAGE = {
    getUnitKey(courseId, unitId) {
      return `${courseId}::${unitId}`;
    },

    getUnitProgress(courseId, unitId) {
      return state.unitScores[this.getUnitKey(courseId, unitId)] || null;
    },

    saveUnitResult(courseId, unitId, percent, passThreshold = 80) {
      const key = this.getUnitKey(courseId, unitId);
      const prev = state.unitScores[key] || { bestPercent: 0, cleared: false, attempts: 0 };
      const cleared = prev.cleared || percent >= passThreshold;
      state.unitScores[key] = {
        bestPercent: Math.max(prev.bestPercent, percent),
        cleared,
        attempts: prev.attempts + 1
      };
      saveState();
      return state.unitScores[key];
    },

    isCardMastered(courseId, cardId) {
      return Boolean(state.masteredCards[`${courseId}::${cardId}`]);
    },

    toggleCardMastered(courseId, cardId) {
      const key = `${courseId}::${cardId}`;
      if (state.masteredCards[key]) {
        delete state.masteredCards[key];
      } else {
        state.masteredCards[key] = true;
      }
      saveState();
      return Boolean(state.masteredCards[key]);
    },

    getMasteredCount() {
      return Object.keys(state.masteredCards).length;
    },

    getMistakes() {
      return state.mistakes.slice();
    },

    addMistake({ courseId, courseTitle, unitId, unitTitle, lang, questionObj }) {
      const key = `${courseId}::${unitId}::${questionObj.id || questionObj.question}`;
      const existing = state.mistakes.find((m) => m.key === key);
      if (existing) {
        existing.wrongCount = (existing.wrongCount || 1) + 1;
        existing.questionObj = questionObj;
        existing.updatedAt = Date.now();
      } else {
        state.mistakes.unshift({
          key,
          courseId,
          courseTitle,
          unitId,
          unitTitle,
          lang: lang || "zh-TW",
          questionObj,
          wrongCount: 1,
          updatedAt: Date.now()
        });
      }
      saveState();
    },

    removeMistake(key) {
      state.mistakes = state.mistakes.filter((m) => m.key !== key);
      saveState();
    },

    clearAllMistakes() {
      state.mistakes = [];
      saveState();
    },

    getCustomCourses() {
      return state.customCourses.slice();
    },

    saveCustomCourse(course) {
      const idx = state.customCourses.findIndex((c) => c.id === course.id);
      if (idx >= 0) {
        state.customCourses[idx] = course;
      } else {
        state.customCourses.push(course);
      }
      saveState();
    },

    deleteCustomCourse(courseId) {
      state.customCourses = state.customCourses.filter((c) => c.id !== courseId);
      delete state.courseOverrides[courseId];
      saveState();
    },

    getCustomPlatforms() {
      return state.customPlatforms.slice();
    },

    addCustomPlatform(name) {
      const clean = String(name || "").trim();
      if (!clean) return false;
      if (!state.customPlatforms.includes(clean)) {
        state.customPlatforms.push(clean);
        saveState();
      }
      return true;
    },

    deleteCustomPlatform(name) {
      state.customPlatforms = state.customPlatforms.filter((p) => p !== name);
      saveState();
    },

    getCourseOverride(courseId) {
      return state.courseOverrides[courseId] || null;
    },

    setCourseOverride(courseId, override) {
      const prev = state.courseOverrides[courseId] || {};
      state.courseOverrides[courseId] = {
        ...prev,
        ...override
      };
      // 若該課程本身也是自訂匯入課程，一併同步更新
      const custom = state.customCourses.find((c) => c.id === courseId);
      if (custom) {
        if (override.platformGroup) custom.platformGroup = override.platformGroup;
        if (override.platformNumber !== undefined) custom.platformNumber = override.platformNumber;
      }
      saveState();
    },

    resetAllOverrides() {
      state.courseOverrides = {};
      saveState();
    }
  };
})();
