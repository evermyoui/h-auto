'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { MonitoringLog } from '@/types';

export function useLiveReading(plotId: string | null) {
  const [reading, setReading] = useState<MonitoringLog | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch latest on mount
  useEffect(() => {
    if (!plotId) return;
    setLoading(true);
    api.get(`/monitoring/plots/${plotId}/latest`)
      .then(({ data }) => setReading(data.log))
      .catch(() => setReading(null))
      .finally(() => setLoading(false));
  }, [plotId]);

  // Subscribe to live updates
  useEffect(() => {
    if (!plotId) return;
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    socket.emit('join-plot', plotId);
    socket.on('new-reading', (log: MonitoringLog) => {
      if (log.plotId === plotId) setReading(log);
    });

    return () => {
      socket.emit('leave-plot', plotId);
      socket.off('new-reading');
    };
  }, [plotId]);

  return { reading, loading };
}
