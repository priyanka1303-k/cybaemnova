import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RotateCcw, Trash2, Clock, AlertTriangle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';

type RecoverableEntity = 'clients' | 'leads' | 'closures' | 'prospects' | 'ai_prospects' | 'tasks' | 'projects';

const ENTITY_OPTIONS: { value: RecoverableEntity; label: string }[] = [
  { value: 'clients', label: 'Clients' },
  { value: 'leads', label: 'Leads' },
  { value: 'closures', label: 'Deals' },
  { value: 'prospects', label: 'Prospects' },
  { value: 'ai_prospects', label: 'AI Prospects' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'projects', label: 'Projects' },
];

export default function DeletedRecordsRecovery() {
  const [entityType, setEntityType] = useState<RecoverableEntity>('clients');
  const { toast } = useToast();
  const { user, role } = useAuth();
  const queryClient = useQueryClient();

  const canRestore = role === 'admin';

  // Fetch deleted records
  const { data: deletedRecords = [], isLoading } = useQuery({
    queryKey: ['deleted-records', entityType],
    queryFn: async () => {
      const nameColumn = entityType === 'clients' ? 'business_name' :
        entityType === 'leads' ? 'business_name' :
        entityType === 'closures' ? 'business_name' :
        entityType === 'prospects' ? 'contact_person' :
        entityType === 'ai_prospects' ? 'company_name' :
        entityType === 'tasks' ? 'title' :
        entityType === 'projects' ? 'project_name' : 'id';

      const { data, error } = await supabase
        .from(entityType)
        .select(`id, ${nameColumn}, deleted_at, deleted_by`)
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return (data || []).map((r: any) => ({
        id: r.id,
        name: r[nameColumn] || r.id?.slice(0, 8),
        deleted_at: r.deleted_at,
        deleted_by: r.deleted_by,
      }));
    },
    enabled: canRestore,
  });

  // Fetch deletion audit logs
  const { data: auditLogs = [] } = useQuery({
    queryKey: ['deletion-audit-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('deletion_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
    enabled: canRestore,
  });

  const restoreMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from(entityType)
        .update({ deleted_at: null, deleted_by: null } as any)
        .in('id', ids);
      if (error) throw error;

      // Log restore
      if (user?.id) {
        await supabase.from('deletion_audit_logs').insert({
          user_id: user.id,
          entity_type: entityType,
          entity_id: ids[0],
          entity_name: `${ids.length} records`,
          deletion_type: 'soft',
          action: 'restore',
          record_count: ids.length,
          metadata: { ids } as any,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deleted-records'] });
      queryClient.invalidateQueries({ queryKey: [entityType] });
      queryClient.invalidateQueries({ queryKey: ['deletion-audit-logs'] });
      toast({ title: 'Records restored successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Restore failed', description: error.message, variant: 'destructive' });
    },
  });

  if (!canRestore) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          Only administrators can view and restore deleted records.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5" />
            Deleted Records Recovery
          </CardTitle>
          <CardDescription>
            Soft-deleted records can be restored within 30 days. After 30 days, they are permanently purged.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select value={entityType} onValueChange={(v) => setEntityType(v as RecoverableEntity)}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ENTITY_OPTIONS.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : deletedRecords.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Trash2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No deleted records found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Deleted</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deletedRecords.map((record: any) => {
                  const deletedDate = new Date(record.deleted_at);
                  const expiresDate = new Date(deletedDate.getTime() + 30 * 24 * 60 * 60 * 1000);
                  const isExpired = expiresDate < new Date();

                  return (
                    <TableRow key={record.id}>
                      <TableCell className="font-medium">{record.name}</TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(deletedDate)} ago
                        </span>
                      </TableCell>
                      <TableCell>
                        {isExpired ? (
                          <Badge variant="destructive">Expired</Badge>
                        ) : (
                          <Badge variant="outline" className="flex items-center gap-1 w-fit">
                            <Clock className="h-3 w-3" />
                            {formatDistanceToNow(expiresDate)}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => restoreMutation.mutate([record.id])}
                          disabled={isExpired || restoreMutation.isPending}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" />
                          Restore
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Deletion Audit Log */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Deletion Audit Log
          </CardTitle>
          <CardDescription>
            Complete log of all deletion and restoration actions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {auditLogs.length === 0 ? (
            <p className="text-center py-4 text-muted-foreground">No deletion actions recorded</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Records</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <Badge variant={log.action === 'restore' ? 'default' : 'destructive'}>
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize">{log.entity_type}</TableCell>
                    <TableCell>{log.record_count}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{log.deletion_type}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(log.created_at))} ago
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
}
