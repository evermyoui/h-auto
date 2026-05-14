'use client';

import { useState } from 'react';
import { usePlots } from '@/hooks/usePlots';
import { useChartData } from '@/hooks/useChartData';
import { SensorChart } from '@/components/SensorChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { BarChart2, RefreshCw } from 'lucide-react';
import { Crop } from '@/types';

const TIME_OPTIONS = [
  { label: '24 hours', value: 24 },
  { label: '7 days',   value: 168 },
  { label: '30 days',  value: 720 },
];

const SENSORS: {
  key: 'soilMoisture' | 'temperature' | 'humidity' | 'lightIntensity' | 'nitrogen' | 'phosphorus' | 'potassium';
  label: string;
  unit: string;
  color: string;
  minKey?: keyof Crop;
  maxKey?: keyof Crop;
}[] = [
  { key: 'soilMoisture',   label: 'Soil Moisture',  unit: '%',     color: '#3b82f6', minKey: 'moistureMin',  maxKey: 'moistureMax'  },
  { key: 'temperature',    label: 'Temperature',     unit: '°C',    color: '#f97316', minKey: 'tempMin',      maxKey: 'tempMax'      },
  { key: 'humidity',       label: 'Humidity',        unit: '%',     color: '#06b6d4', minKey: 'humidityMin',  maxKey: 'humidityMax'  },
  { key: 'lightIntensity', label: 'Light',           unit: ' lux',  color: '#eab308', minKey: 'lightMin',     maxKey: 'lightMax'     },
  { key: 'nitrogen',       label: 'Nitrogen (N)',    unit: ' mg/kg',color: '#22c55e' },
  { key: 'phosphorus',     label: 'Phosphorus (P)',  unit: ' mg/kg',color: '#a855f7' },
  { key: 'potassium',      label: 'Potassium (K)',   unit: ' mg/kg',color: '#f59e0b' },
];

export default function AnalyticsPage() {
  const { plots, loading: plotsLoading } = usePlots();
  const [plotId, setPlotId] = useState<string | null>(null);
  const [hours, setHours] = useState(24);

  const activePlot = (plotId ? plots.find((p) => p.id === plotId) : plots[0]) ?? null;
  const selectedId = activePlot?.id ?? null;

  if (!plotId && plots.length > 0 && !plotsLoading) setPlotId(plots[0].id);

  const { points, loading, refetch } = useChartData(selectedId, hours);

  const crop = activePlot?.crop as unknown as Crop | null;

  if (plotsLoading) return <div className="p-8 text-muted-foreground">Loading…</div>;

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl w-full">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart2 className="h-6 w-6" /> Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Sensor trends over time
            {points.length > 0 && ` · ${points.length} data points`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={refetch} title="Refresh">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Select value={String(hours)} onValueChange={(v) => setHours(Number(v))}>
            <SelectTrigger className="w-32 sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIME_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedId ?? ''} onValueChange={setPlotId}>
            <SelectTrigger className="w-36 sm:w-44">
              <SelectValue placeholder="Select plot">{activePlot?.name ?? 'Select plot'}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {plots.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Chart grid */}
      {loading ? (
        <div className="text-muted-foreground py-8">Loading chart data…</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {SENSORS.map((s) => (
            <Card key={s.key}>
              <CardHeader className="pb-2 pt-4 px-5">
                <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  {s.label}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <SensorChart
                  data={points}
                  dataKey={s.key}
                  label={s.label}
                  unit={s.unit}
                  color={s.color}
                  min={s.minKey && crop ? (crop[s.minKey] as number) : undefined}
                  max={s.maxKey && crop ? (crop[s.maxKey] as number) : undefined}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
