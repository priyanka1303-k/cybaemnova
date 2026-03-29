import { Badge } from '@/components/ui/badge';
import { EntityActivity, useEntityActivity } from '@/hooks/useEntityActivity';
import { formatDistanceToNow } from 'date-fns';
import { Clock, User, AlertTriangle, MessageSquare, CheckCircle2, Edit, Calendar, Plus, Trash2, Shield } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface EntityActivityTimelineProps {
  entityType: string;
  entityId: string;
  title?: string;
}

const ACTION_CONFIG: Record<string, { icon: React.ReactNode; color: string }> = {
  created: { icon: <Plus className="h-3.5 w-3.5" />, color: 'text-green-500' },
  updated: { icon: <Edit className="h-3.5 w-3.5" />, color: 'text-blue-500' },
  status_change: { icon: <CheckCircle2 className="h-3.5 w-3.5" />, color: 'text-emerald-500' },
  assigned: { icon: <User className="h-3.5 w-3.5" />, color: 'text-indigo-500' },
  commented: { icon: <MessageSquare className="h-3.5 w-3.5" />, color: 'text-purple-500' },
  deleted: { icon: <Trash2 className="h-3.5 w-3.5" />, color: 'text-red-500' },
  approved: { icon: <Shield className="h-3.5 w-3.5" />, color: 'text-amber-500' },
  deadline_change: { icon: <Calendar className="h-3.5 w-3.5" />, color: 'text-orange-500' },
  field_update: { icon: <Edit className="h-3.5 w-3.5" />, color: 'text-muted-foreground' },
};

const getConfig = (actionType: string) =>
  ACTION_CONFIG[actionType] || { icon: <AlertTriangle className="h-3.5 w-3.5" />, color: 'text-muted-foreground' };

const formatDescription = (activity: EntityActivity) => {
  const name = activity.performer?.full_name || 'Someone';
  const action = activity.action_type.replace(/_/g, ' ');

  if (activity.field_name && activity.new_value) {
    return (
      <>
        <strong>{name}</strong> changed {activity.field_name}
        {activity.old_value && <> from <Badge variant="outline" className="text-xs mx-1">{activity.old_value}</Badge></>}
        {' '}to <Badge variant="outline" className="text-xs mx-1">{activity.new_value}</Badge>
      </>
    );
  }

  return <><strong>{name}</strong> {action}</>;
};

const EntityActivityTimeline = ({ entityType, entityId, title = 'Activity Timeline' }: EntityActivityTimelineProps) => {
  const { activities, isLoading } = useEntityActivity(entityType, entityId);

  if (isLoading) {
    return <div className="text-center text-muted-foreground py-4">Loading activity...</div>;
  }

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-foreground">{title}</h3>
      {activities.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No activity recorded yet</p>
      ) : (
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
          <div className="space-y-3">
            {activities.map((activity) => {
              const config = getConfig(activity.action_type);
              return (
                <div key={activity.id} className="flex items-start gap-3 relative">
                  <div className={`h-8 w-8 rounded-full bg-background border flex items-center justify-center z-10 shrink-0 ${config.color}`}>
                    {config.icon}
                  </div>
                  <div className="flex-1 pt-1">
                    <p className="text-sm text-foreground">{formatDescription(activity)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default EntityActivityTimeline;
