import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { format, subHours } from 'date-fns';
import {
  Activity, Server, Zap, CreditCard, Mail, Database,
  CheckCircle2, XCircle, AlertTriangle, RefreshCw, BarChart3, Clock
} from 'lucide-react';

interface ServiceStatus {
  name: string;
  icon: React.ReactNode;
  status: 'healthy' | 'degraded' | 'down';
  lastError: string | null;
  errorCount24h: number;
}

const SASystemHealth: React.FC = () => {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const fetchHealth = async () => {
    setLoading(true);
    const since = subHours(new Date(), 24).toISOString();
    const { data: errors } = await supabase
      .from('system_error_logs')
      .select('*')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(500);

    const allErrors = (errors || []) as any[];
    const modules = ['api', 'billing', 'email', 'payment', 'automation', 'ai_prospecting', 'storage', 'background_jobs'];
    const icons: Record<string, React.ReactNode> = {
      api: <Server className="h-4 w-4" />, billing: <CreditCard className="h-4 w-4" />,
      email: <Mail className="h-4 w-4" />, payment: <CreditCard className="h-4 w-4" />,
      automation: <Zap className="h-4 w-4" />, ai_prospecting: <BarChart3 className="h-4 w-4" />,
      storage: <Database className="h-4 w-4" />, background_jobs: <Activity className="h-4 w-4" />,
    };

    const statuses = modules.map(mod => {
      const modErrors = allErrors.filter(e => e.module === mod);
      const critCount = modErrors.filter(e => e.severity === 'critical').length;
      let status: 'healthy' | 'degraded' | 'down' = 'healthy';
      if (critCount > 0) status = 'down';
      else if (modErrors.length > 3) status = 'degraded';

      return {
        name: mod.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        icon: icons[mod],
        status,
        lastError: modErrors[0]?.created_at || null,
        errorCount24h: modErrors.length,
      };
    });

    setServices(statuses);
    setLastChecked(new Date());
    setLoading(false);
  };

  useEffect(() => { fetchHealth(); }, []);

  const healthyCount = services.filter(s => s.status === 'healthy').length;
  const degradedCount = services.filter(s => s.status === 'degraded').length;
  const downCount = services.filter(s => s.status === 'down').length;

  const statusBadge = (status: string) => {
    if (status === 'healthy') return <Badge className="bg-[hsl(var(--success))] text-[hsl(var(--success-foreground))]">Healthy</Badge>;
    if (status === 'degraded') return <Badge className="bg-[hsl(var(--warning))] text-[hsl(var(--warning-foreground))]">Degraded</Badge>;
    return <Badge variant="destructive">Down</Badge>;
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Activity className="h-6 w-6" /> System Health
            </h1>
            <p className="text-muted-foreground text-sm">Real-time platform service monitoring</p>
            {lastChecked && (
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <Clock className="h-3 w-3" /> Last checked: {format(lastChecked, 'h:mm:ss a')}
              </p>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={fetchHealth} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--success))]" /> Healthy
            </div>
            <p className="text-2xl font-bold text-[hsl(var(--success))]">{healthyCount}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <AlertTriangle className="h-3.5 w-3.5 text-[hsl(var(--warning))]" /> Degraded
            </div>
            <p className="text-2xl font-bold text-[hsl(var(--warning))]">{degradedCount}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <XCircle className="h-3.5 w-3.5 text-destructive" /> Down
            </div>
            <p className="text-2xl font-bold text-destructive">{downCount}</p>
          </CardContent></Card>
        </div>

        {/* Service Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Platform Services</CardTitle>
            <CardDescription>Service availability over the last 24 hours</CardDescription>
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
                {services.map(svc => (
                  <TableRow key={svc.name}>
                    <TableCell><div className="flex items-center gap-2 font-medium">{svc.icon} {svc.name}</div></TableCell>
                    <TableCell className="text-center">{statusBadge(svc.status)}</TableCell>
                    <TableCell className="text-center">{svc.errorCount24h}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {svc.lastError ? format(new Date(svc.lastError), 'MMM d, h:mm a') : 'None'}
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

export default SASystemHealth;
