import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Headphones, Mic, Volume2, PhoneForwarded, PhoneOff, RefreshCw, AlertTriangle, Users, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface LiveCall {
  id: string;
  direction: string;
  from_number: string | null;
  to_number: string | null;
  status: string;
  started_at: string;
  current_agent_extension: string | null;
  queue_id: string | null;
  wait_time_seconds: number | null;
  sla_breached: boolean;
  duration_seconds: number;
}
interface Presence {
  extension: string;
  user_id: string | null;
  status: string;
  last_seen_at: string;
  current_call_id: string | null;
  agent_name?: string;
}
interface QueueRow { id: string; name: string; sla_seconds: number; }

const STATUS_COLORS: Record<string, string> = {
  available: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
  on_call: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30',
  away: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
  busy: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
  offline: 'bg-muted text-muted-foreground border-border',
};

export default function ContactCenterMonitor() {
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();
  const [calls, setCalls] = useState<LiveCall[]>([]);
  const [agents, setAgents] = useState<Presence[]>([]);
  const [queues, setQueues] = useState<QueueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [transferOpen, setTransferOpen] = useState<LiveCall | null>(null);
  const [transferTo, setTransferTo] = useState('');
  const [transferMode, setTransferMode] = useState<'transfer_blind' | 'transfer_attended'>('transfer_blind');

  const fetchAll = async () => {
    if (!tenantId) return;
    setLoading(true);
    const [callsRes, presRes, qRes, profRes] = await Promise.all([
      supabase.from('calls').select('id, direction, from_number, to_number, status, started_at, current_agent_extension, queue_id, wait_time_seconds, sla_breached, duration_seconds')
        .eq('tenant_id', tenantId).in('status', ['ringing', 'in_progress', 'queued']).order('started_at', { ascending: false }).limit(50),
      supabase.from('agent_presence').select('extension, user_id, status, last_seen_at, current_call_id').eq('tenant_id', tenantId),
      supabase.from('call_queues').select('id, name, sla_seconds').eq('tenant_id', tenantId),
      supabase.from('profiles').select('id, full_name').eq('tenant_id', tenantId),
    ]);
    setCalls((callsRes.data || []) as LiveCall[]);
    const profMap = new Map((profRes.data || []).map((p: any) => [p.id, p.full_name]));
    setAgents(((presRes.data || []) as Presence[]).map(p => ({ ...p, agent_name: p.user_id ? profMap.get(p.user_id) : undefined })));
    setQueues((qRes.data || []) as QueueRow[]);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, [tenantId]);

  // Realtime: calls + presence
  useEffect(() => {
    if (!tenantId) return;
    const ch = supabase.channel('cc-monitor')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'calls', filter: `tenant_id=eq.${tenantId}` }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agent_presence', filter: `tenant_id=eq.${tenantId}` }, fetchAll)
      .subscribe();
    const tick = setInterval(fetchAll, 15000);
    return () => { supabase.removeChannel(ch); clearInterval(tick); };
  }, [tenantId]);

  const supervise = async (action: string, call: LiveCall, extra: Record<string, any> = {}) => {
    const { data, error } = await supabase.functions.invoke('pbx-supervisor', {
      body: { action, target_extension: call.current_agent_extension, target_call_id: call.id, ...extra },
    });
    if (error || (data as any)?.error) {
      toast({ title: 'Supervisor action failed', description: error?.message || (data as any)?.error, variant: 'destructive' });
    } else {
      toast({ title: `${action} sent`, description: (data as any)?.result || 'OK' });
    }
  };

  const queueStats = queues.map(q => {
    const queued = calls.filter(c => c.queue_id === q.id && c.status === 'queued');
    const inProg = calls.filter(c => c.queue_id === q.id && c.status === 'in_progress');
    const breaches = queued.filter(c => (c.wait_time_seconds || 0) > q.sla_seconds).length;
    const avgWait = queued.length ? Math.round(queued.reduce((s, c) => s + (c.wait_time_seconds || 0), 0) / queued.length) : 0;
    return { ...q, queued: queued.length, inProg: inProg.length, breaches, avgWait };
  });

  return (
    <MainLayout>
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Contact Center · Live Monitor</h1>
            <p className="text-sm text-muted-foreground">Realtime queues, agents and supervisor controls</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchAll} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        {/* Queue strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {queueStats.map(q => (
            <Card key={q.id} className="p-4">
              <div className="text-xs text-muted-foreground">{q.name}</div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-2xl font-semibold">{q.queued}</span>
                <span className="text-xs text-muted-foreground">waiting</span>
              </div>
              <div className="mt-2 flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{q.avgWait}s avg</span>
                <span className="flex items-center gap-1"><Users className="h-3 w-3" />{q.inProg} active</span>
                {q.breaches > 0 && <Badge variant="destructive" className="text-[9px] gap-0.5"><AlertTriangle className="h-2.5 w-2.5" />{q.breaches} SLA</Badge>}
              </div>
            </Card>
          ))}
          {queueStats.length === 0 && (
            <Card className="p-4 col-span-full text-sm text-muted-foreground">No queues configured. Create them in Telephony Settings.</Card>
          )}
        </div>

        {/* Active calls */}
        <Card className="p-4">
          <div className="text-sm font-semibold mb-3">Active Calls</div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-muted-foreground border-b">
                <tr>
                  <th className="text-left py-2 px-2">Direction</th>
                  <th className="text-left py-2 px-2">From → To</th>
                  <th className="text-left py-2 px-2">Agent</th>
                  <th className="text-left py-2 px-2">Status</th>
                  <th className="text-left py-2 px-2">Duration</th>
                  <th className="text-left py-2 px-2">Wait</th>
                  <th className="text-right py-2 px-2">Supervisor</th>
                </tr>
              </thead>
              <tbody>
                {calls.map(c => (
                  <tr key={c.id} className="border-b hover:bg-muted/30">
                    <td className="py-1.5 px-2 capitalize">{c.direction}</td>
                    <td className="py-1.5 px-2 font-mono">{c.from_number || '—'} → {c.to_number || '—'}</td>
                    <td className="py-1.5 px-2">{c.current_agent_extension || <span className="text-muted-foreground">unassigned</span>}</td>
                    <td className="py-1.5 px-2">
                      <Badge variant="outline" className="text-[9px]">{c.status}</Badge>
                      {c.sla_breached && <Badge variant="destructive" className="text-[9px] ml-1">SLA</Badge>}
                    </td>
                    <td className="py-1.5 px-2">{c.duration_seconds || 0}s</td>
                    <td className="py-1.5 px-2">{c.wait_time_seconds || 0}s</td>
                    <td className="py-1.5 px-2 text-right">
                      <div className="inline-flex gap-1">
                        <Button size="sm" variant="ghost" title="Listen (spy)" onClick={() => supervise('spy', c)} disabled={!c.current_agent_extension}>
                          <Headphones className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" title="Whisper to agent" onClick={() => supervise('whisper', c)} disabled={!c.current_agent_extension}>
                          <Mic className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" title="Barge in (3-way)" onClick={() => supervise('barge', c)} disabled={!c.current_agent_extension}>
                          <Volume2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" title="Transfer" onClick={() => { setTransferOpen(c); setTransferTo(''); }}>
                          <PhoneForwarded className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" title="Force hangup" onClick={() => supervise('hangup', c)}>
                          <PhoneOff className="h-3.5 w-3.5 text-rose-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {calls.length === 0 && (
                  <tr><td colSpan={7} className="py-6 text-center text-muted-foreground">No active calls</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Agents */}
        <Card className="p-4">
          <div className="text-sm font-semibold mb-3">Agent Presence</div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {agents.map(a => (
              <div key={a.extension} className={`p-2 rounded-md border text-xs ${STATUS_COLORS[a.status] || STATUS_COLORS.offline}`}>
                <div className="font-mono text-[11px]">Ext {a.extension}</div>
                <div className="font-medium truncate">{a.agent_name || '—'}</div>
                <div className="capitalize text-[10px] mt-1">{a.status.replace('_', ' ')}</div>
                <div className="text-[9px] opacity-70">{formatDistanceToNow(new Date(a.last_seen_at), { addSuffix: true })}</div>
              </div>
            ))}
            {agents.length === 0 && <div className="col-span-full text-xs text-muted-foreground py-4 text-center">No agent presence data yet</div>}
          </div>
        </Card>
      </div>

      {/* Transfer dialog */}
      <Dialog open={!!transferOpen} onOpenChange={(o) => !o && setTransferOpen(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Transfer Call</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Button size="sm" variant={transferMode === 'transfer_blind' ? 'default' : 'outline'} onClick={() => setTransferMode('transfer_blind')}>Blind</Button>
              <Button size="sm" variant={transferMode === 'transfer_attended' ? 'default' : 'outline'} onClick={() => setTransferMode('transfer_attended')}>Warm</Button>
            </div>
            <Input placeholder="Target extension or external number" value={transferTo} onChange={e => setTransferTo(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransferOpen(null)}>Cancel</Button>
            <Button disabled={!transferTo} onClick={async () => {
              if (transferOpen) await supervise(transferMode, transferOpen, { transfer_to: transferTo });
              setTransferOpen(null);
            }}>Transfer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
