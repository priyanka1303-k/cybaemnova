import React, { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Link2, Users, ClipboardList, ListTodo, FileText, MapPin, Clock,
  Trash2, Plus, CheckCircle2, Circle, AlertCircle, User, Building2, Sparkles,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import type { FieldServiceVisit } from '@/hooks/useFieldService';
import {
  useVisitLinks, useVisitParticipants, useVisitMom, useVisitFollowups,
  type LinkedModule, type VisitFollowup, type VisitParticipant,
} from '@/hooks/useVisitIntelligence';

interface Props {
  visit: FieldServiceVisit | null;
  open: boolean;
  onClose: () => void;
}

const MODULE_OPTS: { value: LinkedModule; label: string }[] = [
  { value: 'lead', label: 'Lead' },
  { value: 'deal', label: 'Deal' },
  { value: 'project', label: 'Project' },
  { value: 'ticket', label: 'Ticket' },
  { value: 'candidate', label: 'Candidate' },
  { value: 'vendor', label: 'Vendor' },
  { value: 'asset', label: 'Asset' },
  { value: 'amc_contract', label: 'AMC Contract' },
  { value: 'invoice', label: 'Invoice' },
  { value: 'quotation', label: 'Quotation' },
  { value: 'client', label: 'Client' },
];

const PRIORITY_COLOR: Record<string, string> = {
  low: 'bg-slate-100 text-slate-700 border-slate-200',
  medium: 'bg-blue-100 text-blue-700 border-blue-200',
  high: 'bg-amber-100 text-amber-700 border-amber-200',
  urgent: 'bg-rose-100 text-rose-700 border-rose-200',
};

const EnterpriseVisitDrawer: React.FC<Props> = ({ visit, open, onClose }) => {
  const [tab, setTab] = useState('overview');

  if (!visit) return null;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-2xl p-0 flex flex-col">
        <SheetHeader className="px-5 py-4 border-b border-border/60 bg-gradient-to-br from-primary/5 via-background to-violet-500/5">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center text-primary-foreground shrink-0">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <SheetTitle className="text-base font-semibold truncate text-left">
                {visit.visit_title || 'Untitled visit'}
              </SheetTitle>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <Badge variant="outline" className="text-[10px] capitalize">{visit.status.replace('_', ' ')}</Badge>
                {visit.module_type && (
                  <Badge variant="outline" className="text-[10px] capitalize">{visit.module_type}</Badge>
                )}
                <Badge variant="outline" className="text-[10px] capitalize">{visit.priority}</Badge>
                <span className="text-[10px] text-muted-foreground inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {format(new Date(visit.visit_date), 'MMM dd, yyyy')}
                </span>
              </div>
            </div>
          </div>
        </SheetHeader>

        <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="mx-5 mt-3 bg-muted/50 h-auto p-1 grid grid-cols-5">
            <TabsTrigger value="overview" className="text-[11px] gap-1"><FileText className="h-3 w-3" />Overview</TabsTrigger>
            <TabsTrigger value="links" className="text-[11px] gap-1"><Link2 className="h-3 w-3" />Links</TabsTrigger>
            <TabsTrigger value="people" className="text-[11px] gap-1"><Users className="h-3 w-3" />People</TabsTrigger>
            <TabsTrigger value="mom" className="text-[11px] gap-1"><ClipboardList className="h-3 w-3" />MOM</TabsTrigger>
            <TabsTrigger value="followups" className="text-[11px] gap-1"><ListTodo className="h-3 w-3" />Follow-ups</TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1 mt-3">
            <div className="px-5 pb-6">
              <TabsContent value="overview" className="m-0 space-y-3">
                <OverviewPanel visit={visit} />
              </TabsContent>
              <TabsContent value="links" className="m-0"><LinksPanel visitId={visit.id} /></TabsContent>
              <TabsContent value="people" className="m-0"><PeoplePanel visitId={visit.id} /></TabsContent>
              <TabsContent value="mom" className="m-0"><MomPanel visitId={visit.id} /></TabsContent>
              <TabsContent value="followups" className="m-0"><FollowupsPanel visitId={visit.id} /></TabsContent>
            </div>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};

// ─── Overview ────────────────────────────────────────────────
const OverviewPanel: React.FC<{ visit: FieldServiceVisit }> = ({ visit }) => (
  <div className="space-y-3">
    <InfoRow label="Visit Type" value={visit.visit_type} />
    <InfoRow label="Reference" value={visit.reference_label || '—'} />
    <InfoRow label="Client" value={(visit as any).client_name || '—'} />
    <InfoRow label="Engineer" value={(visit as any).engineer_name || 'Unassigned'} />
    <InfoRow label="Scheduled" value={visit.scheduled_time ? format(new Date(visit.scheduled_time), 'PPp') : '—'} />
    <InfoRow label="Location" value={visit.location || '—'} />
    {visit.problem_description && (
      <div>
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Problem</Label>
        <p className="text-xs mt-1 leading-relaxed">{visit.problem_description}</p>
      </div>
    )}
    {visit.work_done_summary && (
      <div>
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Work Done</Label>
        <p className="text-xs mt-1 leading-relaxed">{visit.work_done_summary}</p>
      </div>
    )}
  </div>
);

const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-2 py-1.5 border-b border-border/40">
    <span className="text-[11px] text-muted-foreground uppercase tracking-wider">{label}</span>
    <span className="text-xs font-medium text-right truncate">{value}</span>
  </div>
);

// ─── Links ───────────────────────────────────────────────────
const LinksPanel: React.FC<{ visitId: string }> = ({ visitId }) => {
  const { links, isLoading, create, remove } = useVisitLinks(visitId);
  const [mod, setMod] = useState<LinkedModule>('lead');
  const [recordId, setRecordId] = useState('');
  const [notes, setNotes] = useState('');

  const handleAdd = () => {
    if (!recordId.trim()) return;
    create.mutate(
      { linked_module: mod, linked_record_id: recordId.trim(), link_type: 'related', notes: notes || null } as any,
      { onSuccess: () => { setRecordId(''); setNotes(''); } }
    );
  };

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-border/60 bg-muted/30 p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Plus className="h-3.5 w-3.5 text-primary" /> Link this visit to another record
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select value={mod} onValueChange={(v) => setMod(v as LinkedModule)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{MODULE_OPTS.map(o => <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>)}</SelectContent>
          </Select>
          <Input placeholder="Record UUID" value={recordId} onChange={e => setRecordId(e.target.value)} className="h-8 text-xs font-mono" />
        </div>
        <Input placeholder="Notes (optional)" value={notes} onChange={e => setNotes(e.target.value)} className="h-8 text-xs" />
        <Button size="sm" onClick={handleAdd} disabled={create.isPending} className="w-full h-7 text-xs">
          {create.isPending ? 'Linking…' : 'Add Link'}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-xs text-muted-foreground text-center py-6">Loading…</p>
      ) : links.length === 0 ? (
        <EmptyState icon={Link2} title="No links yet" hint="Connect this visit to leads, deals, projects, tickets and more." />
      ) : (
        <div className="space-y-1.5">
          {links.map(l => (
            <div key={l.id} className="flex items-start gap-2 p-2.5 rounded-md border border-border/60 bg-card hover:bg-muted/30 group">
              <Badge variant="outline" className="text-[10px] capitalize shrink-0 mt-0.5">{l.linked_module}</Badge>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono truncate" title={l.linked_record_id}>{l.linked_record_id}</p>
                {l.notes && <p className="text-[10px] text-muted-foreground mt-0.5">{l.notes}</p>}
                <p className="text-[10px] text-muted-foreground/70 mt-0.5">{formatDistanceToNow(new Date(l.created_at), { addSuffix: true })}</p>
              </div>
              <Button size="icon" variant="ghost" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => remove.mutate(l.id)}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── People ──────────────────────────────────────────────────
const PeoplePanel: React.FC<{ visitId: string }> = ({ visitId }) => {
  const { participants, isLoading, create, update, remove } = useVisitParticipants(visitId);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState<VisitParticipant['role']>('client');

  const handleAdd = () => {
    if (!name.trim()) return;
    create.mutate(
      { external_name: name, external_email: email || null, external_company: company || null, role, is_internal: false, attendance_status: 'invited' } as any,
      { onSuccess: () => { setName(''); setEmail(''); setCompany(''); } }
    );
  };

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-border/60 bg-muted/30 p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Plus className="h-3.5 w-3.5 text-primary" /> Add external participant
        </div>
        <Input placeholder="Full name" value={name} onChange={e => setName(e.target.value)} className="h-8 text-xs" />
        <div className="grid grid-cols-2 gap-2">
          <Input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="h-8 text-xs" />
          <Input placeholder="Company" value={company} onChange={e => setCompany(e.target.value)} className="h-8 text-xs" />
        </div>
        <Select value={role} onValueChange={(v) => setRole(v as any)}>
          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {['organizer', 'attendee', 'observer', 'client', 'vendor'].map(r =>
              <SelectItem key={r} value={r} className="text-xs capitalize">{r}</SelectItem>
            )}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={handleAdd} disabled={create.isPending} className="w-full h-7 text-xs">
          {create.isPending ? 'Adding…' : 'Add Participant'}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-xs text-muted-foreground text-center py-6">Loading…</p>
      ) : participants.length === 0 ? (
        <EmptyState icon={Users} title="No participants yet" hint="Track internal team & external attendees." />
      ) : (
        <div className="space-y-1.5">
          {participants.map(p => (
            <div key={p.id} className="flex items-center gap-2 p-2.5 rounded-md border border-border/60 bg-card group">
              <div className={`h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-semibold ${p.is_internal ? 'bg-primary/10 text-primary' : 'bg-violet-100 text-violet-700'}`}>
                {p.is_internal ? <User className="h-3.5 w-3.5" /> : <Building2 className="h-3.5 w-3.5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-medium truncate">{p.external_name || p.user_id || 'Internal user'}</p>
                  <Badge variant="outline" className="text-[9px] capitalize">{p.role}</Badge>
                </div>
                <p className="text-[10px] text-muted-foreground truncate">
                  {p.external_company || p.external_email || '—'}
                </p>
              </div>
              <Select value={p.attendance_status} onValueChange={(v) => update.mutate({ id: p.id, patch: { attendance_status: v as any } })}>
                <SelectTrigger className="h-7 w-[100px] text-[10px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['invited', 'accepted', 'declined', 'attended', 'no_show'].map(s =>
                    <SelectItem key={s} value={s} className="text-xs capitalize">{s.replace('_', ' ')}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <Button size="icon" variant="ghost" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => remove.mutate(p.id)}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── MOM ─────────────────────────────────────────────────────
const MomPanel: React.FC<{ visitId: string }> = ({ visitId }) => {
  const { mom, isLoading, upsert } = useVisitMom(visitId);
  const [draft, setDraft] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const current = draft ?? mom ?? {};

  const handleField = (k: string, v: any) => setDraft({ ...current, [k]: v });

  const runAi = async () => {
    setAiLoading(true);
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      const { data, error } = await supabase.functions.invoke('visit-mom-ai', {
        body: {
          agenda: current.agenda,
          discussion: current.discussion,
          decisions: current.decisions,
          next_steps: current.next_steps,
        },
      });
      if (error) throw error;
      const next = {
        ...current,
        ai_summary: data?.summary || current.ai_summary,
        ai_action_items: data?.action_items || [],
        ai_keywords: data?.keywords || [],
        client_sentiment: data?.sentiment || current.client_sentiment,
        outcome: data?.outcome || current.outcome,
      };
      setDraft(next);
    } catch (e: any) {
      const { toast } = await import('sonner');
      toast.error(e.message || 'AI assist failed');
    } finally {
      setAiLoading(false);
    }
  };

  if (isLoading) return <p className="text-xs text-muted-foreground text-center py-6">Loading…</p>;

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-border/60 bg-gradient-to-br from-violet-500/5 to-primary/5 p-3 flex items-start gap-2">
        <Sparkles className="h-3.5 w-3.5 text-primary mt-0.5" />
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Capture meeting outcomes. Use <span className="font-semibold">AI Assist</span> to auto-generate a summary, action items, sentiment & outcome.
        </p>
      </div>

      <Field label="Agenda" value={current.agenda} onChange={(v) => handleField('agenda', v)} />
      <Field label="Discussion" value={current.discussion} onChange={(v) => handleField('discussion', v)} rows={4} />
      <Field label="Decisions" value={current.decisions} onChange={(v) => handleField('decisions', v)} />
      <Field label="Next Steps" value={current.next_steps} onChange={(v) => handleField('next_steps', v)} />

      <Button size="sm" variant="outline" className="w-full h-8 text-xs gap-1.5" disabled={aiLoading} onClick={runAi}>
        <Sparkles className="h-3.5 w-3.5" />
        {aiLoading ? 'Analyzing…' : 'AI Assist — summarize & extract actions'}
      </Button>

      {current.ai_summary && (
        <div className="rounded-md border border-violet-200/60 bg-violet-500/5 p-2.5 space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider font-semibold text-violet-700 flex items-center gap-1">
            <Sparkles className="h-3 w-3" /> AI Summary
          </div>
          <p className="text-xs leading-relaxed">{current.ai_summary}</p>
          {current.ai_keywords?.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {current.ai_keywords.map((k: string, i: number) => (
                <Badge key={i} variant="outline" className="text-[9px] bg-card">{k}</Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {current.ai_action_items?.length > 0 && (
        <div className="rounded-md border border-border/60 p-2.5 space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">AI Action Items</div>
          {current.ai_action_items.map((a: any, i: number) => (
            <div key={i} className="text-[11px] flex items-start gap-2">
              <span className="text-primary">▸</span>
              <div className="flex-1">
                <span className="font-medium">{a.title}</span>
                {a.due_hint && <span className="text-muted-foreground"> · {a.due_hint}</span>}
                {a.priority && <Badge variant="outline" className="ml-1 text-[9px] capitalize">{a.priority}</Badge>}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Sentiment</Label>
          <Select value={current.client_sentiment || ''} onValueChange={(v) => handleField('client_sentiment', v)}>
            <SelectTrigger className="h-8 text-xs mt-1"><SelectValue placeholder="—" /></SelectTrigger>
            <SelectContent>
              {['positive', 'neutral', 'negative', 'mixed'].map(s => <SelectItem key={s} value={s} className="text-xs capitalize">{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Outcome</Label>
          <Select value={current.outcome || ''} onValueChange={(v) => handleField('outcome', v)}>
            <SelectTrigger className="h-8 text-xs mt-1"><SelectValue placeholder="—" /></SelectTrigger>
            <SelectContent>
              {['successful', 'inconclusive', 'follow_up_required', 'lost'].map(s =>
                <SelectItem key={s} value={s} className="text-xs capitalize">{s.replace('_', ' ')}</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button
        size="sm"
        className="w-full h-8 text-xs"
        disabled={upsert.isPending || !draft}
        onClick={() => { upsert.mutate(draft); setDraft(null); }}
      >
        {upsert.isPending ? 'Saving…' : mom ? 'Update Minutes' : 'Save Minutes'}
      </Button>

    </div>
  );
};

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; rows?: number }> = ({ label, value, onChange, rows = 2 }) => (
  <div>
    <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</Label>
    <Textarea
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      className="text-xs mt-1 resize-none"
      placeholder={`Add ${label.toLowerCase()}…`}
    />
  </div>
);

// ─── Follow-ups ──────────────────────────────────────────────
const FollowupsPanel: React.FC<{ visitId: string }> = ({ visitId }) => {
  const { followups, isLoading, create, update, remove } = useVisitFollowups(visitId);
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [priority, setPriority] = useState<VisitFollowup['priority']>('medium');

  const handleAdd = () => {
    if (!title.trim()) return;
    create.mutate(
      { title, due_date: due || null, priority, status: 'pending' } as any,
      { onSuccess: () => { setTitle(''); setDue(''); } }
    );
  };

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-border/60 bg-muted/30 p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Plus className="h-3.5 w-3.5 text-primary" /> New follow-up action
        </div>
        <Input placeholder="What needs to happen?" value={title} onChange={e => setTitle(e.target.value)} className="h-8 text-xs" />
        <div className="grid grid-cols-2 gap-2">
          <Input type="date" value={due} onChange={e => setDue(e.target.value)} className="h-8 text-xs" />
          <Select value={priority} onValueChange={(v) => setPriority(v as any)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {['low', 'medium', 'high', 'urgent'].map(p => <SelectItem key={p} value={p} className="text-xs capitalize">{p}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button size="sm" onClick={handleAdd} disabled={create.isPending} className="w-full h-7 text-xs">
          {create.isPending ? 'Adding…' : 'Add Follow-up'}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-xs text-muted-foreground text-center py-6">Loading…</p>
      ) : followups.length === 0 ? (
        <EmptyState icon={ListTodo} title="No follow-ups" hint="Capture action items from this visit." />
      ) : (
        <div className="space-y-1.5">
          {followups.map(f => {
            const done = f.status === 'completed';
            return (
              <div key={f.id} className={`flex items-start gap-2 p-2.5 rounded-md border border-border/60 bg-card group ${done ? 'opacity-60' : ''}`}>
                <Button
                  size="icon" variant="ghost" className="h-5 w-5 mt-0.5 shrink-0"
                  onClick={() => update.mutate({ id: f.id, patch: { status: done ? 'pending' : 'completed' } })}
                >
                  {done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                </Button>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium ${done ? 'line-through' : ''}`}>{f.title}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Badge variant="outline" className={`text-[9px] capitalize ${PRIORITY_COLOR[f.priority]}`}>{f.priority}</Badge>
                    {f.due_date && (
                      <span className="text-[10px] text-muted-foreground inline-flex items-center gap-0.5">
                        <Clock className="h-2.5 w-2.5" />{format(new Date(f.due_date), 'MMM dd')}
                      </span>
                    )}
                    <Badge variant="outline" className="text-[9px] capitalize">{f.status.replace('_', ' ')}</Badge>
                  </div>
                </div>
                <Button size="icon" variant="ghost" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => remove.mutate(f.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const EmptyState: React.FC<{ icon: any; title: string; hint?: string }> = ({ icon: Icon, title, hint }) => (
  <div className="text-center py-10 px-4">
    <Icon className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
    <p className="text-xs font-medium">{title}</p>
    {hint && <p className="text-[10px] text-muted-foreground mt-0.5">{hint}</p>}
  </div>
);

export default EnterpriseVisitDrawer;
