import React from 'react';
import { useSprints } from '@/hooks/useSprints';
import { useSprintVelocity } from '@/hooks/useSprintVelocity';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/common/EmptyState';
import { Zap, Layers } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import VelocityChart from '@/components/delivery/VelocityChart';
import type { DeliveryFilters } from '@/hooks/useDeliveryFilters';

interface Props {
  filters: DeliveryFilters;
}

const DeliverySprintView: React.FC<Props> = ({ filters }) => {
  const navigate = useNavigate();
  const { sprints } = useSprints(filters.projectId || undefined);
  const { avgVelocity } = useSprintVelocity();

  const filteredSprints = sprints.filter(s => {
    if (filters.sprintId && s.id !== filters.sprintId) return false;
    return true;
  });

  const activeSprints = filteredSprints.filter(s => s.sprint_status === 'active');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Active Sprints', value: activeSprints.length, className: 'text-primary' },
          { label: 'Planned', value: filteredSprints.filter(s => s.sprint_status === 'planned').length },
          { label: 'Completed', value: filteredSprints.filter(s => s.sprint_status === 'completed').length, className: 'text-success' },
          { label: 'Avg Velocity', value: avgVelocity },
        ].map(s => (
          <div key={s.label} className="bg-card border rounded-lg p-3">
            <p className={cn('text-lg font-bold tabular-nums', s.className)}>{s.value}</p>
            <p className="text-[10px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {activeSprints.length > 0 ? (
        <div className="bg-card border rounded-lg">
          <div className="px-4 py-3 border-b border-border/50">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-primary" />Active Sprints</h3>
          </div>
          <div className="p-2 space-y-1">
            {activeSprints.map(sprint => (
              <div
                key={sprint.id}
                className="flex items-center justify-between px-3 py-2.5 rounded-md hover:bg-muted/40 cursor-pointer transition-colors"
                onClick={() => navigate(`/projects/${sprint.project_id}`)}
              >
                <div>
                  <p className="text-sm font-medium">{sprint.sprint_name}</p>
                  <p className="text-[11px] text-muted-foreground">{sprint.project?.project_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    {format(new Date(sprint.start_date), 'MMM d')} – {format(new Date(sprint.end_date), 'MMM d')}
                  </span>
                  <Badge variant="default" className="text-[10px]">Active</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState icon={Layers} title="No active sprints" description="Create sprints from individual project pages." />
      )}

      <VelocityChart />
    </div>
  );
};

export default DeliverySprintView;
