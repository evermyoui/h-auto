import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { plotSchema, plotUpdateSchema, deviceSchema } from '../validators/plots';

const router = Router();

const plotInclude = {
  crop: { select: { id: true, name: true, imageUrl: true } },
  device: { select: { id: true, deviceId: true, name: true, status: true, lastSeen: true } },
} as const;

// GET /api/plots  (own plots only; admin sees all)
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  const where = req.user!.role === 'ADMIN' ? {} : { userId: req.user!.id };
  const plots = await prisma.plot.findMany({ where, include: plotInclude, orderBy: { createdAt: 'desc' } });
  res.json({ plots });
});

// GET /api/plots/:id
router.get('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const plot = await prisma.plot.findUnique({ where: { id: req.params.id }, include: plotInclude });
  if (!plot) { res.status(404).json({ message: 'Plot not found' }); return; }
  if (req.user!.role !== 'ADMIN' && plot.userId !== req.user!.id) {
    res.status(403).json({ message: 'Access denied' }); return;
  }
  res.json({ plot });
});

// POST /api/plots
router.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  const result = plotSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: 'Validation error', errors: result.error.flatten().fieldErrors });
    return;
  }

  const { name, location, areaSqm, cropId } = result.data;

  if (cropId) {
    const crop = await prisma.crop.findUnique({ where: { id: cropId } });
    if (!crop) { res.status(404).json({ message: 'Crop not found' }); return; }
  }

  const plot = await prisma.plot.create({
    data: { name, location, areaSqm, cropId, userId: req.user!.id },
    include: plotInclude,
  });
  res.status(201).json({ plot });
});

// PATCH /api/plots/:id
router.patch('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const plot = await prisma.plot.findUnique({ where: { id: req.params.id } });
  if (!plot) { res.status(404).json({ message: 'Plot not found' }); return; }
  if (req.user!.role !== 'ADMIN' && plot.userId !== req.user!.id) {
    res.status(403).json({ message: 'Access denied' }); return;
  }

  const result = plotUpdateSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: 'Validation error', errors: result.error.flatten().fieldErrors });
    return;
  }

  const { cropId } = result.data;
  if (cropId) {
    const crop = await prisma.crop.findUnique({ where: { id: cropId } });
    if (!crop) { res.status(404).json({ message: 'Crop not found' }); return; }
  }

  const updated = await prisma.plot.update({
    where: { id: req.params.id },
    data: result.data,
    include: plotInclude,
  });
  res.json({ plot: updated });
});

// DELETE /api/plots/:id
router.delete('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const plot = await prisma.plot.findUnique({ where: { id: req.params.id } });
  if (!plot) { res.status(404).json({ message: 'Plot not found' }); return; }
  if (req.user!.role !== 'ADMIN' && plot.userId !== req.user!.id) {
    res.status(403).json({ message: 'Access denied' }); return;
  }
  await prisma.plot.delete({ where: { id: req.params.id } });
  res.json({ message: 'Plot deleted' });
});

// POST /api/plots/:id/device  — register ESP32 to this plot
router.post('/:id/device', requireAuth, async (req: AuthRequest, res: Response) => {
  const plot = await prisma.plot.findUnique({ where: { id: req.params.id } });
  if (!plot) { res.status(404).json({ message: 'Plot not found' }); return; }
  if (req.user!.role !== 'ADMIN' && plot.userId !== req.user!.id) {
    res.status(403).json({ message: 'Access denied' }); return;
  }

  const result = deviceSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: 'Validation error', errors: result.error.flatten().fieldErrors });
    return;
  }

  const { deviceId, name } = result.data;

  const taken = await prisma.device.findUnique({ where: { deviceId } });
  if (taken) { res.status(409).json({ message: 'Device ID already registered' }); return; }

  const existing = await prisma.device.findUnique({ where: { plotId: req.params.id } });
  if (existing) { res.status(409).json({ message: 'Plot already has a device' }); return; }

  const device = await prisma.device.create({
    data: { deviceId, name, plotId: req.params.id },
  });
  res.status(201).json({ device });
});

export default router;
