// js/SidePanelController.js
export class SidePanelController {
  constructor(zoneId, contentId) {
    this.zoneEl = document.getElementById(zoneId);
    this.contentEl = document.getElementById(contentId);
    this.PREF_KEY = "SavedSidePanelDisplayState";
    this.isDisplayed = true;
  }

  start() {
    if (!this.zoneEl || !this.contentEl) {
      console.error("[SidePanel] 找不到 side-panel 或 side-panel-content 元素");
      return;
    }

    const saved = localStorage.getItem(this.PREF_KEY);
    if (saved !== null) {
      this.isDisplayed = saved === "1";
    } else {
      this.isDisplayed = true;
      localStorage.setItem(this.PREF_KEY, "1");
    }

    this.contentEl.style.transition = "none";
    this.applyState();
    void this.contentEl.offsetHeight;
    this.contentEl.style.transition = "";

    this.zoneEl.addEventListener("click", (event) => {
      // 如果點擊的是裡面的按鈕，交由按鈕自己的邏輯處理，不收合面板
      if (event.target.closest("button")) return;
      this.toggle();
    });
  }

  toggle() {
    this.isDisplayed = !this.isDisplayed;
    localStorage.setItem(this.PREF_KEY, this.isDisplayed ? "1" : "0");
    this.applyState();
    console.log(`[SidePanel] 右側面板已${this.isDisplayed ? "顯示" : "隱藏"}`);
  }

  applyState() {
    if (this.isDisplayed) {
      this.contentEl.classList.remove("slide-right-hidden");
    } else {
      this.contentEl.classList.add("slide-right-hidden");
    }
  }
}