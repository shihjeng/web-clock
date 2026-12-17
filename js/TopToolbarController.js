// js/TopToolbarController.js
export class TopToolbarController {
  constructor(zoneId, contentId) {
    this.zoneEl = document.getElementById(zoneId);
    this.contentEl = document.getElementById(contentId);
    this.PREF_KEY = "SavedTopToolbarDisplayState";
    this.isDisplayed = true;
  }

  start() {
    if (!this.zoneEl || !this.contentEl) {
      console.error("[TopToolbar] 找不到 top-toolbar 或 top-toolbar-content 元素");
      return;
    }

    // 讀取上次儲存狀態
    const saved = localStorage.getItem(this.PREF_KEY);
    if (saved !== null) {
      this.isDisplayed = saved === "1";
    } else {
      this.isDisplayed = true;
      localStorage.setItem(this.PREF_KEY, "1");
    }

    // 初始直接套用狀態（關閉 transition 防止開機滑動閃爍）
    this.contentEl.style.transition = "none";
    this.applyState();
    // 強制瀏覽器重繪後恢復滑動動畫
    void this.contentEl.offsetHeight;
    this.contentEl.style.transition = "";

    this.zoneEl.addEventListener("click", () => this.toggle());
  }

  toggle() {
    this.isDisplayed = !this.isDisplayed;
    localStorage.setItem(this.PREF_KEY, this.isDisplayed ? "1" : "0");
    this.applyState();
    console.log(`[TopToolbar] 工具列已${this.isDisplayed ? "顯示" : "隱藏"}`);
  }

  applyState() {
    if (this.isDisplayed) {
      this.contentEl.classList.remove("slide-up-hidden");
    } else {
      this.contentEl.classList.add("slide-up-hidden");
    }
  }
}