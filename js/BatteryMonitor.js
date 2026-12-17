// js/BatteryMonitor.js
export class BatteryMonitor {
  constructor(batteryTextId, chargingIconId, switchController, options = {}) {
    this.batteryTextEl = document.getElementById(batteryTextId);
    this.chargingIconEl = document.getElementById(chargingIconId);
    this.switchController = switchController;

    // 45% ~ 55% 黃金存放電量控制常數
    this.TARGET_MAX = options.targetMax ?? 55;   // 絕對充電上限
    this.TRIGGER_MIN = options.triggerMin ?? 45; // 絕對重啟下限

    this.batteryCheckIntervalMs = (options.batteryCheckIntervalSec ?? 5) * 1000;
    this.chargingCheckIntervalMs = (options.chargingCheckIntervalSec ?? 3) * 1000;

    this.battery = null;
    this.isCurrentlyChargingLogic = false; // App 邏輯上是否「應處於充電狀態」
    this.batteryTimerId = null;
    this.chargingTimerId = null;
  }

  async start() {
    if (!this.batteryTextEl) {
      console.error("[BatteryMonitor] 找不到 battery-text 元素");
    }

    if (!("getBattery" in navigator)) {
      console.warn("[BatteryMonitor] 此瀏覽器不支援 Battery Status API（例如 iOS Safari）");
      if (this.batteryTextEl) this.batteryTextEl.textContent = "N/A";
      return;
    }

    try {
      this.battery = await navigator.getBattery();
      console.log("[BatteryMonitor] Battery API 取得成功");

      // 智慧初始化：開機時根據當前電量決定初始充電邏輯狀態
      this.initChargingStrategy();
      this.checkChargingStatus();
      this.checkBatteryStatus();

      // 監聽瀏覽器原生電量與充電狀態變化事件
      this.battery.addEventListener("chargingchange", () => this.checkChargingStatus());
      this.battery.addEventListener("levelchange", () => this.checkBatteryStatus());

      // 保留與 Unity 相同的獨立定時輪詢機制
      this.chargingTimerId = setInterval(() => this.checkChargingStatus(), this.chargingCheckIntervalMs);
      this.batteryTimerId = setInterval(() => this.checkBatteryStatus(), this.batteryCheckIntervalMs);
    } catch (err) {
      console.error("[BatteryMonitor] 取得電池資訊失敗:", err);
      if (this.batteryTextEl) this.batteryTextEl.textContent = "ERR";
    }
  }

  checkChargingStatus() {
    if (!this.battery || !this.chargingIconEl) return;

    const isCharging = this.battery.charging;
    const targetOpacity = isCharging ? "1" : "0";

    if (this.chargingIconEl.style.opacity !== targetOpacity) {
      this.chargingIconEl.style.opacity = targetOpacity;
      console.log(`[BatteryMonitor] 充電圖標透明度變更為: ${targetOpacity} (IsCharging: ${isCharging})`);
    }
  }

  initChargingStrategy() {
    if (!this.battery) return;

    const currentPct = Math.round(this.battery.level * 100);

    if (currentPct >= this.TARGET_MAX) {
      this.isCurrentlyChargingLogic = false;
    } else if (currentPct <= this.TRIGGER_MIN) {
      this.isCurrentlyChargingLogic = true;
    } else {
      // 開機剛好在 46% ~ 54% 安全緩衝區間，先維持關閉放電
      this.isCurrentlyChargingLogic = false;
    }

    console.log(
      `[BatteryMonitor] 黃金區間策略初始化：目前電量 ${currentPct}%, 目標區間: ${this.TRIGGER_MIN}% ~ ${this.TARGET_MAX}%, 初始充電狀態: ${this.isCurrentlyChargingLogic}`
    );
  }

  checkBatteryStatus() {
    if (!this.battery) return;

    const batteryPercentage = Math.round(this.battery.level * 100);
    if (this.batteryTextEl) {
      this.batteryTextEl.textContent = `${batteryPercentage}%`;
    }

    // 尚未連線到 ESP32 時，只更新畫面電量，不送指令
    if (!this.switchController || !this.switchController.isConnected) return;

    // 45% ~ 55% 雙軌滯迴充電控制邏輯
    if (this.isCurrentlyChargingLogic) {
      // 模式 A：正在充電中 ➔ 檢查是否突破「上限 55%」
      if (batteryPercentage >= this.TARGET_MAX) {
        this.isCurrentlyChargingLogic = false;
        console.log(
          `[BatteryMonitor] 已達上限 (${batteryPercentage}% >= ${this.TARGET_MAX}%)，關閉硬體充電開關。`
        );
        if (this.switchController.isSwitchOn) {
          this.switchController.switchOff();
        }
      } else if (!this.switchController.isSwitchOn) {
        // 未滿 55% 且目前開關是關的，補送開啟指令
        this.switchController.switchOn();
      }
    } else {
      // 模式 B：休息放電中 ➔ 檢查是否跌破「下限 45%」
      if (batteryPercentage <= this.TRIGGER_MIN) {
        this.isCurrentlyChargingLogic = true;
        console.log(
          `[BatteryMonitor] 電量跌破下限 (${batteryPercentage}% <= ${this.TRIGGER_MIN}%)，開啟硬體充電至 ${this.TARGET_MAX}%。`
        );
        if (!this.switchController.isSwitchOn) {
          this.switchController.switchOn();
        }
      } else if (this.switchController.isSwitchOn) {
        // 還在 46% ~ 54% 緩衝放電區間，且開關仍開著，補送關閉指令
        this.switchController.switchOff();
      }
    }
  }
}