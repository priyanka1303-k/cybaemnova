import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, DollarSign, TrendingUp, Play } from 'lucide-react';
import { format } from 'date-fns';

interface TaskTimeLogsProps {
  timeEntries: any[];
  timeStats: {
    totalHours: number;
    billableHours: number;
    estimatedHours: number;
    efficiency: number;
  };
  onStartTimer?: () => void;
  hasActiveTimer?: boolean;
}

const TaskTimeLogs = ({ timeEntries, timeStats, onStartTimer, hasActiveTimer }: TaskTimeLogsProps) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Time Logs</h3>
        {onStartTimer && (
          <Button size="sm" variant="outline" onClick={onStartTimer} disabled={hasActiveTimer}>
            <Play className="h-3 w-3 mr-1" /> Start Timer
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-lg font-bold">{timeStats.totalHours}h</p>
                <p className="text-xs text-muted-foreground">Total Logged</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-lg font-bold">{timeStats.billableHours}h</p>
                <p className="text-xs text-muted-foreground">Billable</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-lg font-bold">{timeStats.estimatedHours}h</p>
                <p className="text-xs text-muted-foreground">Estimated</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-orange-500" />
              <div>
                <p className="text-lg font-bold">{timeStats.efficiency}%</p>
                <p className="text-xs text-muted-foreground">Efficiency</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {timeEntries.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No time logged yet</p>
      ) : (
        <div className="space-y-2">
          {timeEntries.map((entry: any) => (
            <div key={entry.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-sm font-medium">{entry.user?.full_name || 'Unknown'}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                    {entry.end_time && ` – ${format(new Date(entry.end_time), 'h:mm a')}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {entry.is_running && <Badge variant="default" className="animate-pulse">Running</Badge>}
                {entry.duration_minutes && (
                  <span className="text-sm font-medium">{Math.round(entry.duration_minutes / 60 * 10) / 10}h</span>
                )}
                <Badge variant={entry.is_billable ? 'default' : 'outline'}>
                  {entry.is_billable ? 'Billable' : 'Non-billable'}
                </Badge>
                {entry.approval_status && (
                  <Badge variant={
                    entry.approval_status === 'approved' ? 'default' :
                    entry.approval_status === 'rejected' ? 'destructive' : 'secondary'
                  }>
                    {entry.approval_status}
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TaskTimeLogs;
