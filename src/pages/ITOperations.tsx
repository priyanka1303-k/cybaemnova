import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useServerMonitors, useBackupMonitors, useSecurityMonitors, useNetworkMonitors, useITAlerts, useAcknowledgeAlert, useResolveAlert } from '@/hooks/useITOperations';
import { Server, HardDrive, Shield, Wifi, Bell, AlertTriangle, CheckCircle, XCircle, Activity, Cpu, MemoryStick, Database, Clock, Eye, Check } from 'lucide-react';
import { format } from 'date-fns';

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    healthy: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    offline: 'bg-muted text-muted-foreground',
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

const ITOperations: React.FC = () => {
  const { data: servers } = useServerMonitors();
  const { data: backups } = useBackupMonitors();
  const { data: security } = useSecurityMonitors();
  const { data: network } = useNetworkMonitors();
  const { data: alerts } = useITAlerts();
  const acknowledgeAlert = useAcknowledgeAlert();
  const resolveAlert = useResolveAlert();

  const activeAlerts = alerts?.filter(a => a.status === 'active') || [];
  const healthyServers = servers?.filter(s => s.status === 'healthy').length || 0;
  const totalServers = servers?.length || 0;
  const failedBackups = backups?.filter(b => b.status === 'failed').length || 0;

  // Simulated data for when DB is empty
  const hasData = (servers?.length || 0) > 0;

  const simulatedServers = hasData ? servers! : [
    { id: '1', hostname: 'prod-web-01', ip_address: '10.0.1.10', os: 'Ubuntu 22.04', status: 'healthy', cpu_usage: 45, ram_usage: 62, disk_usage: 71, uptime_hours: 2160, last_checked_at: new Date().toISOString() },
    { id: '2', hostname: 'prod-db-01', ip_address: '10.0.1.20', os: 'CentOS 8', status: 'warning', cpu_usage: 78, ram_usage: 85, disk_usage: 64, uptime_hours: 720, last_checked_at: new Date().toISOString() },
    { id: '3', hostname: 'prod-app-01', ip_address: '10.0.1.30', os: 'Windows Server 2022', status: 'healthy', cpu_usage: 32, ram_usage: 48, disk_usage: 55, uptime_hours: 4320, last_checked_at: new Date().toISOString() },
    { id: '4', hostname: 'staging-web-01', ip_address: '10.0.2.10', os: 'Ubuntu 22.04', status: 'critical', cpu_usage: 95, ram_usage: 92, disk_usage: 88, uptime_hours: 48, last_checked_at: new Date().toISOString() },
  ] as any[];

  const simulatedBackups = (backups?.length || 0) > 0 ? backups! : [
    { id: '1', backup_name: 'DB Full Backup', backup_type: 'full', status: 'success', size_gb: 45.2, last_backup_at: new Date(Date.now() - 3600000).toISOString(), destination: 'S3 Bucket' },
    { id: '2', backup_name: 'App Config Backup', backup_type: 'incremental', status: 'success', size_gb: 2.1, last_backup_at: new Date(Date.now() - 7200000).toISOString(), destination: 'Azure Blob' },
    { id: '3', backup_name: 'File Server Backup', backup_type: 'full', status: 'failed', size_gb: null, last_backup_at: new Date(Date.now() - 86400000).toISOString(), destination: 'Local NAS', error_message: 'Disk space insufficient' },
  ] as any[];

  const simulatedNetwork = (network?.length || 0) > 0 ? network! : [
    { id: '1', device_name: 'Core Switch', device_type: 'switch', ip_address: '10.0.0.1', status: 'healthy', uptime_percent: 99.99, bandwidth_mbps: 850, latency_ms: 0.5, packet_loss_percent: 0 },
    { id: '2', device_name: 'Edge Router', device_type: 'router', ip_address: '10.0.0.2', status: 'healthy', uptime_percent: 99.95, bandwidth_mbps: 420, latency_ms: 2.1, packet_loss_percent: 0.01 },
    { id: '3', device_name: 'WiFi AP Floor 2', device_type: 'access_point', ip_address: '10.0.3.10', status: 'warning', uptime_percent: 97.5, bandwidth_mbps: 120, latency_ms: 8.5, packet_loss_percent: 1.2 },
  ] as any[];

  const simulatedAlerts = (alerts?.length || 0) > 0 ? alerts! : [
    { id: '1', alert_type: 'server_down', severity: 'critical', status: 'active', title: 'High CPU on staging-web-01', description: 'CPU usage exceeded 95% threshold', created_at: new Date(Date.now() - 600000).toISOString() },
    { id: '2', alert_type: 'backup_failure', severity: 'high', status: 'active', title: 'File Server Backup Failed', description: 'Disk space insufficient on NAS', created_at: new Date(Date.now() - 3600000).toISOString() },
    { id: '3', alert_type: 'warranty_expiry', severity: 'medium', status: 'acknowledged', title: 'Server Warranty Expiring', description: 'prod-db-01 warranty expires in 15 days', created_at: new Date(Date.now() - 86400000).toISOString() },
  ] as any[];

  return (
    <MainLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-lg font-bold">IT Operations</h1>
          <p className="text-xs text-muted-foreground">Monitor servers, backups, security, and network infrastructure</p>
        </div>

        {/* Health Overview */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Servers', value: `${hasData ? healthyServers : 3}/${hasData ? totalServers : 4}`, sub: 'healthy', icon: <Server className="w-4 h-4 text-primary" /> },
            { label: 'Backups', value: hasData ? `${(backups?.length || 0) - failedBackups}/${backups?.length || 0}` : '2/3', sub: 'passed', icon: <HardDrive className="w-4 h-4 text-green-500" /> },
            { label: 'Network', value: `${simulatedNetwork.filter(n => n.status === 'healthy').length}/${simulatedNetwork.length}`, sub: 'online', icon: <Wifi className="w-4 h-4 text-blue-500" /> },
            { label: 'Active Alerts', value: simulatedAlerts.filter(a => a.status === 'active').length, sub: 'unresolved', icon: <Bell className="w-4 h-4 text-yellow-500" /> },
            { label: 'Security', value: hasData ? `${security?.filter(s => s.firewall_status === 'healthy').length || 0}` : '3', sub: 'protected', icon: <Shield className="w-4 h-4 text-green-500" /> },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-3 flex items-center gap-3">
                {s.icon}
                <div><p className="text-xs text-muted-foreground">{s.label}</p><p className="text-lg font-bold">{s.value}</p><p className="text-[10px] text-muted-foreground">{s.sub}</p></div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="servers">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="servers" className="text-xs"><Server className="w-3 h-3 mr-1" />Servers</TabsTrigger>
            <TabsTrigger value="backups" className="text-xs"><HardDrive className="w-3 h-3 mr-1" />Backups</TabsTrigger>
            <TabsTrigger value="network" className="text-xs"><Wifi className="w-3 h-3 mr-1" />Network</TabsTrigger>
            <TabsTrigger value="alerts" className="text-xs"><Bell className="w-3 h-3 mr-1" />Alerts{simulatedAlerts.filter(a => a.status === 'active').length > 0 && <Badge variant="destructive" className="ml-1 text-[9px] h-4 px-1">{simulatedAlerts.filter(a => a.status === 'active').length}</Badge>}</TabsTrigger>
          </TabsList>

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
                        <TableCell><Badge variant="outline" className="text-xs">{a.alert_type.replace('_', ' ')}</Badge></TableCell>
                        <TableCell>{severityBadge(a.severity)}</TableCell>
                        <TableCell>{statusBadge(a.status)}</TableCell>
                        <TableCell className="text-xs">{format(new Date(a.created_at), 'dd MMM, HH:mm')}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {a.status === 'active' && hasData && (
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
      </div>
    </MainLayout>
  );
};

export default ITOperations;
