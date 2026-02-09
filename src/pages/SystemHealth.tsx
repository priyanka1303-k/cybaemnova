import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, subHours } from 'date-fns';
import {
  Activity, Server, Zap, CreditCard, Mail, Database, AlertTriangle,
  CheckCircle2, XCircle, Clock, RefreshCw, Shield, BarChart3
} from 'lucide-react';

interface ServiceStatus {
  name: string;
  icon: React.ReactNode;
  status: 'healthy' | 'degraded' | 'down';
  lastRun: string | null;
  errorCount24h: number;
}

interface ErrorLog {
  id: string;
  module: string;
  severity: string;
  error_message: string;
  tenant_id: string | null;
  created_at: string;
  resolved: boolean;
}

const SystemHealth: React.FC = () => {
  const { role } = useAuth();
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [errorLogs, setErrorLogs] = useState<ErrorLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('all');

  useEffect(() => {
    fetchHealthData();
  }, []);

  const fetchHealthData = async () => {
    setLoading(true);

    // Fetch error logs from last 24h
    const since = subHours(new Date(), 24).toISOString();
    const { data: errors } = await supabase
      .from('system_error_logs')
      .select('*')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(200);

    const allErrors = (errors || []) as unknown as ErrorLog[];
    setErrorLogs(allErrors);

    // Fetch all recent error logs for listing
    const { data: recentErrors } = await supabase
      .from('system_error_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (recentErrors) setErrorLogs(recentErrors as unknown as ErrorLog[]);

    // Build service statuses from error counts
    const modules = ['api', 'billing', 'email', 'payment', 'automation', 'ai_prospecting', 'storage', 'background_jobs'];
    const moduleIcons: Record<string, React.ReactNode> = {
      api: <Server className="h-4 w-4" />,
      billing: <CreditCard className="h-4 w-4" />,
      email: <Mail className="h-4 w-4" />,
      payment: <CreditCard className="h-4 w-4" />,
      automation: <Zap className="h-4 w-4" />,
      ai_prospecting: <BarChart3 className="h-4 w-4" />,
      storage: <Database className="h-4 w-4" />,
      background_jobs: <Activity className="h-4 w-4" />,
    };

    const statuses: ServiceStatus[] = modules.map(mod => {
      const modErrors = allErrors.filter(e => e.module === mod);
      const critCount = modErrors.filter(e => e.severity === 'critical').length;
      const errCount = modErrors.length;
      const lastErr = modErrors[0]?.created_at || null;

      let status: 'healthy' | 'degraded' | 'down' = 'healthy';
      if (critCount > 0) status = 'down';
      else if (errCount > 3) status = 'degraded';

      return {
        name: mod.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        icon: moduleIcons[mod] || <Server className="h-4 w-4" />,
        status,
        lastRun: lastErr,
        errorCount24h: errCount,
      };
    });

    setServices(statuses);
    setLoading(false);
  };

  const healthyCount = services.filter(s => s.status === 'healthy').length;
  const degradedCount = services.filter(s => s.status === 'degraded').length;
  const downCount = services.filter(s => s.status === 'down').length;

  const statusBadge = (status: string) => {
    if (status === 'healthy') return <Badge className="bg-[hsl(var(--success))] text-[hsl(var(--success-foreground))]">Healthy</Badge>;
    if (status === 'degraded') return <Badge className="bg-[hsl(var(--warning))] text-[hsl(var(--warning-foreground))]">Degraded</Badge>;
    return <Badge variant="destructive">Down</Badge>;
  };

  const severityBadge = (severity: string) => {
    if (severity === 'critical') return <Badge variant="destructive">Critical</Badge>;
    if (severity === 'error') return <Badge variant="destructive" className="opacity-80">Error</Badge>;
    if (severity === 'warning') return <Badge className="bg-[hsl(var(--warning))] text-[hsl(var(--warning-foreground))]">Warning</Badge>;
    return <Badge variant="outline">Info</Badge>;
  };

  const filteredErrors = severityFilter === 'all'
    ? errorLogs
    : errorLogs.filter(e => e.severity === severityFilter);

  return (
    <MainLayout allowedRoles={['admin', 'super_admin']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Shield className="h-7 w-7" /> System Health
            </h1>
            <p className="text-muted-foreground">Monitor platform services and error logs</p>
          </div>
          <Button variant="outline" onClick={fetchHealthData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--success))]" /> Healthy
              </div>
              <p className="text-2xl font-bold text-[hsl(var(--success))]">{healthyCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <AlertTriangle className="h-3.5 w-3.5 text-[hsl(var(--warning))]" /> Degraded
              </div>
              <p className="text-2xl font-bold text-[hsl(var(--warning))]">{degradedCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <XCircle className="h-3.5 w-3.5 text-destructive" /> Down
              </div>
              <p className="text-2xl font-bold text-destructive">{downCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Clock className="h-3.5 w-3.5" /> Errors (24h)
              </div>
              <p className="text-2xl font-bold">{errorLogs.length}</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="services">
          <TabsList>
            <TabsTrigger value="services">Service Status</TabsTrigger>
            <TabsTrigger value="errors">Error Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="services">
            <Card>
              <CardHeader>
                <CardTitle>Platform Services</CardTitle>
                <CardDescription>Real-time service availability monitoring</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Service</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-center">Errors (24h)</TableHead>
                      <TableHead>Last Error</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {services.map((svc) => (
                      <TableRow key={svc.name}>
                        <TableCell>
                          <div className="flex items-center gap-2 font-medium">
                            {svc.icon} {svc.name}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">{statusBadge(svc.status)}</TableCell>
                        <TableCell className="text-center">{svc.errorCount24h}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {svc.lastRun ? format(new Date(svc.lastRun), 'MMM d, h:mm a') : 'None'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="errors">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Error Logs</CardTitle>
                    <CardDescription>Recent system errors and failures</CardDescription>
                  </div>
                  <Select value={severityFilter} onValueChange={setSeverityFilter}>
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Levels</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                      <SelectItem value="warning">Warning</SelectItem>
                      <SelectItem value="info">Info</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Module</TableHead>
                      <TableHead>Severity</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead className="text-center">Resolved</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredErrors.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          No errors found — system running clean 🎉
                        </TableCell>
                      </TableRow>
                    ) : filteredErrors.map((err) => (
                      <TableRow key={err.id}>
                        <TableCell className="text-xs whitespace-nowrap">
                          {format(new Date(err.created_at), 'MMM d, h:mm a')}
                        </TableCell>
                        <TableCell className="capitalize">{err.module.replace(/_/g, ' ')}</TableCell>
                        <TableCell>{severityBadge(err.severity)}</TableCell>
                        <TableCell className="max-w-xs truncate text-sm">{err.error_message}</TableCell>
                        <TableCell className="text-center">
                          {err.resolved
                            ? <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))] mx-auto" />
                            : <XCircle className="h-4 w-4 text-muted-foreground mx-auto" />
                          }
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default SystemHealth;
