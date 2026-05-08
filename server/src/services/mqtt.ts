import mqtt from 'mqtt';
import { prisma } from '../lib/prisma';
import { emitReading } from './socket';
import { evaluateAlerts } from './alerts';

// ESP32 publishes to: hauto/devices/<deviceId>/reading
// Payload: JSON with all sensor fields
const TOPIC = 'hauto/devices/+/reading';

export function initMqtt(): void {
  const brokerUrl = process.env.MQTT_BROKER_URL ?? 'mqtt://localhost:1883';

  const client = mqtt.connect(brokerUrl, {
    username: process.env.MQTT_USERNAME || undefined,
    password: process.env.MQTT_PASSWORD || undefined,
    reconnectPeriod: 5000,
    clientId: `hauto-server-${Math.random().toString(16).slice(2, 8)}`,
  });

  client.on('connect', () => {
    console.log(`[MQTT] Connected to ${brokerUrl}`);
    client.subscribe(TOPIC, (err) => {
      if (err) console.error('[MQTT] Subscribe error:', err.message);
      else console.log(`[MQTT] Subscribed to ${TOPIC}`);
    });
  });

  client.on('message', async (topic, payload) => {
    // Extract deviceId from topic: hauto/devices/<deviceId>/reading
    const deviceId = topic.split('/')[2];
    if (!deviceId) return;

    let data: Record<string, unknown>;
    try {
      data = JSON.parse(payload.toString());
    } catch {
      console.warn(`[MQTT] Bad JSON on topic ${topic}`);
      return;
    }

    const {
      soilMoisture, temperature, humidity,
      lightIntensity, nitrogen, phosphorus, potassium,
    } = data as Record<string, number>;

    if (
      soilMoisture == null || temperature == null || humidity == null ||
      lightIntensity == null || nitrogen == null || phosphorus == null || potassium == null
    ) {
      console.warn(`[MQTT] Incomplete payload from ${deviceId}`);
      return;
    }

    try {
      const device = await prisma.device.findUnique({ where: { deviceId } });
      if (!device) {
        console.warn(`[MQTT] Unknown device: ${deviceId}`);
        return;
      }

      const [log] = await prisma.$transaction([
        prisma.monitoringLog.create({
          data: {
            plotId: device.plotId,
            deviceId: device.id,
            soilMoisture, temperature, humidity,
            lightIntensity, nitrogen, phosphorus, potassium,
          },
        }),
        prisma.device.update({
          where: { id: device.id },
          data: { status: 'ONLINE', lastSeen: new Date() },
        }),
      ]);

      // Push live update to any connected web/mobile clients
      emitReading(device.plotId, log);

      // Check thresholds and fire alerts
      await evaluateAlerts(log, device.plotId);

      console.log(`[MQTT] Reading saved — device:${deviceId} plot:${device.plotId}`);
    } catch (err) {
      console.error('[MQTT] Error processing message:', err instanceof Error ? err.message : err);
    }
  });

  client.on('error', (err) => console.error('[MQTT] Error:', err.message));
  client.on('reconnect', () => console.log('[MQTT] Reconnecting…'));
  client.on('offline', () => console.warn('[MQTT] Broker offline'));
}
