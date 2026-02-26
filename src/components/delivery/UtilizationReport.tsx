import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useUtilization } from '@/hooks/useUtilization';
import { useAuth } from '@/contexts/AuthContext';
import { TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface UtilizationReportProps {
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
}

const UtilizationReport: React.FC<UtilizationReportProps> = ({ userId, dateFrom, dateTo }) => {
  const { weeklyData, isLoading } = useUtilization({ userId, dateFrom, dateTo });

  if (isLoading) return <p className="text-sm text-muted-foreground text-center py-4">Loading...</p>;
  if (weeklyData.length === 0) return <p className="text-sm text-muted-foreground text-center py-4">No utilization data available.</p>;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold">Weekly Utilization</h3>
      {weeklyData.map((w, i) => (
        <Card key={i}>
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-sm font-medium">{w.full_name}</p>
                <p className="text-xs text-muted-foreground">Week of {w.week_start}</p>
              </div>
              <div className="flex items-center gap-2">
                {w.is_over_utilized && (
                  <Badge variant="destructive" className="text-[10px] gap-1">
                    <AlertTriangle className="h-3 w-3" />Over-utilized
                  </Badge>
                )}
                {w.is_under_utilized && (
                  <Badge variant="secondary" className="text-[10px] gap-1">
                    <TrendingDown className="h-3 w-3" />Under-utilized
                  </Badge>
                )}
                <span className={`text-lg font-bold ${
                  w.utilization_percent > 100 ? 'text-destructive' :
                  w.utilization_percent >= 50 ? 'text-green-600' : 'text-yellow-600'
                }`}>{w.utilization_percent}%</span>
              </div>
            </div>
            <Progress value={Math.min(w.utilization_percent, 100)} className="h-2" />
            <div className="flex justify-between mt-1.5 text-[10px] text-muted-foreground">
              <span>Billable: {Math.round(w.billable_minutes / 60 * 10) / 10}h</span>
              <span>Total: {Math.round(w.total_minutes / 60 * 10) / 10}h</span>
              <span>Capacity: {Math.round(w.capacity_minutes / 60)}h</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default UtilizationReport;
