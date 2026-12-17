// js/TimeDisplay.js
export class TimeDisplay {
  constructor(timeElementId, amPmElementId) {
    this.timeEl = document.getElementById(timeElementId);
    this.amPmEl = document.getElementById(amPmElementId);
    this.PREF_KEY = "Is24HourTimeFormat";
    this.is24HourMode = this.loadPreference();
    this.timerId = null;
  }

  start() {
    if (!this.timeEl) {
      console.error("[TimeDisplay] 找不到時間顯示元素");
      return;
    }

    // 點擊時間切換 12/24 小時制
    this.timeEl.parentElement.addEventListener("click", () => {
      this.toggleTimeFormat();
    });

    this.update();
    this.timerId = setInterval(() => this.update(), 1000);
  }

  update() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, "0");

    if (this.is24HourMode) {
      this.timeEl.textContent = `${String(hours).padStart(2, "0")}:${minutes}`;
      if (this.amPmEl) this.amPmEl.textContent = "";
    } else {
      const amPm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      this.timeEl.textContent = `${String(hours).padStart(2, "0")}:${minutes}`;
      if (this.amPmEl) {
        this.amPmEl.textContent = amPm === "AM" ? "AM\n\n" : "\n\nPM";
      }
    }
  }

  toggleTimeFormat() {
    this.is24HourMode = !this.is24HourMode;
    localStorage.setItem(this.PREF_KEY, this.is24HourMode ? "1" : "0");
    console.log(`[TimeDisplay] 格式已切換，24小時制: ${this.is24HourMode}`);
    this.update();
  }

  loadPreference() {
    const saved = localStorage.getItem(this.PREF_KEY);
    return saved === null ? true : saved === "1";
  }
}