#pragma once

// ─── WiFi ────────────────────────────────────────────────────────────────────
#define WIFI_SSID       "YOUR_WIFI_SSID"
#define WIFI_PASSWORD   "YOUR_WIFI_PASSWORD"

// ─── MQTT ────────────────────────────────────────────────────────────────────
// Change to your server's local IP (find with: ipconfig getifaddr en0 on Mac)
#define MQTT_BROKER     "192.168.1.100"
#define MQTT_PORT       1883
#define MQTT_USERNAME   ""
#define MQTT_PASSWORD_  ""

// Device ID must exactly match the deviceId registered in the web app
// (POST /api/plots/:id/device  with  { "deviceId": "...", "name": "..." })
#define DEVICE_ID       "ESP32-AA:BB:CC:DD:EE:FF"

// ─── Pins ────────────────────────────────────────────────────────────────────
#define PIN_MOISTURE    34   // Capacitive soil moisture → ADC1_CH6
#define PIN_DHT         4    // DHT22 data
#define PIN_NPK_RX      16   // MAX485 RO  → UART2 RX
#define PIN_NPK_TX      17   // MAX485 DI  → UART2 TX
#define PIN_NPK_DE_RE   5    // MAX485 DE + RE tied together

// BH1750 uses I2C default: SDA=21, SCL=22

// ─── Soil moisture calibration ────────────────────────────────────────────────
// Read raw ADC with sensor in DRY air → set MOISTURE_DRY
// Read raw ADC with sensor fully submerged in water → set MOISTURE_WET
#define MOISTURE_DRY    3200   // raw ADC value in air
#define MOISTURE_WET    1100   // raw ADC value in water

// ─── Timing ──────────────────────────────────────────────────────────────────
#define READ_INTERVAL_MS  30000   // publish a reading every 30 s
