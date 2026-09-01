import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  useTicket, useUpdateTicket, useTicketComments, useTicketAttachments, useLinkedAssets,
  TICKET_STATUSES, TICKET_PRIORITIES, STATUS_LABEL, PRIORITY_LABEL,
  STATUS_COLORS, PRIORITY_COLORS, TicketStatus, TicketPriority,
} from '@/hooks/useItsmTickets';
import { ArrowLeft, AlertTriangle, Paperclip, MessageSquare, Activity, Package, CalendarCheck, Shield, Upload, Send, FileIcon, Users, X, Lock, Pencil, Download, Loader2 } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AiAssistPanel } from '@/components/itsm/AiAssistPanel';
import { AssignEngineersDialog } from '@/components/itsm/AssignEngineersDialog';
import { EditTicketDialog } from '@/components/itsm/EditTicketDialog';
import { useItsmRole } from '@/hooks/useItsmRole';
import { downloadTicketReportPdf } from '@/lib/ticketReportPdf';

const TicketDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: ticket, isLoading } = useTicket(id);
  const { data: comments = [] } = useTicketComments(id);
  const update = useUpdateTicket();
  const [editOpen, setEditOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!ticket) return;
    setIsGeneratingPdf(true);
    try {
      await downloadTicketReportPdf({
        ticket,
        companyName: 'Cybaem Nova Support',
        comments: (comments || []).map((c: any) => ({
          author_name: c.author?.full_name || 'Support Staff',
          content: c.content,
          created_at: c.created_at,
          is_internal: c.is_internal,
        })),
      });
    } catch (err) {
      console.error('Failed to generate PDF', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  if (isLoading) return <MainLayout><div className="p-6 text-muted-foreground">Loading…</div></MainLayout>;
  if (!ticket) return <MainLayout><div className="p-6">Ticket not found.</div></MainLayout>;

  const breached = ticket.sla_breached || ticket.response_breached;

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/itsm/support/tickets')}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs text-muted-foreground">{ticket.ticket_number}</span>
              <Badge variant="outline" className={STATUS_COLORS[ticket.status]}>{STATUS_LABEL[ticket.status]}</Badge>
              <Badge variant="outline" className={PRIORITY_COLORS[ticket.priority]}>{PRIORITY_LABEL[ticket.priority]}</Badge>
              {breached && <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" />SLA Breached</Badge>}
              {ticket.escalation_level > 0 && <Badge variant="outline">Escalated L{ticket.escalation_level}</Badge>}
              {(ticket as any).is_locked && (
                <Badge variant="outline" className="gap-1 border-amber-500 text-amber-700 bg-amber-50">
                  <Lock className="h-3 w-3" /> Locked for client
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">{ticket.subject}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleDownloadPdf} disabled={isGeneratingPdf}>
              {isGeneratingPdf ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
              Download PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4 mr-1" /> Edit
            </Button>
          </div>
        </div>
        <EditTicketDialog ticket={ticket} open={editOpen} onOpenChange={setEditOpen} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-4">
            <Tabs defaultValue="overview">
              <TabsList className="grid grid-cols-7 w-full">
                <TabsTrigger value="overview"><Activity className="h-3.5 w-3.5 mr-1" />Overview</TabsTrigger>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
                <TabsTrigger value="comments"><MessageSquare className="h-3.5 w-3.5 mr-1" />Comments</TabsTrigger>
                <TabsTrigger value="attachments"><Paperclip className="h-3.5 w-3.5 mr-1" />Files</TabsTrigger>
                <TabsTrigger value="assets"><Package className="h-3.5 w-3.5 mr-1" />Assets</TabsTrigger>
                <TabsTrigger value="visits"><CalendarCheck className="h-3.5 w-3.5 mr-1" />Visits</TabsTrigger>
                <TabsTrigger value="sla"><Shield className="h-3.5 w-3.5 mr-1" />SLA</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="mt-4">
                <Card className="p-4 space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Description</Label>
                    <p className="mt-1 text-sm whitespace-pre-wrap">{ticket.description || <em className="text-muted-foreground">No description provided</em>}</p>
                  </div>
                  {ticket.resolution_notes && (
                    <>
                      <Separator />
                      <div>
                        <Label className="text-xs text-muted-foreground">Resolution Notes</Label>
                        <p className="mt-1 text-sm whitespace-pre-wrap">{ticket.resolution_notes}</p>
                      </div>
                    </>
                  )}
                </Card>
              </TabsContent>

              <TabsContent value="timeline" className="mt-4"><TimelineTab ticketId={ticket.id} createdAt={ticket.created_at} /></TabsContent>
              <TabsContent value="comments" className="mt-4"><CommentsTab ticketId={ticket.id} /></TabsContent>
              <TabsContent value="attachments" className="mt-4"><AttachmentsTab ticketId={ticket.id} /></TabsContent>
              <TabsContent value="assets" className="mt-4"><AssetsTab ticketId={ticket.id} primaryAssetId={ticket.asset_id} /></TabsContent>
              <TabsContent value="visits" className="mt-4"><VisitsTab ticketId={ticket.id} clientId={ticket.client_id} tenantId={ticket.tenant_id} /></TabsContent>
              <TabsContent value="sla" className="mt-4"><SlaTab ticket={ticket} /></TabsContent>
            </Tabs>

            {/* Resolution box */}
            {(ticket.status === 'resolved' || ticket.status === 'closed') ? null : (
              <Card className="p-4 space-y-3">
                <Label className="text-sm font-semibold">Resolve / Update Ticket</Label>
                <Textarea
                  rows={3}
                  placeholder="Resolution notes (required to mark as resolved)"
                  defaultValue={ticket.resolution_notes || ''}
                  onBlur={(e) => {
                    if (e.target.value !== (ticket.resolution_notes || '')) {
                      update.mutate({ id: ticket.id, resolution_notes: e.target.value });
                    }
                  }}
                />
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => update.mutate({ id: ticket.id, status: 'resolved' })}>Mark Resolved</Button>
                  <Button size="sm" variant="outline" onClick={() => update.mutate({ id: ticket.id, status: 'in_progress' })}>Mark In Progress</Button>
                </div>
              </Card>
            )}
          </div>

          {/* Side column - properties */}
          <div className="space-y-4">
            <Card className="p-4 space-y-3">
              <div className="text-sm font-semibold">Properties</div>
              <Field label="Status">
                <Select value={ticket.status} onValueChange={(v) => update.mutate({ id: ticket.id, status: v as TicketStatus })}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{TICKET_STATUSES.map(s => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Priority">
                <Select value={ticket.priority} onValueChange={(v) => update.mutate({ id: ticket.id, priority: v as TicketPriority })}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{TICKET_PRIORITIES.map(p => <SelectItem key={p} value={p}>{PRIORITY_LABEL[p]}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Client"><div className="text-sm">{ticket.client?.business_name || '—'}</div></Field>
              <Field label="Contact">
                <div className="text-sm">
                  {ticket.contact_person_name || '—'}
                  {ticket.contact_person_phone && <div className="text-xs text-muted-foreground">{ticket.contact_person_phone}</div>}
                </div>
              </Field>
              <Field label="Source"><div className="text-sm capitalize">{ticket.source}</div></Field>
              <Field label="Created"><div className="text-xs">{format(new Date(ticket.created_at), 'PPp')}</div></Field>
              {ticket.due_date && <Field label="Due"><div className="text-xs">{format(new Date(ticket.due_date), 'PPp')}</div></Field>}
              {ticket.resolved_at && <Field label="Resolved"><div className="text-xs">{format(new Date(ticket.resolved_at), 'PPp')}</div></Field>}
            </Card>
            <AssigneesCard ticketId={ticket.id} />
            <AiAssistPanel
              subject={ticket.subject}
              description={ticket.description || ''}
              context={`Status:${ticket.status} Priority:${ticket.priority} Client:${ticket.client?.business_name || ''}`}
              modes={['categorize', 'resolve', 'kb_suggest']}
            />
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="space-y-1">
    <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</Label>
    {children}
  </div>
);

const AssigneesCard: React.FC<{ ticketId: string }> = ({ ticketId }) => {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { isSuperAdmin, isItManager, isTeamLead } = useItsmRole();
  const canAssign = isSuperAdmin || isItManager || isTeamLead;

  const { data: assignees = [] } = useQuery({
    queryKey: ['support_ticket_assignees-all', ticketId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('support_ticket_assignees')
        .select('id, user_id')
        .eq('ticket_id', ticketId);
      if (error) throw error;
      const rows = data || [];
      const ids = Array.from(new Set(rows.map((r: any) => r.user_id).filter(Boolean)));
      if (!ids.length) return [];
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', ids);
      const map = Object.fromEntries((profs || []).map((p: any) => [p.id, p]));
      return rows.map((r: any) => ({ ...r, profiles: map[r.user_id] || null }));
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('support_ticket_assignees').delete().eq('id', id);
      if (error) throw error;

      // Check remaining assignees for this ticket and update support_tickets mirror
      const { data: remaining } = await supabase
        .from('support_ticket_assignees')
        .select('user_id')
        .eq('ticket_id', ticketId);

      const nextAssignedTo = remaining && remaining.length > 0 ? (remaining[0] as any).user_id : null;
      
      const updateData: any = {
        assigned_to: nextAssignedTo,
        updated_at: new Date().toISOString(),
      };
      if (!nextAssignedTo) {
        updateData.status = 'open';
      }

      await supabase
        .from('support_tickets')
        .update(updateData)
        .eq('id', ticketId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['support_ticket_assignees-all', ticketId] });
      qc.invalidateQueries({ queryKey: ['itsm-ticket', ticketId] });
      qc.invalidateQueries({ queryKey: ['itsm-tickets'] });
      qc.invalidateQueries({ queryKey: ['support_tickets'] });
    },
  });

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold flex items-center gap-2"><Users className="h-4 w-4" /> Assigned Engineers</div>
        {canAssign && (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>Assign</Button>
        )}
      </div>
      {assignees.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {canAssign ? 'No engineers assigned yet.' : 'No engineers assigned.'}
        </p>
      ) : (
        <div className="space-y-1.5">
          {assignees.map((a: any) => (
            <div key={a.id} className="flex items-center justify-between gap-2 text-sm bg-muted/40 rounded px-2 py-1">
              <div className="min-w-0 flex-1">
                <p className="truncate">{a.profiles?.full_name || 'Unnamed'}</p>
                {a.profiles?.email && !a.profiles.email.endsWith('.local') && (
                  <p className="text-[10px] text-muted-foreground truncate">{a.profiles.email}</p>
                )}
              </div>
              {canAssign && (
                <button onClick={() => remove.mutate(a.id)} className="text-muted-foreground hover:text-destructive" title="Remove">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {canAssign && (
        <AssignEngineersDialog
          ticketId={ticketId}
          open={open}
          onOpenChange={setOpen}
          table="support_ticket_assignees"
          parentTable="support_tickets"
        />
      )}
    </Card>
  );
};

const TimelineTab: React.FC<{ ticketId: string; createdAt: string }> = ({ ticketId, createdAt }) => {
  const { data: comments = [] } = useTicketComments(ticketId);
  const events: { ts: string; label: string }[] = [
    { ts: createdAt, label: 'Ticket created' },
    ...comments.map((c: any) => ({ ts: c.created_at, label: c.is_internal ? 'Internal note added' : 'Comment posted' })),
  ].sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());

  return (
    <Card className="p-4">
      <div className="space-y-3">
        {events.map((e, i) => (
          <div key={i} className="flex gap-3 text-sm">
            <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
            <div className="flex-1">
              <div>{e.label}</div>
              <div className="text-xs text-muted-foreground">{format(new Date(e.ts), 'PPp')} · {formatDistanceToNow(new Date(e.ts), { addSuffix: true })}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};

const CommentsTab: React.FC<{ ticketId: string }> = ({ ticketId }) => {
  const { data: comments = [], add } = useTicketComments(ticketId);
  const [text, setText] = useState('');
  const [internal, setInternal] = useState(false);

  return (
    <div className="space-y-3">
      <Card className="p-3 space-y-2">
        <Textarea rows={3} placeholder="Write a comment..." value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
            Internal note (hidden from client)
          </label>
          <Button size="sm" disabled={!text.trim() || add.isPending} onClick={async () => { await add.mutateAsync({ content: text, isInternal: internal }); setText(''); }}>
            <Send className="h-3.5 w-3.5 mr-1" />Post
          </Button>
        </div>
      </Card>
      <div className="space-y-2">
        {comments.length === 0 ? <div className="text-sm text-muted-foreground text-center py-6">No comments yet</div> : comments.map((c: any) => (
          <Card key={c.id} className={`p-3 ${c.is_internal ? 'bg-amber-50 border-amber-200' : ''}`}>
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>{c.is_internal ? 'Internal note' : 'Comment'}</span>
              <span>{format(new Date(c.created_at), 'PPp')}</span>
            </div>
            <p className="text-sm whitespace-pre-wrap">{c.content}</p>
          </Card>
        ))}
      </div>
    </div>
  );
};

const AttachmentsTab: React.FC<{ ticketId: string }> = ({ ticketId }) => {
  const { data: files = [], upload } = useTicketAttachments(ticketId);
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-3">
      <Card className="p-4 border-dashed flex items-center justify-center gap-3">
        <input ref={ref} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.currentTarget.value = ''; }} />
        <Button variant="outline" onClick={() => ref.current?.click()} disabled={upload.isPending}>
          <Upload className="h-4 w-4 mr-2" />Upload File
        </Button>
      </Card>
      <div className="space-y-2">
        {files.length === 0 ? <div className="text-sm text-muted-foreground text-center py-6">No attachments</div> : files.map((f: any) => (
          <Card key={f.id} className="p-3 flex items-center gap-3">
            <FileIcon className="h-5 w-5 text-muted-foreground" />
            <div className="flex-1 min-w-0">
              <div className="text-sm truncate">{f.file_name}</div>
              <div className="text-xs text-muted-foreground">{(f.file_size / 1024).toFixed(1)} KB · {format(new Date(f.created_at), 'PP')}</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

const AssetsTab: React.FC<{ ticketId: string; primaryAssetId: string | null }> = ({ ticketId, primaryAssetId }) => {
  const { data: linked = [] } = useLinkedAssets(ticketId);
  const { data: primary } = useQuery({
    queryKey: ['itsm-primary-asset', primaryAssetId],
    queryFn: async () => {
      if (!primaryAssetId) return null;
      const { data } = await supabase.from('assets').select('id, name, asset_tag, category, status, serial_number').eq('id', primaryAssetId).maybeSingle();
      return data;
    },
    enabled: !!primaryAssetId,
  });

  const all = [
    ...(primary ? [{ asset: primary, isPrimary: true }] : []),
    ...linked.filter((l: any) => l.asset?.id !== primaryAssetId).map((l: any) => ({ asset: l.asset, isPrimary: false })),
  ];

  return (
    <div className="space-y-2">
      {all.length === 0 ? <Card className="p-6 text-center text-sm text-muted-foreground">No assets linked</Card> : all.map(({ asset, isPrimary }: any) => (
        <Card key={asset.id} className="p-3 flex items-center justify-between">
          <div>
            <div className="font-medium text-sm">{asset.name} {isPrimary && <Badge variant="secondary" className="ml-2 text-[10px]">Primary</Badge>}</div>
            <div className="text-xs text-muted-foreground">{asset.asset_tag} · {asset.category} · {asset.status}</div>
          </div>
        </Card>
      ))}
    </div>
  );
};

const VisitsTab: React.FC<{ ticketId: string; clientId: string | null; tenantId: string }> = ({ ticketId, clientId, tenantId }) => {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ visit_date: format(new Date(), 'yyyy-MM-dd'), scheduled_time: '10:00', location: '', assigned_user_id: '', notes: '' });
  const [busy, setBusy] = useState(false);

  const { data: links = [], refetch } = useQuery({
    queryKey: ['ticket-visits', ticketId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('visit_links')
        .select('id, visit_id, visit:field_service_visits(id, visit_date, scheduled_time, status, location, assigned_user_id, report_notes, profiles:assigned_user_id(full_name))')
        .eq('linked_module', 'support_tickets')
        .eq('linked_record_id', ticketId);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: engineers = [] } = useQuery({
    queryKey: ['tenant-engineers', tenantId, open],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, email').eq('tenant_id', tenantId).order('full_name');
      const { filterActiveUsers } = await import('@/lib/itsm/filterDeletedUsers');
      return filterActiveUsers(data);
    },
    enabled: open,
  });

  const schedule = async () => {
    if (!form.visit_date) return;
    setBusy(true);
    try {
      const scheduledISO = form.scheduled_time ? new Date(`${form.visit_date}T${form.scheduled_time}`).toISOString() : null;
      const { data: visit, error } = await supabase
        .from('field_service_visits')
        .insert({
          tenant_id: tenantId,
          client_id: clientId,
          visit_date: form.visit_date,
          scheduled_time: scheduledISO,
          location: form.location || null,
          assigned_user_id: form.assigned_user_id || null,
          report_notes: form.notes || null,
          status: 'scheduled',
        } as any)
        .select()
        .single();
      if (error) throw error;
      const { error: linkErr } = await supabase.from('visit_links').insert({
        tenant_id: tenantId,
        visit_id: visit.id,
        linked_module: 'support_tickets',
        linked_record_id: ticketId,
        link_type: 'related',
      } as any);
      if (linkErr) throw linkErr;
      setOpen(false);
      setForm({ visit_date: format(new Date(), 'yyyy-MM-dd'), scheduled_time: '10:00', location: '', assigned_user_id: '', notes: '' });
      qc.invalidateQueries({ queryKey: ['ticket-visits', ticketId] });
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold flex items-center gap-2"><CalendarCheck className="h-4 w-4" /> Site Visits</div>
        <Button size="sm" onClick={() => setOpen(true)}>+ Schedule Visit</Button>
      </div>
      {links.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No site visits scheduled yet.</p>
      ) : (
        <div className="space-y-2">
          {links.map((l: any) => {
            const v = l.visit;
            if (!v) return null;
            return (
              <div key={l.id} className="border rounded p-3 text-sm">
                <div className="flex items-center justify-between mb-1">
                  <div className="font-medium">{format(new Date(v.scheduled_time || v.visit_date), 'PPp')}</div>
                  <Badge variant="outline" className="capitalize">{v.status?.replace('_', ' ')}</Badge>
                </div>
                {v.location && <div className="text-xs text-muted-foreground">📍 {v.location}</div>}
                {v.profiles?.full_name && <div className="text-xs text-muted-foreground">👤 {v.profiles.full_name}</div>}
                {v.report_notes && <div className="text-xs mt-1 text-muted-foreground">{v.report_notes}</div>}
              </div>
            );
          })}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !busy && setOpen(false)}>
          <Card className="w-full max-w-md p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="text-base font-semibold">Schedule Site Visit</div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Date *</Label>
                <input type="date" className="w-full border rounded h-9 px-2 text-sm" value={form.visit_date} onChange={(e) => setForm(f => ({ ...f, visit_date: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Time</Label>
                <input type="time" className="w-full border rounded h-9 px-2 text-sm" value={form.scheduled_time} onChange={(e) => setForm(f => ({ ...f, scheduled_time: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Location</Label>
              <input className="w-full border rounded h-9 px-2 text-sm" placeholder="Client office address" value={form.location} onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Assign Engineer</Label>
              <Select value={form.assigned_user_id} onValueChange={(v) => setForm(f => ({ ...f, assigned_user_id: v }))}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select engineer" /></SelectTrigger>
                <SelectContent>{engineers.map((e: any) => <SelectItem key={e.id} value={e.id}>{e.full_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Textarea rows={2} placeholder="Purpose of visit..." value={form.notes} onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
              <Button onClick={schedule} disabled={busy || !form.visit_date}>{busy ? 'Scheduling...' : 'Schedule'}</Button>
            </div>
          </Card>
        </div>
      )}
    </Card>
  );
};

const SlaTab: React.FC<{ ticket: any }> = ({ ticket }) => {
  const created = new Date(ticket.created_at);
  const responseDeadline = new Date(created.getTime() + (ticket.response_sla_hours || 4) * 3600_000);
  const resolutionDeadline = ticket.sla_deadline ? new Date(ticket.sla_deadline) : new Date(created.getTime() + (ticket.sla_hours || 24) * 3600_000);

  return (
    <Card className="p-4 space-y-4">
      <SlaRow label="Response SLA" deadline={responseDeadline} hours={ticket.response_sla_hours} breached={ticket.response_breached} achievedAt={ticket.first_response_at} />
      <Separator />
      <SlaRow label="Resolution SLA" deadline={resolutionDeadline} hours={ticket.sla_hours} breached={ticket.sla_breached} achievedAt={ticket.resolved_at} />
    </Card>
  );
};

const SlaRow: React.FC<{ label: string; deadline: Date; hours: number; breached: boolean; achievedAt: string | null }> = ({ label, deadline, hours, breached, achievedAt }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium">{label}</span>
      {achievedAt ? <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-200" variant="outline">Met</Badge> :
        breached ? <Badge variant="destructive">Breached</Badge> :
        <Badge variant="outline">{formatDistanceToNow(deadline, { addSuffix: true })}</Badge>}
    </div>
    <div className="text-xs text-muted-foreground">{hours}h target · deadline {format(deadline, 'PPp')}</div>
  </div>
);

export default TicketDetail;
