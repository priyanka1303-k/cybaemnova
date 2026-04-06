import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollText, Activity, Filter, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuditLogs, AuditLogFilters } from '@/hooks/useAuditLog';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const AuditLogsSection: React.FC = () => {
  const [filters, setFilters] = useState<AuditLogFilters>({ limit: 100 });
  const { data: logs, isLoading } = useAuditLogs(filters);

  const severityColor = (s: string) => {
    if (s === 'critical') return 'destructive';
    if (s === 'warning') return 'secondary';
    return 'outline';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Audit & Logs</h2>
        <p className="text-sm text-muted-foreground">Activity logs, user actions & system events</p>
      </div>

      {/* Filters */}
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Input
              placeholder="Entity type..."
              className="w-40 h-8 text-xs"
              value={filters.entityType || ''}
              onChange={(e) => setFilters(p => ({ ...p, entityType: e.target.value || undefined }))}
            />
            <Input
              placeholder="Action..."
              className="w-40 h-8 text-xs"
              value={filters.action || ''}
              onChange={(e) => setFilters(p => ({ ...p, action: e.target.value || undefined }))}
            />
            <Select
              value={filters.severity || 'all'}
              onValueChange={(v) => setFilters(p => ({ ...p, severity: v === 'all' ? undefined : v }))}
            >
              <SelectTrigger className="w-32 h-8 text-xs"><SelectValue placeholder="Severity" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
              <Download className="h-3 w-3" /> Export
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card className="rounded-xl shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : !logs?.length ? (
            <div className="py-16 text-center">
              <ScrollText className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-40" />
              <p className="text-sm text-muted-foreground">No audit logs found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs">Action</TableHead>
                  <TableHead className="text-xs">Module</TableHead>
                  <TableHead className="text-xs">Severity</TableHead>
                  <TableHead className="text-xs">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs font-medium">
                      {log.profiles?.full_name || log.user_id?.slice(0, 8)}
                    </TableCell>
                    <TableCell className="text-xs">{log.action}</TableCell>
                    <TableCell className="text-xs">{log.entity_type}</TableCell>
                    <TableCell>
                      <Badge variant={severityColor(log.severity)} className="text-[10px]">
                        {log.severity}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {format(new Date(log.created_at), 'dd MMM yyyy, HH:mm')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AuditLogsSection;
