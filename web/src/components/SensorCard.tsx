import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SensorCardProps {
  label: string;
  value: number | null;
  unit: string;
  icon: LucideIcon;
  min?: number;
  max?: number;
  color?: string;
}

export function SensorCard({ label, value, unit, icon: Icon, min, max, color = 'green' }: SensorCardProps) {
  const inRange = value != null && min != null && max != null && value >= min && value <= max;
  const outRange = value != null && min != null && max != null && !inRange;

  return (
    <Card className={cn('border', outRange && 'border-red-300 bg-red-50')}>
      <CardContent className="p-4 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide truncate">{label}</p>
          <p className="text-2xl font-bold mt-1 leading-tight">
            {value != null ? value.toFixed(1) : '—'}
            <span className="text-sm font-normal text-muted-foreground ml-1">{unit}</span>
          </p>
          {min != null && max != null && (
            <p className="text-xs text-muted-foreground mt-1 truncate">
              {min}–{max} {unit}
            </p>
          )}
        </div>
        <div className={cn(
          'p-2 rounded-xl shrink-0',
          outRange ? 'bg-red-100' : `bg-${color}-100`
        )}>
          <Icon className={cn('h-4 w-4', outRange ? 'text-red-500' : `text-${color}-600`)} />
        </div>
      </CardContent>
    </Card>
  );
}
