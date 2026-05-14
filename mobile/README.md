# H-Auto Mobile (Flutter)

Student farmer app for monitoring garden sensor data.

## Setup

### 1 — Install Flutter
https://docs.flutter.dev/get-started/install

### 2 — Set the server IP

Open `lib/config.dart`:

| Scenario | Value |
|----------|-------|
| Android emulator | `http://10.0.2.2:5001/api` (default) |
| Physical Android device | `http://<your-mac-ip>:5001/api` |

Find your Mac's IP: `ipconfig getifaddr en0`

### 3 — Run

```bash
cd mobile
flutter pub get
flutter run           # connects to attached device / emulator
```

## Screens

| Screen | Description |
|--------|-------------|
| Login | Email + password. FARMER accounts only. |
| Dashboard | Live sensor cards, auto-refreshes every 30 s. Pull to refresh. |
| Alerts | Threshold violations with severity badges. Mark all read. |
| Profile | User info + sign out. |

## Notes
- Only FARMER accounts can log in here (ADMIN accounts belong on the web dashboard).
- Sensor readings refresh automatically every 30 seconds matching the ESP32 publish interval.
