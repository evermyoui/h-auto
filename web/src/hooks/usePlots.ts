'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Plot } from '@/types';

export function usePlots() {
  const [plots, setPlots] = useState<Plot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/plots').then(({ data }) => setPlots(data.plots)).finally(() => setLoading(false));
  }, []);

  return { plots, loading };
}
