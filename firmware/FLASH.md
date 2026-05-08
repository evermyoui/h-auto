# Flashing the ESP32 Firmware

## Prerequisites
1. Install **VS Code** + **PlatformIO** extension  
   (or install the PlatformIO CLI: `pip install platformio`)
2. Install a USB driver if needed — CP210x or CH340 depending on your ESP32 board

## Steps

### 1 — Edit config
Open `include/config.h` and fill in:

| Field | What to set |
|-------|-------------|
| `WIFI_SSID` | Your WiFi network name |
| `WIFI_PASSWORD` | Your WiFi password |
| `MQTT_BROKER` | Your server's local IP address (`ipconfig getifaddr en0` on Mac) |
| `DEVICE_ID` | Must **exactly match** the deviceId you registered in the web app |

### 2 — Calibrate soil moisture sensor
1. Set `MOISTURE_DRY` — hold sensor in air, open Serial Monitor, note the raw ADC value
2. Set `MOISTURE_WET` — place sensor in a glass of water, note the raw ADC value

### 3 — Flash

**PlatformIO CLI:**
```bash
cd firmware
pio run --target upload
pio device monitor   # view Serial output at 115200 baud
```

**VS Code:**
- Click the → Upload button in the PlatformIO toolbar
- Click the plug icon to open Serial Monitor

## Expected Serial output
```
[H-Auto] Booting…
[WiFi] Connecting to MyWifi....
[WiFi] Connected — IP: 192.168.1.42
[MQTT] Connecting… connected
[H-Auto] Ready
[Sensors] moisture=72.5% temp=26.3°C hum=78.1% light=35000lux N=148 P=58 K=195
[MQTT] Publish OK: {"deviceId":"ESP32-AA:BB:CC:DD:EE:FF","soilMoisture":72.5,...}
```

## Wiring reference
| Sensor | Pin |
|--------|-----|
| Capacitive moisture (AOUT) | GPIO 34 |
| DHT22 (DATA) | GPIO 4 |
| BH1750 SDA | GPIO 21 |
| BH1750 SCL | GPIO 22 |
| MAX485 RO (→ ESP RX) | GPIO 16 |
| MAX485 DI (← ESP TX) | GPIO 17 |
| MAX485 DE + RE (tied) | GPIO 5 |
| NPK sensor A+ | MAX485 A |
| NPK sensor B- | MAX485 B |

## MQTT topic
The ESP32 publishes to:
```
hauto/devices/<DEVICE_ID>/reading
```
The server subscribes to `hauto/devices/+/reading` and saves every message to the database automatically.
