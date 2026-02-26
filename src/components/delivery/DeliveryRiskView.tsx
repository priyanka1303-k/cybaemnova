import React from 'react';
import { useDeliveryRisk } from '@/hooks/useDeliveryRisk';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { Shield, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DeliveryFilters } from '@/hooks/useDeliveryFilters';

interface Props {
  filters: DeliveryFilters;
}

const DeliveryRiskView: React.FC<Props> = ({ filters }) => {
  const navigate = useNavigate();
  const { risks } = useDeliveryRisk(filters.projectId || undefined);

  const warningProjects = risks.filter(r => r.risk_level === 'yellow');
  const atRiskProjects = risks.filter(r => r.risk_level === 'red');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Healthy', value: risks.filter(r => r.risk_level === 'green').length, className: 'text-success' },
          { label: 'Attention', value: warningProjects.length, className: 'text-warning' },
          { label: 'At Risk', value: atRiskProjects.length, className: 'text-destructive' },
        ].map(s => (
          <div key={s.label} className="bg-card border rounded-lg p-3">
            <p className={cn('text-lg font-bold tabular-nums', s.className)}>{s.value}</p>
            <p className="text-[10px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {risks.length > 0 ? (
        <div className="bg-card border rounded-lg">
          <div className="px-4 py-3 border-b border-border/50">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><Shield className="h-3.5 w-3.5" />Project Risk</h3>
          </div>
          <div className="p-2 space-y-1">
            {risks.map(risk => (
              <div
                key={risk.project_id}
                className="flex items-center justify-between px-3 py-2.5 rounded-md hover:bg-muted/40 cursor-pointer transition-colors"
                onClick={() => navigate(`/projects/${risk.project_id}`)}
              >
                <div>
                  <p className="text-sm font-medium">{risk.project_name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {risk.overdue_percent}% overdue • Margin: {risk.profit_margin_percent}%
                  </p>
                </div>
                <span className={cn(
                  'text-[10px] font-medium flex items-center gap-1 px-2 py-0.5 rounded-full',
                  risk.risk_level === 'red' ? 'bg-destructive/10 text-destructive' :
                  risk.risk_level === 'yellow' ? 'bg-warning/10 text-warning' :
                  'bg-success/10 text-success'
                )}>
                  {risk.risk_level === 'red' && <AlertTriangle className="h-3 w-3" />}
                  {risk.risk_level === 'red' ? 'At Risk' : risk.risk_level === 'yellow' ? 'Warning' : 'Healthy'}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState icon={Shield} title="No risk data" description="Risk data becomes available after projects have sprints and time entries." />
      )}
    </div>
  );
};

export default DeliveryRiskView;
