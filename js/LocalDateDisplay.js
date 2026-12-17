// js/LocalDateDisplay.js
export class LocalDateDisplay {
  constructor(dateElementId, { useFullDayOfWeek = false } = {}) {
    this.dateEl = document.getElementById(dateElementId);
    this.useFullDayOfWeek = useFullDayOfWeek;
  }

  start() {
    if (!this.dateEl) {
      console.error("[LocalDateDisplay] 找不到日期顯示元素");
      return;
    }

    this.update();

    // 每分鐘檢查一次跨日更新
    setInterval(() => this.update(), 60000);

    // 從背景切回 App/分頁時立刻刷新
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        this.update();
      }
    });
  }

  update() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const weekday = new Intl.DateTimeFormat(navigator.language, {
      weekday: this.useFullDayOfWeek ? "long" : "short",
    }).format(now);

    this.dateEl.textContent = `${yyyy}/${mm}/${dd} ${weekday}`;
  }
}