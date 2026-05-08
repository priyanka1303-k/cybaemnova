import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Pause, Play, Star } from 'lucide-react';

type Strategy = 'ringall'|'rrmemory'|'leastrecent'|'fewestcalls'|'random'|'linear';

interface Queue {
  id: string;
  name: string;
  description: string | null;
  strategy: Strategy;
  timeout: number;
  retry: number;
  wrapuptime: number;
  max_wait_seconds: number;
  is_active: boolean;
}
interface QueueMember { id: string; queue_id: string; extension: string; priority: number; is_paused: boolean; }
interface IvrFlow { id: string; name: string; description: string | null; is_default: boolean; is_active: boolean; flow_data: any; }

export default function TelephonyAdvancedTabs() {
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();
  const [tab, setTab] = useState<'queues'|'ivr'|'voicemails'|'analytics'>('queues');

  return (
    <Card className="p-6 space-y-4">
      <div className="flex gap-2 border-b">
        {(['queues','ivr','voicemails','analytics'] as const).map(t => (
          <button key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize border-b-2 -mb-px ${tab===t?'border-primary text-primary':'border-transparent text-muted-foreground hover:text-foreground'}`}>
            {t === 'ivr' ? 'IVR' : t}
          </button>
        ))}
      </div>
      {tab === 'queues' && <QueuesTab tenantId={tenantId} />}
      {tab === 'ivr' && <IvrTab tenantId={tenantId} />}
      {tab === 'voicemails' && <VoicemailsTab tenantId={tenantId} />}
      {tab === 'analytics' && <AnalyticsTab tenantId={tenantId} />}
    </Card>
  );
}

// ===================== Queues =====================
function QueuesTab({ tenantId }: { tenantId: string | null }) {
  const { toast } = useToast();
  const [queues, setQueues] = useState<Queue[]>([]);
  const [members, setMembers] = useState<QueueMember[]>([]);
  const [extensions, setExtensions] = useState<{ extension: string }[]>([]);
  const [newQueue, setNewQueue] = useState({ name: '', strategy: 'rrmemory' as Strategy });
  const [activeQueue, setActiveQueue] = useState<string | null>(null);
  const [newMemberExt, setNewMemberExt] = useState('');

  const load = async () => {
    if (!tenantId) return;
    const [{ data: q }, { data: m }, { data: e }] = await Promise.all([
      supabase.from('call_queues' as any).select('*').eq('tenant_id', tenantId).order('name'),
      supabase.from('call_queue_members' as any).select('*').eq('tenant_id', tenantId),
      supabase.from('sip_extensions').select('extension').eq('tenant_id', tenantId).eq('is_active', true),
    ]);
    setQueues((q as any[]) || []);
    setMembers((m as any[]) || []);
    setExtensions((e as any[]) || []);
    if (!activeQueue && q?.[0]) setActiveQueue((q[0] as any).id);
  };
  useEffect(() => { load(); }, [tenantId]);

  const addQueue = async () => {
    if (!tenantId || !newQueue.name) return;
    const { error } = await supabase.from('call_queues' as any).insert({
      tenant_id: tenantId, name: newQueue.name, strategy: newQueue.strategy,
    });
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { setNewQueue({ name: '', strategy: 'rrmemory' }); load(); }
  };

  const updateQueue = async (id: string, patch: Partial<Queue>) => {
    const { error } = await supabase.from('call_queues' as any).update(patch).eq('id', id);
    if (error) toast({ title: 'Save failed', description: error.message, variant: 'destructive' });
    else load();
  };

  const deleteQueue = async (id: string) => {
    if (!confirm('Delete this queue?')) return;
    await supabase.from('call_queues' as any).delete().eq('id', id);
    load();
  };

  const addMember = async () => {
    if (!tenantId || !activeQueue || !newMemberExt) return;
    const { error } = await supabase.from('call_queue_members' as any).insert({
      tenant_id: tenantId, queue_id: activeQueue, extension: newMemberExt, priority: 1,
    });
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { setNewMemberExt(''); load(); }
  };

  const toggleMember = async (m: QueueMember) => {
    await supabase.from('call_queue_members' as any).update({ is_paused: !m.is_paused }).eq('id', m.id);
    load();
  };
  const removeMember = async (id: string) => {
    await supabase.from('call_queue_members' as any).delete().eq('id', id);
    load();
  };

  const active = queues.find(q => q.id === activeQueue);
  const queueMembers = members.filter(m => m.queue_id === activeQueue);

  return (
    <div className="grid grid-cols-[260px_1fr] gap-4">
      <div className="border rounded-md p-2 space-y-2">
        <div className="flex gap-1">
          <Input placeholder="New queue name" value={newQueue.name} onChange={e => setNewQueue({ ...newQueue, name: e.target.value })} />
          <Button size="icon" onClick={addQueue}><Plus className="h-4 w-4"/></Button>
        </div>
        {queues.length === 0 && <p className="text-xs text-muted-foreground p-2">No queues yet.</p>}
        {queues.map(q => (
          <button key={q.id} onClick={() => setActiveQueue(q.id)}
            className={`w-full text-left px-2 py-1.5 rounded text-sm ${activeQueue===q.id?'bg-accent':'hover:bg-accent/50'}`}>
            <div className="flex justify-between items-center">
              <span className="font-medium">{q.name}</span>
              <Badge variant="outline" className="text-[10px]">{q.strategy}</Badge>
            </div>
          </button>
        ))}
      </div>

      {!active ? (
        <div className="text-sm text-muted-foreground p-8 text-center border rounded-md">Select or create a queue to manage it.</div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Name</Label><Input value={active.name} onChange={e => updateQueue(active.id, { name: e.target.value })}/></div>
            <div>
              <Label>Strategy</Label>
              <Select value={active.strategy} onValueChange={(v) => updateQueue(active.id, { strategy: v as Strategy })}>
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ringall">Ring all</SelectItem>
                  <SelectItem value="rrmemory">Round-robin (memory)</SelectItem>
                  <SelectItem value="leastrecent">Least recent</SelectItem>
                  <SelectItem value="fewestcalls">Fewest calls</SelectItem>
                  <SelectItem value="random">Random</SelectItem>
                  <SelectItem value="linear">Linear (priority)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Ring timeout (s)</Label><Input type="number" value={active.timeout} onChange={e => updateQueue(active.id, { timeout: +e.target.value })}/></div>
            <div><Label>Retry (s)</Label><Input type="number" value={active.retry} onChange={e => updateQueue(active.id, { retry: +e.target.value })}/></div>
            <div><Label>Wrap-up (s)</Label><Input type="number" value={active.wrapuptime} onChange={e => updateQueue(active.id, { wrapuptime: +e.target.value })}/></div>
            <div><Label>Max wait (s)</Label><Input type="number" value={active.max_wait_seconds} onChange={e => updateQueue(active.id, { max_wait_seconds: +e.target.value })}/></div>
            <div className="flex items-end gap-2">
              <Switch checked={active.is_active} onCheckedChange={(v) => updateQueue(active.id, { is_active: v })}/>
              <Label>Active</Label>
            </div>
            <div className="flex items-end justify-end">
              <Button variant="destructive" size="sm" onClick={() => deleteQueue(active.id)}><Trash2 className="h-4 w-4 mr-1"/>Delete queue</Button>
            </div>
          </div>

          <div className="border-t pt-4 space-y-2">
            <h3 className="font-medium text-sm">Members</h3>
            <div className="flex gap-2">
              <Select value={newMemberExt} onValueChange={setNewMemberExt}>
                <SelectTrigger className="w-48"><SelectValue placeholder="Pick extension"/></SelectTrigger>
                <SelectContent>
                  {extensions
                    .filter(e => !queueMembers.some(m => m.extension === e.extension))
                    .map(e => <SelectItem key={e.extension} value={e.extension}>{e.extension}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button onClick={addMember}><Plus className="h-4 w-4 mr-1"/>Add member</Button>
            </div>
            <table className="w-full text-sm">
              <thead className="text-left bg-muted/50"><tr><th className="p-2">Ext</th><th className="p-2">Priority</th><th className="p-2">Status</th><th></th></tr></thead>
              <tbody>
                {queueMembers.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-muted-foreground">No members yet.</td></tr>}
                {queueMembers.map(m => (
                  <tr key={m.id} className="border-t">
                    <td className="p-2 font-mono">{m.extension}</td>
                    <td className="p-2">{m.priority}</td>
                    <td className="p-2"><Badge variant={m.is_paused?'outline':'default'}>{m.is_paused?'Paused':'Active'}</Badge></td>
                    <td className="p-2 text-right space-x-1">
                      <Button variant="ghost" size="icon" onClick={() => toggleMember(m)}>{m.is_paused?<Play className="h-4 w-4"/>:<Pause className="h-4 w-4"/>}</Button>
                      <Button variant="ghost" size="icon" onClick={() => removeMember(m.id)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ===================== IVR =====================
function IvrTab({ tenantId }: { tenantId: string | null }) {
  const { toast } = useToast();
  const [flows, setFlows] = useState<IvrFlow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  const load = async () => {
    if (!tenantId) return;
    const { data } = await supabase.from('ivr_flows' as any).select('*').eq('tenant_id', tenantId).order('name');
    setFlows((data as any[]) || []);
    if (!activeId && data?.[0]) setActiveId((data[0] as any).id);
  };
  useEffect(() => { load(); }, [tenantId]);

  const create = async () => {
    if (!tenantId || !newName) return;
    const { error } = await supabase.from('ivr_flows' as any).insert({
      tenant_id: tenantId, name: newName,
      flow_data: { greeting: 'Welcome. Press 1 for sales, 2 for support.', options: [
        { key: '1', label: 'Sales', action: 'queue', target: 'sales' },
        { key: '2', label: 'Support', action: 'queue', target: 'support' },
        { key: '0', label: 'Operator', action: 'dial', target: '1001' },
      ]},
    });
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { setNewName(''); load(); }
  };

  const update = async (id: string, patch: any) => {
    const { error } = await supabase.from('ivr_flows' as any).update(patch).eq('id', id);
    if (error) toast({ title: 'Save failed', description: error.message, variant: 'destructive' });
    else load();
  };
  const setDefault = async (id: string) => {
    if (!tenantId) return;
    await supabase.from('ivr_flows' as any).update({ is_default: false }).eq('tenant_id', tenantId);
    await supabase.from('ivr_flows' as any).update({ is_default: true }).eq('id', id);
    load();
  };
  const remove = async (id: string) => {
    if (!confirm('Delete this IVR?')) return;
    await supabase.from('ivr_flows' as any).delete().eq('id', id);
    setActiveId(null); load();
  };

  const active = flows.find(f => f.id === activeId);

  const exportConf = (f: IvrFlow) => {
    const opts = (f.flow_data?.options || []) as any[];
    const lines = [
      `[ivr-${f.name.toLowerCase().replace(/\s+/g,'-')}]`,
      `exten => s,1,Answer()`,
      ` same => n,Wait(1)`,
      ` same => n,Playback(custom/${f.name.toLowerCase().replace(/\s+/g,'-')})`,
      ` same => n,WaitExten(5)`,
      ...opts.flatMap(o => [
        `exten => ${o.key},1,${o.action === 'queue' ? `Queue(${o.target},t,,,180)` : `Dial(PJSIP/${o.target},30)`}`,
        ` same => n,Hangup()`,
      ]),
      `exten => i,1,Playback(invalid)`,
      ` same => n,Goto(s,1)`,
      `exten => t,1,Playback(vm-goodbye)`,
      ` same => n,Hangup()`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `extensions_ivr_${f.name}.conf`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-[260px_1fr] gap-4">
      <div className="border rounded-md p-2 space-y-2">
        <div className="flex gap-1">
          <Input placeholder="New IVR name" value={newName} onChange={e => setNewName(e.target.value)}/>
          <Button size="icon" onClick={create}><Plus className="h-4 w-4"/></Button>
        </div>
        {flows.length === 0 && <p className="text-xs text-muted-foreground p-2">No IVRs yet.</p>}
        {flows.map(f => (
          <button key={f.id} onClick={() => setActiveId(f.id)}
            className={`w-full text-left px-2 py-1.5 rounded text-sm ${activeId===f.id?'bg-accent':'hover:bg-accent/50'}`}>
            <div className="flex justify-between items-center">
              <span className="font-medium">{f.name}</span>
              {f.is_default && <Star className="h-3 w-3 fill-primary text-primary"/>}
            </div>
          </button>
        ))}
      </div>

      {!active ? (
        <div className="text-sm text-muted-foreground p-8 text-center border rounded-md">Create an IVR to start.</div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Name</Label><Input value={active.name} onChange={e => update(active.id, { name: e.target.value })}/></div>
            <div className="flex items-end gap-3">
              <div className="flex items-center gap-2"><Switch checked={active.is_active} onCheckedChange={v => update(active.id, { is_active: v })}/><Label>Active</Label></div>
              <Button variant={active.is_default?'default':'outline'} size="sm" onClick={() => setDefault(active.id)}><Star className="h-4 w-4 mr-1"/>{active.is_default?'Default':'Set default'}</Button>
            </div>
          </div>
          <div>
            <Label>Greeting text (TTS / recording filename hint)</Label>
            <Textarea
              rows={2}
              value={active.flow_data?.greeting || ''}
              onChange={e => update(active.id, { flow_data: { ...active.flow_data, greeting: e.target.value }})}/>
          </div>
          <div className="space-y-2">
            <Label>Menu options</Label>
            {(active.flow_data?.options || []).map((o: any, idx: number) => (
              <div key={idx} className="grid grid-cols-[60px_1fr_140px_1fr_auto] gap-2 items-center">
                <Input value={o.key} onChange={e => {
                  const opts = [...active.flow_data.options]; opts[idx] = { ...o, key: e.target.value };
                  update(active.id, { flow_data: { ...active.flow_data, options: opts }});
                }}/>
                <Input placeholder="Label" value={o.label} onChange={e => {
                  const opts = [...active.flow_data.options]; opts[idx] = { ...o, label: e.target.value };
                  update(active.id, { flow_data: { ...active.flow_data, options: opts }});
                }}/>
                <Select value={o.action} onValueChange={v => {
                  const opts = [...active.flow_data.options]; opts[idx] = { ...o, action: v };
                  update(active.id, { flow_data: { ...active.flow_data, options: opts }});
                }}>
                  <SelectTrigger><SelectValue/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="queue">Send to queue</SelectItem>
                    <SelectItem value="dial">Dial extension</SelectItem>
                    <SelectItem value="voicemail">Voicemail</SelectItem>
                    <SelectItem value="hangup">Hang up</SelectItem>
                  </SelectContent>
                </Select>
                <Input placeholder="Target (queue name or ext)" value={o.target} onChange={e => {
                  const opts = [...active.flow_data.options]; opts[idx] = { ...o, target: e.target.value };
                  update(active.id, { flow_data: { ...active.flow_data, options: opts }});
                }}/>
                <Button variant="ghost" size="icon" onClick={() => {
                  const opts = active.flow_data.options.filter((_: any, i: number) => i !== idx);
                  update(active.id, { flow_data: { ...active.flow_data, options: opts }});
                }}><Trash2 className="h-4 w-4 text-destructive"/></Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => {
              const opts = [...(active.flow_data.options || []), { key: '', label: '', action: 'queue', target: '' }];
              update(active.id, { flow_data: { ...active.flow_data, options: opts }});
            }}><Plus className="h-4 w-4 mr-1"/>Add option</Button>
          </div>
          <div className="flex justify-between border-t pt-3">
            <Button variant="outline" onClick={() => exportConf(active)}>Export extensions_ivr.conf</Button>
            <Button variant="destructive" onClick={() => remove(active.id)}><Trash2 className="h-4 w-4 mr-1"/>Delete</Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ===================== Voicemails =====================
function VoicemailsTab({ tenantId }: { tenantId: string | null }) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    if (!tenantId) return;
    supabase.from('voicemails' as any).select('*').eq('tenant_id', tenantId).order('received_at', { ascending: false }).limit(100)
      .then(({ data }) => setItems((data as any[]) || []));
  }, [tenantId]);

  const markListened = async (id: string) => {
    await supabase.from('voicemails' as any).update({ is_listened: true }).eq('id', id);
    setItems(s => s.map(v => v.id === id ? { ...v, is_listened: true } : v));
  };

  return (
    <div>
      {items.length === 0 ? (
        <div className="text-sm text-muted-foreground p-8 text-center">No voicemails yet. They will appear here when callers leave messages.</div>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left bg-muted/50">
            <tr><th className="p-2">From</th><th className="p-2">Ext</th><th className="p-2">Duration</th><th className="p-2">Received</th><th className="p-2">Status</th><th></th></tr>
          </thead>
          <tbody>
            {items.map(v => (
              <tr key={v.id} className="border-t">
                <td className="p-2 font-mono">{v.caller_number || '—'}</td>
                <td className="p-2">{v.extension}</td>
                <td className="p-2">{v.duration_seconds}s</td>
                <td className="p-2 text-xs">{new Date(v.received_at).toLocaleString()}</td>
                <td className="p-2"><Badge variant={v.is_listened?'outline':'default'}>{v.is_listened?'Listened':'New'}</Badge></td>
                <td className="p-2 text-right">
                  {v.audio_path && <Button variant="outline" size="sm" onClick={() => markListened(v.id)}>Play</Button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// ===================== Analytics =====================
function AnalyticsTab({ tenantId }: { tenantId: string | null }) {
  const [stats, setStats] = useState<{ total: number; answered: number; missed: number; avgDuration: number; today: number } | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    (async () => {
      const since = new Date(Date.now() - 30 * 86400e3).toISOString();
      const { data } = await supabase.from('calls').select('status,duration_seconds,created_at').eq('tenant_id', tenantId).gte('created_at', since);
      const rows = (data as any[]) || [];
      const startToday = new Date(); startToday.setHours(0,0,0,0);
      setStats({
        total: rows.length,
        answered: rows.filter(r => r.status === 'answered' || r.status === 'completed').length,
        missed: rows.filter(r => r.status === 'missed' || r.status === 'no_answer').length,
        avgDuration: rows.length ? Math.round(rows.reduce((a,r) => a + (r.duration_seconds||0), 0) / rows.length) : 0,
        today: rows.filter(r => new Date(r.created_at) >= startToday).length,
      });
    })();
  }, [tenantId]);

  if (!stats) return <div className="text-sm text-muted-foreground p-6">Loading…</div>;
  const tile = (label: string, value: string | number) => (
    <div className="border rounded-md p-4">
      <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {tile('Calls (30d)', stats.total)}
      {tile('Today', stats.today)}
      {tile('Answered', stats.answered)}
      {tile('Missed', stats.missed)}
      {tile('Avg duration', `${stats.avgDuration}s`)}
    </div>
  );
}
