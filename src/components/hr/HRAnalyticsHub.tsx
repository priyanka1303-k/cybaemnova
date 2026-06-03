import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Sparkles, GitBranch, Settings2, Loader2, TrendingDown, AlertTriangle, Lightbulb } from 'lucide-react';
import { format } from 'date-fns';

const sb: any = supabase;

const LIFECYCLE_STAGES = ['onboarding', 'probation', 'confirmed', 'transferred', 'promoted', 'notice_period', 'exited'];

const HRAnalyticsHub: React.FC = () => {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [transitionOpen, setTransitionOpen] = useState(false);

  // Lifecycle events
  const { data: events = [] } = useQuery({
    queryKey: ['hr_lifecycle_events'],
    queryFn: async () => {
      const { data } = await sb.from('hr_lifecycle_events').select('*, hr_employees(full_name)')
        .order('created_at', { ascending: false }).limit(100);
      return data || [];
    },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ['hr_employees_min'],
    queryFn: async () => {
      const { data } = await sb.from('hr_employees').select('id,full_name,lifecycle_stage').limit(500);
      return data || [];
    },
  });

  // Sync settings
  const { data: settings } = useQuery({
    queryKey: ['zoho_sync_settings'],
    queryFn: async () => {
      const { data } = await sb.from('zoho_sync_settings').select('*').maybeSingle();
      return data;
    },
  });

  const saveSettings = useMutation({
    mutationFn: async (input: any) => {
      const { data: u } = await supabase.auth.getUser();
      const { data: p } = await supabase.from('profiles').select('tenant_id').eq('id', u.user?.id || '').single();
      const { error } = await sb.from('zoho_sync_settings').upsert({
        tenant_id: (p as any)?.tenant_id, ...input, updated_by: u.user?.id, updated_at: new Date().toISOString(),
      }, { onConflict: 'tenant_id' });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['zoho_sync_settings'] }); toast({ title: 'Settings saved' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  // Lifecycle transition
  const [transition, setTransition] = useState({ employee_id: '', to_stage: '', reason: '' });
  const applyTransition = useMutation({
    mutationFn: async () => {
      const { error } = await sb.from('hr_employees').update({ lifecycle_stage: transition.to_stage })
        .eq('id', transition.employee_id);
      if (error) throw error;
      // Note: trigger logs the event automatically; reason added separately
      if (transition.reason) {
        await sb.from('hr_lifecycle_events').update({ reason: transition.reason })
          .eq('employee_id', transition.employee_id)
          .order('created_at', { ascending: false }).limit(1);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_lifecycle_events'] });
      qc.invalidateQueries({ queryKey: ['hr_employees_min'] });
      setTransitionOpen(false);
      setTransition({ employee_id: '', to_stage: '', reason: '' });
      toast({ title: 'Lifecycle updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const runAI = async () => {
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('hr-workforce-analytics', { body: {} });
      if (error) throw error;
      setAiInsights(data?.insights || data);
    } catch (e: any) {
      toast({ title: 'AI analysis failed', description: e.message, variant: 'destructive' });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="mt-4">
      <Tabs defaultValue="ai">
        <TabsList>
          <TabsTrigger value="ai"><Sparkles className="w-3.5 h-3.5 mr-1.5" />AI Insights</TabsTrigger>
          <TabsTrigger value="lifecycle"><GitBranch className="w-3.5 h-3.5 mr-1.5" />Lifecycle</TabsTrigger>
          <TabsTrigger value="settings"><Settings2 className="w-3.5 h-3.5 mr-1.5" />Sync Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="ai" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">Workforce Intelligence</CardTitle>
              <Button size="sm" onClick={runAI} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 mr-1.5" />}
                {aiLoading ? 'Analyzing...' : 'Run AI Analysis'}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {!aiInsights && <p className="text-sm text-muted-foreground py-6 text-center">Click "Run AI Analysis" to generate workforce insights from the last 60 days of data.</p>}
              {aiInsights && (
                <div className="space-y-4">
                  {aiInsights.attendance_trends && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-1 flex items-center gap-1"><TrendingDown className="w-3 h-3" />Attendance Trends</p>
                      <p className="text-sm">{aiInsights.attendance_trends}</p>
                    </div>
                  )}
                  {aiInsights.attrition_risks?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />Attrition Risks</p>
                      <div className="space-y-2">
                        {aiInsights.attrition_risks.map((r: any, i: number) => (
                          <div key={i} className="flex justify-between items-start gap-3 p-2 rounded border">
                            <div>
                              <p className="text-sm font-medium">{r.name}</p>
                              <p className="text-xs text-muted-foreground">{r.reason}</p>
                            </div>
                            <Badge variant={r.score > 70 ? 'destructive' : r.score > 40 ? 'default' : 'secondary'}>{r.score}%</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {aiInsights.productivity_insights && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Productivity</p>
                      <p className="text-sm">{aiInsights.productivity_insights}</p>
                    </div>
                  )}
                  {aiInsights.engagement_signals && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Engagement</p>
                      <p className="text-sm">{aiInsights.engagement_signals}</p>
                    </div>
                  )}
                  {aiInsights.top_recommendations?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-1"><Lightbulb className="w-3 h-3" />Recommendations</p>
                      <ul className="space-y-1">
                        {aiInsights.top_recommendations.map((r: string, i: number) => (
                          <li key={i} className="text-sm flex gap-2"><span className="text-muted-foreground">•</span>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lifecycle" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">Lifecycle Events</CardTitle>
              <Dialog open={transitionOpen} onOpenChange={setTransitionOpen}>
                <DialogTrigger asChild><Button size="sm">New Transition</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Update Employee Lifecycle</DialogTitle></DialogHeader>
                  <div className="space-y-3">
                    <div>
                      <Label>Employee</Label>
                      <Select value={transition.employee_id} onValueChange={v => setTransition(t => ({ ...t, employee_id: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                        <SelectContent>
                          {employees.map((e: any) => <SelectItem key={e.id} value={e.id}>{e.full_name} <span className="text-muted-foreground ml-2 text-xs">({e.lifecycle_stage || 'active'})</span></SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>New Stage</Label>
                      <Select value={transition.to_stage} onValueChange={v => setTransition(t => ({ ...t, to_stage: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select stage" /></SelectTrigger>
                        <SelectContent>
                          {LIFECYCLE_STAGES.map(s => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Reason / Notes</Label>
                      <Textarea rows={3} value={transition.reason} onChange={e => setTransition(t => ({ ...t, reason: e.target.value }))} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={() => applyTransition.mutate()} disabled={!transition.employee_id || !transition.to_stage || applyTransition.isPending}>Apply</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="space-y-1">
              {events.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">No lifecycle events recorded yet.</p>}
              {events.map((e: any) => (
                <div key={e.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                  <div>
                    <p className="font-medium">{e.hr_employees?.full_name || 'Employee'}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.from_stage || '—'} → {e.to_stage} · {format(new Date(e.created_at), 'dd MMM yyyy HH:mm')}
                      {e.reason && ` · ${e.reason}`}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">{e.zoho_sync_status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="mt-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Zoho Sync Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <SyncSettingsForm settings={settings} onSave={(v) => saveSettings.mutate(v)} saving={saveSettings.isPending} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const SyncSettingsForm: React.FC<{ settings: any; onSave: (v: any) => void; saving: boolean }> = ({ settings, onSave, saving }) => {
  const [form, setForm] = useState({
    sync_mode: settings?.sync_mode || 'manual',
    schedule_cron: settings?.schedule_cron || '0 */6 * * *',
    conflict_policy: settings?.conflict_policy || 'admin_review',
    auto_push_lifecycle: settings?.auto_push_lifecycle ?? false,
  });

  React.useEffect(() => {
    if (settings) setForm({
      sync_mode: settings.sync_mode || 'manual',
      schedule_cron: settings.schedule_cron || '0 */6 * * *',
      conflict_policy: settings.conflict_policy || 'admin_review',
      auto_push_lifecycle: settings.auto_push_lifecycle ?? false,
    });
  }, [settings]);

  return (
    <div className="space-y-4 max-w-xl">
      <div>
        <Label>Sync Mode</Label>
        <Select value={form.sync_mode} onValueChange={v => setForm(f => ({ ...f, sync_mode: v }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="manual">Manual</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="realtime">Real-Time</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {form.sync_mode === 'scheduled' && (
        <div>
          <Label>Cron Schedule</Label>
          <Input value={form.schedule_cron} onChange={e => setForm(f => ({ ...f, schedule_cron: e.target.value }))} placeholder="0 */6 * * *" />
          <p className="text-xs text-muted-foreground mt-1">Default: every 6 hours</p>
        </div>
      )}
      <div>
        <Label>Conflict Resolution</Label>
        <Select value={form.conflict_policy} onValueChange={v => setForm(f => ({ ...f, conflict_policy: v }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="nova_wins">Nova Wins</SelectItem>
            <SelectItem value="zoho_wins">Zoho Wins</SelectItem>
            <SelectItem value="admin_review">Admin Review</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-between p-3 border rounded">
        <div>
          <Label>Auto-push lifecycle changes</Label>
          <p className="text-xs text-muted-foreground">Push promotions, exits, etc. to Zoho automatically</p>
        </div>
        <Switch checked={form.auto_push_lifecycle} onCheckedChange={v => setForm(f => ({ ...f, auto_push_lifecycle: v }))} />
      </div>
      <Button onClick={() => onSave(form)} disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</Button>
    </div>
  );
};

export default HRAnalyticsHub;
