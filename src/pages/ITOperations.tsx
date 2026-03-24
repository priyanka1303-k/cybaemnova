import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  useServerMonitors, useBackupMonitors, useSecurityMonitors, useNetworkMonitors,
  useITAlerts, useAcknowledgeAlert, useResolveAlert,
  useMonitoredDevices, useCreateDevice, useUpdateDevice, useDeviceMetrics,
  type MonitoredDevice
} from '@/hooks/useITOperations';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAssets } from '@/hooks/useAssets';
import {
  Server, HardDrive, Shield, Wifi, Bell, AlertTriangle, CheckCircle, XCircle,
  Activity, Cpu, MemoryStick, Database, Clock, Eye, Check, Plus, Monitor,
  Settings, Copy, Loader2, MoreHorizontal, Edit, ArrowLeft, BarChart3,
  Download, Key, Globe, Terminal, Laptop, Router
} from 'lucide-react';
import { format, differenceInMinutes } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    healthy: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    online: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    offline: 'bg-muted text-muted-foreground',
    pending: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    unknown: 'bg-muted text-muted-foreground',
    success: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    failed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  };
  return <Badge className={`text-[10px] ${map[status] || 'bg-muted text-muted-foreground'}`}>{status.replace('_', ' ')}</Badge>;
};

const severityBadge = (severity: string) => {
  const map: Record<string, string> = {
    critical: 'bg-red-500 text-white',
    high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
    medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    low: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    info: 'bg-muted text-muted-foreground',
  };
  return <Badge className={`text-[10px] ${map[severity] || ''}`}>{severity}</Badge>;
};

const UsageBar = React.forwardRef<HTMLDivElement, { value: number; label: string; icon: React.ReactNode }>(({ value, label, icon }, ref) => (
  <div className="space-y-1" ref={ref}>
    <div className="flex items-center justify-between text-xs">
      <span className="flex items-center gap-1 text-muted-foreground">{icon}{label}</span>
      <span className={`font-medium ${value > 90 ? 'text-red-500' : value > 70 ? 'text-yellow-500' : 'text-green-500'}`}>{value}%</span>
    </div>
    <Progress value={value} className="h-1.5" />
  </div>
));
UsageBar.displayName = 'UsageBar';

const deviceTypeIcon = (type: string) => {
  switch (type) {
    case 'server': return <Server className="w-4 h-4" />;
    case 'desktop': return <Monitor className="w-4 h-4" />;
    case 'laptop': return <Laptop className="w-4 h-4" />;
    case 'network': return <Router className="w-4 h-4" />;
    default: return <Monitor className="w-4 h-4" />;
  }
};

const ITOperations: React.FC = () => {
  const { data: servers } = useServerMonitors();
  const { data: backups } = useBackupMonitors();
  const { data: security } = useSecurityMonitors();
  const { data: network } = useNetworkMonitors();
  const { data: alerts } = useITAlerts();
  const { data: devices } = useMonitoredDevices();
  const acknowledgeAlert = useAcknowledgeAlert();
  const resolveAlert = useResolveAlert();
  const createDevice = useCreateDevice();
  const updateDevice = useUpdateDevice();
  const { toast } = useToast();

  const { data: clients } = useQuery({
    queryKey: ['clients-list-it'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name').order('business_name');
      return data || [];
    },
  });
  const { data: assets } = useAssets();

  const [tab, setTab] = useState('devices');
  const [showAddDevice, setShowAddDevice] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<MonitoredDevice | null>(null);
  const [editDevice, setEditDevice] = useState<MonitoredDevice | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});

  const { data: deviceMetrics } = useDeviceMetrics(selectedDevice?.id);

  const activeAlerts = alerts?.filter(a => a.status === 'active') || [];
  const onlineDevices = devices?.filter(d => d.status === 'online').length || 0;
  const totalDevices = devices?.length || 0;

  // Simulated data fallbacks
  const hasServerData = (servers?.length || 0) > 0;
  const simulatedServers = hasServerData ? servers! : [
    { id: '1', hostname: 'prod-web-01', ip_address: '10.0.1.10', os: 'Ubuntu 22.04', status: 'healthy', cpu_usage: 45, ram_usage: 62, disk_usage: 71, uptime_hours: 2160, last_checked_at: new Date().toISOString() },
    { id: '2', hostname: 'prod-db-01', ip_address: '10.0.1.20', os: 'CentOS 8', status: 'warning', cpu_usage: 78, ram_usage: 85, disk_usage: 64, uptime_hours: 720, last_checked_at: new Date().toISOString() },
    { id: '3', hostname: 'prod-app-01', ip_address: '10.0.1.30', os: 'Windows Server 2022', status: 'healthy', cpu_usage: 32, ram_usage: 48, disk_usage: 55, uptime_hours: 4320, last_checked_at: new Date().toISOString() },
  ] as any[];

  const simulatedBackups = (backups?.length || 0) > 0 ? backups! : [
    { id: '1', backup_name: 'DB Full Backup', backup_type: 'full', status: 'success', size_gb: 45.2, last_backup_at: new Date(Date.now() - 3600000).toISOString(), destination: 'S3 Bucket' },
    { id: '2', backup_name: 'File Server Backup', backup_type: 'full', status: 'failed', size_gb: null, last_backup_at: new Date(Date.now() - 86400000).toISOString(), destination: 'Local NAS', error_message: 'Disk space insufficient' },
  ] as any[];

  const simulatedNetwork = (network?.length || 0) > 0 ? network! : [
    { id: '1', device_name: 'Core Switch', device_type: 'switch', ip_address: '10.0.0.1', status: 'healthy', uptime_percent: 99.99, bandwidth_mbps: 850, latency_ms: 0.5, packet_loss_percent: 0 },
    { id: '2', device_name: 'Edge Router', device_type: 'router', ip_address: '10.0.0.2', status: 'healthy', uptime_percent: 99.95, bandwidth_mbps: 420, latency_ms: 2.1, packet_loss_percent: 0.01 },
  ] as any[];

  const simulatedAlerts = (alerts?.length || 0) > 0 ? alerts! : [
    { id: '1', alert_type: 'threshold_breach', severity: 'critical', status: 'active', title: 'High CPU on staging-web-01', description: 'CPU usage exceeded 95%', created_at: new Date(Date.now() - 600000).toISOString() },
    { id: '2', alert_type: 'backup_failure', severity: 'high', status: 'active', title: 'File Server Backup Failed', description: 'Disk space insufficient', created_at: new Date(Date.now() - 3600000).toISOString() },
  ] as any[];

  const handleAddDevice = () => {
    createDevice.mutate({
      device_name: form.device_name,
      ip_address: form.ip_address || null,
      device_type: form.device_type || 'server',
      os_type: form.os_type || null,
      client_id: form.client_id || null,
      asset_id: form.asset_id || null,
      monitoring_method: form.monitoring_method || 'agent',
      threshold_cpu: parseInt(form.threshold_cpu || '90'),
      threshold_ram: parseInt(form.threshold_ram || '85'),
      threshold_disk: parseInt(form.threshold_disk || '85'),
      snmp_community: form.snmp_community || null,
      snmp_version: form.snmp_version || 'v2c',
    } as any, {
      onSuccess: () => { setShowAddDevice(false); setForm({}); },
    });
  };

  const handleEditDevice = (d: MonitoredDevice) => {
    setEditDevice(d);
    setForm({
      device_name: d.device_name,
      ip_address: d.ip_address || '',
      device_type: d.device_type,
      os_type: d.os_type || '',
      client_id: d.client_id || '',
      asset_id: d.asset_id || '',
      monitoring_method: d.monitoring_method,
      threshold_cpu: String(d.threshold_cpu),
      threshold_ram: String(d.threshold_ram),
      threshold_disk: String(d.threshold_disk),
      snmp_community: d.snmp_community || '',
      snmp_version: d.snmp_version || 'v2c',
    });
  };

  const handleUpdateDevice = () => {
    if (!editDevice) return;
    updateDevice.mutate({
      id: editDevice.id,
      device_name: form.device_name,
      ip_address: form.ip_address || null,
      device_type: form.device_type,
      os_type: form.os_type || null,
      client_id: form.client_id || null,
      asset_id: form.asset_id || null,
      monitoring_method: form.monitoring_method,
      threshold_cpu: parseInt(form.threshold_cpu || '90'),
      threshold_ram: parseInt(form.threshold_ram || '85'),
      threshold_disk: parseInt(form.threshold_disk || '85'),
      snmp_community: form.snmp_community || null,
      snmp_version: form.snmp_version || 'v2c',
    } as any, {
      onSuccess: () => { setEditDevice(null); setForm({}); },
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Copied to clipboard' });
  };

  const metricsChartData = (deviceMetrics || []).slice().reverse().map(m => ({
    time: format(new Date(m.recorded_at), 'HH:mm'),
    cpu: m.cpu_usage,
    ram: m.ram_usage,
    disk: m.disk_usage,
  }));

  // Device Details View
  if (selectedDevice) {
    const d = selectedDevice;
    const isStale = d.last_metric_at ? differenceInMinutes(new Date(), new Date(d.last_metric_at)) > 10 : true;

    return (
      <MainLayout>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setSelectedDevice(null)}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                {deviceTypeIcon(d.device_type)}
                <h1 className="text-lg font-bold">{d.device_name}</h1>
                {statusBadge(d.status)}
                {isStale && d.status !== 'pending' && <Badge variant="outline" className="text-[10px] text-yellow-600">Stale</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">{d.ip_address} • {d.os_type || 'Unknown OS'} • {d.device_type} • {d.client_name || 'No client'}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => handleEditDevice(d)}>
              <Settings className="w-3 h-3 mr-1" /> Configure
            </Button>
          </div>

          {/* Current Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card>
              <CardContent className="p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Cpu className="w-3 h-3" /> CPU</p>
                <p className={`text-2xl font-bold ${(d.last_cpu || 0) > d.threshold_cpu ? 'text-red-500' : 'text-green-600'}`}>{d.last_cpu ?? '—'}%</p>
                <p className="text-[10px] text-muted-foreground">Threshold: {d.threshold_cpu}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><MemoryStick className="w-3 h-3" /> RAM</p>
                <p className={`text-2xl font-bold ${(d.last_ram || 0) > d.threshold_ram ? 'text-red-500' : 'text-green-600'}`}>{d.last_ram ?? '—'}%</p>
                <p className="text-[10px] text-muted-foreground">Threshold: {d.threshold_ram}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Database className="w-3 h-3" /> Disk</p>
                <p className={`text-2xl font-bold ${(d.last_disk || 0) > d.threshold_disk ? 'text-red-500' : 'text-green-600'}`}>{d.last_disk ?? '—'}%</p>
                <p className="text-[10px] text-muted-foreground">Threshold: {d.threshold_disk}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> Uptime</p>
                <p className="text-2xl font-bold">{d.last_uptime_hours ? `${Math.floor(d.last_uptime_hours / 24)}d` : '—'}</p>
                <p className="text-[10px] text-muted-foreground">Last: {d.last_metric_at ? format(new Date(d.last_metric_at), 'dd MMM HH:mm') : 'Never'}</p>
              </CardContent>
            </Card>
          </div>

          {/* Metrics Chart */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Metrics History</CardTitle></CardHeader>
            <CardContent>
              {metricsChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={metricsChartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="time" className="text-xs" />
                    <YAxis domain={[0, 100]} className="text-xs" />
                    <Tooltip />
                    <Line type="monotone" dataKey="cpu" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="CPU %" />
                    <Line type="monotone" dataKey="ram" stroke="#f59e0b" strokeWidth={2} dot={false} name="RAM %" />
                    <Line type="monotone" dataKey="disk" stroke="#10b981" strokeWidth={2} dot={false} name="Disk %" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">No metrics data yet. Configure the monitoring agent to start collecting data.</p>
              )}
            </CardContent>
          </Card>

          {/* Agent Setup Instructions */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Terminal className="w-4 h-4" /> Agent Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="bg-muted/50 rounded p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium">API Endpoint</p>
                  <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => copyToClipboard(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/monitor-ingest`)}>
                    <Copy className="w-3 h-3 mr-1" />Copy
                  </Button>
                </div>
                <code className="text-xs block bg-background rounded p-2 break-all">{`POST ${import.meta.env.VITE_SUPABASE_URL}/functions/v1/monitor-ingest`}</code>
              </div>
              <div className="flex items-center justify-between bg-muted/50 rounded p-3">
                <div>
                  <p className="text-xs font-medium">Device ID</p>
                  <code className="text-xs text-muted-foreground">{d.id}</code>
                </div>
                <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => copyToClipboard(d.id)}>
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
              <div className="flex items-center justify-between bg-muted/50 rounded p-3">
                <div>
                  <p className="text-xs font-medium">API Key</p>
                  <code className="text-xs text-muted-foreground">{d.api_key ? `${d.api_key.slice(0, 8)}...` : 'Not set'}</code>
                </div>
                {d.api_key && (
                  <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => copyToClipboard(d.api_key!)}>
                    <Copy className="w-3 h-3" />
                  </Button>
                )}
              </div>
              <div className="bg-muted/50 rounded p-3">
                <p className="text-xs font-medium mb-1">Sample Payload</p>
                <pre className="text-xs bg-background rounded p-2 overflow-x-auto">{JSON.stringify({
                  device_id: d.id,
                  api_key: d.api_key ? `${d.api_key.slice(0, 4)}...` : 'YOUR_API_KEY',
                  cpu: 45.2,
                  ram: 62.1,
                  disk: 71.5,
                  uptime_hours: 2160,
                }, null, 2)}</pre>
              </div>
            </CardContent>
          </Card>

          {/* Device Alerts */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Device Alerts</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Alert</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(alerts || []).filter(a => a.source_id === d.id).length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-4 text-muted-foreground text-sm">No alerts for this device</TableCell></TableRow>
                  ) : (alerts || []).filter(a => a.source_id === d.id).map(a => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <p className="text-sm font-medium">{a.title}</p>
                        <p className="text-xs text-muted-foreground">{a.description}</p>
                      </TableCell>
                      <TableCell>{severityBadge(a.severity)}</TableCell>
                      <TableCell>{statusBadge(a.status)}</TableCell>
                      <TableCell className="text-xs">{format(new Date(a.created_at), 'dd MMM HH:mm')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    );
  }

  // Device Form Fields
  const DeviceFormFields = () => (
    <div className="grid gap-3 max-h-[70vh] overflow-y-auto pr-1">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Device Name *</Label><Input value={form.device_name || ''} onChange={e => setForm(f => ({ ...f, device_name: e.target.value }))} placeholder="prod-web-01" /></div>
        <div><Label>IP Address</Label><Input value={form.ip_address || ''} onChange={e => setForm(f => ({ ...f, ip_address: e.target.value }))} placeholder="10.0.1.10" /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Device Type</Label>
          <Select value={form.device_type || 'server'} onValueChange={v => setForm(f => ({ ...f, device_type: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="server">Server</SelectItem>
              <SelectItem value="desktop">Desktop</SelectItem>
              <SelectItem value="laptop">Laptop</SelectItem>
              <SelectItem value="network">Network Device</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div><Label>OS Type</Label><Input value={form.os_type || ''} onChange={e => setForm(f => ({ ...f, os_type: e.target.value }))} placeholder="Ubuntu 22.04" /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Client</Label>
          <Select value={form.client_id || ''} onValueChange={v => setForm(f => ({ ...f, client_id: v }))}>
            <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
            <SelectContent>{clients?.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Link Asset</Label>
          <Select value={form.asset_id || ''} onValueChange={v => setForm(f => ({ ...f, asset_id: v }))}>
            <SelectTrigger><SelectValue placeholder="Link to asset" /></SelectTrigger>
            <SelectContent>{(assets || []).map((a: any) => <SelectItem key={a.id} value={a.id}>{a.name} ({a.asset_tag})</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <div className="border rounded-lg p-3 space-y-3">
        <p className="text-sm font-medium">Monitoring Method</p>
        <Select value={form.monitoring_method || 'agent'} onValueChange={v => setForm(f => ({ ...f, monitoring_method: v }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="agent">Agent-Based (Recommended)</SelectItem>
            <SelectItem value="snmp">Agentless (SNMP)</SelectItem>
            <SelectItem value="api">Agentless (API)</SelectItem>
          </SelectContent>
        </Select>
        {form.monitoring_method === 'snmp' && (
          <div className="grid grid-cols-2 gap-3">
            <div><Label>SNMP Community</Label><Input value={form.snmp_community || ''} onChange={e => setForm(f => ({ ...f, snmp_community: e.target.value }))} placeholder="public" /></div>
            <div><Label>SNMP Version</Label>
              <Select value={form.snmp_version || 'v2c'} onValueChange={v => setForm(f => ({ ...f, snmp_version: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="v1">v1</SelectItem>
                  <SelectItem value="v2c">v2c</SelectItem>
                  <SelectItem value="v3">v3</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>

      <div className="border rounded-lg p-3 space-y-3">
        <p className="text-sm font-medium">Alert Thresholds</p>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">CPU Alert (%)</Label>
            <Input type="number" className="w-20 h-7 text-xs" value={form.threshold_cpu || '90'} onChange={e => setForm(f => ({ ...f, threshold_cpu: e.target.value }))} />
          </div>
          <div className="flex items-center justify-between">
            <Label className="text-xs">RAM Alert (%)</Label>
            <Input type="number" className="w-20 h-7 text-xs" value={form.threshold_ram || '85'} onChange={e => setForm(f => ({ ...f, threshold_ram: e.target.value }))} />
          </div>
          <div className="flex items-center justify-between">
            <Label className="text-xs">Disk Alert (%)</Label>
            <Input type="number" className="w-20 h-7 text-xs" value={form.threshold_disk || '85'} onChange={e => setForm(f => ({ ...f, threshold_disk: e.target.value }))} />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">IT Operations</h1>
            <p className="text-xs text-muted-foreground">Device onboarding, monitoring, and infrastructure management</p>
          </div>
          <Button size="sm" onClick={() => { setShowAddDevice(true); setForm({}); }}>
            <Plus className="w-4 h-4 mr-1" /> Add Device
          </Button>
        </div>

        {/* Health Overview */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Devices', value: `${onlineDevices}/${totalDevices}`, sub: 'online', icon: <Monitor className="w-4 h-4 text-primary" /> },
            { label: 'Servers', value: `${hasServerData ? servers!.filter(s => s.status === 'healthy').length : simulatedServers.filter(s => s.status === 'healthy').length}/${simulatedServers.length}`, sub: 'healthy', icon: <Server className="w-4 h-4 text-green-500" /> },
            { label: 'Backups', value: `${simulatedBackups.filter(b => b.status === 'success').length}/${simulatedBackups.length}`, sub: 'passed', icon: <HardDrive className="w-4 h-4 text-green-500" /> },
            { label: 'Active Alerts', value: simulatedAlerts.filter(a => a.status === 'active').length, sub: 'unresolved', icon: <Bell className="w-4 h-4 text-yellow-500" /> },
            { label: 'Network', value: `${simulatedNetwork.filter(n => n.status === 'healthy').length}/${simulatedNetwork.length}`, sub: 'online', icon: <Wifi className="w-4 h-4 text-blue-500" /> },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-3 flex items-center gap-3">
                {s.icon}
                <div><p className="text-xs text-muted-foreground">{s.label}</p><p className="text-lg font-bold">{s.value}</p><p className="text-[10px] text-muted-foreground">{s.sub}</p></div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="devices" className="text-xs"><Monitor className="w-3 h-3 mr-1" />Devices{totalDevices > 0 && <Badge variant="secondary" className="ml-1 text-[9px] h-4 px-1">{totalDevices}</Badge>}</TabsTrigger>
            <TabsTrigger value="servers" className="text-xs"><Server className="w-3 h-3 mr-1" />Servers</TabsTrigger>
            <TabsTrigger value="backups" className="text-xs"><HardDrive className="w-3 h-3 mr-1" />Backups</TabsTrigger>
            <TabsTrigger value="network" className="text-xs"><Wifi className="w-3 h-3 mr-1" />Network</TabsTrigger>
            <TabsTrigger value="alerts" className="text-xs"><Bell className="w-3 h-3 mr-1" />Alerts{simulatedAlerts.filter(a => a.status === 'active').length > 0 && <Badge variant="destructive" className="ml-1 text-[9px] h-4 px-1">{simulatedAlerts.filter(a => a.status === 'active').length}</Badge>}</TabsTrigger>
          </TabsList>

          {/* Devices Tab */}
          <TabsContent value="devices">
            {!devices?.length ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Monitor className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <h3 className="font-medium mb-1">No devices onboarded</h3>
                  <p className="text-sm text-muted-foreground mb-4">Add your first device to start monitoring.</p>
                  <Button onClick={() => { setShowAddDevice(true); setForm({}); }}><Plus className="w-4 h-4 mr-1" /> Add Device</Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {devices.map(d => {
                  const isStale = d.last_metric_at ? differenceInMinutes(new Date(), new Date(d.last_metric_at)) > 10 : true;
                  return (
                    <Card key={d.id} className={`cursor-pointer hover:shadow-md transition-shadow border-l-4 ${
                      d.status === 'online' ? 'border-l-green-500' :
                      d.status === 'pending' ? 'border-l-blue-500' :
                      d.status === 'offline' ? 'border-l-red-500' : 'border-l-muted'
                    }`} onClick={() => setSelectedDevice(d)}>
                      <CardHeader className="pb-2 pt-3 px-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {deviceTypeIcon(d.device_type)}
                            <div>
                              <CardTitle className="text-sm">{d.device_name}</CardTitle>
                              <CardDescription className="text-xs">{d.ip_address || 'No IP'} • {d.os_type || 'Unknown OS'}</CardDescription>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            {statusBadge(d.status)}
                            {isStale && d.status !== 'pending' && <Badge variant="outline" className="text-[9px]">Stale</Badge>}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="px-4 pb-3 space-y-2">
                        {d.last_cpu != null ? (
                          <>
                            <UsageBar value={Number(d.last_cpu)} label="CPU" icon={<Cpu className="w-3 h-3" />} />
                            <UsageBar value={Number(d.last_ram || 0)} label="RAM" icon={<MemoryStick className="w-3 h-3" />} />
                            <UsageBar value={Number(d.last_disk || 0)} label="Disk" icon={<Database className="w-3 h-3" />} />
                          </>
                        ) : (
                          <p className="text-xs text-muted-foreground text-center py-2">Awaiting first metric</p>
                        )}
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t">
                          <span>{d.client_name || 'No client'}</span>
                          <span className="flex items-center gap-1">
                            <Badge variant="outline" className="text-[9px]">{d.monitoring_method}</Badge>
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Servers Tab */}
          <TabsContent value="servers" className="space-y-3">
            <div className="grid md:grid-cols-2 gap-3">
              {simulatedServers.map((s: any) => (
                <Card key={s.id} className={`border-l-4 ${s.status === 'healthy' ? 'border-l-green-500' : s.status === 'warning' ? 'border-l-yellow-500' : 'border-l-red-500'}`}>
                  <CardHeader className="pb-2 pt-3 px-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-sm">{s.hostname}</CardTitle>
                        <CardDescription className="text-xs">{s.ip_address} • {s.os}</CardDescription>
                      </div>
                      {statusBadge(s.status)}
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-3 space-y-2">
                    <UsageBar value={Number(s.cpu_usage)} label="CPU" icon={<Cpu className="w-3 h-3" />} />
                    <UsageBar value={Number(s.ram_usage)} label="RAM" icon={<MemoryStick className="w-3 h-3" />} />
                    <UsageBar value={Number(s.disk_usage)} label="Disk" icon={<Database className="w-3 h-3" />} />
                    <div className="flex items-center gap-1 text-xs text-muted-foreground pt-1">
                      <Clock className="w-3 h-3" /> Uptime: {Math.floor(Number(s.uptime_hours) / 24)}d {Number(s.uptime_hours) % 24}h
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Backups Tab */}
          <TabsContent value="backups">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Backup</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Last Run</TableHead>
                      <TableHead>Destination</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {simulatedBackups.map((b: any) => (
                      <TableRow key={b.id}>
                        <TableCell className="font-medium text-sm">{b.backup_name}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{b.backup_type}</Badge></TableCell>
                        <TableCell>{statusBadge(b.status)}</TableCell>
                        <TableCell className="text-xs">{b.size_gb ? `${b.size_gb} GB` : '—'}</TableCell>
                        <TableCell className="text-xs">{b.last_backup_at ? format(new Date(b.last_backup_at), 'dd MMM, HH:mm') : '—'}</TableCell>
                        <TableCell className="text-xs">{b.destination || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Network Tab */}
          <TabsContent value="network">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Device</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>IP</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Uptime</TableHead>
                      <TableHead>Bandwidth</TableHead>
                      <TableHead>Latency</TableHead>
                      <TableHead>Packet Loss</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {simulatedNetwork.map((n: any) => (
                      <TableRow key={n.id}>
                        <TableCell className="font-medium text-sm">{n.device_name}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{n.device_type}</Badge></TableCell>
                        <TableCell className="text-xs font-mono">{n.ip_address}</TableCell>
                        <TableCell>{statusBadge(n.status)}</TableCell>
                        <TableCell className="text-xs">{n.uptime_percent}%</TableCell>
                        <TableCell className="text-xs">{n.bandwidth_mbps} Mbps</TableCell>
                        <TableCell className="text-xs">{n.latency_ms}ms</TableCell>
                        <TableCell className="text-xs">{n.packet_loss_percent}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Alerts Tab */}
          <TabsContent value="alerts">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Alert</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Severity</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {simulatedAlerts.map((a: any) => (
                      <TableRow key={a.id}>
                        <TableCell>
                          <p className="font-medium text-sm">{a.title}</p>
                          <p className="text-xs text-muted-foreground">{a.description}</p>
                        </TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{(a.alert_type || '').replace('_', ' ')}</Badge></TableCell>
                        <TableCell>{severityBadge(a.severity)}</TableCell>
                        <TableCell>{statusBadge(a.status)}</TableCell>
                        <TableCell className="text-xs">{format(new Date(a.created_at), 'dd MMM, HH:mm')}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {a.status === 'active' && (alerts?.length || 0) > 0 && (
                              <>
                                <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => acknowledgeAlert.mutate(a.id)}>
                                  <Eye className="w-3 h-3 mr-1" />Ack
                                </Button>
                                <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => resolveAlert.mutate(a.id)}>
                                  <Check className="w-3 h-3 mr-1" />Resolve
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add Device Dialog */}
        <Dialog open={showAddDevice} onOpenChange={setShowAddDevice}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Add Device</DialogTitle></DialogHeader>
            <DeviceFormFields />
            <Button onClick={handleAddDevice} disabled={!form.device_name || createDevice.isPending} className="mt-2">
              {createDevice.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />} Add Device
            </Button>
          </DialogContent>
        </Dialog>

        {/* Edit Device Dialog */}
        <Dialog open={!!editDevice} onOpenChange={o => { if (!o) { setEditDevice(null); setForm({}); } }}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Edit Device Configuration</DialogTitle></DialogHeader>
            <DeviceFormFields />
            <Button onClick={handleUpdateDevice} disabled={updateDevice.isPending} className="mt-2">
              {updateDevice.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Settings className="w-4 h-4 mr-1" />} Update Device
            </Button>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default ITOperations;
