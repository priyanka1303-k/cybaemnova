import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { FileText, Search, Filter, RefreshCw, Eye } from 'lucide-react';

interface AuditEntry {
  id: string;
  admin_user_id: string;
  action_type: string;
  target_tenant_id: string | null;
  target_user_id: string | null;
  entity_type: string;
  old_values: any;
  new_values: any;
  metadata: any;
  created_at: string;
  admin_email?: string;
  tenant_name?: string;
}

const ACTION_LABELS: Record<string, string> = {
  admin_create: 'Admin Created',
  admin_edit: 'Admin Edited',
  admin_delete: 'Admin Deleted',
  admin_deactivate: 'Admin Deactivated',
  admin_reactivate: 'Admin Reactivated',
  email_change: 'Email Changed',
  password_reset: 'Password Reset',
  force_logout: 'Force Logout',
  subscription_change: 'Subscription Changed',
  plan_change: 'Plan Changed',
  user_limit_change: 'User Limit Changed',
  manual_payment: 'Manual Payment',
  impersonate_start: 'Impersonation Started',
  impersonate_end: 'Impersonation Ended',
};

const ACTION_COLORS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  admin_create: 'default',
  admin_delete: 'destructive',
  admin_deactivate: 'destructive',
  email_change: 'secondary',
  password_reset: 'secondary',
  force_logout: 'outline',
  subscription_change: 'default',
  manual_payment: 'default',
};

const SAAuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [detailLog, setDetailLog] = useState<AuditEntry | null>(null);

  useEffect(() => { fetchLogs(); }, []);

  const fetchLogs = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from('super_admin_audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);

    if (!data || error) { setLoading(false); return; }

    // Enrich with admin emails and tenant names
    const adminIds = [...new Set((data as any[]).map((l: any) => l.admin_user_id))];
    const tenantIds = [...new Set((data as any[]).filter((l: any) => l.target_tenant_id).map((l: any) => l.target_tenant_id))];

    const [profilesRes, tenantsRes] = await Promise.all([
      adminIds.length > 0 ? supabase.from('profiles').select('id, email').in('id', adminIds) : { data: [] },
      tenantIds.length > 0 ? supabase.from('tenants').select('id, name').in('id', tenantIds) : { data: [] },
    ]);

    const emailMap = new Map((profilesRes.data || []).map((p: any) => [p.id, p.email]));
    const tenantMap = new Map((tenantsRes.data || []).map((t: any) => [t.id, t.name]));

    setLogs((data as any[]).map((l: any) => ({
      ...l,
      admin_email: emailMap.get(l.admin_user_id) || 'Unknown',
      tenant_name: l.target_tenant_id ? tenantMap.get(l.target_tenant_id) || 'Unknown' : null,
    })));
    setLoading(false);
  };

  const filtered = logs.filter(l => {
    if (filterAction !== 'all' && l.action_type !== filterAction) return false;
    if (search) {
      const s = search.toLowerCase();
      return (l.admin_email || '').toLowerCase().includes(s) ||
        (l.tenant_name || '').toLowerCase().includes(s) ||
        l.action_type.toLowerCase().includes(s);
    }
    return true;
  });

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><FileText className="h-6 w-6" /> Super Admin Audit Logs</h1>
          <p className="text-muted-foreground text-sm">Complete audit trail of all platform-level actions</p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by admin, tenant..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={filterAction} onValueChange={setFilterAction}>
            <SelectTrigger className="w-52"><Filter className="h-4 w-4 mr-2" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              {Object.entries(ACTION_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead className="text-center">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No audit logs found</TableCell></TableRow>
                ) : filtered.map(l => (
                  <TableRow key={l.id}>
                    <TableCell className="text-xs whitespace-nowrap">{format(new Date(l.created_at), 'MMM dd, yyyy HH:mm')}</TableCell>
                    <TableCell className="text-sm">{l.admin_email}</TableCell>
                    <TableCell>
                      <Badge variant={ACTION_COLORS[l.action_type] || 'outline'}>
                        {ACTION_LABELS[l.action_type] || l.action_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{l.tenant_name || '—'}</TableCell>
                    <TableCell className="text-sm">{l.entity_type}</TableCell>
                    <TableCell className="text-center">
                      <Button variant="ghost" size="sm" onClick={() => setDetailLog(l)}><Eye className="h-3.5 w-3.5" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Detail Dialog */}
        <Dialog open={!!detailLog} onOpenChange={o => !o && setDetailLog(null)}>
          <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Audit Log Detail</DialogTitle></DialogHeader>
            {detailLog && (
              <div className="space-y-3 text-sm">
                <div><strong>Action:</strong> {ACTION_LABELS[detailLog.action_type] || detailLog.action_type}</div>
                <div><strong>Admin:</strong> {detailLog.admin_email}</div>
                <div><strong>Tenant:</strong> {detailLog.tenant_name || '—'}</div>
                <div><strong>Target User:</strong> {detailLog.target_user_id || '—'}</div>
                <div><strong>Time:</strong> {format(new Date(detailLog.created_at), 'PPpp')}</div>
                {detailLog.old_values && (
                  <div>
                    <strong>Old Values:</strong>
                    <pre className="mt-1 p-2 bg-muted rounded text-xs overflow-x-auto">{JSON.stringify(detailLog.old_values, null, 2)}</pre>
                  </div>
                )}
                {detailLog.new_values && (
                  <div>
                    <strong>New Values:</strong>
                    <pre className="mt-1 p-2 bg-muted rounded text-xs overflow-x-auto">{JSON.stringify(detailLog.new_values, null, 2)}</pre>
                  </div>
                )}
                {detailLog.metadata && (
                  <div>
                    <strong>Metadata:</strong>
                    <pre className="mt-1 p-2 bg-muted rounded text-xs overflow-x-auto">{JSON.stringify(detailLog.metadata, null, 2)}</pre>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SAAuditLogs;
