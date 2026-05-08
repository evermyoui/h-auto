#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <BH1750.h>
#include <Wire.h>
#include <ArduinoJson.h>
#include "config.h"

// ─── MQTT topic ───────────────────────────────────────────────────────────────
// Server subscribes to: hauto/devices/+/reading
static const char* MQTT_TOPIC = "hauto/devices/" DEVICE_ID "/reading";

// ─── Sensor objects ───────────────────────────────────────────────────────────
DHT    dht(PIN_DHT, DHT22);
BH1750 bh1750;

WiFiClient   wifiClient;
PubSubClient mqtt(wifiClient);

// ─── NPK (Modbus RTU via RS485 / MAX485) ─────────────────────────────────────
// Standard NPK sensor query: read 3 holding registers from address 0x0000
static const uint8_t NPK_QUERY[]   = { 0x01, 0x03, 0x00, 0x00, 0x00, 0x03, 0x05, 0xCB };
static const size_t  NPK_RESP_LEN  = 11;  // 01 03 06 N_H N_L P_H P_L K_H K_L CRC_L CRC_H

struct NPKReading { float nitrogen; float phosphorus; float potassium; bool ok; };

NPKReading readNPK() {
  // Drive DE/RE HIGH to enable transmit
  digitalWrite(PIN_NPK_DE_RE, HIGH);
  Serial2.write(NPK_QUERY, sizeof(NPK_QUERY));
  Serial2.flush();
  delay(10);

  // Switch to receive
  digitalWrite(PIN_NPK_DE_RE, LOW);

  uint8_t buf[NPK_RESP_LEN] = {};
  size_t  got = 0;
  uint32_t deadline = millis() + 500;

  while (got < NPK_RESP_LEN && millis() < deadline) {
    if (Serial2.available()) buf[got++] = Serial2.read();
  }

  if (got < NPK_RESP_LEN || buf[0] != 0x01 || buf[1] != 0x03 || buf[2] != 0x06) {
    Serial.println("[NPK] No response or bad frame");
    return { 0, 0, 0, false };
  }

  // Each register is a uint16 big-endian, unit = mg/kg
  uint16_t n = (buf[3] << 8) | buf[4];
  uint16_t p = (buf[5] << 8) | buf[6];
  uint16_t k = (buf[7] << 8) | buf[8];

  return { (float)n, (float)p, (float)k, true };
}

// ─── Soil moisture → percentage ───────────────────────────────────────────────
float readMoisturePct() {
  // Average 10 samples to reduce ADC noise
  int32_t sum = 0;
  for (int i = 0; i < 10; i++) { sum += analogRead(PIN_MOISTURE); delay(5); }
  int raw = sum / 10;
  float pct = map(raw, MOISTURE_DRY, MOISTURE_WET, 0, 100);
  return constrain(pct, 0.0f, 100.0f);
}

// ─── WiFi ─────────────────────────────────────────────────────────────────────
void connectWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  Serial.printf("[WiFi] Connecting to %s", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) { Serial.print('.'); delay(500); }
  Serial.printf("\n[WiFi] Connected — IP: %s\n", WiFi.localIP().toString().c_str());
}

// ─── MQTT ─────────────────────────────────────────────────────────────────────
void connectMqtt() {
  while (!mqtt.connected()) {
    Serial.print("[MQTT] Connecting…");
    String clientId = "hauto-" + String((uint32_t)ESP.getEfuseMac(), HEX);
    bool ok = strlen(MQTT_USERNAME) > 0
      ? mqtt.connect(clientId.c_str(), MQTT_USERNAME, MQTT_PASSWORD_)
      : mqtt.connect(clientId.c_str());

    if (ok) {
      Serial.println(" connected");
    } else {
      Serial.printf(" failed (rc=%d), retry in 5 s\n", mqtt.state());
      delay(5000);
    }
  }
}

// ─── Publish ──────────────────────────────────────────────────────────────────
void publishReading() {
  float moisture = readMoisturePct();
  float temp     = dht.readTemperature();
  float humidity = dht.readHumidity();
  float lux      = bh1750.readLightLevel();
  NPKReading npk = readNPK();

  if (isnan(temp) || isnan(humidity)) {
    Serial.println("[DHT22] Read failed — skipping publish");
    return;
  }
  if (lux < 0) lux = 0;
  if (!npk.ok) {
    // Use last known values / defaults so we still publish the other sensors
    npk.nitrogen = npk.phosphorus = npk.potassium = 0;
  }

  Serial.printf(
    "[Sensors] moisture=%.1f%% temp=%.1f°C hum=%.1f%% light=%.0flux N=%.0f P=%.0f K=%.0f\n",
    moisture, temp, humidity, lux, npk.nitrogen, npk.phosphorus, npk.potassium
  );

  JsonDocument doc;
  doc["deviceId"]      = DEVICE_ID;
  doc["soilMoisture"]  = round(moisture * 10) / 10.0;
  doc["temperature"]   = round(temp     * 10) / 10.0;
  doc["humidity"]      = round(humidity * 10) / 10.0;
  doc["lightIntensity"]= round(lux);
  doc["nitrogen"]      = round(npk.nitrogen);
  doc["phosphorus"]    = round(npk.phosphorus);
  doc["potassium"]     = round(npk.potassium);

  char buf[256];
  serializeJson(doc, buf);
  bool sent = mqtt.publish(MQTT_TOPIC, buf);
  Serial.printf("[MQTT] Publish %s: %s\n", sent ? "OK" : "FAILED", buf);
}

// ─── Setup ────────────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  Serial.println("\n[H-Auto] Booting…");

  // Soil moisture
  pinMode(PIN_MOISTURE, INPUT);
  analogReadResolution(12);  // 0–4095

  // DHT22
  dht.begin();

  // BH1750 via I2C
  Wire.begin();
  if (!bh1750.begin(BH1750::CONTINUOUS_HIGH_RES_MODE)) {
    Serial.println("[BH1750] Init failed — check wiring");
  }

  // NPK via RS485 (UART2)
  pinMode(PIN_NPK_DE_RE, OUTPUT);
  digitalWrite(PIN_NPK_DE_RE, LOW);
  Serial2.begin(9600, SERIAL_8N1, PIN_NPK_RX, PIN_NPK_TX);

  connectWifi();
  mqtt.setServer(MQTT_BROKER, MQTT_PORT);
  mqtt.setBufferSize(512);

  Serial.println("[H-Auto] Ready");
}

// ─── Loop ─────────────────────────────────────────────────────────────────────
static uint32_t lastPublish = 0;

void loop() {
  connectWifi();
  if (!mqtt.connected()) connectMqtt();
  mqtt.loop();

  if (millis() - lastPublish >= READ_INTERVAL_MS) {
    publishReading();
    lastPublish = millis();
  }
}
