import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Activity, Zap, Webhook, Bell, Server, Shield, BarChart3, Clock,
  CheckCircle, XCircle, AlertCircle, Plus, Trash2, RefreshCw,
  ArrowRight, Cpu, Globe, Lock
} from 'lucide-react';
import { useBackgroundJobs, useWebhookSubscriptions, useApiRequestLogs, useGatewaySubscription, useNotificationQueue } from '@/hooks/useApiOrchestration';
import { format } from 'date-fns';

// ─── Status Badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, { variant: any; icon: React.ReactNode }> = {
    queued:     { variant: 'secondary', icon: <Clock className="h-3 w-3" /> },
    processing: { variant: 'outline',   icon: <RefreshCw className="h-3 w-3 animate-spin" /> },
    completed:  { variant: 'default',   icon: <CheckCircle className="h-3 w-3" /> },
    failed:     { variant: 'destructive', icon: <XCircle className="h-3 w-3" /> },
    sent:       { variant: 'default',   icon: <CheckCircle className="h-3 w-3" /> },
    success:    { variant: 'default',   icon: <CheckCircle className="h-3 w-3" /> },
    active:     { variant: 'default',   icon: <CheckCircle className="h-3 w-3" /> },
  };
  const cfg = map[status] || { variant: 'secondary', icon: null };
  return (
    <Badge variant={cfg.variant} className="flex items-center gap-1 w-fit capitalize">
      {cfg.icon}{status}
    </Badge>
  );
};

// ─── Metric Card ───────────────────────────────────────────────────────────────
const MetricCard = ({ title, value, subtitle, icon: Icon, color = '' }: any) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <div className="p-2 rounded-lg bg-muted">
          <Icon className="h-5 w-5 text-muted-foreground" />
        </div>
      </div>
    </CardContent>
  </Card>
);

// ─── Background Jobs Panel ─────────────────────────────────────────────────────
const BackgroundJobsPanel = () => {
  const { jobs, isLoading, stats, enqueueJob, refetch } = useBackgroundJobs();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <MetricCard title="Total Jobs" value={stats.total} icon={Server} />
        <MetricCard title="Queued" value={stats.queued} icon={Clock} color="text-yellow-600" />
        <MetricCard title="Processing" value={stats.processing} icon={RefreshCw} color="text-blue-600" />
        <MetricCard title="Completed" value={stats.completed} icon={CheckCircle} color="text-green-600" />
        <MetricCard title="Failed" value={stats.failed} icon={XCircle} color="text-destructive" />
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Server className="h-4 w-4" /> Job Queue
            </CardTitle>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-3 w-3 mr-1" /> Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Retries</TableHead>
                <TableHead>Scheduled</TableHead>
                <TableHead>Completed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    No background jobs found
                  </TableCell>
                </TableRow>
              ) : jobs.map((job: any) => (
                <TableRow key={job.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Cpu className="h-3 w-3 text-muted-foreground" />
                      <span className="font-mono text-xs">{job.job_type}</span>
                    </div>
                  </TableCell>
                  <TableCell><StatusBadge status={job.status} /></TableCell>
                  <TableCell>
                    <span className="text-sm">{job.retry_count}/{job.max_retries}</span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {format(new Date(job.scheduled_at), 'MMM d, HH:mm')}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {job.completed_at ? format(new Date(job.completed_at), 'MMM d, HH:mm') : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

// ─── Webhook Subscriptions Panel ───────────────────────────────────────────────
const WebhookPanel = () => {
  const { webhooks, isLoading, createWebhook, deleteWebhook } = useWebhookSubscriptions();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', endpoint_url: '', events: '' });

  const AVAILABLE_EVENTS = [
    'lead.created', 'lead.updated', 'lead.deleted',
    'deal.created', 'deal.updated', 'deal.stage_changed', 'deal.closed_won',
    'project.created', 'project.completed',
    'payment.received', 'invoice.created',
  ];

  const handleCreate = () => {
    if (!form.name || !form.endpoint_url) return;
    createWebhook.mutate({
      name: form.name,
      endpoint_url: form.endpoint_url,
      events: form.events.split(',').map(e => e.trim()).filter(Boolean),
    }, { onSuccess: () => { setOpen(false); setForm({ name: '', endpoint_url: '', events: '' }); } });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Subscribe to CRM events and receive real-time HTTP callbacks to your endpoints.
        </p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Webhook</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Subscribe to Events</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label>Webhook Name</Label>
                <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="My CRM Webhook" />
              </div>
              <div>
                <Label>Endpoint URL</Label>
                <Input value={form.endpoint_url} onChange={e => setForm(p => ({ ...p, endpoint_url: e.target.value }))} placeholder="https://yourapp.com/webhooks/crm" />
              </div>
              <div>
                <Label>Events (comma-separated)</Label>
                <Input value={form.events} onChange={e => setForm(p => ({ ...p, events: e.target.value }))} placeholder="lead.created, deal.closed_won" />
                <p className="text-xs text-muted-foreground mt-1">Available: {AVAILABLE_EVENTS.slice(0, 4).join(', ')}...</p>
              </div>
              <Button className="w-full" onClick={handleCreate} disabled={createWebhook.isPending}>
                {createWebhook.isPending ? 'Creating...' : 'Create Webhook'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {webhooks.length === 0 ? (
          <Card>
            <CardContent className="text-center py-10 text-muted-foreground">
              <Webhook className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p>No webhook subscriptions yet</p>
              <p className="text-xs mt-1">Add a webhook to receive real-time event notifications</p>
            </CardContent>
          </Card>
        ) : webhooks.map((wh: any) => (
          <Card key={wh.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Webhook className="h-4 w-4 text-primary" />
                    <span className="font-medium">{wh.name}</span>
                    <StatusBadge status={wh.is_active ? 'active' : 'inactive'} />
                  </div>
                  <p className="text-xs text-muted-foreground font-mono truncate">{wh.endpoint_url}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(wh.events || []).slice(0, 4).map((e: string) => (
                      <Badge key={e} variant="outline" className="text-[10px]">{e}</Badge>
                    ))}
                    {wh.events?.length > 4 && <Badge variant="outline" className="text-[10px]">+{wh.events.length - 4} more</Badge>}
                  </div>
                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                    <span className="text-green-600">✓ {wh.success_count} delivered</span>
                    {wh.failure_count > 0 && <span className="text-destructive">✗ {wh.failure_count} failed</span>}
                    {wh.last_triggered_at && <span>Last: {format(new Date(wh.last_triggered_at), 'MMM d, HH:mm')}</span>}
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive shrink-0"
                  onClick={() => deleteWebhook.mutate(wh.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

// ─── API Logs Panel ─────────────────────────────────────────────────────────────
const ApiLogsPanel = () => {
  const { data: logs = [], isLoading } = useApiRequestLogs(100);

  const successRate = logs.length
    ? Math.round((logs.filter((l: any) => l.status_code < 400).length / logs.length) * 100)
    : 100;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard title="Total Requests" value={logs.length} icon={Activity} />
        <MetricCard title="Success Rate" value={`${successRate}%`} icon={CheckCircle} color={successRate > 90 ? 'text-green-600' : 'text-yellow-600'} />
        <MetricCard title="4xx Errors" value={logs.filter((l: any) => l.status_code >= 400 && l.status_code < 500).length} icon={AlertCircle} color="text-yellow-600" />
        <MetricCard title="5xx Errors" value={logs.filter((l: any) => l.status_code >= 500).length} icon={XCircle} color="text-destructive" />
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" /> Request Log
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Method</TableHead>
                <TableHead>Endpoint</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Response Time</TableHead>
                <TableHead>Rate Limited</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    No API requests logged yet. Requests through the gateway will appear here.
                  </TableCell>
                </TableRow>
              ) : logs.map((log: any) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-xs">{log.method}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs max-w-[200px] truncate">{log.endpoint}</TableCell>
                  <TableCell>
                    <Badge variant={log.status_code < 400 ? 'default' : log.status_code < 500 ? 'secondary' : 'destructive'} className="text-xs">
                      {log.status_code}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">{log.response_time_ms ? `${log.response_time_ms}ms` : '—'}</TableCell>
                  <TableCell>
                    {log.rate_limited ? <XCircle className="h-4 w-4 text-destructive" /> : <CheckCircle className="h-4 w-4 text-green-600" />}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {format(new Date(log.created_at), 'MMM d, HH:mm:ss')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

// ─── Subscription / Rate Limits Panel ──────────────────────────────────────────
const SubscriptionPanel = () => {
  const { data: sub, isLoading } = useGatewaySubscription();

  const planColors: Record<string, string> = {
    starter: 'text-muted-foreground',
    growth: 'text-blue-600',
    enterprise: 'text-purple-600',
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="h-4 w-4" /> Plan & Rate Limits
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading subscription data...</p>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-muted"><Lock className="h-5 w-5" /></div>
                <div>
                  <p className="text-sm text-muted-foreground">Current Plan</p>
                  <p className={`text-xl font-bold capitalize ${planColors[sub?.plan] || ''}`}>{sub?.plan || 'Unknown'}</p>
                </div>
                <Badge variant={sub?.status === 'active' ? 'default' : 'destructive'} className="ml-auto capitalize">
                  {sub?.status}
                </Badge>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium mb-2">API Rate Limits</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Requests/minute</span>
                      <span className="font-medium">{sub?.limits?.rpm || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Requests/day</span>
                      <span className="font-medium">{sub?.limits?.rpd?.toLocaleString() || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">AI requests/min</span>
                      <span className="font-medium">{sub?.limits?.ai_rpm || '—'}</span>
                    </div>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">Current Usage</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">API today</span>
                      <span className="font-medium">{sub?.usage?.api_today || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">AI tokens/month</span>
                      <span className="font-medium">{(sub?.usage?.ai_this_month || 0).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />
              <div>
                <p className="text-sm font-medium mb-3">API Feature Map</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {[
                    { feature: 'Leads & Deals API', plan: 'starter' },
                    { feature: 'Projects API', plan: 'starter' },
                    { feature: 'Webhook Subscriptions', plan: 'starter' },
                    { feature: 'Background Jobs', plan: 'starter' },
                    { feature: 'AI Deal Coach API', plan: 'growth' },
                    { feature: 'AI Revenue Forecast API', plan: 'growth' },
                    { feature: 'AI Churn Prediction API', plan: 'enterprise' },
                    { feature: 'AI Workload Optimizer API', plan: 'enterprise' },
                    { feature: 'Bulk Import API', plan: 'growth' },
                    { feature: 'Custom Rate Limits', plan: 'enterprise' },
                  ].map(({ feature, plan }) => {
                    const planRank: Record<string, number> = { starter: 1, growth: 2, enterprise: 3 };
                    const hasAccess = (planRank[sub?.plan] || 0) >= (planRank[plan] || 1);
                    return (
                      <div key={feature} className="flex items-center justify-between p-2 rounded border text-sm">
                        <div className="flex items-center gap-2">
                          {hasAccess
                            ? <CheckCircle className="h-3.5 w-3.5 text-green-600" />
                            : <XCircle className="h-3.5 w-3.5 text-muted-foreground" />}
                          <span className={hasAccess ? '' : 'text-muted-foreground'}>{feature}</span>
                        </div>
                        <Badge variant={plan === 'starter' ? 'secondary' : plan === 'growth' ? 'outline' : 'default'} className="text-[10px] capitalize">
                          {plan}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// ─── Main API Orchestration Page ───────────────────────────────────────────────
const ApiOrchestrationCenter: React.FC = () => {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-xl bg-primary/10">
          <Zap className="h-7 w-7 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">API Orchestration Center</h1>
          <p className="text-muted-foreground text-sm">
            Unified API gateway · Background jobs · Webhook subscriptions · Rate limiting · Full audit trail
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Badge variant="default" className="bg-green-600">
            <CheckCircle className="h-3 w-3 mr-1" /> Gateway Online
          </Badge>
        </div>
      </div>

      {/* Architecture Flow */}
      <Card className="bg-muted/30 border-dashed">
        <CardContent className="pt-4 pb-3">
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            {[
              { icon: <Globe className="h-3.5 w-3.5" />, label: 'Client Request' },
              { icon: <Shield className="h-3.5 w-3.5" />, label: 'Auth + Tenant' },
              { icon: <Lock className="h-3.5 w-3.5" />, label: 'Plan Check' },
              { icon: <Activity className="h-3.5 w-3.5" />, label: 'Rate Limit' },
              { icon: <Server className="h-3.5 w-3.5" />, label: 'Route Handler' },
              { icon: <Zap className="h-3.5 w-3.5" />, label: 'Workflow Trigger' },
              { icon: <Webhook className="h-3.5 w-3.5" />, label: 'Webhook Dispatch' },
              { icon: <BarChart3 className="h-3.5 w-3.5" />, label: 'Audit Log' },
            ].map((step, i, arr) => (
              <React.Fragment key={step.label}>
                <div className="flex items-center gap-1 bg-background border rounded px-2 py-1">
                  {step.icon} <span>{step.label}</span>
                </div>
                {i < arr.length - 1 && <ArrowRight className="h-3 w-3 shrink-0" />}
              </React.Fragment>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs */}
      <Tabs defaultValue="jobs" className="space-y-4">
        <TabsList className="grid grid-cols-4 w-full max-w-lg">
          <TabsTrigger value="jobs" className="flex items-center gap-1.5">
            <Server className="h-3.5 w-3.5" /> Jobs
          </TabsTrigger>
          <TabsTrigger value="webhooks" className="flex items-center gap-1.5">
            <Webhook className="h-3.5 w-3.5" /> Webhooks
          </TabsTrigger>
          <TabsTrigger value="logs" className="flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5" /> API Logs
          </TabsTrigger>
          <TabsTrigger value="limits" className="flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5" /> Limits
          </TabsTrigger>
        </TabsList>

        <TabsContent value="jobs"><BackgroundJobsPanel /></TabsContent>
        <TabsContent value="webhooks"><WebhookPanel /></TabsContent>
        <TabsContent value="logs"><ApiLogsPanel /></TabsContent>
        <TabsContent value="limits"><SubscriptionPanel /></TabsContent>
      </Tabs>
    </div>
  );
};

export default ApiOrchestrationCenter;
