import MainLayout from '@/components/layout/MainLayout';
import { useAuditLogs } from '@/hooks/useInvestorDashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileText, Loader2, Plus, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

const AuditLogs = () => {
  const { data: logs, isLoading } = useAuditLogs(undefined, 100);

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'CREATE':
        return <Badge className="bg-success/10 text-success"><Plus className="h-3 w-3 mr-1" />Create</Badge>;
      case 'UPDATE':
        return <Badge className="bg-warning/10 text-warning"><Pencil className="h-3 w-3 mr-1" />Update</Badge>;
      case 'DELETE':
        return <Badge className="bg-destructive/10 text-destructive"><Trash2 className="h-3 w-3 mr-1" />Delete</Badge>;
      default:
        return <Badge variant="secondary">{action}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <MainLayout allowedRoles={['admin']}>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout allowedRoles={['admin']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6" />
            Audit Logs
          </h1>
          <p className="text-muted-foreground">Track all changes to closures and important records</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs?.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {format(new Date(log.created_at), 'MMM dd, HH:mm:ss')}
                    </TableCell>
                    <TableCell className="font-medium">
                      {(log.profiles as any)?.full_name || 'System'}
                    </TableCell>
                    <TableCell>
                      {getActionBadge(log.action)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {log.entity_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <div className="text-xs text-muted-foreground truncate">
                        {log.action === 'UPDATE' && log.new_values ? (
                          <>
                            {Object.keys(log.new_values as object).slice(0, 3).join(', ')}
                            {Object.keys(log.new_values as object).length > 3 && '...'}
                          </>
                        ) : (
                          `ID: ${log.entity_id.slice(0, 8)}...`
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {(!logs || logs.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      No audit logs found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default AuditLogs;
