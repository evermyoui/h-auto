import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { readingSchema } from '../validators/monitoring';

const router = Router();

// POST /api/monitoring  — ingest a reading (ESP32 or MQTT bridge)
// Uses device token concept: deviceId in body maps to a registered device
router.post('/', async (req, res: Response) => {
  const result = readingSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: 'Validation error', errors: result.error.flatten().fieldErrors });
    return;
  }

  const { deviceId, soilMoisture, temperature, humidity,
          lightIntensity, nitrogen, phosphorus, potassium } = result.data;

  const device = await prisma.device.findUnique({ where: { deviceId } });
  if (!device) { res.status(404).json({ message: 'Device not registered' }); return; }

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

  res.status(201).json({ log });
});

// GET /api/monitoring/plots/:plotId  — paginated reading history
router.get('/plots/:plotId', requireAuth, async (req: AuthRequest, res: Response) => {
  const { plotId } = req.params;
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
  const skip = (page - 1) * limit;

  const plot = await prisma.plot.findUnique({ where: { id: plotId } });
  if (!plot) { res.status(404).json({ message: 'Plot not found' }); return; }
  if (req.user!.role !== 'ADMIN' && plot.userId !== req.user!.id) {
    res.status(403).json({ message: 'Access denied' }); return;
  }

  const [logs, total] = await prisma.$transaction([
    prisma.monitoringLog.findMany({
      where: { plotId },
      orderBy: { recordedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.monitoringLog.count({ where: { plotId } }),
  ]);

  res.json({ logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

// GET /api/monitoring/plots/:plotId/latest  — most recent reading
router.get('/plots/:plotId/latest', requireAuth, async (req: AuthRequest, res: Response) => {
  const { plotId } = req.params;

  const plot = await prisma.plot.findUnique({ where: { id: plotId } });
  if (!plot) { res.status(404).json({ message: 'Plot not found' }); return; }
  if (req.user!.role !== 'ADMIN' && plot.userId !== req.user!.id) {
    res.status(403).json({ message: 'Access denied' }); return;
  }

  const log = await prisma.monitoringLog.findFirst({
    where: { plotId },
    orderBy: { recordedAt: 'desc' },
  });

  if (!log) { res.status(404).json({ message: 'No readings yet' }); return; }
  res.json({ log });
});

// GET /api/monitoring/plots/:plotId/summary  — min/max/avg for a time window
router.get('/plots/:plotId/summary', requireAuth, async (req: AuthRequest, res: Response) => {
  const { plotId } = req.params;
  const hours = Math.min(720, parseInt(req.query.hours as string) || 24);

  const plot = await prisma.plot.findUnique({ where: { id: plotId } });
  if (!plot) { res.status(404).json({ message: 'Plot not found' }); return; }
  if (req.user!.role !== 'ADMIN' && plot.userId !== req.user!.id) {
    res.status(403).json({ message: 'Access denied' }); return;
  }

  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  const result = await prisma.monitoringLog.aggregate({
    where: { plotId, recordedAt: { gte: since } },
    _avg: { soilMoisture: true, temperature: true, humidity: true,
            lightIntensity: true, nitrogen: true, phosphorus: true, potassium: true },
    _min: { soilMoisture: true, temperature: true, humidity: true, lightIntensity: true },
    _max: { soilMoisture: true, temperature: true, humidity: true, lightIntensity: true },
    _count: { id: true },
  });

  res.json({ summary: { hours, readingCount: result._count.id, avg: result._avg,
                         min: result._min, max: result._max } });
});

// GET /api/monitoring/plots/:plotId/chart?hours=24|168|720
// Returns up to 100 evenly-sampled points for Recharts
router.get('/plots/:plotId/chart', requireAuth, async (req: AuthRequest, res: Response) => {
  const { plotId } = req.params;
  const hours = Math.min(720, parseInt(req.query.hours as string) || 24);

  const plot = await prisma.plot.findUnique({ where: { id: plotId } });
  if (!plot) { res.status(404).json({ message: 'Plot not found' }); return; }
  if (req.user!.role !== 'ADMIN' && plot.userId !== req.user!.id) {
    res.status(403).json({ message: 'Access denied' }); return;
  }

  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  const all = await prisma.monitoringLog.findMany({
    where: { plotId, recordedAt: { gte: since } },
    orderBy: { recordedAt: 'asc' },
    select: {
      recordedAt: true,
      soilMoisture: true, temperature: true, humidity: true,
      lightIntensity: true, nitrogen: true, phosphorus: true, potassium: true,
    },
  });

  // Downsample to max 100 points so the chart stays fast
  const MAX = 100;
  const points = all.length <= MAX
    ? all
    : all.filter((_, i) => i % Math.ceil(all.length / MAX) === 0);

  res.json({ points, total: all.length, hours });
});

export default router;
