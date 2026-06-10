import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  ArrowLeft, Loader2, MessageSquare, Send, FileText, User, Mail, Phone, Calendar,
  CheckCircle2, XCircle, Clock, MapPin, AlertTriangle, ShieldCheck, Wrench, Star,
} from 'lucide-react';
import { format, formatDistanceToNow, differenceInHours, differenceInMinutes } from 'date-fns';
import { toast } from 'sonner';

const StatusColor: Record<string, string> = {
  open: 'bg-blue-100 text-blue-700', assigned: 'bg-indigo-100 text-indigo-700',
  in_progress: 'bg-amber-100 text-amber-700', resolved: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600', on_hold: 'bg-purple-100 text-purple-700',
  scheduled: 'bg-blue-100 text-blue-700', completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-600', rescheduled: 'bg-amber-100 text-amber-700',
};

const TimelineDot: Record<string, string> = {
  created: 'bg-blue-500', assigned: 'bg-indigo-500', response: 'bg-cyan-500',
  visit: 'bg-purple-500', checkin: 'bg-emerald-500', checkout: 'bg-emerald-700',
  comment: 'bg-slate-400', escalation: 'bg-rose-500', resolved: 'bg-green-600',
};

const SupportPortalTicketDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { invoke, slug } = usePortal();
  const qc = useQueryClient();
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [acting, setActing] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['portal-ticket', id],
    queryFn: () => invoke('ticket_get', { id }),
    enabled: !!id,
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
  });

  if (isLoading) return <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (!data?.ticket) return <div className="p-8 text-center">Ticket not found</div>;

  const t = data.ticket;
  const comments = data.comments || [];
  const attachments = data.attachments || [];
  const engineer = data.engineer;
  const assignedEngineers: any[] = data.assigned_engineers && data.assigned_engineers.length ? data.assigned_engineers : (engineer ? [engineer] : []);
  const visits = data.visits || [];
  const timeline = data.timeline || [];
  const category = data.category;
  const asset = data.asset;

  const postComment = async () => {
    if (!comment.trim()) return;
    setPosting(true);
    try {
      await invoke('ticket_comment', { ticket_id: t.id, content: comment.trim() });
      setComment('');
      qc.invalidateQueries({ queryKey: ['portal-ticket', id] });
      toast.success('Reply sent');
    } catch (e: any) { toast.error(e.message); }
    finally { setPosting(false); }
  };

  const approveResolution = async () => {
    setActing(true);
    try {
      await invoke('ticket_approve_resolution', { ticket_id: t.id, rating, feedback });
      toast.success('Resolution approved. Thank you!');
      setApproveOpen(false);
      qc.invalidateQueries({ queryKey: ['portal-ticket', id] });
    } catch (e: any) { toast.error(e.message); }
    finally { setActing(false); }
  };

  const rejectResolution = async () => {
    if (!rejectReason.trim()) { toast.error('Please tell us what went wrong'); return; }
    setActing(true);
    try {
      await invoke('ticket_reject_resolution', { ticket_id: t.id, reason: rejectReason });
      toast.success('Sent back for rework');
      setRejectOpen(false);
      setRejectReason('');
      qc.invalidateQueries({ queryKey: ['portal-ticket', id] });
    } catch (e: any) { toast.error(e.message); }
    finally { setActing(false); }
  };

  const stages = ['open', 'assigned', 'in_progress', 'resolved', 'closed'];
  const currentStage = stages.indexOf(t.status);

  // SLA calc
  const slaTotal = (t.sla_hours || 24) * 60;
  const slaUsed = t.sla_deadline ? slaTotal - differenceInMinutes(new Date(t.sla_deadline), new Date()) : 0;
  const slaPct = Math.max(0, Math.min(100, (slaUsed / slaTotal) * 100));
  const slaHoursLeft = t.sla_deadline ? differenceInHours(new Date(t.sla_deadline), new Date()) : null;
  const slaTone = t.sla_breached ? 'red' : slaPct > 80 ? 'red' : slaPct > 60 ? 'amber' : 'green';
  const slaBar = slaTone === 'red' ? 'bg-rose-500' : slaTone === 'amber' ? 'bg-amber-500' : 'bg-emerald-500';

  const showApprovalActions = t.status === 'resolved';

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild><Link to={`/support/${slug}/tickets`}><ArrowLeft className="h-4 w-4 mr-1" />Back to tickets</Link></Button>

      {/* HEADER */}
      <Card className="p-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-mono text-xs text-muted-foreground">{t.ticket_number}</div>
            <h1 className="text-xl font-bold tracking-tight">{t.subject}</h1>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge className={StatusColor[t.status]}>{t.status.replace('_', ' ')}</Badge>
              <Badge variant="outline" className="capitalize">{t.priority} priority</Badge>
              {category && <Badge variant="secondary">{category.name}</Badge>}
              {(t.escalation_level || 0) > 0 && <Badge variant="destructive">Escalated L{t.escalation_level}</Badge>}
              <span className="text-xs text-muted-foreground">Created {formatDistanceToNow(new Date(t.created_at), { addSuffix: true })}</span>
            </div>
          </div>
        </div>

        {/* Status tracker */}
        <div className="mt-5 grid grid-cols-5 gap-1">
          {stages.map((s, i) => (
            <div key={s} className="text-center">
              <div className={`h-2 rounded ${i <= currentStage ? 'bg-primary' : 'bg-slate-200'}`} />
              <div className="text-[10px] mt-1 capitalize text-muted-foreground">{s.replace('_', ' ')}</div>
            </div>
          ))}
        </div>

        {t.description && (
          <div className="mt-5 pt-4 border-t">
            <div className="text-xs uppercase text-muted-foreground mb-1">Description</div>
            <p className="text-sm whitespace-pre-wrap">{t.description}</p>
          </div>
        )}

        {t.resolution_notes && (
          <div className="mt-4 pt-4 border-t bg-green-50 -mx-5 px-5 py-3">
            <div className="text-xs uppercase text-green-700 mb-1 flex items-center gap-2"><CheckCircle2 className="h-3 w-3" />Resolution provided by engineer</div>
            <p className="text-sm whitespace-pre-wrap text-green-900">{t.resolution_notes}</p>
          </div>
        )}
      </Card>

      {/* Approval banner */}
      {showApprovalActions && (
        <Card className="p-4 border-amber-200 bg-amber-50">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="font-semibold text-amber-900 flex items-center gap-2"><ShieldCheck className="h-4 w-4" />Awaiting your confirmation</div>
              <div className="text-xs text-amber-800 mt-0.5">Please review the resolution and approve to close, or request rework.</div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setRejectOpen(true)}><XCircle className="h-4 w-4 mr-1" />Reject / Rework</Button>
              <Button size="sm" onClick={() => setApproveOpen(true)} className="bg-green-600 hover:bg-green-700"><CheckCircle2 className="h-4 w-4 mr-1" />Approve Resolution</Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* SLA */}
        <Card className="p-4">
          <div className="font-semibold text-sm mb-2 flex items-center gap-2"><Clock className="h-4 w-4" />SLA Status</div>
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>Resolution SLA · {t.sla_hours || 24}h</span>
            <span>{t.sla_breached ? <span className="text-rose-600 font-semibold">Breached</span> : slaHoursLeft != null ? <>{slaHoursLeft}h left</> : '—'}</span>
          </div>
          <div className="h-2 rounded bg-slate-100 overflow-hidden">
            <div className={`h-full ${slaBar}`} style={{ width: `${slaPct}%` }} />
          </div>
          <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
            <div>
              <div className="text-muted-foreground">Response SLA</div>
              <div className="font-medium">{t.first_response_at ? '✓ Met' : t.response_breached ? <span className="text-rose-600">Breached</span> : 'Pending'}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Escalation</div>
              <div className="font-medium">{(t.escalation_level || 0) > 0 ? `Level ${t.escalation_level}` : 'None'}</div>
            </div>
          </div>
        </Card>

        {/* Engineer status */}
        <Card className="p-4">
          <div className="font-semibold text-sm mb-3 flex items-center gap-2"><Wrench className="h-4 w-4" />Assignment Status</div>
          {assignedEngineers.length ? (
            <div className="space-y-3">
              {assignedEngineers.map((e: any) => (
                <div key={e.id} className="flex items-start gap-3 p-3 rounded-lg border bg-muted/30">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={e.photo_url || e.avatar_url || undefined} />
                    <AvatarFallback>{(e.full_name || 'E').split(' ').map((s: string) => s[0]).slice(0, 2).join('').toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 text-sm">
                    <div className="font-medium truncate">{e.full_name || 'Engineer'}</div>
                    {e.employee_title && <div className="text-xs text-muted-foreground">{e.employee_title}</div>}
                    <div className="mt-1.5 space-y-1">
                      {e.email && (
                        <a href={`mailto:${e.email}`} className="flex items-center gap-1.5 text-xs text-primary hover:underline break-all">
                          <Mail className="h-3 w-3 shrink-0" />{e.email}
                        </a>
                      )}
                      {e.mobile && (
                        <a href={`tel:${e.mobile}`} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
                          <Phone className="h-3 w-3 shrink-0" />{e.mobile}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Awaiting engineer assignment</div>
          )}
        </Card>


        {/* Asset / context */}
        <Card className="p-4">
          <div className="font-semibold text-sm mb-3 flex items-center gap-2"><FileText className="h-4 w-4" />Context</div>
          <div className="text-sm space-y-1.5">
            {asset ? (
              <>
                <div className="text-xs text-muted-foreground">Related Asset</div>
                <div className="font-medium">{asset.asset_tag} · {asset.brand} {asset.model}</div>
                <div className="text-xs text-muted-foreground capitalize">{asset.asset_type}</div>
              </>
            ) : <div className="text-sm text-muted-foreground">No asset linked</div>}
            {t.department && <div className="text-xs mt-2"><span className="text-muted-foreground">Department:</span> {t.department}</div>}
            {t.contact_person_name && <div className="text-xs"><span className="text-muted-foreground">Reported by:</span> {t.contact_person_name}</div>}
          </div>
        </Card>
      </div>

      {/* VISITS */}
      {visits.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b font-semibold text-sm flex items-center gap-2"><Calendar className="h-4 w-4" />Site Visits ({visits.length})</div>
          <div className="divide-y">
            {visits.map((v: any) => (
              <div key={v.id} className="px-4 py-3 text-sm">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="font-medium">{v.visit_title || 'Service Visit'}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-3 flex-wrap mt-1">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{format(new Date(v.visit_date), 'dd MMM yyyy')} {v.scheduled_time?.slice(0, 5)}</span>
                      {v.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{v.location}</span>}
                      {v.expected_duration && <span>· {v.expected_duration} min</span>}
                    </div>
                  </div>
                  <Badge className={StatusColor[v.status] || 'bg-slate-100 text-slate-700'}>{v.status}</Badge>
                </div>

                {v.engineer && (
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    <Avatar className="h-7 w-7">
                      <AvatarImage src={v.engineer.photo_url || v.engineer.avatar_url} />
                      <AvatarFallback className="text-[10px]">{v.engineer.full_name?.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{v.engineer.full_name}<span className="text-muted-foreground font-normal"> · {v.engineer.employee_title || 'Engineer'}</span></div>
                      <div className="text-muted-foreground flex items-center gap-3 flex-wrap">
                        {v.engineer.mobile && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{v.engineer.mobile}</span>}
                        {v.engineer.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{v.engineer.email}</span>}
                      </div>
                    </div>
                  </div>
                )}

                {(v.check_in_time || v.check_out_time) && (
                  <div className="mt-2 text-xs text-muted-foreground flex gap-3 flex-wrap">
                    {v.check_in_time && <span>✓ Checked in {format(new Date(v.check_in_time), 'dd MMM HH:mm')}</span>}
                    {v.check_out_time && <span>✓ Checked out {format(new Date(v.check_out_time), 'dd MMM HH:mm')}</span>}
                  </div>
                )}
                {v.problem_description && <p className="text-xs mt-2 text-slate-600">{v.problem_description}</p>}
                {v.work_done_summary && <p className="text-xs mt-2 italic text-slate-700 bg-slate-50 rounded p-2">Work done: "{v.work_done_summary}"</p>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* TIMELINE */}
      <Card className="p-4">
        <div className="font-semibold text-sm mb-3 flex items-center gap-2"><Clock className="h-4 w-4" />Live Service Timeline</div>
        <ol className="relative border-l border-slate-200 ml-3 space-y-3">
          {timeline.map((e: any, i: number) => (
            <li key={i} className="ml-4">
              <span className={`absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full ring-4 ring-white ${TimelineDot[e.kind] || 'bg-slate-400'}`} />
              <div className="text-xs text-muted-foreground">{format(new Date(e.ts), 'dd MMM yyyy · HH:mm')}</div>
              <div className="text-sm font-medium">{e.label}</div>
              {e.detail && <div className="text-xs text-muted-foreground">{e.detail}</div>}
            </li>
          ))}
        </ol>
      </Card>

      {/* ATTACHMENTS */}
      {attachments.length > 0 && (
        <Card className="p-4">
          <div className="font-semibold mb-2 flex items-center gap-2"><FileText className="h-4 w-4" />Attachments ({attachments.length})</div>
          <ul className="space-y-1 text-sm">
            {attachments.map((a: any) => (<li key={a.id} className="text-primary underline truncate">{a.file_name}</li>))}
          </ul>
        </Card>
      )}

      {/* CONVERSATION */}
      <Card className="p-4">
        <div className="font-semibold mb-3 flex items-center gap-2"><MessageSquare className="h-4 w-4" />Conversation ({comments.length})</div>
        <div className="space-y-3">
          {comments.length === 0 && <div className="text-sm text-muted-foreground">No comments yet.</div>}
          {comments.map((c: any) => (
            <div key={c.id} className="bg-slate-50 rounded p-3">
              <div className="text-xs text-muted-foreground">{format(new Date(c.created_at), 'dd MMM yyyy, HH:mm')}</div>
              <p className="text-sm mt-1 whitespace-pre-wrap">{c.content}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          <Textarea value={comment} onChange={e => setComment(e.target.value)} rows={3} placeholder="Add a reply…" maxLength={2000} />
          <div className="flex justify-end">
            <Button size="sm" onClick={postComment} disabled={posting || !comment.trim()}>
              {posting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
              Send
            </Button>
          </div>
        </div>
      </Card>

      {/* APPROVE DIALOG */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Approve Resolution</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <div className="text-sm font-medium mb-1">Rate the service</div>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} onClick={() => setRating(n)} type="button">
                    <Star className={`h-7 w-7 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium mb-1">Feedback (optional)</div>
              <Textarea value={feedback} onChange={e => setFeedback(e.target.value)} rows={3} placeholder="Tell us about your experience…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOpen(false)}>Cancel</Button>
            <Button onClick={approveResolution} disabled={acting} className="bg-green-600 hover:bg-green-700">
              {acting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Approve & Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* REJECT DIALOG */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Request Rework</DialogTitle></DialogHeader>
          <div>
            <div className="text-sm font-medium mb-1">What's still wrong?</div>
            <Textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={4} placeholder="Please describe what needs more attention…" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button onClick={rejectResolution} disabled={acting} variant="destructive">
              {acting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Send for Rework
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SupportPortalTicketDetail;
