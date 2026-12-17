/**
 * 車站月台學習系統 - 教材註冊中心
 * 
 * 設計理念：模板與教材分離。
 * 每一份教材檔只需要呼叫 window.STATION_REGISTRY.register({ ... })，
 * 系統就會自動在「車站大廳」產生對應的月台與路線，完全不用改寫主程式！
 */
(function () {
  const courses = [];

  window.STATION_REGISTRY = {
    register(course) {
      if (!course || !course.id || !course.title) {
        console.warn("略過格式不完整的教材：", course);
        return;
      }
      const existingIndex = courses.findIndex((c) => c.id === course.id);
      if (existingIndex >= 0) {
        courses[existingIndex] = course;
      } else {
        courses.push(course);
      }
    },
    getAll() {
      return courses.slice();
    },
    getById(id) {
      return courses.find((c) => c.id === id) || null;
    }
  };
})();
