import React from 'react';
import { useUtilization } from '@/hooks/useUtilization';
import { Progress } from '@/components/ui/progress';
import { AlertTriangle, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UtilizationReportProps {
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
}

const UtilizationReport: React.FC<UtilizationReportProps> = ({ userId, dateFrom, dateTo }) => {
  const { weeklyData, isLoading } = useUtilization({ userId, dateFrom, dateTo });

  if (isLoading) return <p className="text-sm text-muted-foreground text-center py-6">Loading utilization data...</p>;
  if (weeklyData.length === 0) return <p className="text-sm text-muted-foreground text-center py-6">No utilization data available.</p>;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground">Weekly Utilization</h3>
      {weeklyData.map((w, i) => (
        <div key={i} className="bg-card border rounded-lg p-4">
          <div className="flex items-center justify-between mb-2.5">
            <div>
              <p className="text-sm font-medium text-foreground">{w.full_name}</p>
              <p className="text-[11px] text-muted-foreground">Week of {w.week_start}</p>
            </div>
            <div className="flex items-center gap-2">
              {w.is_over_utilized && (
                <span className="text-[10px] font-medium text-destructive flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />Over
                </span>
              )}
              {w.is_under_utilized && (
                <span className="text-[10px] font-medium text-muted-foreground flex items-center gap-1">
                  <TrendingDown className="h-3 w-3" />Under
                </span>
              )}
              <span className={cn(
                'text-base font-bold tabular-nums',
                w.utilization_percent > 100 ? 'text-destructive' :
                w.utilization_percent >= 50 ? 'text-success' : 'text-warning'
              )}>{w.utilization_percent}%</span>
            </div>
          </div>
          <Progress value={Math.min(w.utilization_percent, 100)} className="h-1.5" />
          <div className="flex justify-between mt-2 text-[10px] text-muted-foreground">
            <span>Billable: {Math.round(w.billable_minutes / 60 * 10) / 10}h</span>
            <span>Total: {Math.round(w.total_minutes / 60 * 10) / 10}h</span>
            <span>Capacity: {Math.round(w.capacity_minutes / 60)}h</span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default UtilizationReport;
