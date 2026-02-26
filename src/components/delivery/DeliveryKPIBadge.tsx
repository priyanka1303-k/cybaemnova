import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useDeliveryRisk } from '@/hooks/useDeliveryRisk';
import { Shield, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

interface DeliveryKPIBadgeProps {
  projectId: string;
}

const getRiskConfig = (risk: string) => {
  switch (risk) {
    case 'green': return { color: 'text-green-600', bg: 'bg-green-500/10 border-green-500/30', icon: CheckCircle2, label: 'Healthy' };
    case 'yellow': return { color: 'text-yellow-600', bg: 'bg-yellow-500/10 border-yellow-500/30', icon: AlertTriangle, label: 'Needs Attention' };
    case 'red': return { color: 'text-destructive', bg: 'bg-destructive/10 border-destructive/30', icon: XCircle, label: 'At Risk' };
    default: return { color: 'text-muted-foreground', bg: 'bg-muted', icon: Shield, label: 'Unknown' };
  }
};

const DeliveryKPIBadge: React.FC<DeliveryKPIBadgeProps> = ({ projectId }) => {
  const { single, isLoading } = useDeliveryRisk(projectId);

  if (isLoading || !single) return null;

  const risk = getRiskConfig(single.risk_level);
  const RiskIcon = risk.icon;

  const metrics = [
    { label: 'Overdue Tasks', value: `${single.overdue_percent}%`, danger: single.overdue_percent > 30 },
    { label: 'Profit Margin', value: `${single.profit_margin_percent}%`, danger: single.profit_margin_percent < 10 },
    { label: 'Billable Ratio', value: single.total_minutes > 0 ? `${Math.round((single.billable_minutes / single.total_minutes) * 100)}%` : 'N/A', danger: false },
    { label: 'Total Hours', value: `${Math.round(single.total_minutes / 60)}h`, danger: false },
  ];

  return (
    <Card className={`border ${risk.bg}`}>
      <CardHeader className="pb-2 pt-3 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Delivery Health
          </CardTitle>
          <Badge variant="outline" className={`text-[10px] gap-1 ${risk.color}`}>
            <RiskIcon className="h-3 w-3" />
            {risk.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="grid grid-cols-2 gap-3">
          {metrics.map(m => (
            <div key={m.label} className="text-center">
              <p className={`text-lg font-bold ${m.danger ? 'text-destructive' : ''}`}>{m.value}</p>
              <p className="text-[10px] text-muted-foreground">{m.label}</p>
            </div>
          ))}
        </div>

        {/* Risk factors */}
        {single.risk_level !== 'green' && (
          <div className="mt-3 p-2 rounded bg-muted/50 text-[11px] space-y-1">
            <p className="font-medium text-xs">Risk Factors:</p>
            {single.overdue_percent > 30 && <p className="text-destructive">• {single.overdue_percent}% tasks overdue (threshold: 30%)</p>}
            {single.overdue_percent > 15 && single.overdue_percent <= 30 && <p className="text-yellow-600">• {single.overdue_percent}% tasks overdue (threshold: 15%)</p>}
            {single.profit_margin_percent < 10 && single.total_revenue > 0 && <p className="text-destructive">• Profit margin at {single.profit_margin_percent}% (threshold: 10%)</p>}
            {single.profit_margin_percent < 20 && single.profit_margin_percent >= 10 && single.total_revenue > 0 && <p className="text-yellow-600">• Profit margin at {single.profit_margin_percent}% (threshold: 20%)</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DeliveryKPIBadge;
