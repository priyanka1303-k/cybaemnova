import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { FolderKanban } from 'lucide-react';
import { useProjects } from '@/hooks/useProjects';

const ActiveProjectsWidget: React.FC = () => {
  const { projects } = useProjects({ status: ['active'] });
  const allProjects = useProjects();

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Active Projects</p>
            <p className="text-xl font-bold mt-0.5">{projects.length}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{allProjects.projects.length} total</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-warning/10 flex items-center justify-center shrink-0">
            <FolderKanban className="h-4 w-4 text-warning" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ActiveProjectsWidget;
