import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, AlertTriangle, CheckCircle2, Bell } from 'lucide-react';
import { useEmailFollowUps } from '@/hooks/useEmailFollowUps';
import { formatDistanceToNow } from 'date-fns';

const FollowUpAlerts: React.FC = () => {
  const { pendingTasks, overdueTasks, completeTask, snoozeTask, isLoading } = useEmailFollowUps();

  if (isLoading || pendingTasks.length === 0) return null;

  return (
    <Card className="border-warning/30 bg-warning/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Bell className="w-4 h-4 text-warning" />
          Email Follow-up Reminders
          {overdueTasks.length > 0 && (
            <Badge variant="destructive" className="text-[10px]">
              {overdueTasks.length} overdue
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {pendingTasks.slice(0, 5).map((task) => {
          const isOverdue = new Date(task.due_date) < new Date();
          const stageLabel = task.reminder_stage === 1 ? 'Reminder 1' : task.reminder_stage === 2 ? 'Reminder 2' : 'Final Reminder';

          return (
            <div
              key={task.id}
              className={`flex items-center justify-between p-2 rounded-md border ${
                isOverdue ? 'border-destructive/30 bg-destructive/5' : 'border-border'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {isOverdue ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">
                    Follow up with {task.entity_name || 'Contact'}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {stageLabel} · Due {formatDistanceToNow(new Date(task.due_date), { addSuffix: true })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 text-[10px] px-2"
                  onClick={() => snoozeTask.mutate({ taskId: task.id, hours: 24 })}
                >
                  Snooze
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-6 text-[10px] px-2"
                  onClick={() => completeTask.mutate(task.id)}
                >
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Done
                </Button>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default FollowUpAlerts;
