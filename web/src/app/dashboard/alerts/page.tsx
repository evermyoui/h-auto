'use client';

import { useState } from 'react';
import { usePlots } from '@/hooks/usePlots';
import { useAlerts } from '@/hooks/useAlerts';
import { AlertBadge } from '@/components/AlertBadge';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell } from 'lucide-react';

export default function AlertsPage() {
  const { plots, loading: plotsLoading } = usePlots();
  const [plotId, setPlotId] = useState<string | null>(null);

  const selectedId = plotId ?? plots[0]?.id ?? null;
  const { alerts, unreadCount, loading, markAllRead } = useAlerts(selectedId);

  if (!plotId && plots.length > 0 && !plotsLoading) setPlotId(plots[0].id);

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-3xl w-full space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="h-6 w-6" />
            Alerts
            {unreadCount > 0 && (
              <Badge className="bg-red-500 text-white">{unreadCount} unread</Badge>
            )}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Threshold violations from your sensors</p>
        </div>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllRead}>Mark all read</Button>
          )}
          <Select value={selectedId ?? ''} onValueChange={setPlotId}>
            <SelectTrigger className="w-40 sm:w-48">
              <SelectValue placeholder="Select plot">{plots.find(p => p.id === selectedId)?.name ?? 'Select plot'}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {plots.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : alerts.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Bell className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>No alerts for this plot.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {alerts.map((a) => (
            <li
              key={a.id}
              className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${
                a.isRead ? 'bg-gray-50 opacity-75' : 'bg-white shadow-sm'
              }`}
            >
              <AlertBadge severity={a.severity} />
              <div className="flex-1 min-w-0">
                <p className={a.isRead ? 'text-muted-foreground' : 'font-medium'}>{a.message}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {new Date(a.createdAt).toLocaleString()}
                </p>
              </div>
              {!a.isRead && (
                <span className="flex-shrink-0 h-2 w-2 mt-1.5 rounded-full bg-red-500" />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
