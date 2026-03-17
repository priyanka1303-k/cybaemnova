import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckSquare, Clock, User, ExternalLink, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const MarketingTasks: React.FC = () => {
  const { user } = useAuth();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['marketing_tasks'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('tasks')
        .select('*, creator:profiles!tasks_created_by_fkey(full_name), owner:profiles!tasks_owner_id_fkey(full_name)')
        .eq('module_type', 'marketing')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
  });

  const statusColor: Record<string, string> = {
    todo: 'bg-muted text-muted-foreground',
    in_progress: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
    done: 'bg-green-500/15 text-green-700 dark:text-green-400',
    blocked: 'bg-red-500/15 text-red-700 dark:text-red-400',
  };

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (tasks.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <CheckSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-medium text-foreground">No Marketing Tasks</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Create tasks from the Tasks module with module type "marketing" to see them here.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/my-tasks">Go to My Tasks</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map((task: any) => (
        <Card key={task.id} className="hover:bg-muted/30 transition-colors">
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-medium text-sm text-foreground truncate">{task.title}</h3>
                  <Badge className={`text-xs ${statusColor[task.status] || 'bg-muted'}`}>{task.status}</Badge>
                  {task.priority && <Badge variant="outline" className="text-xs">{task.priority}</Badge>}
                </div>
                {task.description && (
                  <p className="text-xs text-muted-foreground line-clamp-1">{task.description}</p>
                )}
                <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                  {task.owner?.full_name && (
                    <span className="flex items-center gap-1"><User className="w-3 h-3" />{task.owner.full_name}</span>
                  )}
                  {task.due_date && (
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{format(new Date(task.due_date), 'dd MMM')}</span>
                  )}
                </div>
              </div>
              <Button asChild variant="ghost" size="icon">
                <Link to={`/tasks/${task.id}`}><ExternalLink className="w-4 h-4" /></Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default MarketingTasks;
