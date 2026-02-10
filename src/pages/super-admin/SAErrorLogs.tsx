import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import {
  AlertTriangle, Search, RefreshCw, CheckCircle2, XCircle, Download, Clock
} from 'lucide-react';

interface ErrorLog {
  id: string;
  module: string;
  severity: string;
  error_message: string;
  tenant_id: string | null;
  created_at: string;
  resolved: boolean;
}

const SAErrorLogs: React.FC = () => {
  const [logs, setLogs] = useState<ErrorLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('all');
  const [module, setModule] = useState('all');
  const [tenantMap, setTenantMap] = useState<Record<string, string>>({});

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const [logRes, tenantRes] = await Promise.all([
      supabase.from('system_error_logs').select('*').order('created_at', { ascending: false }).limit(500),
      supabase.from('tenants').select('id, name'),
    ]);
    setLogs((logRes.data || []) as unknown as ErrorLog[]);
    const map: Record<string, string> = {};
    (tenantRes.data || []).forEach((t: any) => { map[t.id] = t.name; });
    setTenantMap(map);
    setLoading(false);
  };

  const modules = [...new Set(logs.map(l => l.module))].sort();

  const filtered = logs.filter(l => {
    if (severity !== 'all' && l.severity !== severity) return false;
    if (module !== 'all' && l.module !== module) return false;
    if (search && !l.error_message.toLowerCase().includes(search.toLowerCase()) && !l.module.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const critCount = logs.filter(l => l.severity === 'critical' && !l.resolved).length;
  const errCount = logs.filter(l => l.severity === 'error' && !l.resolved).length;

  const exportLogs = () => {
    const csv = ['Timestamp,Module,Severity,Message,Tenant,Resolved']
      .concat(filtered.map(l =>
        `"${l.created_at}","${l.module}","${l.severity}","${l.error_message.replace(/"/g, '""')}","${tenantMap[l.tenant_id || ''] || l.tenant_id || ''}","${l.resolved}"`
      )).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `error-logs-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  };

  const severityBadge = (sev: string) => {
    if (sev === 'critical') return <Badge variant="destructive">Critical</Badge>;
    if (sev === 'error') return <Badge variant="destructive" className="opacity-80">Error</Badge>;
    if (sev === 'warning') return <Badge className="bg-[hsl(var(--warning))] text-[hsl(var(--warning-foreground))]">Warning</Badge>;
    return <Badge variant="outline">Info</Badge>;
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <AlertTriangle className="h-6 w-6" /> Error Logs & Incidents
            </h1>
            <p className="text-muted-foreground text-sm">Centralized error tracking across all tenants and modules</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportLogs}>
              <Download className="h-4 w-4 mr-2" /> Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="pt-4 pb-3">
            <div className="text-xs text-muted-foreground mb-1">Total Logs</div>
            <p className="text-2xl font-bold">{logs.length}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="text-xs text-destructive mb-1 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> Unresolved Critical</div>
            <p className="text-2xl font-bold text-destructive">{critCount}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="text-xs text-muted-foreground mb-1">Unresolved Errors</div>
            <p className="text-2xl font-bold">{errCount}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="text-xs text-muted-foreground mb-1">Modules Affected</div>
            <p className="text-2xl font-bold">{modules.length}</p>
          </CardContent></Card>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search errors..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="error">Error</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="info">Info</SelectItem>
            </SelectContent>
          </Select>
          <Select value={module} onValueChange={setModule}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modules</SelectItem>
              {modules.map(m => <SelectItem key={m} value={m}>{m.replace(/_/g, ' ')}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Tenant</TableHead>
                  <TableHead className="text-center">Resolved</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No errors found — system running clean 🎉
                  </TableCell></TableRow>
                ) : filtered.map(l => (
                  <TableRow key={l.id}>
                    <TableCell className="text-xs whitespace-nowrap">{format(new Date(l.created_at), 'MMM d, h:mm a')}</TableCell>
                    <TableCell className="capitalize text-sm">{l.module.replace(/_/g, ' ')}</TableCell>
                    <TableCell>{severityBadge(l.severity)}</TableCell>
                    <TableCell className="max-w-xs truncate text-sm">{l.error_message}</TableCell>
                    <TableCell className="text-sm">{tenantMap[l.tenant_id || ''] || l.tenant_id || '—'}</TableCell>
                    <TableCell className="text-center">
                      {l.resolved
                        ? <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))] mx-auto" />
                        : <XCircle className="h-4 w-4 text-muted-foreground mx-auto" />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  );
};

export default SAErrorLogs;
