import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { History, ArrowRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';

const ACTION_LABELS: Record<string, string> = {
  create: 'Created',
  update: 'Updated',
  delete: 'Deleted',
  insert: 'Added',
  status_change: 'Changed status',
};

const ENTITY_LABELS: Record<string, string> = {
  lead: 'Lead',
  closure: 'Deal',
  task: 'Task',
  project: 'Project',
  client: 'Client',
  invoice: 'Invoice',
  quotation: 'Quotation',
};

const RecentActivityWidget: React.FC = () => {
  const { user } = useAuth();

  const { data: activities, isLoading } = useQuery({
    queryKey: ['recent_activity', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('activity_logs')
        .select('id, action_type, entity_type, entity_id, created_at, performed_by')
        .order('created_at', { ascending: false })
        .limit(10);
      return data || [];
    },
    staleTime: 30_000,
    enabled: !!user?.id,
  });

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <History className="h-3.5 w-3.5" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-8 rounded" />)}
          </div>
        ) : !activities || activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <History className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No recent activity</p>
            <p className="text-[10px] text-muted-foreground/70">Activity will appear here as you work</p>
          </div>
        ) : (
          <div className="space-y-1">
            {activities.map(a => (
              <div key={a.id} className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted/30 transition-colors">
                <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs truncate">
                    <span className="font-medium">{ACTION_LABELS[a.action_type] || a.action_type}</span>
                    {' '}
                    <span className="text-muted-foreground">{ENTITY_LABELS[a.entity_type] || a.entity_type}</span>
                  </p>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RecentActivityWidget;
