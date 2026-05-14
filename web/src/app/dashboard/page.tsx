'use client';

import { useState } from 'react';
import { usePlots } from '@/hooks/usePlots';
import { useLiveReading } from '@/hooks/useLiveReading';
import { useAlerts } from '@/hooks/useAlerts';
import { SensorCard } from '@/components/SensorCard';
import { AlertBadge } from '@/components/AlertBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Droplets, Thermometer, Wind, Sun,
  FlaskConical, Wifi, WifiOff, RefreshCw,
} from 'lucide-react';

export default function DashboardPage() {
  const { plots, loading: plotsLoading } = usePlots();
  const [plotId, setPlotId] = useState<string | null>(null);

  const activePlot = plots.find((p) => p.id === plotId) ?? plots[0] ?? null;
  const selectedId = activePlot?.id ?? null;

  const { reading, loading: readingLoading } = useLiveReading(selectedId);
  const { alerts, unreadCount, markAllRead } = useAlerts(selectedId);

  const crop = activePlot?.crop ? activePlot.crop : null;
  const device = activePlot?.device ?? null;

  // When plots load, auto-select the first one
  if (!plotId && plots.length > 0 && !plotsLoading) {
    setPlotId(plots[0].id);
  }

  if (plotsLoading) {
    return <div className="p-8 text-muted-foreground">Loading plots…</div>;
  }

  if (plots.length === 0) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">No plots yet. Create one to get started.</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl w-full">
      {/* Header row */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Live sensor readings from your garden</p>
        </div>
        <div className="flex items-center gap-3">
          {device && (
            <Badge
              variant="outline"
              className={device.status === 'ONLINE'
                ? 'border-green-400 text-green-700 bg-green-50'
                : 'border-gray-300 text-gray-500'}
            >
              {device.status === 'ONLINE'
                ? <Wifi className="h-3 w-3 mr-1" />
                : <WifiOff className="h-3 w-3 mr-1" />}
              {device.status}
            </Badge>
          )}
          <Select value={selectedId ?? ''} onValueChange={setPlotId}>
            <SelectTrigger className="w-40 sm:w-48">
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

      {/* Plot info */}
      {activePlot && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {crop && <span>Crop: <span className="font-medium text-foreground">{crop.name}</span></span>}
          {activePlot.location && <span>{activePlot.location}</span>}
          {activePlot.areaSqm && <span>{activePlot.areaSqm} m²</span>}
          {reading && (
            <span className="flex items-center gap-1 sm:ml-auto">
              <RefreshCw className="h-3 w-3 shrink-0" />
              {new Date(reading.recordedAt).toLocaleTimeString()}
            </span>
          )}
        </div>
      )}

      {/* Sensor cards */}
      {readingLoading ? (
        <p className="text-muted-foreground">Loading readings…</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <SensorCard
            label="Soil Moisture" value={reading?.soilMoisture ?? null} unit="%"
            icon={Droplets} color="blue"
            min={activePlot?.crop ? undefined : undefined}
          />
          <SensorCard
            label="Temperature" value={reading?.temperature ?? null} unit="°C"
            icon={Thermometer} color="orange"
          />
          <SensorCard
            label="Humidity" value={reading?.humidity ?? null} unit="%"
            icon={Wind} color="sky"
          />
          <SensorCard
            label="Light" value={reading?.lightIntensity ?? null} unit="lux"
            icon={Sun} color="yellow"
          />
          <SensorCard
            label="Nitrogen (N)" value={reading?.nitrogen ?? null} unit="mg/kg"
            icon={FlaskConical} color="green"
          />
          <SensorCard
            label="Phosphorus (P)" value={reading?.phosphorus ?? null} unit="mg/kg"
            icon={FlaskConical} color="purple"
          />
          <SensorCard
            label="Potassium (K)" value={reading?.potassium ?? null} unit="mg/kg"
            icon={FlaskConical} color="amber"
          />
        </div>
      )}

      {/* Alerts panel */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              Recent Alerts
              {unreadCount > 0 && (
                <Badge className="bg-red-500 text-white text-xs">{unreadCount}</Badge>
              )}
            </CardTitle>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" className="text-xs" onClick={markAllRead}>
                Mark all read
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">No alerts for this plot.</p>
          ) : (
            <ul className="space-y-2">
              {alerts.slice(0, 8).map((a) => (
                <li key={a.id} className={`flex items-start gap-3 p-3 rounded-lg border text-sm ${a.isRead ? 'bg-gray-50 opacity-70' : 'bg-white'}`}>
                  <AlertBadge severity={a.severity} />
                  <span className="flex-1">{a.message}</span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(a.createdAt).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
