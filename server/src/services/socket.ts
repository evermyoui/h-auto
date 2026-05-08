import { Server as HttpServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { MonitoringLog } from '@prisma/client';

let io: SocketServer | null = null;

export function initSocket(httpServer: HttpServer): SocketServer {
  io = new SocketServer(httpServer, {
    cors: {
      origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
      credentials: true,
    },
  });

  // Authenticate socket connections with same JWT
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) { next(new Error('No token')); return; }

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      socket.data.userId = payload.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    // Client joins a plot room to receive live updates: { plotId }
    socket.on('join-plot', (plotId: string) => {
      socket.join(`plot:${plotId}`);
      console.log(`[Socket] ${socket.id} joined plot:${plotId}`);
    });

    socket.on('leave-plot', (plotId: string) => {
      socket.leave(`plot:${plotId}`);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

export function emitReading(plotId: string, log: MonitoringLog): void {
  if (!io) return;
  io.to(`plot:${plotId}`).emit('new-reading', log);
}

export function emitAlert(plotId: string, alert: { type: string; severity: string; message: string }): void {
  if (!io) return;
  io.to(`plot:${plotId}`).emit('new-alert', alert);
}
