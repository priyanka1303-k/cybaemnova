import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Activity, AlertTriangle, Shield, FileText, Clock } from 'lucide-react';
import { format } from 'date-fns';

const ComplianceDashboard: React.FC = () => {
  const { data: permissionLogs = [] } = useQuery({
    queryKey: ['permission-change-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('permission_change_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;

      const userIds = new Set<string>();
      (data || []).forEach(l => { if (l.changed_by) userIds.add(l.changed_by); });
      const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', [...userIds]);
      const map = new Map((profiles || []).map(p => [p.id, p.full_name]));

      return (data || []).map(l => ({ ...l, changed_by_name: map.get(l.changed_by) || 'System' }));
    },
  });

  const { data: violations = [] } = useQuery({
    queryKey: ['access-violations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('access_violation_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;

      const userIds = new Set<string>();
      (data || []).forEach(l => userIds.add(l.user_id));
      const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', [...userIds]);
      const map = new Map((profiles || []).map(p => [p.id, p.full_name]));

      return (data || []).map(l => ({ ...l, user_name: map.get(l.user_id) || 'Unknown' }));
    },
  });

  const { data: deliveryLogs = [] } = useQuery({
    queryKey: ['delivery-access-logs-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_access_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;

      const userIds = new Set<string>();
      (data || []).forEach(l => { userIds.add(l.performed_by); if (l.target_user_id) userIds.add(l.target_user_id); });
      const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', [...userIds]);
      const map = new Map((profiles || []).map(p => [p.id, p.full_name]));

      return (data || []).map(l => ({
        ...l,
        performer_name: map.get(l.performed_by) || 'System',
        target_name: l.target_user_id ? map.get(l.target_user_id) : null,
      }));
    },
  });

  const highRiskCount = violations.filter((v: any) => v.violation_type === 'privilege_escalation').length;

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <FileText className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{permissionLogs.length}</p>
              <p className="text-xs text-muted-foreground">Permission Changes</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-red-500/10 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{violations.length}</p>
              <p className="text-xs text-muted-foreground">Access Violations</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Shield className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{highRiskCount}</p>
              <p className="text-xs text-muted-foreground">High-Risk Events</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Activity className="h-5 w-5 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{deliveryLogs.length}</p>
              <p className="text-xs text-muted-foreground">Access Changes</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <Tabs defaultValue="permissions">
            <TabsList className="h-8 mx-4 mt-3">
              <TabsTrigger value="permissions" className="text-xs">Permission Changes</TabsTrigger>
              <TabsTrigger value="violations" className="text-xs">Violations</TabsTrigger>
              <TabsTrigger value="access" className="text-xs">Access Log</TabsTrigger>
            </TabsList>

            <TabsContent value="permissions" className="p-4 pt-2">
              {permissionLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No permission changes recorded.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Changed By</TableHead>
                      <TableHead className="text-xs">Role</TableHead>
                      <TableHead className="text-xs">Module/Entity</TableHead>
                      <TableHead className="text-xs">Type</TableHead>
                      <TableHead className="text-xs">When</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {permissionLogs.map((log: any) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-sm">{log.changed_by_name}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{log.role_key}</Badge></TableCell>
                        <TableCell className="text-sm">{log.entity_key}</TableCell>
                        <TableCell><Badge variant="secondary" className="text-[10px]">{log.permission_type}</Badge></TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {format(new Date(log.created_at), 'dd MMM HH:mm')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            <TabsContent value="violations" className="p-4 pt-2">
              {violations.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No access violations detected. ✅</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">User</TableHead>
                      <TableHead className="text-xs">Action</TableHead>
                      <TableHead className="text-xs">Module</TableHead>
                      <TableHead className="text-xs">Type</TableHead>
                      <TableHead className="text-xs">When</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {violations.map((v: any) => (
                      <TableRow key={v.id}>
                        <TableCell className="text-sm">{v.user_name}</TableCell>
                        <TableCell className="text-sm">{v.attempted_action}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{v.module_key || '—'}</Badge></TableCell>
                        <TableCell>
                          <Badge variant={v.violation_type === 'privilege_escalation' ? 'destructive' : 'secondary'} className="text-[10px]">
                            {v.violation_type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {format(new Date(v.created_at), 'dd MMM HH:mm')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            <TabsContent value="access" className="p-4 pt-2">
              {deliveryLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No access change logs.</p>
              ) : (
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {deliveryLogs.map((log: any) => (
                    <div key={log.id} className="flex items-start gap-2 p-2 rounded-lg bg-muted/30 text-xs">
                      <Clock className="h-3.5 w-3.5 mt-0.5 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium">
                          {log.performer_name}{' '}
                          <span className="text-muted-foreground font-normal">{log.action_type.replace(/_/g, ' ')}</span>
                          {log.target_name && <> → {log.target_name}</>}
                        </p>
                        {log.details && <p className="text-muted-foreground">{log.details}</p>}
                        <p className="text-muted-foreground/70">{format(new Date(log.created_at), 'dd MMM yyyy HH:mm')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default ComplianceDashboard;
