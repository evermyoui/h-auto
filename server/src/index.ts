import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import express from 'express';
import cors from 'cors';
import { prisma } from './lib/prisma';
import { initSocket } from './services/socket';
import { initMqtt } from './services/mqtt';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import cropRoutes from './routes/crops';
import plotRoutes from './routes/plots';
import monitoringRoutes from './routes/monitoring';
import alertRoutes from './routes/alerts';

const app = express();
const httpServer = http.createServer(app);

app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/crops', cropRoutes);
app.use('/api/plots', plotRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/plots/:plotId/alerts', alertRoutes);

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      message: 'H-Auto server is running',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({ status: 'error', message: 'Database connection failed' });
  }
});

// 404 fallback
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5001;

async function main() {
  await prisma.$connect();
  console.log('Database connected');

  initSocket(httpServer);
  console.log('Socket.IO ready');

  initMqtt();

  httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
