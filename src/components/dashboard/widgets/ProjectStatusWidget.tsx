import React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FolderKanban } from 'lucide-react';
import { useProjects } from '@/hooks/useProjects';
import { cn } from '@/lib/utils';

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-success',
  on_hold: 'bg-warning',
  completed: 'bg-primary',
  cancelled: 'bg-destructive',
};

const ProjectStatusWidget: React.FC = () => {
  const { projects } = useProjects();

  const statusCounts = projects.reduce((acc, p) => {
    const status = p.status || 'active';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statuses = Object.entries(statusCounts).map(([status, count]) => ({
    label: status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    count,
    key: status,
  }));

  const total = projects.length;

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <FolderKanban className="h-3.5 w-3.5" />
          Project Status Overview
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {total === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <FolderKanban className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No projects yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {statuses.map(s => (
              <div key={s.key} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn('w-2 h-2 rounded-full', STATUS_COLORS[s.key] || 'bg-muted-foreground')} />
                  <span className="text-xs">{s.label}</span>
                </div>
                <span className="text-xs font-bold">{s.count}</span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-1 border-t border-border/50">
              <span className="text-xs font-medium">Total</span>
              <span className="text-xs font-bold">{total}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProjectStatusWidget;
