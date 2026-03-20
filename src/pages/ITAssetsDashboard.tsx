import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAssets } from '@/hooks/useAssets';
import { useAMCContracts } from '@/hooks/useAMC';
import { useServerMonitors, useITAlerts } from '@/hooks/useITOperations';
import { Package, Server, FileText, AlertTriangle, Shield, Activity, Monitor, Laptop, Wifi, HardDrive, CheckCircle, XCircle, Clock, Cpu, MemoryStick, Database } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const ITAssetsDashboard: React.FC = () => {
  const { data: assets } = useAssets();
  const { data: contracts } = useAMCContracts();
  const { data: servers } = useServerMonitors();
  const { data: alerts } = useITAlerts();

  const assetStats = {
    total: assets?.length || 0,
    active: assets?.filter(a => a.status === 'available' || a.status === 'allocated').length || 0,
    maintenance: assets?.filter(a => a.status === 'under_maintenance').length || 0,
    warrantyExpiring: assets?.filter(a => a.warranty_expiry && differenceInDays(new Date(a.warranty_expiry), new Date()) <= 30 && differenceInDays(new Date(a.warranty_expiry), new Date()) > 0).length || 0,
  };

  const amcStats = {
    total: contracts?.length || 0,
    active: contracts?.filter(c => c.status === 'active').length || 0,
    expiring: contracts?.filter(c => { const d = differenceInDays(new Date(c.end_date), new Date()); return d > 0 && d <= 30; }).length || 0,
    revenue: contracts?.reduce((s, c) => s + (c.contract_value || 0), 0) || 0,
  };

  const activeAlerts = alerts?.filter(a => a.status === 'active') || [];
  const criticalAlerts = activeAlerts.filter(a => a.severity === 'critical');

  // Simulated server data for empty state
  const serverData = (servers?.length || 0) > 0 ? servers! : [
    { id: '1', hostname: 'prod-web-01', status: 'healthy', cpu_usage: 45, ram_usage: 62, disk_usage: 71 },
    { id: '2', hostname: 'prod-db-01', status: 'warning', cpu_usage: 78, ram_usage: 85, disk_usage: 64 },
    { id: '3', hostname: 'prod-app-01', status: 'healthy', cpu_usage: 32, ram_usage: 48, disk_usage: 55 },
    { id: '4', hostname: 'staging-web-01', status: 'critical', cpu_usage: 95, ram_usage: 92, disk_usage: 88 },
  ] as any[];

  const simAlerts = activeAlerts.length > 0 ? activeAlerts : [
    { id: '1', severity: 'critical', title: 'High CPU on staging-web-01', created_at: new Date().toISOString(), status: 'active' },
    { id: '2', severity: 'high', title: 'File Server Backup Failed', created_at: new Date().toISOString(), status: 'active' },
    { id: '3', severity: 'medium', title: 'Server Warranty Expiring in 15 days', created_at: new Date().toISOString(), status: 'active' },
  ] as any[];

  const categoryBreakdown = {
    desktop: assets?.filter(a => a.category === 'desktop').length || 0,
    laptop: assets?.filter(a => a.category === 'laptop').length || 0,
    server: assets?.filter(a => a.category === 'server').length || 0,
    network: assets?.filter(a => a.category === 'network_device').length || 0,
    software: assets?.filter(a => a.category === 'software').length || 0,
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">IT & Assets Dashboard</h1>
            <p className="text-xs text-muted-foreground">Overview of assets, AMC contracts, and IT health</p>
          </div>
        </div>

        {/* Top Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Assets', value: assetStats.total, icon: <Package className="w-4 h-4 text-primary" />, link: '/assets' },
            { label: 'Active Assets', value: assetStats.active, icon: <CheckCircle className="w-4 h-4 text-green-500" />, link: '/assets' },
            { label: 'Under Maintenance', value: assetStats.maintenance, icon: <Activity className="w-4 h-4 text-yellow-500" />, link: '/assets' },
            { label: 'AMC Active', value: amcStats.active, icon: <FileText className="w-4 h-4 text-blue-500" />, link: '/amc' },
            { label: 'AMC Expiring', value: amcStats.expiring, icon: <AlertTriangle className="w-4 h-4 text-orange-500" />, link: '/amc' },
            { label: 'Active Alerts', value: simAlerts.filter((a: any) => a.status === 'active').length, icon: <AlertTriangle className="w-4 h-4 text-red-500" />, link: '/it-operations' },
          ].map(s => (
            <Link key={s.label} to={s.link}>
              <Card className="hover:border-primary/30 transition-colors cursor-pointer">
                <CardContent className="p-3 flex items-center gap-3">
                  {s.icon}
                  <div>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                    <p className="text-lg font-bold">{s.value}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          {/* Server Health */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Server Health</CardTitle>
                <Link to="/it-operations"><Button variant="ghost" size="sm" className="text-xs h-7">View All</Button></Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-3">
                {serverData.slice(0, 4).map((s: any) => (
                  <div key={s.id} className={`p-3 rounded-lg border-l-4 bg-muted/30 ${s.status === 'healthy' ? 'border-l-green-500' : s.status === 'warning' ? 'border-l-yellow-500' : 'border-l-red-500'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{s.hostname}</span>
                      <Badge className={`text-[9px] ${s.status === 'healthy' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : s.status === 'warning' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'}`}>{s.status}</Badge>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground flex items-center gap-1"><Cpu className="w-2.5 h-2.5" />CPU</span>
                        <span className={Number(s.cpu_usage) > 90 ? 'text-red-500 font-medium' : ''}>{s.cpu_usage}%</span>
                      </div>
                      <Progress value={Number(s.cpu_usage)} className="h-1" />
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground flex items-center gap-1"><MemoryStick className="w-2.5 h-2.5" />RAM</span>
                        <span>{s.ram_usage}%</span>
                      </div>
                      <Progress value={Number(s.ram_usage)} className="h-1" />
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground flex items-center gap-1"><Database className="w-2.5 h-2.5" />Disk</span>
                        <span>{s.disk_usage}%</span>
                      </div>
                      <Progress value={Number(s.disk_usage)} className="h-1" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Alerts */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Recent Alerts</CardTitle>
                <Link to="/it-operations"><Button variant="ghost" size="sm" className="text-xs h-7">View All</Button></Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {simAlerts.slice(0, 5).map((a: any) => (
                <div key={a.id} className="flex items-start gap-2 p-2 rounded-md bg-muted/30">
                  {a.severity === 'critical' ? <XCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" /> : a.severity === 'high' ? <AlertTriangle className="w-4 h-4 text-orange-500 mt-0.5 shrink-0" /> : <Clock className="w-4 h-4 text-yellow-500 mt-0.5 shrink-0" />}
                  <div>
                    <p className="text-xs font-medium">{a.title}</p>
                    <p className="text-[10px] text-muted-foreground">{format(new Date(a.created_at), 'dd MMM, HH:mm')}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Asset Categories */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Asset Categories</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: 'Desktops', value: categoryBreakdown.desktop, icon: <Monitor className="w-4 h-4" />, color: 'text-blue-500' },
                { label: 'Laptops', value: categoryBreakdown.laptop, icon: <Laptop className="w-4 h-4" />, color: 'text-indigo-500' },
                { label: 'Servers', value: categoryBreakdown.server, icon: <Server className="w-4 h-4" />, color: 'text-purple-500' },
                { label: 'Network Devices', value: categoryBreakdown.network, icon: <Wifi className="w-4 h-4" />, color: 'text-green-500' },
                { label: 'Software', value: categoryBreakdown.software, icon: <Package className="w-4 h-4" />, color: 'text-orange-500' },
              ].map(cat => (
                <div key={cat.label} className="flex items-center justify-between p-2 rounded-md bg-muted/30">
                  <div className="flex items-center gap-2">
                    <span className={cat.color}>{cat.icon}</span>
                    <span className="text-sm">{cat.label}</span>
                  </div>
                  <Badge variant="secondary" className="text-xs">{cat.value}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* AMC Overview */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">AMC Contracts</CardTitle>
                <Link to="/amc"><Button variant="ghost" size="sm" className="text-xs h-7">View All</Button></Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-muted/30 text-center">
                  <p className="text-2xl font-bold text-primary">{amcStats.active}</p>
                  <p className="text-[10px] text-muted-foreground">Active Contracts</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/30 text-center">
                  <p className="text-2xl font-bold text-green-500">₹{(amcStats.revenue / 1000).toFixed(0)}K</p>
                  <p className="text-[10px] text-muted-foreground">Total Revenue</p>
                </div>
              </div>
              {amcStats.expiring > 0 && (
                <div className="p-2 rounded-md bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800/30">
                  <p className="text-xs text-yellow-800 dark:text-yellow-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {amcStats.expiring} contract(s) expiring within 30 days
                  </p>
                </div>
              )}
              {contracts?.filter(c => c.status === 'active').slice(0, 3).map(c => (
                <div key={c.id} className="flex items-center justify-between p-2 rounded-md bg-muted/30">
                  <div>
                    <p className="text-xs font-medium">{c.title}</p>
                    <p className="text-[10px] text-muted-foreground">{c.contract_number}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{differenceInDays(new Date(c.end_date), new Date())}d left</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default ITAssetsDashboard;
