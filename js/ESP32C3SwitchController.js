// js/ESP32C3SwitchController.js
export class ESP32C3SwitchController {
  constructor(btnId, labelId, statusTextId) {
    this.btnEl = document.getElementById(btnId);
    this.labelEl = document.getElementById(labelId);
    this.statusEl = document.getElementById(statusTextId);

    // 沿用原本 Unity 腳本的藍牙設定
    this.DEVICE_NAME = "ESP32C3_Control";
    this.SERVICE_UUID = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
    this.SWITCH_UUID = "beb5483e-36e1-4688-b7f5-ea07361b26a8";

    this.device = null;
    this.characteristic = null;
    this.isConnected = false;
    this.isSwitchOn = false;
    this.lastErrorMessage = "";

    // 長按 3 秒重置計時器
    this.pressTimer = null;
    this.longPressTriggered = false;
    this.LONG_PRESS_MS = 3000;

    this.encoder = new TextEncoder();
    this.decoder = new TextDecoder("utf-8");
  }

  start() {
    if (!this.btnEl) {
      console.error("[ESP32] 找不到按鈕元素");
      return;
    }

    this.setUIState("NoDevice");

    // 支援滑鼠與手機觸控的按下／放開事件
    const onPointerDown = () => {
      this.longPressTriggered = false;
      clearTimeout(this.pressTimer);
      this.pressTimer = setTimeout(() => {
        this.longPressTriggered = true;
        this.handleLongPress();
      }, this.LONG_PRESS_MS);
    };

    const onPointerUpOrCancel = () => {
      clearTimeout(this.pressTimer);
    };

    this.btnEl.addEventListener("pointerdown", onPointerDown);
    this.btnEl.addEventListener("pointerup", onPointerUpOrCancel);
    this.btnEl.addEventListener("pointerleave", onPointerUpOrCancel);
    this.btnEl.addEventListener("pointercancel", onPointerUpOrCancel);

    this.btnEl.addEventListener("click", (event) => {
      event.stopPropagation(); // 避免觸發 SidePanel 收合
      if (this.longPressTriggered) return;
      this.handleClick();
    });
  }

  async handleClick() {
    if (!this.isConnected) {
      await this.connect();
      return;
    }

    if (this.isSwitchOn) {
      await this.switchOff();
    } else {
      await this.switchOn();
    }
  }

  handleLongPress() {
    console.log("[ESP32] 偵測到長按 3 秒，執行斷線與重置...");
    if (navigator.vibrate) navigator.vibrate(100);
    this.disconnect();
    this.showStatus("已重置連線", 2000);
  }

  async connect() {
    if (!("bluetooth" in navigator)) {
      this.lastErrorMessage = "此瀏覽器不支援 Web Bluetooth";
      console.error("[ESP32]", this.lastErrorMessage);
      this.setUIState("Error");
      this.showStatus(this.lastErrorMessage);
      return;
    }

    try {
      this.showStatus("正在搜尋裝置...");
      console.log("[ESP32] 呼叫瀏覽器藍牙配對視窗...");

      this.device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: this.DEVICE_NAME }],
        optionalServices: [this.SERVICE_UUID],
      });

      this.device.addEventListener("gattserverdisconnected", () => {
        console.warn("[ESP32] 偵測到藍牙已斷線");
        this.isConnected = false;
        this.characteristic = null;
        this.setUIState("NoDevice");
        this.showStatus("裝置已斷線");
      });

      console.log(`[ESP32] 正在連線至 ${this.device.name}...`);
      const server = await this.device.gatt.connect();
      const service = await server.getPrimaryService(this.SERVICE_UUID);
      this.characteristic = await service.getCharacteristic(this.SWITCH_UUID);

      this.isConnected = true;
      console.log("[ESP32] GATT 服務與特徵值取得成功！");

      await this.subscribeAndRead();
    } catch (err) {
      // 使用者直接按「取消」關閉配對視窗時不當成錯誤
      if (err.name === "NotFoundError") {
        console.log("[ESP32] 使用者取消選擇裝置");
        this.hideStatus();
        return;
      }

      this.lastErrorMessage = err.message;
      console.error("[ESP32] 連線失敗:", err);
      this.setUIState("Error");
      this.showStatus(`錯誤: ${err.message}`);
    }
  }

  async subscribeAndRead() {
    if (!this.characteristic) return;

    try {
      // 1. 訂閱通知 (Notify)
      await this.characteristic.startNotifications();
      this.characteristic.addEventListener("characteristicvaluechanged", (event) => {
        const value = this.decoder.decode(event.target.value);
        console.log(`[ESP32] 收到通知: "${value}"`);
        this.isSwitchOn = value === "1";
        this.setUIState(this.isSwitchOn ? "SwitchOn" : "SwitchOff");
      });

      // 2. 主動讀取一次初始狀態
      const initialVal = await this.characteristic.readValue();
      const initialStr = this.decoder.decode(initialVal);
      console.log(`[ESP32] 讀取初始狀態: "${initialStr}"`);
      this.isSwitchOn = initialStr === "1";
      this.setUIState(this.isSwitchOn ? "SwitchOn" : "SwitchOff");
      this.hideStatus();
    } catch (err) {
      console.warn("[ESP32] 訂閱或讀取初始狀態失敗:", err.message);
      // 即使讀取失敗，只要連上了就先切到關閉顯示以便測試寫入
      this.setUIState("SwitchOff");
      this.hideStatus();
    }
  }

  async switchOn() {
    return this.sendCommand("1");
  }

  async switchOff() {
    return this.sendCommand("0");
  }

  async sendCommand(cmd) {
    if (!this.isConnected || !this.characteristic) {
      console.warn("[ESP32] 尚未連線，無法傳送指令");
      this.setUIState("NoDevice");
      return;
    }

    try {
      const data = this.encoder.encode(cmd);
      console.log(`[ESP32] 準備寫入指令: "${cmd}"...`);

      // 若你的 ESP32 端只有開 PROPERTY_WRITE_NR，可改用 writeValueWithoutResponse(data)
      await this.characteristic.writeValueWithResponse(data);

      console.log(`[ESP32] 寫入成功: "${cmd}"`);
      this.isSwitchOn = cmd === "1";
      this.setUIState(this.isSwitchOn ? "SwitchOn" : "SwitchOff");
      this.hideStatus();
    } catch (err) {
      console.error(`[ESP32] 寫入失敗 ("${cmd}"):`, err);
      this.showStatus(`寫入失敗: ${err.message}`);
    }
  }

  disconnect() {
    if (this.device && this.device.gatt.connected) {
      this.device.gatt.disconnect();
    }
    this.isConnected = false;
    this.isSwitchOn = false;
    this.characteristic = null;
    this.setUIState("NoDevice");
  }

  setUIState(state) {
    if (!this.btnEl || !this.labelEl) return;

    switch (state) {
      case "NoDevice":
        this.labelEl.textContent = "無裝置";
        this.btnEl.style.borderColor = "#666";
        this.btnEl.style.backgroundColor = "#222";
        break;
      case "SwitchOn":
        this.labelEl.textContent = "開 (ON)";
        this.btnEl.style.borderColor = "#4caf50";
        this.btnEl.style.backgroundColor = "#1b5e20";
        break;
      case "SwitchOff":
        this.labelEl.textContent = "關 (OFF)";
        this.btnEl.style.borderColor = "#ff9800";
        this.btnEl.style.backgroundColor = "#333";
        break;
      case "Error":
        this.labelEl.textContent = "錯誤";
        this.btnEl.style.borderColor = "#f44336";
        this.btnEl.style.backgroundColor = "#4a1515";
        break;
    }
  }

  showStatus(message, autoHideMs = 0) {
    if (!this.statusEl) return;
    this.statusEl.textContent = message;
    this.statusEl.classList.remove("hidden");
    if (autoHideMs > 0) {
      setTimeout(() => this.hideStatus(), autoHideMs);
    }
  }

  hideStatus() {
    if (!this.statusEl) return;
    this.statusEl.classList.add("hidden");
  }
}