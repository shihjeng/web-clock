// js/ScreenController.js
export class ScreenController {
  constructor() {
    this.wakeLock = null;
  }

  async start() {
    await this.requestWakeLock();

    document.addEventListener("visibilitychange", async () => {
      if (document.visibilityState === "visible") {
        await this.requestWakeLock();
      }
    });
  }

  async requestWakeLock() {
    if (!("wakeLock" in navigator)) {
      console.warn("[ScreenController] 此瀏覽器不支援 Wake Lock API");
      return;
    }

    try {
      this.wakeLock = await navigator.wakeLock.request("screen");
      console.log("[ScreenController] 螢幕防休眠已啟動");
    } catch (err) {
      console.warn(`[ScreenController] 無法啟動防休眠: ${err.message}`);
    }
  }
}