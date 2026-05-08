import { Crop, MonitoringLog, AlertType, AlertSeverity } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { sendSms } from './sms';

interface ThresholdCheck {
  condition: boolean;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
}

function buildChecks(log: MonitoringLog, crop: Crop): ThresholdCheck[] {
  return [
    {
      condition: log.soilMoisture < crop.moistureMin,
      type: 'LOW_MOISTURE',
      severity: log.soilMoisture < crop.moistureMin - 15 ? 'CRITICAL' : 'WARNING',
      message: `Soil moisture ${log.soilMoisture.toFixed(1)}% is below the minimum ${crop.moistureMin}% for ${crop.name}`,
    },
    {
      condition: log.soilMoisture > crop.moistureMax,
      type: 'HIGH_MOISTURE',
      severity: 'WARNING',
      message: `Soil moisture ${log.soilMoisture.toFixed(1)}% exceeds the maximum ${crop.moistureMax}% for ${crop.name}`,
    },
    {
      condition: log.temperature < crop.tempMin,
      type: 'LOW_TEMPERATURE',
      severity: log.temperature < crop.tempMin - 5 ? 'CRITICAL' : 'WARNING',
      message: `Temperature ${log.temperature.toFixed(1)}°C is below the minimum ${crop.tempMin}°C for ${crop.name}`,
    },
    {
      condition: log.temperature > crop.tempMax,
      type: 'HIGH_TEMPERATURE',
      severity: log.temperature > crop.tempMax + 5 ? 'CRITICAL' : 'WARNING',
      message: `Temperature ${log.temperature.toFixed(1)}°C exceeds the maximum ${crop.tempMax}°C for ${crop.name}`,
    },
    {
      condition: log.humidity < crop.humidityMin,
      type: 'LOW_HUMIDITY',
      severity: 'WARNING',
      message: `Humidity ${log.humidity.toFixed(1)}% is below the minimum ${crop.humidityMin}% for ${crop.name}`,
    },
    {
      condition: log.humidity > crop.humidityMax,
      type: 'HIGH_HUMIDITY',
      severity: 'WARNING',
      message: `Humidity ${log.humidity.toFixed(1)}% exceeds the maximum ${crop.humidityMax}% for ${crop.name}`,
    },
    {
      condition: log.lightIntensity < crop.lightMin,
      type: 'LOW_LIGHT',
      severity: 'INFO',
      message: `Light intensity ${log.lightIntensity.toFixed(0)} lux is below the minimum ${crop.lightMin} lux for ${crop.name}`,
    },
    {
      condition: log.lightIntensity > crop.lightMax,
      type: 'HIGH_LIGHT',
      severity: 'INFO',
      message: `Light intensity ${log.lightIntensity.toFixed(0)} lux exceeds the maximum ${crop.lightMax} lux for ${crop.name}`,
    },
    {
      condition: log.nitrogen < crop.nitrogenOptimal * 0.7,
      type: 'LOW_NITROGEN',
      severity: log.nitrogen < crop.nitrogenOptimal * 0.5 ? 'CRITICAL' : 'WARNING',
      message: `Nitrogen ${log.nitrogen.toFixed(1)} mg/kg is significantly below optimal ${crop.nitrogenOptimal} mg/kg for ${crop.name}`,
    },
    {
      condition: log.phosphorus < crop.phosphorusOptimal * 0.7,
      type: 'LOW_PHOSPHORUS',
      severity: log.phosphorus < crop.phosphorusOptimal * 0.5 ? 'CRITICAL' : 'WARNING',
      message: `Phosphorus ${log.phosphorus.toFixed(1)} mg/kg is significantly below optimal ${crop.phosphorusOptimal} mg/kg for ${crop.name}`,
    },
    {
      condition: log.potassium < crop.potassiumOptimal * 0.7,
      type: 'LOW_POTASSIUM',
      severity: log.potassium < crop.potassiumOptimal * 0.5 ? 'CRITICAL' : 'WARNING',
      message: `Potassium ${log.potassium.toFixed(1)} mg/kg is significantly below optimal ${crop.potassiumOptimal} mg/kg for ${crop.name}`,
    },
  ];
}

export async function evaluateAlerts(log: MonitoringLog, plotId: string): Promise<void> {
  const plot = await prisma.plot.findUnique({
    where: { id: plotId },
    include: {
      crop: true,
      user: { select: { phone: true, name: true } },
    },
  });

  if (!plot?.crop) return; // no crop assigned — nothing to compare against

  const checks = buildChecks(log, plot.crop);
  const triggered = checks.filter((c) => c.condition);

  if (triggered.length === 0) return;

  const alerts = await prisma.$transaction(
    triggered.map((c) =>
      prisma.alert.create({
        data: {
          plotId,
          type: c.type,
          severity: c.severity,
          message: c.message,
        },
      })
    )
  );

  // Send SMS for CRITICAL alerts if user has a phone number
  const criticals = alerts.filter((a) => a.severity === 'CRITICAL');
  if (criticals.length > 0 && plot.user.phone) {
    const smsBody = criticals.map((a) => a.message).join('\n');
    await sendSms(plot.user.phone, `[H-Auto Alert] Plot "${plot.name}":\n${smsBody}`);
  }
}
