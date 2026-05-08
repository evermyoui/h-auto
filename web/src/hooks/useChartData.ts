'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';

export interface ChartPoint {
  recordedAt: string;
  soilMoisture: number;
  temperature: number;
  humidity: number;
  lightIntensity: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
}

export function useChartData(plotId: string | null, hours: number) {
  const [points, setPoints] = useState<ChartPoint[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(() => {
    if (!plotId) return;
    setLoading(true);
    api.get(`/monitoring/plots/${plotId}/chart?hours=${hours}`)
      .then(({ data }) => setPoints(data.points))
      .catch(() => setPoints([]))
      .finally(() => setLoading(false));
  }, [plotId, hours]);

  useEffect(() => { fetch(); }, [fetch]);

  return { points, loading, refetch: fetch };
}
