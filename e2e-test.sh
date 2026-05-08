#!/usr/bin/env bash
# H-Auto — End-to-End Integration Test
# Run from the project root: bash e2e-test.sh

set -euo pipefail

BASE="http://localhost:5001/api"
PASS=0
FAIL=0
ERRORS=()

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
NC='\033[0m'

ok()   { echo -e "  ${GREEN}✓${NC} $1"; PASS=$((PASS+1)); }
fail() { echo -e "  ${RED}✗${NC} $1"; FAIL=$((FAIL+1)); ERRORS+=("$1"); }
section() { echo -e "\n${BOLD}${YELLOW}── $1 ──${NC}"; }

json() { python3 -c "import sys,json; d=json.load(sys.stdin); $1" 2>/dev/null; }
http_code() { curl -s -o /dev/null -w "%{http_code}" "$@"; }

# ─────────────────────────────────────────────────────────────────────────────
section "1. Server Health"
# ─────────────────────────────────────────────────────────────────────────────

STATUS=$(curl -s "$BASE/health" | json "print(d['status'])")
DB=$(curl -s "$BASE/health" | json "print(d['database'])")
[[ "$STATUS" == "ok" ]]        && ok "Health endpoint returns status=ok"      || fail "Health endpoint"
[[ "$DB"     == "connected" ]] && ok "Database is connected"                   || fail "Database not connected"

MQTT_LOG=$(grep "\[MQTT\] Connected" /tmp/hauto-server.log 2>/dev/null || true)
[[ -n "$MQTT_LOG" ]] && ok "MQTT broker connected"  || fail "MQTT not connected"

SOCK_LOG=$(grep "Socket.IO ready" /tmp/hauto-server.log 2>/dev/null || true)
[[ -n "$SOCK_LOG" ]] && ok "Socket.IO initialised"  || fail "Socket.IO not ready"

# ─────────────────────────────────────────────────────────────────────────────
section "2. Auth API"
# ─────────────────────────────────────────────────────────────────────────────

# Register a fresh test user
EMAIL="e2e_$(date +%s)@hauto.com"
REG=$(curl -s -X POST "$BASE/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"E2E Tester\",\"email\":\"$EMAIL\",\"password\":\"testpass123\",\"phone\":\"+639170000001\"}")

TOKEN=$(echo "$REG" | json "print(d['token'])" 2>/dev/null || true)
USER_ID=$(echo "$REG" | json "print(d['user']['id'])" 2>/dev/null || true)

[[ -n "$TOKEN" ]]   && ok "Register returns JWT token"   || fail "Register failed"
[[ -n "$USER_ID" ]] && ok "Register returns user object" || fail "No user in register response"

# Login
LOGIN=$(curl -s -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"testpass123\"}")
TOKEN=$(echo "$LOGIN" | json "print(d['token'])")
[[ -n "$TOKEN" ]] && ok "Login returns JWT token" || fail "Login failed"

# /me
ME=$(curl -s "$BASE/auth/me" -H "Authorization: Bearer $TOKEN" | json "print(d['user']['email'])")
[[ "$ME" == "$EMAIL" ]] && ok "GET /me returns correct user" || fail "GET /me failed"

# Invalid login
CODE=$(http_code -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"wrong\"}")
[[ "$CODE" == "401" ]] && ok "Wrong password returns 401" || fail "Wrong password should be 401 (got $CODE)"

# Unauthenticated
CODE=$(http_code "$BASE/auth/me")
[[ "$CODE" == "401" ]] && ok "Missing token returns 401" || fail "Missing token should be 401 (got $CODE)"

# ─────────────────────────────────────────────────────────────────────────────
section "3. Crops API"
# ─────────────────────────────────────────────────────────────────────────────

# Farmer cannot create crop
CODE=$(http_code -X POST "$BASE/crops" -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"name":"X"}')
[[ "$CODE" == "403" ]] && ok "Farmer cannot create crop (403)" || fail "Crop create should be 403 for farmer (got $CODE)"

# Get list (uses existing admin-created Tomato crop)
CROPS=$(curl -s "$BASE/crops" -H "Authorization: Bearer $TOKEN" | json "print(len(d['crops']))")
[[ "$CROPS" -ge "1" ]] && ok "GET /crops returns at least 1 crop" || fail "No crops found"
CROP_ID=$(curl -s "$BASE/crops" -H "Authorization: Bearer $TOKEN" | json "print(d['crops'][0]['id'])")

# ─────────────────────────────────────────────────────────────────────────────
section "4. Plots API"
# ─────────────────────────────────────────────────────────────────────────────

PLOT=$(curl -s -X POST "$BASE/plots" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"E2E Plot\",\"location\":\"Test garden\",\"areaSqm\":5,\"cropId\":\"$CROP_ID\"}")
PLOT_ID=$(echo "$PLOT" | json "print(d['plot']['id'])" 2>/dev/null || true)
[[ -n "$PLOT_ID" ]] && ok "Create plot returns plot object" || fail "Create plot failed"

CROP_IN_PLOT=$(echo "$PLOT" | json "print(d['plot']['crop']['name'])")
[[ "$CROP_IN_PLOT" == "Tomato" ]] && ok "Plot includes assigned crop" || fail "Crop not included in plot"

# List plots
COUNT=$(curl -s "$BASE/plots" -H "Authorization: Bearer $TOKEN" | json "print(len(d['plots']))")
[[ "$COUNT" -ge "1" ]] && ok "GET /plots returns own plots" || fail "No plots returned"

# Update plot
CODE=$(http_code -X PATCH "$BASE/plots/$PLOT_ID" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"E2E Plot (updated)"}')
[[ "$CODE" == "200" ]] && ok "PATCH /plots/:id succeeds" || fail "PATCH /plots/:id failed (got $CODE)"

# ─────────────────────────────────────────────────────────────────────────────
section "5. Device Registration"
# ─────────────────────────────────────────────────────────────────────────────

E2E_DEVICE="E2E-TEST-$(date +%s)"
DEV=$(curl -s -X POST "$BASE/plots/$PLOT_ID/device" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"deviceId\":\"$E2E_DEVICE\",\"name\":\"E2E Sensor\"}")
DEV_STATUS=$(echo "$DEV" | json "print(d['device']['status'])" 2>/dev/null || true)
[[ "$DEV_STATUS" == "OFFLINE" ]] && ok "Device registered, status=OFFLINE" || fail "Device registration failed"

# Duplicate device ID
CODE=$(http_code -X POST "$BASE/plots/$PLOT_ID/device" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"deviceId\":\"$E2E_DEVICE\",\"name\":\"Dupe\"}")
[[ "$CODE" == "409" ]] && ok "Duplicate device returns 409" || fail "Duplicate device should be 409 (got $CODE)"

# ─────────────────────────────────────────────────────────────────────────────
section "6. Monitoring REST Ingest"
# ─────────────────────────────────────────────────────────────────────────────

LOG=$(curl -s -X POST "$BASE/monitoring" \
  -H "Content-Type: application/json" \
  -d "{\"deviceId\":\"$E2E_DEVICE\",\"soilMoisture\":72.5,\"temperature\":26.3,
       \"humidity\":78.1,\"lightIntensity\":35000,\"nitrogen\":148,
       \"phosphorus\":58,\"potassium\":195}")
LOG_ID=$(echo "$LOG" | json "print(d['log']['id'])" 2>/dev/null || true)
[[ -n "$LOG_ID" ]] && ok "POST /monitoring saves reading" || fail "Monitoring ingest failed"

# Verify device flipped to ONLINE
STATUS=$(curl -s "$BASE/plots/$PLOT_ID" -H "Authorization: Bearer $TOKEN" | \
  json "print(d['plot']['device']['status'])")
[[ "$STATUS" == "ONLINE" ]] && ok "Device status → ONLINE after reading" || fail "Device status not ONLINE (got $STATUS)"

# Latest
LATEST=$(curl -s "$BASE/monitoring/plots/$PLOT_ID/latest" \
  -H "Authorization: Bearer $TOKEN" | json "print(d['log']['soilMoisture'])")
[[ "$LATEST" == "72.5" ]] && ok "GET /latest returns correct soilMoisture" || fail "Latest reading wrong (got $LATEST)"

# History with pagination
TOTAL=$(curl -s "$BASE/monitoring/plots/$PLOT_ID?limit=5" \
  -H "Authorization: Bearer $TOKEN" | json "print(d['pagination']['total'])")
[[ "$TOTAL" -ge "1" ]] && ok "GET history returns pagination.total >= 1" || fail "History pagination failed"

# Summary
AVG=$(curl -s "$BASE/monitoring/plots/$PLOT_ID/summary?hours=1" \
  -H "Authorization: Bearer $TOKEN" | json "print(d['summary']['readingCount'])")
[[ "$AVG" -ge "1" ]] && ok "GET summary returns readingCount >= 1" || fail "Summary failed"

# Chart data
PTS=$(curl -s "$BASE/monitoring/plots/$PLOT_ID/chart?hours=1" \
  -H "Authorization: Bearer $TOKEN" | json "print(len(d['points']))")
[[ "$PTS" -ge "1" ]] && ok "GET chart returns >= 1 point" || fail "Chart data empty"

# ─────────────────────────────────────────────────────────────────────────────
section "7. MQTT Ingest (simulating ESP32)"
# ─────────────────────────────────────────────────────────────────────────────

BEFORE=$(curl -s "$BASE/monitoring/plots/$PLOT_ID?limit=1" \
  -H "Authorization: Bearer $TOKEN" | json "print(d['pagination']['total'])")

mosquitto_pub -h localhost -t "hauto/devices/$E2E_DEVICE/reading" \
  -m "{\"soilMoisture\":45.0,\"temperature\":33.0,\"humidity\":55.0,
       \"lightIntensity\":10000,\"nitrogen\":80,\"phosphorus\":28,\"potassium\":90}"
sleep 2

AFTER=$(curl -s "$BASE/monitoring/plots/$PLOT_ID?limit=1" \
  -H "Authorization: Bearer $TOKEN" | json "print(d['pagination']['total'])")

[[ "$AFTER" -gt "$BEFORE" ]] && ok "MQTT publish → DB reading count increased" || fail "MQTT message not saved to DB"

# ─────────────────────────────────────────────────────────────────────────────
section "8. Alert Engine"
# ─────────────────────────────────────────────────────────────────────────────

# The MQTT reading above: soil=45% (<60% min), temp=33°C (>29° max), humidity=55% (<65% min),
# light=10000 (<20000 min), N=80 (<150*0.7=105), P=28 (<60*0.7=42), K=90 (<200*0.7=140)
# Expect ≥ 1 CRITICAL (soil far below min → LOW_MOISTURE CRITICAL if <45%)

ALERTS=$(curl -s "$BASE/plots/$PLOT_ID/alerts" \
  -H "Authorization: Bearer $TOKEN")
ALERT_COUNT=$(echo "$ALERTS" | json "print(len(d['alerts']))")
UNREAD=$(echo "$ALERTS" | json "print(d['unreadCount'])")

[[ "$ALERT_COUNT" -ge "1" ]] && ok "Alerts created after out-of-range MQTT reading (count=$ALERT_COUNT)" \
  || fail "No alerts created (count=$ALERT_COUNT)"
[[ "$UNREAD" -ge "1" ]] && ok "Unread count > 0" || fail "Unread count should be > 0"

# Mark all read
CODE=$(http_code -X PATCH "$BASE/plots/$PLOT_ID/alerts/read-all" \
  -H "Authorization: Bearer $TOKEN")
[[ "$CODE" == "200" ]] && ok "PATCH /alerts/read-all succeeds" || fail "Mark-all-read failed (got $CODE)"

UNREAD_AFTER=$(curl -s "$BASE/plots/$PLOT_ID/alerts?unread=true" \
  -H "Authorization: Bearer $TOKEN" | json "print(d['unreadCount'])")
[[ "$UNREAD_AFTER" == "0" ]] && ok "Unread count = 0 after mark-all-read" || fail "Unread still $UNREAD_AFTER after mark-all-read"

# ─────────────────────────────────────────────────────────────────────────────
section "9. Web App Routes"
# ─────────────────────────────────────────────────────────────────────────────

for path in /login /register /dashboard /dashboard/analytics /dashboard/plots /dashboard/alerts /dashboard/crops; do
  CODE=$(http_code "http://localhost:3000$path")
  [[ "$CODE" == "200" ]] && ok "Web $path → 200" || fail "Web $path → $CODE"
done

# ─────────────────────────────────────────────────────────────────────────────
section "10. Cleanup"
# ─────────────────────────────────────────────────────────────────────────────

# Delete the test plot (cascades: device, logs, alerts)
CODE=$(http_code -X DELETE "$BASE/plots/$PLOT_ID" -H "Authorization: Bearer $TOKEN")
[[ "$CODE" == "200" ]] && ok "Test plot deleted (cascade OK)" || fail "Plot delete failed (got $CODE)"

# Delete the test user (admin token needed)
ADMIN_TOKEN=$(curl -s -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"said@hauto.com","password":"secret123"}' | json "print(d['token'])")
CODE=$(http_code -X DELETE "$BASE/users/$USER_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
[[ "$CODE" == "200" ]] && ok "Test user deleted" || fail "User delete failed (got $CODE)"

# ─────────────────────────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}────────────────────────────────────────${NC}"
echo -e "${BOLD}Results: ${GREEN}${PASS} passed${NC}  ${RED}${FAIL} failed${NC}"
echo -e "${BOLD}────────────────────────────────────────${NC}"

if [[ ${#ERRORS[@]} -gt 0 ]]; then
  echo -e "\n${RED}Failed tests:${NC}"
  for e in "${ERRORS[@]}"; do echo -e "  • $e"; done
fi

[[ "$FAIL" -eq 0 ]] && exit 0 || exit 1
