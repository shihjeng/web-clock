// js/App.js
import { TimeDisplay } from "./TimeDisplay.js";
import { LocalDateDisplay } from "./LocalDateDisplay.js";
import { ScreenController } from "./ScreenController.js";
import { TopToolbarController } from "./TopToolbarController.js";
import { SidePanelController } from "./SidePanelController.js";
import { ESP32C3SwitchController } from "./ESP32C3SwitchController.js";
import { BatteryMonitor } from "./BatteryMonitor.js";

document.addEventListener("DOMContentLoaded", () => {
  console.log("[App] 啟動各獨立模組...");

  const timeDisplay = new TimeDisplay("time-text", "ampm-text");
  timeDisplay.start();

  const dateDisplay = new LocalDateDisplay("date-display", {
    useFullDayOfWeek: false,
  });
  dateDisplay.start();

  const screenController = new ScreenController();
  screenController.start();

  const topToolbar = new TopToolbarController("top-toolbar", "top-toolbar-content");
  topToolbar.start();

  const sidePanel = new SidePanelController("side-panel", "side-panel-content");
  sidePanel.start();

  const esp32Controller = new ESP32C3SwitchController(
    "esp32-switch-btn",
    "esp32-state-label",
    "esp32-status-text"
  );
  esp32Controller.start();

  const batteryMonitor = new BatteryMonitor(
    "battery-text",
    "charging-icon",
    esp32Controller,
    {
      targetMax: 55,
      triggerMin: 45,
      batteryCheckIntervalSec: 5,
      chargingCheckIntervalSec: 3,
    }
  );
  batteryMonitor.start();
});