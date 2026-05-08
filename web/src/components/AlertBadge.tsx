import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const styles = {
  CRITICAL: 'bg-red-100 text-red-700 border-red-300',
  WARNING:  'bg-amber-100 text-amber-700 border-amber-300',
  INFO:     'bg-blue-100 text-blue-700 border-blue-300',
};

export function AlertBadge({ severity }: { severity: 'CRITICAL' | 'WARNING' | 'INFO' }) {
  return (
    <Badge variant="outline" className={cn('text-xs font-semibold', styles[severity])}>
      {severity}
    </Badge>
  );
}
