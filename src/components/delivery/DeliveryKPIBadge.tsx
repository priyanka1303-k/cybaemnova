import React from 'react';
import { useDeliveryRisk } from '@/hooks/useDeliveryRisk';
import { Shield, AlertTriangle, CheckCircle2, XCircle, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DeliveryKPIBadgeProps {
  projectId: string;
}

const getRiskConfig = (risk: string) => {
  switch (risk) {
    case 'green': return { color: 'text-success', bg: 'bg-success/5 border-success/20', icon: CheckCircle2, label: 'Healthy' };
    case 'yellow': return { color: 'text-warning', bg: 'bg-warning/5 border-warning/20', icon: AlertTriangle, label: 'Needs Attention' };
    case 'red': return { color: 'text-destructive', bg: 'bg-destructive/5 border-destructive/20', icon: XCircle, label: 'At Risk' };
    default: return { color: 'text-muted-foreground', bg: 'bg-muted border-border', icon: Shield, label: 'Unknown' };
  }
};

const DeliveryKPIBadge: React.FC<DeliveryKPIBadgeProps> = ({ projectId }) => {
  const { single, isLoading } = useDeliveryRisk(projectId);

  if (isLoading || !single) return null;

  const risk = getRiskConfig(single.risk_level);
  const RiskIcon = risk.icon;

  const metrics = [
    {
      label: 'Overdue',
      value: `${single.overdue_percent}%`,
      danger: single.overdue_percent > 30,
      icon: single.overdue_percent > 15 ? TrendingUp : TrendingDown,
    },
    {
      label: 'Margin',
      value: `${single.profit_margin_percent}%`,
      danger: single.profit_margin_percent < 10,
      icon: single.profit_margin_percent >= 20 ? TrendingUp : TrendingDown,
    },
    {
      label: 'Billable',
      value: single.total_minutes > 0 ? `${Math.round((single.billable_minutes / single.total_minutes) * 100)}%` : 'N/A',
      danger: false,
      icon: TrendingUp,
    },
    {
      label: 'Hours',
      value: `${Math.round(single.total_minutes / 60)}h`,
      danger: false,
      icon: TrendingUp,
    },
  ];

  return (
    <div className={cn('border rounded-lg', risk.bg)}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Delivery Health</h3>
        </div>
        <span className={cn('text-[11px] font-medium flex items-center gap-1', risk.color)}>
          <RiskIcon className="h-3.5 w-3.5" />
          {risk.label}
        </span>
      </div>

      <div className="p-4">
        {/* KPI Grid */}
        <div className="grid grid-cols-4 gap-4">
          {metrics.map(m => (
            <div key={m.label} className="text-center">
              <p className={cn('text-lg font-bold tabular-nums', m.danger ? 'text-destructive' : 'text-foreground')}>
                {m.value}
              </p>
              <p className="text-[10px] text-muted-foreground">{m.label}</p>
            </div>
          ))}
        </div>

        {/* Risk factors */}
        {single.risk_level !== 'green' && (
          <div className="mt-3 pt-3 border-t border-border/50 space-y-1 text-[11px]">
            {single.overdue_percent > 30 && <p className="text-destructive">• {single.overdue_percent}% tasks overdue (threshold: 30%)</p>}
            {single.overdue_percent > 15 && single.overdue_percent <= 30 && <p className="text-warning">• {single.overdue_percent}% tasks overdue (watch threshold: 15%)</p>}
            {single.profit_margin_percent < 10 && single.total_revenue > 0 && <p className="text-destructive">• Profit margin at {single.profit_margin_percent}% (threshold: 10%)</p>}
          </div>
        )}
      </div>
    </div>
  );
};

export default DeliveryKPIBadge;
