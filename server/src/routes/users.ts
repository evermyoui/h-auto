import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requireAdmin, AuthRequest } from '../middleware/auth';

const router = Router();

const updateSelfSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().regex(/^\+?[0-9]{7,15}$/).optional(),
  password: z.string().min(8).max(72).optional(),
});

const userSelect = {
  id: true, name: true, email: true, phone: true,
  role: true, createdAt: true, updatedAt: true,
} as const;

// GET /api/users  (admin only)
router.get('/', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  const users = await prisma.user.findMany({ select: userSelect, orderBy: { createdAt: 'desc' } });
  res.json({ users });
});

// GET /api/users/:id  (admin or self)
router.get('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  if (req.user!.role !== 'ADMIN' && req.user!.id !== id) {
    res.status(403).json({ message: 'Access denied' });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  res.json({ user });
});

// PATCH /api/users/:id  (self only — name, phone, password)
router.patch('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  if (req.user!.id !== id) {
    res.status(403).json({ message: 'You can only update your own profile' });
    return;
  }

  const result = updateSelfSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: 'Validation error', errors: result.error.flatten().fieldErrors });
    return;
  }

  const { name, phone, password } = result.data;
  const data: Record<string, unknown> = {};
  if (name) data.name = name;
  if (phone) data.phone = phone;
  if (password) data.password = await bcrypt.hash(password, 12);

  const user = await prisma.user.update({ where: { id }, data, select: userSelect });
  res.json({ user });
});

// DELETE /api/users/:id  (admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  await prisma.user.delete({ where: { id } });
  res.json({ message: 'User deleted' });
});

export default router;
