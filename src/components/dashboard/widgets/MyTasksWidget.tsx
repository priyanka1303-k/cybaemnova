import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ListTodo } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';

const MyTasksWidget: React.FC = () => {
  const navigate = useNavigate();

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <ListTodo className="h-3.5 w-3.5" />
            My Tasks
          </span>
          <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => navigate('/tasks')}>
            <ExternalLink className="h-3 w-3" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        <p className="text-xs text-muted-foreground">No pending tasks.</p>
      </CardContent>
    </Card>
  );
};

export default MyTasksWidget;
