import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router({ mergeParams: true }); // gives access to :plotId from parent

async function ownsPlot(req: AuthRequest, plotId: string): Promise<boolean> {
  if (req.user!.role === 'ADMIN') return true;
  const plot = await prisma.plot.findUnique({ where: { id: plotId } });
  return plot?.userId === req.user!.id;
}

// GET /api/plots/:plotId/alerts
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  const { plotId } = req.params;
  if (!(await ownsPlot(req, plotId))) {
    res.status(403).json({ message: 'Access denied' }); return;
  }

  const unreadOnly = req.query.unread === 'true';
  const limit = Math.min(100, parseInt(req.query.limit as string) || 50);

  const alerts = await prisma.alert.findMany({
    where: { plotId, ...(unreadOnly ? { isRead: false } : {}) },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  const unreadCount = await prisma.alert.count({ where: { plotId, isRead: false } });
  res.json({ alerts, unreadCount });
});

// PATCH /api/plots/:plotId/alerts/read-all  — mark all as read
router.patch('/read-all', requireAuth, async (req: AuthRequest, res: Response) => {
  const { plotId } = req.params;
  if (!(await ownsPlot(req, plotId))) {
    res.status(403).json({ message: 'Access denied' }); return;
  }

  const { count } = await prisma.alert.updateMany({
    where: { plotId, isRead: false },
    data: { isRead: true },
  });
  res.json({ message: `${count} alerts marked as read` });
});

// PATCH /api/plots/:plotId/alerts/:alertId/read
router.patch('/:alertId/read', requireAuth, async (req: AuthRequest, res: Response) => {
  const { plotId, alertId } = req.params;
  if (!(await ownsPlot(req, plotId))) {
    res.status(403).json({ message: 'Access denied' }); return;
  }

  const alert = await prisma.alert.findUnique({ where: { id: alertId } });
  if (!alert || alert.plotId !== plotId) {
    res.status(404).json({ message: 'Alert not found' }); return;
  }

  const updated = await prisma.alert.update({
    where: { id: alertId },
    data: { isRead: true },
  });
  res.json({ alert: updated });
});

export default router;
