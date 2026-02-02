import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, AlertCircle, Info, Circle } from 'lucide-react';
import { ItilSeverity, SEVERITY_LABELS } from '@/hooks/useItilGovernance';

interface SeveritySelectorProps {
  value: ItilSeverity;
  onChange: (value: ItilSeverity) => void;
  disabled?: boolean;
}

const severityIcons: Record<ItilSeverity, React.ReactNode> = {
  sev_1: <AlertTriangle className="h-4 w-4 text-destructive" />,
  sev_2: <AlertCircle className="h-4 w-4 text-orange-500" />,
  sev_3: <Info className="h-4 w-4 text-yellow-500" />,
  sev_4: <Circle className="h-4 w-4 text-muted-foreground" />,
};

export const SeveritySelector = ({ value, onChange, disabled }: SeveritySelectorProps) => {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as ItilSeverity)} disabled={disabled}>
      <SelectTrigger className="w-full">
        <SelectValue>
          <div className="flex items-center gap-2">
            {severityIcons[value]}
            <span>{SEVERITY_LABELS[value].label}</span>
          </div>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(SEVERITY_LABELS) as ItilSeverity[]).map((severity) => (
          <SelectItem key={severity} value={severity}>
            <div className="flex items-center gap-2">
              {severityIcons[severity]}
              <div>
                <div className="font-medium">{SEVERITY_LABELS[severity].label}</div>
                <div className="text-xs text-muted-foreground">{SEVERITY_LABELS[severity].description}</div>
              </div>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export const SeverityBadge = ({ severity }: { severity: ItilSeverity }) => {
  const variants: Record<ItilSeverity, 'destructive' | 'default' | 'secondary' | 'outline'> = {
    sev_1: 'destructive',
    sev_2: 'destructive',
    sev_3: 'default',
    sev_4: 'secondary',
  };

  return (
    <Badge variant={variants[severity]} className="gap-1">
      {severityIcons[severity]}
      {SEVERITY_LABELS[severity].label.split(' - ')[0]}
    </Badge>
  );
};
