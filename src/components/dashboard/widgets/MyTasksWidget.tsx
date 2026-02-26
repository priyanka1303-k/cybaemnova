import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ListTodo } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useTasks } from '@/hooks/useTasks';
import { useAuth } from '@/contexts/AuthContext';

const MyTasksWidget: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { tasks } = useTasks({ status: ['open', 'in_progress'] });
  const myTasks = tasks.filter(t => t.owner_id === user?.id).slice(0, 5);

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <ListTodo className="h-3.5 w-3.5" />
            My Tasks ({myTasks.length})
          </span>
          <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => navigate('/tasks')}>
            <ExternalLink className="h-3 w-3" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {myTasks.length === 0 ? (
          <p className="text-xs text-muted-foreground">No pending tasks.</p>
        ) : (
          <div className="space-y-1.5">
            {myTasks.map(task => (
              <div key={task.id} className="flex items-center justify-between cursor-pointer hover:bg-muted/50 rounded p-1.5 -mx-1.5"
                onClick={() => navigate(`/tasks/${task.id}`)}>
                <p className="text-xs truncate flex-1">{task.title}</p>
                <Badge variant={task.status === 'in_progress' ? 'default' : 'secondary'} className="text-[10px] ml-2 shrink-0">
                  {task.status.replace('_', ' ')}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MyTasksWidget;
