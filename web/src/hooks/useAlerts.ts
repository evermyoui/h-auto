'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Alert } from '@/types';

export function useAlerts(plotId: string | null) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = useCallback(() => {
    if (!plotId) return;
    api.get(`/plots/${plotId}/alerts`)
      .then(({ data }) => {
        setAlerts(data.alerts);
        setUnreadCount(data.unreadCount);
      })
      .finally(() => setLoading(false));
  }, [plotId]);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  useEffect(() => {
    if (!plotId) return;
    const socket = getSocket();
    socket.on('new-alert', () => fetchAlerts());
    return () => { socket.off('new-alert'); };
  }, [plotId, fetchAlerts]);

  const markAllRead = useCallback(async () => {
    if (!plotId) return;
    await api.patch(`/plots/${plotId}/alerts/read-all`);
    fetchAlerts();
  }, [plotId, fetchAlerts]);

  return { alerts, unreadCount, loading, markAllRead, refetch: fetchAlerts };
}
