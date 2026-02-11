import { Badge } from '@/components/ui/badge';
import { TaskActivity } from '@/hooks/useTaskDetail';
import { formatDistanceToNow } from 'date-fns';
import { Clock, User, AlertTriangle, MessageSquare, CheckCircle2, Edit, Calendar } from 'lucide-react';

interface TaskActivityTimelineProps {
  activities: TaskActivity[];
  isLoading?: boolean;
}

const getActivityIcon = (type: string) => {
  switch (type) {
    case 'status_change': return <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />;
    case 'assignee_change': return <User className="h-3.5 w-3.5 text-blue-500" />;
    case 'time_logged': return <Clock className="h-3.5 w-3.5 text-orange-500" />;
    case 'comment_added': return <MessageSquare className="h-3.5 w-3.5 text-purple-500" />;
    case 'deadline_change': return <Calendar className="h-3.5 w-3.5 text-red-500" />;
    case 'field_update': return <Edit className="h-3.5 w-3.5 text-muted-foreground" />;
    default: return <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" />;
  }
};

const getActivityDescription = (activity: TaskActivity) => {
  const userName = activity.user?.full_name || 'Someone';
  switch (activity.action_type) {
    case 'status_change':
      return <><strong>{userName}</strong> changed status from <Badge variant="outline" className="text-xs mx-1">{activity.old_value}</Badge> to <Badge variant="outline" className="text-xs mx-1">{activity.new_value}</Badge></>;
    case 'assignee_change':
      return <><strong>{userName}</strong> changed assignee{activity.new_value ? ` to ${activity.new_value}` : ''}</>;
    case 'time_logged':
      return <><strong>{userName}</strong> logged {activity.new_value || 'time'}</>;
    case 'comment_added':
      return <><strong>{userName}</strong> added a comment</>;
    case 'deadline_change':
      return <><strong>{userName}</strong> changed deadline{activity.new_value ? ` to ${activity.new_value}` : ''}</>;
    case 'field_update':
      return <><strong>{userName}</strong> updated {activity.field_name}{activity.new_value ? ` to "${activity.new_value}"` : ''}</>;
    default:
      return <><strong>{userName}</strong> {activity.action_type.replace(/_/g, ' ')}</>;
  }
};

const TaskActivityTimeline = ({ activities, isLoading }: TaskActivityTimelineProps) => {
  if (isLoading) {
    return <div className="text-center text-muted-foreground py-4">Loading activity...</div>;
  }

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Activity Timeline</h3>

      {activities.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No activity recorded yet</p>
      ) : (
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
          <div className="space-y-3">
            {activities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3 relative">
                <div className="h-8 w-8 rounded-full bg-background border flex items-center justify-center z-10 shrink-0">
                  {getActivityIcon(activity.action_type)}
                </div>
                <div className="flex-1 pt-1">
                  <p className="text-sm">{getActivityDescription(activity)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskActivityTimeline;
