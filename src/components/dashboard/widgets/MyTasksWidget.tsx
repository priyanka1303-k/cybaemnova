import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ListTodo } from 'lucide-react';

const MyTasksWidget: React.FC = () => {
  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <ListTodo className="h-4 w-4" />
          My Tasks
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-sm">
          Navigate to <span className="font-medium text-foreground">Tasks</span> to view your assignments.
        </p>
      </CardContent>
    </Card>
  );
};

export default MyTasksWidget;
