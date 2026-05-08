import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, requireAdmin, AuthRequest } from '../middleware/auth';
import { cropSchema, cropUpdateSchema } from '../validators/crops';

const router = Router();

// GET /api/crops  (public — any authenticated user)
router.get('/', requireAuth, async (_req: AuthRequest, res: Response) => {
  const crops = await prisma.crop.findMany({ orderBy: { name: 'asc' } });
  res.json({ crops });
});

// GET /api/crops/:id
router.get('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const crop = await prisma.crop.findUnique({ where: { id: req.params.id } });
  if (!crop) { res.status(404).json({ message: 'Crop not found' }); return; }
  res.json({ crop });
});

// POST /api/crops  (admin only)
router.post('/', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const result = cropSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: 'Validation error', errors: result.error.flatten().fieldErrors });
    return;
  }

  const { name, description, imageUrl, moisture, temperature, humidity, light,
          nitrogenOptimal, phosphorusOptimal, potassiumOptimal } = result.data;

  const existing = await prisma.crop.findUnique({ where: { name } });
  if (existing) { res.status(409).json({ message: 'Crop name already exists' }); return; }

  const crop = await prisma.crop.create({
    data: {
      name, description, imageUrl,
      moistureMin: moisture.min, moistureMax: moisture.max,
      tempMin: temperature.min, tempMax: temperature.max,
      humidityMin: humidity.min, humidityMax: humidity.max,
      lightMin: light.min, lightMax: light.max,
      nitrogenOptimal, phosphorusOptimal, potassiumOptimal,
    },
  });
  res.status(201).json({ crop });
});

// PATCH /api/crops/:id  (admin only)
router.patch('/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const result = cropUpdateSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: 'Validation error', errors: result.error.flatten().fieldErrors });
    return;
  }

  const existing = await prisma.crop.findUnique({ where: { id: req.params.id } });
  if (!existing) { res.status(404).json({ message: 'Crop not found' }); return; }

  const { name, description, imageUrl, moisture, temperature, humidity, light,
          nitrogenOptimal, phosphorusOptimal, potassiumOptimal } = result.data;

  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name;
  if (description !== undefined) data.description = description;
  if (imageUrl !== undefined) data.imageUrl = imageUrl;
  if (moisture) { data.moistureMin = moisture.min; data.moistureMax = moisture.max; }
  if (temperature) { data.tempMin = temperature.min; data.tempMax = temperature.max; }
  if (humidity) { data.humidityMin = humidity.min; data.humidityMax = humidity.max; }
  if (light) { data.lightMin = light.min; data.lightMax = light.max; }
  if (nitrogenOptimal !== undefined) data.nitrogenOptimal = nitrogenOptimal;
  if (phosphorusOptimal !== undefined) data.phosphorusOptimal = phosphorusOptimal;
  if (potassiumOptimal !== undefined) data.potassiumOptimal = potassiumOptimal;

  const crop = await prisma.crop.update({ where: { id: req.params.id }, data });
  res.json({ crop });
});

// DELETE /api/crops/:id  (admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const existing = await prisma.crop.findUnique({ where: { id: req.params.id } });
  if (!existing) { res.status(404).json({ message: 'Crop not found' }); return; }
  await prisma.crop.delete({ where: { id: req.params.id } });
  res.json({ message: 'Crop deleted' });
});

export default router;
