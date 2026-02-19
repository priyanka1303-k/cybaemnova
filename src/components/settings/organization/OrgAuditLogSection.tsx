import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ClipboardList, ArrowRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ChangeLog {
  id: string;
  changed_by: string;
  field_changed: string;
  old_value: string | null;
  new_value: string | null;
  changed_at: string;
}

interface Props {
  logs: ChangeLog[];
}

const formatFieldName = (field: string) =>
  field.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

const truncate = (s: string | null, n = 40) =>
  s ? (s.length > n ? s.slice(0, n) + '...' : s) : '—';

export const OrgAuditLogSection: React.FC<Props> = ({ logs }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-primary" />
          Change Audit Log
        </CardTitle>
        <CardDescription>All organization profile and settings changes (last 50)</CardDescription>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <ClipboardList className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No changes logged yet</p>
          </div>
        ) : (
          <ScrollArea className="h-96">
            <div className="space-y-2 pr-2">
              {logs.map(log => (
                <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors">
                  <div className="mt-0.5">
                    <Badge variant="outline" className="text-xs font-mono whitespace-nowrap">
                      {formatFieldName(log.field_changed)}
                    </Badge>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-sm flex-wrap">
                      <span className="text-muted-foreground line-through">{truncate(log.old_value)}</span>
                      <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                      <span className="font-medium text-foreground">{truncate(log.new_value)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDistanceToNow(new Date(log.changed_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};
