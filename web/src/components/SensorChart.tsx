'use client';

import {
  ResponsiveContainer, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Legend,
} from 'recharts';
import { ChartPoint } from '@/hooks/useChartData';

interface SensorChartProps {
  data: ChartPoint[];
  dataKey: keyof Omit<ChartPoint, 'recordedAt'>;
  label: string;
  unit: string;
  color: string;
  min?: number;
  max?: number;
}

function fmt(iso: string) {
  const d = new Date(iso);
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

export function SensorChart({ data, dataKey, label, unit, color, min, max }: SensorChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-sm text-muted-foreground border rounded-xl bg-gray-50">
        No data for this period
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data} margin={{ top: 4, right: 12, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis
          dataKey="recordedAt"
          tickFormatter={fmt}
          tick={{ fontSize: 11 }}
          interval="preserveStartEnd"
        />
        <YAxis tick={{ fontSize: 11 }} unit={unit} />
        <Tooltip
          labelFormatter={(v) => new Date(v as string).toLocaleString()}
          formatter={(v) => [`${(v as number).toFixed(1)} ${unit}`, label]}
        />
        {min !== undefined && (
          <ReferenceLine y={min} stroke="#f59e0b" strokeDasharray="4 4"
            label={{ value: 'min', fontSize: 10, fill: '#f59e0b' }} />
        )}
        {max !== undefined && (
          <ReferenceLine y={max} stroke="#ef4444" strokeDasharray="4 4"
            label={{ value: 'max', fontSize: 10, fill: '#ef4444' }} />
        )}
        <Line
          type="monotone"
          dataKey={dataKey}
          stroke={color}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
