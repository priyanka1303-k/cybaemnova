import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import AgentSetupPanel from '@/components/it-operations/AgentSetupPanel';
import RemoteCommandPanel from '@/components/it-operations/RemoteCommandPanel';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  useServerMonitors, useBackupMonitors, useSecurityMonitors, useNetworkMonitors,
  useITAlerts, useAcknowledgeAlert, useResolveAlert,
  useMonitoredDevices, useCreateDevice, useUpdateDevice, useDeviceMetrics,
  type MonitoredDevice
} from '@/hooks/useITOperations';
import { useNetworkScans, useRunNetworkScan, useAddDiscoveredDevices, type DiscoveredDevice } from '@/hooks/useNetworkDiscovery';
import { useITTickets, useCreateITTicket, useCreateTicketFromAlert, useUpdateITTicket, getSLAInfo } from '@/hooks/useITTickets';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAssets } from '@/hooks/useAssets';
import {
  Server, HardDrive, Shield, Wifi, Bell, AlertTriangle, CheckCircle, XCircle,
  Activity, Cpu, MemoryStick, Database, Clock, Eye, Check, Plus, Monitor,
  Settings, Copy, Loader2, ArrowLeft, Terminal, Laptop, Router, Search,
  Ticket, Timer, Zap, Radio, Network, MapPin, Users
} from 'lucide-react';
import { AssignEngineersDialog } from '@/components/itsm/AssignEngineersDialog';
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
    open: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    in_progress: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    resolved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    closed: 'bg-muted text-muted-foreground',
    success: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    failed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    running: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    discovered: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  };
  return <Badge className={`text-[10px] ${map[status] || 'bg-muted text-muted-foreground'}`}>{status.replace(/_/g, ' ')}</Badge>;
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

const slaBadge = (status: string) => {
  const map: Record<string, string> = {
    on_track: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    at_risk: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    breached: 'bg-red-500 text-white',
    met: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    pending: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  };
  return <Badge className={`text-[10px] ${map[status] || 'bg-muted text-muted-foreground'}`}>{status.replace(/_/g, ' ')}</Badge>;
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
  const { data: scans } = useNetworkScans();
  const { data: tickets } = useITTickets();
  const acknowledgeAlert = useAcknowledgeAlert();
  const resolveAlert = useResolveAlert();
  const createDevice = useCreateDevice();
  const updateDevice = useUpdateDevice();
  const runScan = useRunNetworkScan();
  const addDiscoveredDevices = useAddDiscoveredDevices();
  const createTicketFromAlert = useCreateTicketFromAlert();
  const createTicket = useCreateITTicket();
  const updateTicket = useUpdateITTicket();
  const { toast } = useToast();

  const { data: clients } = useQuery({
    queryKey: ['clients-list-it'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name').order('business_name');
      return data || [];
    },
  });
  const { data: assets } = useAssets();

  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'devices';
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    const urlTab = searchParams.get('tab');
    if (urlTab) setTab(urlTab);
  }, [searchParams]);
  const [showAddDevice, setShowAddDevice] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<MonitoredDevice | null>(null);
  const [editDevice, setEditDevice] = useState<MonitoredDevice | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [scanForm, setScanForm] = useState({ ip_range: '', scan_type: 'ping' });
  const [scanResults, setScanResults] = useState<DiscoveredDevice[]>([]);
  const [activeScanId, setActiveScanId] = useState<string | null>(null);
  const [showCreateTicket, setShowCreateTicket] = useState(false);
  const [ticketForm, setTicketForm] = useState<Record<string, any>>({});
  const [assignTicketId, setAssignTicketId] = useState<string | null>(null);

  // Fetch all assignees for visible tickets
  const ticketIds = (tickets || []).map(t => t.id);
  const { data: allAssignees } = useQuery({
    queryKey: ['it-ticket-assignees-all', ticketIds.join(',')],
    queryFn: async () => {
      if (!ticketIds.length) return [];
      const { data, error } = await supabase
        .from('it_ticket_assignees')
        .select('ticket_id, user_id')
        .in('ticket_id', ticketIds);
      if (error) throw error;
      const rows = data || [];
      const ids = Array.from(new Set(rows.map((r: any) => r.user_id).filter(Boolean)));
      if (!ids.length) return rows.map((r: any) => ({ ...r, profiles: null }));
      const { data: profs } = await supabase.from('profiles').select('id, full_name').in('id', ids);
      const map = Object.fromEntries((profs || []).map((p: any) => [p.id, p]));
      return rows.map((r: any) => ({ ...r, profiles: map[r.user_id] || null }));
    },
    enabled: ticketIds.length > 0,
  });
  const assigneesByTicket: Record<string, { user_id: string; name: string }[]> = {};
  (allAssignees || []).forEach((a: any) => {
    (assigneesByTicket[a.ticket_id] ||= []).push({ user_id: a.user_id, name: a.profiles?.full_name || 'User' });
  });
  const [createdDevice, setCreatedDevice] = useState<any>(null);
  const [agentDevice, setAgentDevice] = useState<string | null>(null);

  const { data: deviceMetrics } = useDeviceMetrics(selectedDevice?.id);

  const activeAlerts = alerts?.filter(a => a.status === 'active') || [];
  const onlineDevices = devices?.filter(d => d.status === 'online').length || 0;
  const totalDevices = devices?.length || 0;
  const openTickets = tickets?.filter(t => t.status === 'open' || t.status === 'in_progress') || [];
  const breachedTickets = tickets?.filter(t => {
    if (t.status === 'closed' || t.status === 'resolved') return false;
    const sla = getSLAInfo(t);
    return sla.status === 'breached';
  }) || [];
  const slaCompliance = tickets?.length ? Math.round(((tickets.length - breachedTickets.length) / tickets.length) * 100) : 100;

  // Simulated data fallbacks
  const hasServerData = (servers?.length || 0) > 0;
  const simulatedServers = hasServerData ? servers! : [
    { id: '1', hostname: 'prod-web-01', ip_address: '10.0.1.10', os: 'Ubuntu 22.04', status: 'healthy', cpu_usage: 45, ram_usage: 62, disk_usage: 71, uptime_hours: 2160, last_checked_at: new Date().toISOString() },
    { id: '2', hostname: 'prod-db-01', ip_address: '10.0.1.20', os: 'CentOS 8', status: 'warning', cpu_usage: 78, ram_usage: 85, disk_usage: 64, uptime_hours: 720, last_checked_at: new Date().toISOString() },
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
      onSuccess: (data) => { setForm({}); setCreatedDevice(data); },
    });
  };

  const handleEditDevice = (d: MonitoredDevice) => {
    setEditDevice(d);
    setForm({
      device_name: d.device_name, ip_address: d.ip_address || '', device_type: d.device_type,
      os_type: d.os_type || '', client_id: d.client_id || '', asset_id: d.asset_id || '',
      monitoring_method: d.monitoring_method, threshold_cpu: String(d.threshold_cpu),
      threshold_ram: String(d.threshold_ram), threshold_disk: String(d.threshold_disk),
      snmp_community: d.snmp_community || '', snmp_version: d.snmp_version || 'v2c',
    });
  };

  const handleUpdateDevice = () => {
    if (!editDevice) return;
    updateDevice.mutate({
      id: editDevice.id, device_name: form.device_name, ip_address: form.ip_address || null,
      device_type: form.device_type, os_type: form.os_type || null, client_id: form.client_id || null,
      asset_id: form.asset_id || null, monitoring_method: form.monitoring_method,
      threshold_cpu: parseInt(form.threshold_cpu || '90'), threshold_ram: parseInt(form.threshold_ram || '85'),
      threshold_disk: parseInt(form.threshold_disk || '85'), snmp_community: form.snmp_community || null,
      snmp_version: form.snmp_version || 'v2c',
    } as any, { onSuccess: () => { setEditDevice(null); setForm({}); } });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Copied to clipboard' });
  };

  const handleRunScan = () => {
    if (!scanForm.ip_range) return;
    runScan.mutate({ ip_range: scanForm.ip_range, scan_type: scanForm.scan_type }, {
      onSuccess: (data) => {
        setScanResults((data.results.devices || []).map((d: any) => ({ ...d, selected: !d.already_monitored })));
        setActiveScanId(data.scan.id);
      },
    });
  };

  const handleAddSelectedDevices = () => {
    const selected = scanResults.filter(d => d.selected && !d.already_monitored);
    if (!selected.length || !activeScanId) return;
    addDiscoveredDevices.mutate({ devices: selected, scanId: activeScanId }, {
      onSuccess: () => { setScanResults([]); setActiveScanId(null); },
    });
  };

  const handleAutoCreateTicket = (alert: any) => {
    createTicketFromAlert.mutate({
      id: alert.id, title: alert.title, description: alert.description,
      severity: alert.severity, source_id: alert.source_id, asset_id: alert.asset_id,
    });
  };

  const metricsChartData = (deviceMetrics || []).slice().reverse().map(m => ({
    time: format(new Date(m.recorded_at), 'HH:mm'),
    cpu: m.cpu_usage, ram: m.ram_usage, disk: m.disk_usage,
  }));

  // Device Details View
  if (selectedDevice) {
    const d = selectedDevice;
    const isStale = d.last_metric_at ? differenceInMinutes(new Date(), new Date(d.last_metric_at)) > 10 : true;
    return (
      <MainLayout>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setSelectedDevice(null)}><ArrowLeft className="w-4 h-4" /></Button>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                {deviceTypeIcon(d.device_type)}
                <h1 className="text-lg font-bold">{d.device_name}</h1>
                {statusBadge(d.status)}
                {isStale && d.status !== 'pending' && <Badge variant="outline" className="text-[10px] text-yellow-600">Stale</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">{d.ip_address} • {d.os_type || 'Unknown OS'} • {d.device_type} • {d.client_name || 'No client'}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => handleEditDevice(d)}><Settings className="w-3 h-3 mr-1" /> Configure</Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'CPU', icon: <Cpu className="w-3 h-3" />, val: d.last_cpu, thresh: d.threshold_cpu },
              { label: 'RAM', icon: <MemoryStick className="w-3 h-3" />, val: d.last_ram, thresh: d.threshold_ram },
              { label: 'Disk', icon: <Database className="w-3 h-3" />, val: d.last_disk, thresh: d.threshold_disk },
            ].map(m => (
              <Card key={m.label}>
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">{m.icon} {m.label}</p>
                  <p className={`text-2xl font-bold ${(m.val || 0) > m.thresh ? 'text-red-500' : 'text-green-600'}`}>{m.val ?? '—'}%</p>
                  <p className="text-[10px] text-muted-foreground">Threshold: {m.thresh}%</p>
                </CardContent>
              </Card>
            ))}
            <Card>
              <CardContent className="p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> Uptime</p>
                <p className="text-2xl font-bold">{d.last_uptime_hours ? `${Math.floor(d.last_uptime_hours / 24)}d` : '—'}</p>
                <p className="text-[10px] text-muted-foreground">Last: {d.last_metric_at ? format(new Date(d.last_metric_at), 'dd MMM HH:mm') : 'Never'}</p>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Metrics History</CardTitle></CardHeader>
            <CardContent>
              {metricsChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={metricsChartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="time" className="text-xs" /><YAxis domain={[0, 100]} className="text-xs" /><Tooltip />
                    <Line type="monotone" dataKey="cpu" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="CPU %" />
                    <Line type="monotone" dataKey="ram" stroke="#f59e0b" strokeWidth={2} dot={false} name="RAM %" />
                    <Line type="monotone" dataKey="disk" stroke="#10b981" strokeWidth={2} dot={false} name="Disk %" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">No metrics data yet.</p>
              )}
            </CardContent>
          </Card>
          <AgentSetupPanel
            deviceId={d.id}
            deviceName={d.device_name}
            apiKey={d.api_key}
            ipAddress={d.ip_address}
            lastMetricAt={d.last_metric_at}
            status={d.status}
            agentVersion={(d as any).agent_version}
          />
          <RemoteCommandPanel deviceId={d.id} deviceName={d.device_name} />
        </div>
      </MainLayout>
    );
  }

  // Device Form Fields - rendered as JSX variable (not a component) to preserve input focus
  const deviceFormFields = (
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
              <SelectItem value="server">Server</SelectItem><SelectItem value="desktop">Desktop</SelectItem>
              <SelectItem value="laptop">Laptop</SelectItem><SelectItem value="network">Network Device</SelectItem>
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
            <SelectItem value="agent">Agent-Based</SelectItem><SelectItem value="snmp">Agentless (SNMP)</SelectItem><SelectItem value="api">Agentless (API)</SelectItem>
          </SelectContent>
        </Select>
        {form.monitoring_method === 'snmp' && (
          <div className="grid grid-cols-2 gap-3">
            <div><Label>SNMP Community</Label><Input value={form.snmp_community || ''} onChange={e => setForm(f => ({ ...f, snmp_community: e.target.value }))} placeholder="public" /></div>
            <div><Label>SNMP Version</Label>
              <Select value={form.snmp_version || 'v2c'} onValueChange={v => setForm(f => ({ ...f, snmp_version: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="v1">v1</SelectItem><SelectItem value="v2c">v2c</SelectItem><SelectItem value="v3">v3</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>
      <div className="border rounded-lg p-3 space-y-3">
        <p className="text-sm font-medium">Alert Thresholds</p>
        {[
          { key: 'threshold_cpu', label: 'CPU Alert (%)', def: '90' },
          { key: 'threshold_ram', label: 'RAM Alert (%)', def: '85' },
          { key: 'threshold_disk', label: 'Disk Alert (%)', def: '85' },
        ].map(t => (
          <div key={t.key} className="flex items-center justify-between">
            <Label className="text-xs">{t.label}</Label>
            <Input type="number" className="w-20 h-7 text-xs" value={form[t.key] || t.def} onChange={e => setForm(f => ({ ...f, [t.key]: e.target.value }))} />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">IT Operations</h1>
            <p className="text-xs text-muted-foreground">Device onboarding, monitoring, tickets & SLA tracking</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowCreateTicket(true)}><Ticket className="w-4 h-4 mr-1" /> New Ticket</Button>
            <Button size="sm" onClick={() => { setShowAddDevice(true); setForm({}); }}><Plus className="w-4 h-4 mr-1" /> Add Device</Button>
          </div>
        </div>

        {/* Health Overview */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {[
            { label: 'Devices', value: `${onlineDevices}/${totalDevices}`, sub: 'online', icon: <Monitor className="w-4 h-4 text-primary" /> },
            { label: 'Active Alerts', value: activeAlerts.length, sub: 'unresolved', icon: <Bell className="w-4 h-4 text-yellow-500" /> },
            { label: 'Open Tickets', value: openTickets.length, sub: 'pending', icon: <Ticket className="w-4 h-4 text-blue-500" /> },
            { label: 'SLA Breached', value: breachedTickets.length, sub: 'tickets', icon: <AlertTriangle className="w-4 h-4 text-red-500" /> },
            { label: 'SLA Compliance', value: `${slaCompliance}%`, sub: 'overall', icon: <Timer className="w-4 h-4 text-green-500" /> },
            { label: 'Discovered', value: scans?.reduce((s, sc) => s + (sc.devices_found || 0), 0) || 0, sub: 'total', icon: <Search className="w-4 h-4 text-purple-500" /> },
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
            <TabsTrigger value="devices" className="text-xs"><Monitor className="w-3 h-3 mr-1" />Devices</TabsTrigger>
            <TabsTrigger value="agent-setup" className="text-xs"><Terminal className="w-3 h-3 mr-1" />Agent Setup</TabsTrigger>
            <TabsTrigger value="discovery" className="text-xs"><Search className="w-3 h-3 mr-1" />Discovery</TabsTrigger>
            <TabsTrigger value="tickets" className="text-xs"><Ticket className="w-3 h-3 mr-1" />Tickets{openTickets.length > 0 && <Badge variant="secondary" className="ml-1 text-[9px] h-4 px-1">{openTickets.length}</Badge>}</TabsTrigger>
            <TabsTrigger value="servers" className="text-xs"><Server className="w-3 h-3 mr-1" />Servers</TabsTrigger>
            <TabsTrigger value="backups" className="text-xs"><HardDrive className="w-3 h-3 mr-1" />Backups</TabsTrigger>
            <TabsTrigger value="network" className="text-xs"><Wifi className="w-3 h-3 mr-1" />Network</TabsTrigger>
            <TabsTrigger value="alerts" className="text-xs"><Bell className="w-3 h-3 mr-1" />Alerts{activeAlerts.length > 0 && <Badge variant="destructive" className="ml-1 text-[9px] h-4 px-1">{activeAlerts.length}</Badge>}</TabsTrigger>
            
          </TabsList>

          {/* Devices Tab */}
          <TabsContent value="devices">
            {!devices?.length ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Monitor className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <h3 className="font-medium mb-1">No devices onboarded</h3>
                  <p className="text-sm text-muted-foreground mb-4">Add devices manually or use Network Discovery to scan your infrastructure.</p>
                  <div className="flex gap-2 justify-center">
                    <Button onClick={() => { setShowAddDevice(true); setForm({}); }}><Plus className="w-4 h-4 mr-1" /> Add Device</Button>
                    <Button variant="outline" onClick={() => setTab('discovery')}><Search className="w-4 h-4 mr-1" /> Run Discovery</Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {devices.map(d => {
                  const isStale = d.last_metric_at ? differenceInMinutes(new Date(), new Date(d.last_metric_at)) > 10 : true;
                  return (
                    <Card key={d.id} className={`cursor-pointer hover:shadow-md transition-shadow border-l-4 ${d.status === 'online' ? 'border-l-green-500' : d.status === 'pending' ? 'border-l-blue-500' : d.status === 'offline' ? 'border-l-red-500' : 'border-l-muted'}`} onClick={() => setSelectedDevice(d)}>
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
                          <Badge variant="outline" className="text-[9px]">{d.monitoring_method}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Agent Setup Tab */}
          <TabsContent value="agent-setup">
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2"><Terminal className="w-4 h-4" /> Agent Setup & Downloads</CardTitle>
                  <CardDescription className="text-xs">
                    Download and install monitoring agents on your devices. Select a device below to view its setup instructions.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {!devices?.length ? (
                    <div className="text-center py-8">
                      <Monitor className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground mb-3">No devices onboarded yet. Add a device first to get agent setup instructions.</p>
                      <Button size="sm" onClick={() => { setShowAddDevice(true); setForm({}); }}><Plus className="w-4 h-4 mr-1" /> Add Device</Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <Label className="text-xs">Select Device</Label>
                        <Select value={agentDevice || devices[0]?.id || ''} onValueChange={setAgentDevice}>
                          <SelectTrigger><SelectValue placeholder="Choose a device..." /></SelectTrigger>
                          <SelectContent>
                            {devices.map(d => (
                              <SelectItem key={d.id} value={d.id}>
                                {d.device_name} ({d.ip_address || 'No IP'}) — {d.status}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {(() => {
                        const d = devices.find(dev => dev.id === (agentDevice || devices[0]?.id)) || devices[0];
                        if (!d) return null;
                        return (
                          <AgentSetupPanel
                            deviceId={d.id}
                            deviceName={d.device_name}
                            apiKey={d.api_key}
                            ipAddress={d.ip_address}
                            lastMetricAt={d.last_metric_at}
                            status={d.status}
                            agentVersion={(d as any).agent_version}
                          />
                        );
                      })()}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Discovery Tab */}
          <TabsContent value="discovery" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2"><Radio className="w-4 h-4" /> Network Scan</CardTitle>
                <CardDescription className="text-xs">Scan IP ranges to discover devices on your network</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div><Label>IP Range *</Label><Input value={scanForm.ip_range} onChange={e => setScanForm(f => ({ ...f, ip_range: e.target.value }))} placeholder="192.168.1.1-192.168.1.254 or 10.0.1.0/24" /></div>
                  <div><Label>Scan Type</Label>
                    <Select value={scanForm.scan_type} onValueChange={v => setScanForm(f => ({ ...f, scan_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ping">Ping Sweep</SelectItem>
                        <SelectItem value="snmp">SNMP Discovery</SelectItem>
                        <SelectItem value="agent">Agent Detect</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button onClick={handleRunScan} disabled={!scanForm.ip_range || runScan.isPending} className="w-full">
                      {runScan.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Search className="w-4 h-4 mr-1" />}
                      {runScan.isPending ? 'Scanning...' : 'Start Scan'}
                    </Button>
                  </div>
                </div>

                {/* Scan Results */}
                {scanResults.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{scanResults.length} devices found</p>
                      <Button size="sm" onClick={handleAddSelectedDevices} disabled={addDiscoveredDevices.isPending}>
                        {addDiscoveredDevices.isPending ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Plus className="w-3 h-3 mr-1" />}
                        Add Selected ({scanResults.filter(d => d.selected && !d.already_monitored).length})
                      </Button>
                    </div>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-8"></TableHead>
                          <TableHead>Hostname</TableHead>
                          <TableHead>IP</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>OS</TableHead>
                          <TableHead>Response</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {scanResults.map((d, i) => (
                          <TableRow key={i} className={d.already_monitored ? 'opacity-50' : ''}>
                            <TableCell>
                              <Checkbox
                                checked={d.selected}
                                disabled={d.already_monitored}
                                onCheckedChange={(checked) => {
                                  setScanResults(prev => prev.map((r, idx) => idx === i ? { ...r, selected: !!checked } : r));
                                }}
                              />
                            </TableCell>
                            <TableCell className="text-sm font-medium">{d.hostname}</TableCell>
                            <TableCell className="text-xs font-mono">{d.ip_address}</TableCell>
                            <TableCell><Badge variant="outline" className="text-xs">{d.device_type}</Badge></TableCell>
                            <TableCell className="text-xs">{d.os_type || '—'}</TableCell>
                            <TableCell className="text-xs">{d.response_time_ms}ms</TableCell>
                            <TableCell>{d.already_monitored ? <Badge className="text-[10px] bg-muted text-muted-foreground">Already monitored</Badge> : statusBadge('discovered')}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Scan History */}
            {(scans?.length || 0) > 0 && (
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Scan History</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>IP Range</TableHead><TableHead>Type</TableHead><TableHead>Found</TableHead><TableHead>Added</TableHead><TableHead>Status</TableHead><TableHead>Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {scans?.map(s => (
                        <TableRow key={s.id}>
                          <TableCell className="text-xs font-mono">{s.ip_range}</TableCell>
                          <TableCell><Badge variant="outline" className="text-xs">{s.scan_type}</Badge></TableCell>
                          <TableCell>{s.devices_found}</TableCell>
                          <TableCell>{s.devices_added}</TableCell>
                          <TableCell>{statusBadge(s.status)}</TableCell>
                          <TableCell className="text-xs">{format(new Date(s.created_at), 'dd MMM HH:mm')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Tickets Tab */}
          <TabsContent value="tickets" className="space-y-4">
            {/* SLA Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card><CardContent className="p-3 text-center">
                <p className="text-2xl font-bold text-primary">{tickets?.length || 0}</p>
                <p className="text-xs text-muted-foreground">Total Tickets</p>
              </CardContent></Card>
              <Card><CardContent className="p-3 text-center">
                <p className="text-2xl font-bold text-blue-600">{openTickets.length}</p>
                <p className="text-xs text-muted-foreground">Open</p>
              </CardContent></Card>
              <Card><CardContent className="p-3 text-center">
                <p className="text-2xl font-bold text-red-600">{breachedTickets.length}</p>
                <p className="text-xs text-muted-foreground">SLA Breached</p>
              </CardContent></Card>
              <Card><CardContent className="p-3 text-center">
                <p className={`text-2xl font-bold ${slaCompliance >= 90 ? 'text-green-600' : slaCompliance >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>{slaCompliance}%</p>
                <p className="text-xs text-muted-foreground">SLA Compliance</p>
              </CardContent></Card>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticket</TableHead><TableHead>Priority</TableHead><TableHead>Status</TableHead>
                      <TableHead>SLA</TableHead><TableHead>Response</TableHead><TableHead>Assigned</TableHead>
                      <TableHead>Created</TableHead><TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!tickets?.length ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No tickets yet</TableCell></TableRow>
                    ) : tickets.map(t => {
                      const sla = getSLAInfo(t);
                      return (
                        <TableRow key={t.id}>
                          <TableCell>
                            <p className="text-sm font-medium">{t.title}</p>
                            <p className="text-[10px] text-muted-foreground">{t.ticket_number} • {t.source === 'auto_alert' ? '⚡ Auto' : 'Manual'}</p>
                          </TableCell>
                          <TableCell>{severityBadge(t.priority)}</TableCell>
                          <TableCell>{statusBadge(t.status)}</TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              {slaBadge(sla.status)}
                              {t.status !== 'resolved' && t.status !== 'closed' && (
                                <p className="text-[10px] text-muted-foreground">
                                  {sla.remainingHours > 0 ? `${sla.remainingHours.toFixed(1)}h left` : `${Math.abs(sla.remainingHours).toFixed(1)}h overdue`}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{slaBadge(sla.responseStatus)}</TableCell>
                          <TableCell className="text-xs">
                            {(() => {
                              const list = assigneesByTicket[t.id] || [];
                              if (list.length === 0) return <span className="text-muted-foreground">—</span>;
                              const first = list[0].name;
                              return (
                                <div className="flex items-center gap-1">
                                  <span>{first}</span>
                                  {list.length > 1 && <Badge variant="secondary" className="text-[9px] h-4 px-1">+{list.length - 1}</Badge>}
                                </div>
                              );
                            })()}
                          </TableCell>
                          <TableCell className="text-xs">{format(new Date(t.created_at), 'dd MMM HH:mm')}</TableCell>
                          <TableCell>
                            <div className="flex gap-1 flex-wrap">
                              <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => setAssignTicketId(t.id)}>
                                <Users className="w-3 h-3 mr-1" />Assign
                              </Button>
                              {t.status === 'open' && (
                                <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => updateTicket.mutate({ id: t.id, status: 'in_progress', first_response_at: t.first_response_at || new Date().toISOString() } as any)}>
                                  Start
                                </Button>
                              )}
                              {(t.status === 'open' || t.status === 'in_progress') && (
                                <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => updateTicket.mutate({ id: t.id, status: 'resolved', resolved_at: new Date().toISOString() } as any)}>
                                  Resolve
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Servers Tab */}
          <TabsContent value="servers" className="space-y-3">
            <div className="grid md:grid-cols-2 gap-3">
              {simulatedServers.map((s: any) => (
                <Card key={s.id} className={`border-l-4 ${s.status === 'healthy' ? 'border-l-green-500' : s.status === 'warning' ? 'border-l-yellow-500' : 'border-l-red-500'}`}>
                  <CardHeader className="pb-2 pt-3 px-4">
                    <div className="flex items-center justify-between">
                      <div><CardTitle className="text-sm">{s.hostname}</CardTitle><CardDescription className="text-xs">{s.ip_address} • {s.os}</CardDescription></div>
                      {statusBadge(s.status)}
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-3 space-y-2">
                    <UsageBar value={Number(s.cpu_usage)} label="CPU" icon={<Cpu className="w-3 h-3" />} />
                    <UsageBar value={Number(s.ram_usage)} label="RAM" icon={<MemoryStick className="w-3 h-3" />} />
                    <UsageBar value={Number(s.disk_usage)} label="Disk" icon={<Database className="w-3 h-3" />} />
                    <div className="flex items-center gap-1 text-xs text-muted-foreground pt-1"><Clock className="w-3 h-3" /> Uptime: {Math.floor(Number(s.uptime_hours) / 24)}d</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Backups Tab */}
          <TabsContent value="backups">
            <Card><CardContent className="p-0">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Backup</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead><TableHead>Size</TableHead><TableHead>Last Run</TableHead><TableHead>Destination</TableHead>
                </TableRow></TableHeader>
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
            </CardContent></Card>
          </TabsContent>

          {/* Network Tab */}
          <TabsContent value="network">
            <Card><CardContent className="p-0">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Device</TableHead><TableHead>Type</TableHead><TableHead>IP</TableHead><TableHead>Status</TableHead><TableHead>Uptime</TableHead><TableHead>Bandwidth</TableHead><TableHead>Latency</TableHead><TableHead>Loss</TableHead>
                </TableRow></TableHeader>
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
            </CardContent></Card>
          </TabsContent>

          {/* Alerts Tab */}
          <TabsContent value="alerts">
            <Card><CardContent className="p-0">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Alert</TableHead><TableHead>Type</TableHead><TableHead>Severity</TableHead><TableHead>Status</TableHead><TableHead>Time</TableHead><TableHead>Actions</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {simulatedAlerts.map((a: any) => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <p className="font-medium text-sm">{a.title}</p>
                        <p className="text-xs text-muted-foreground">{a.description}</p>
                      </TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{(a.alert_type || '').replace(/_/g, ' ')}</Badge></TableCell>
                      <TableCell>{severityBadge(a.severity)}</TableCell>
                      <TableCell>{statusBadge(a.status)}</TableCell>
                      <TableCell className="text-xs">{format(new Date(a.created_at), 'dd MMM, HH:mm')}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {a.status === 'active' && (alerts?.length || 0) > 0 && (
                            <>
                              <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => acknowledgeAlert.mutate(a.id)}><Eye className="w-3 h-3 mr-1" />Ack</Button>
                              <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => resolveAlert.mutate(a.id)}><Check className="w-3 h-3 mr-1" />Resolve</Button>
                              {!a.auto_task_created && (
                                <Button size="sm" variant="default" className="h-6 text-xs" onClick={() => handleAutoCreateTicket(a)}>
                                  <Zap className="w-3 h-3 mr-1" />Ticket
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent></Card>
          </TabsContent>

        </Tabs>

        {/* Add Device Dialog */}
        <Dialog open={showAddDevice} onOpenChange={o => { if (!o) { setShowAddDevice(false); setCreatedDevice(null); setForm({}); } }}>
          <DialogContent className="max-w-lg">
            {createdDevice ? (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" /> Device Added Successfully
                  </DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                  <strong>{createdDevice.device_name}</strong> has been added. Set up the monitoring agent to start collecting data.
                </p>
                <AgentSetupPanel
                  deviceId={createdDevice.id}
                  deviceName={createdDevice.device_name}
                  apiKey={createdDevice.api_key}
                  ipAddress={createdDevice.ip_address}
                  lastMetricAt={null}
                  status="pending"
                  agentVersion={null}
                  compact
                />
                <Button variant="outline" onClick={() => { setShowAddDevice(false); setCreatedDevice(null); }}>
                  Done
                </Button>
              </>
            ) : (
              <>
                <DialogHeader><DialogTitle>Add Device</DialogTitle></DialogHeader>
                {deviceFormFields}
                <Button onClick={handleAddDevice} disabled={!form.device_name || createDevice.isPending} className="mt-2">
                  {createDevice.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />} Add Device
                </Button>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Device Dialog */}
        <Dialog open={!!editDevice} onOpenChange={o => { if (!o) { setEditDevice(null); setForm({}); } }}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Edit Device Configuration</DialogTitle></DialogHeader>
            {deviceFormFields}
            <Button onClick={handleUpdateDevice} disabled={updateDevice.isPending} className="mt-2">
              {updateDevice.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Settings className="w-4 h-4 mr-1" />} Update Device
            </Button>
          </DialogContent>
        </Dialog>

        {/* Create Ticket Dialog */}
        <Dialog open={showCreateTicket} onOpenChange={setShowCreateTicket}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Create IT Ticket</DialogTitle></DialogHeader>
            <div className="grid gap-3">
              <div><Label>Title *</Label><Input value={ticketForm.title || ''} onChange={e => setTicketForm(f => ({ ...f, title: e.target.value }))} placeholder="Server down - prod-web-01" /></div>
              <div><Label>Description</Label><Input value={ticketForm.description || ''} onChange={e => setTicketForm(f => ({ ...f, description: e.target.value }))} placeholder="Details..." /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Priority</Label>
                  <Select value={ticketForm.priority || 'medium'} onValueChange={v => setTicketForm(f => ({ ...f, priority: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="critical">Critical (2h SLA)</SelectItem>
                      <SelectItem value="high">High (4h SLA)</SelectItem>
                      <SelectItem value="medium">Medium (8h SLA)</SelectItem>
                      <SelectItem value="low">Low (24h SLA)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Client</Label>
                  <Select value={ticketForm.client_id || ''} onValueChange={v => setTicketForm(f => ({ ...f, client_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{clients?.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={() => {
                createTicket.mutate({ title: ticketForm.title, description: ticketForm.description, priority: ticketForm.priority || 'medium', client_id: ticketForm.client_id } as any, {
                  onSuccess: () => { setShowCreateTicket(false); setTicketForm({}); },
                });
              }} disabled={!ticketForm.title || createTicket.isPending}>
                {createTicket.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Ticket className="w-4 h-4 mr-1" />} Create Ticket
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <AssignEngineersDialog
          ticketId={assignTicketId}
          open={!!assignTicketId}
          onOpenChange={(o) => !o && setAssignTicketId(null)}
        />
      </div>
    </MainLayout>
  );
};

export default ITOperations;
