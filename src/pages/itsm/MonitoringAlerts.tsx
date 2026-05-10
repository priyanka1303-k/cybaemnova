import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMonitoringAlerts, useAcknowledgeAlert, useResolveAlert } from '@/hooks/useMonitoringAlerts';
import { formatDistanceToNow } from 'date-fns';

const SEV_TONE: Record<string, string> = {
  critical: 'bg-destructive/15 text-destructive border-destructive/30',
  high: 'bg-orange-500/15 text-orange-700 border-orange-500/30',
  medium: 'bg-yellow-500/15 text-yellow-700 border-yellow-500/30',
  low: 'bg-muted text-muted-foreground',
};

const STATUS_TONE: Record<string, string> = {
  active: 'bg-destructive/15 text-destructive',
  acknowledged: 'bg-yellow-500/15 text-yellow-700',
  resolved: 'bg-emerald-500/15 text-emerald-600',
};

const MonitoringAlerts: React.FC = () => {
  const { data: alerts = [], isLoading } = useMonitoringAlerts();
  const ack = useAcknowledgeAlert();
  const resolve = useResolveAlert();
  const [statusFilter, setStatusFilter] = useState('active');
  const [sevFilter, setSevFilter] = useState('all');

  const filtered = useMemo(() => alerts.filter(a => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (sevFilter !== 'all' && a.severity !== sevFilter) return false;
    return true;
  }), [alerts, statusFilter, sevFilter]);

  const stats = useMemo(() => ({
    active: alerts.filter(a => a.status === 'active').length,
    critical: alerts.filter(a => a.status === 'active' && a.severity === 'critical').length,
    ack: alerts.filter(a => a.status === 'acknowledged').length,
    resolved24h: alerts.filter(a => a.status === 'resolved' && a.resolved_at && Date.now() - new Date(a.resolved_at).getTime() < 86400000).length,
  }), [alerts]);

  return (
    <ItsmPageShell
      title="Monitoring Alerts"
      description="Real-time infrastructure and security alerts"
      icon={<AlertTriangle className="h-6 w-6 text-primary" />}
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-sm text-muted-foreground">Active</div><div className="text-2xl font-bold mt-1">{stats.active}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">Critical</div><div className="text-2xl font-bold mt-1 text-destructive">{stats.critical}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">Acknowledged</div><div className="text-2xl font-bold mt-1">{stats.ack}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">Resolved 24h</div><div className="text-2xl font-bold mt-1">{stats.resolved24h}</div></Card>
      </div>

      <Card className="p-3 mt-4 flex flex-wrap gap-2">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{['all','active','acknowledged','resolved'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={sevFilter} onValueChange={setSevFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{['all','critical','high','medium','low'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
        </Select>
      </Card>

      <div className="mt-4 space-y-2">
        {isLoading ? (
          <Card className="p-6 text-center text-muted-foreground">Loading…</Card>
        ) : filtered.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">No alerts match the current filter.</Card>
        ) : filtered.map(a => (
          <Card key={a.id} className={`p-4 border-l-4 ${SEV_TONE[a.severity] ?? ''}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold">{a.title}</span>
                  <Badge variant="outline" className="text-xs">{a.alert_type}</Badge>
                  <span className={`text-xs px-2 py-0.5 rounded ${STATUS_TONE[a.status] ?? ''}`}>{a.status}</span>
                </div>
                {a.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{a.description}</p>}
                <div className="text-xs text-muted-foreground mt-2">
                  {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })} · severity: {a.severity}
                </div>
              </div>
              {a.status === 'active' && (
                <Button size="sm" variant="outline" onClick={() => ack.mutate(a.id)}><Check className="h-3.5 w-3.5 mr-1" /> Ack</Button>
              )}
              {a.status !== 'resolved' && (
                <Button size="sm" onClick={() => resolve.mutate(a.id)}><X className="h-3.5 w-3.5 mr-1" /> Resolve</Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </ItsmPageShell>
  );
};

export default MonitoringAlerts;
