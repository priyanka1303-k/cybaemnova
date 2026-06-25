import React, { useEffect, useMemo, useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Save, Send, CheckCircle2, Plus, Trash2, FileDown, PenLine, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import {
  useAppraisal, useAppraisalResponses, useAppraisalGoals,
  useUpsertAppraisal, useSaveResponse, useSaveGoal, useDeleteGoal,
  useAppraisalSignatures, useAddSignature, useCreatePipFromAppraisal,
  computeSideScore, computeFinal, logActivity, notifyAppraisal,
  type AppraisalResponse, type AppraisalGoal,
} from '@/hooks/useAppraisals';
import {
  SECTIONS, RATING_OPTIONS, DEPARTMENT_COMPETENCIES, RESPONSIBILITIES, BEHAVIOURAL,
  finalRatingLabel,
} from '@/lib/appraisal/sections';
import SignatureCaptureDialog from '@/components/appraisal/SignatureCaptureDialog';
import Feedback360Card from '@/components/appraisal/Feedback360Card';
import AiSummaryCard from '@/components/appraisal/AiSummaryCard';
import { generateAppraisalPdf } from '@/lib/appraisal/appraisalPdf';
import { useAppraisalAccess } from '@/lib/appraisal/permissions';
import { Lock } from 'lucide-react';

type Role = 'employee' | 'manager' | 'dept_head' | 'hr' | 'ceo' | 'auditor' | 'viewer';

const STATUS_COLOR: Record<string, string> = {
  draft: 'outline', self_submitted: 'default', manager_reviewed: 'default',
  dept_head_reviewed: 'default', hr_reviewed: 'default',
  final_approved: 'secondary', acknowledged: 'secondary',
  revision_required: 'destructive', rejected: 'destructive',
};

const RatingPicker: React.FC<{ value: number | null; onChange: (v: number | null) => void; disabled?: boolean }> = ({ value, onChange, disabled }) => (
  <Select value={value ? String(value) : ''} onValueChange={(v) => onChange(v ? Number(v) : null)} disabled={disabled}>
    <SelectTrigger className="h-8 w-44"><SelectValue placeholder="Rate" /></SelectTrigger>
    <SelectContent>
      {RATING_OPTIONS.map(o => <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>)}
    </SelectContent>
  </Select>
);

const RatingGrid: React.FC<{
  items: { key: string; label: string }[];
  sectionKey: string;
  appraisalId: string;
  responses: AppraisalResponse[];
  role: Role;
  status: string;
}> = ({ items, sectionKey, appraisalId, responses, role, status }) => {
  const save = useSaveResponse();
  const byKey = useMemo(() => new Map(responses.filter(r => r.section_key === sectionKey).map(r => [r.item_key, r])), [responses, sectionKey]);
  const canSelf = role === 'employee' && status === 'draft';
  const canMgr = role === 'manager' && status === 'self_submitted';

  const update = (item: { key: string; label: string }, patch: Partial<AppraisalResponse>) => {
    const existing = byKey.get(item.key);
    save.mutate({
      ...(existing || {}),
      ...patch,
      appraisal_id: appraisalId, section_key: sectionKey, item_key: item.key, item_label: item.label,
    });
  };

  return (
    <div className="space-y-2">
      {items.map((it) => {
        const r = byKey.get(it.key);
        return (
          <div key={it.key} className="grid md:grid-cols-[1.5fr_1fr_1fr_1fr_1fr] gap-2 items-start py-2 border-b last:border-0">
            <div className="font-medium text-sm pt-1.5">{it.label}</div>
            <RatingPicker value={r?.self_rating ?? null} disabled={!canSelf} onChange={(v) => update(it, { self_rating: v })} />
            <Textarea className="min-h-[36px] text-sm" placeholder="Self comment" disabled={!canSelf} defaultValue={r?.self_comment || ''} onBlur={(e) => e.target.value !== (r?.self_comment || '') && update(it, { self_comment: e.target.value })} />
            <RatingPicker value={r?.manager_rating ?? null} disabled={!canMgr} onChange={(v) => update(it, { manager_rating: v })} />
            <Textarea className="min-h-[36px] text-sm" placeholder="Manager comment" disabled={!canMgr} defaultValue={r?.manager_comment || ''} onBlur={(e) => e.target.value !== (r?.manager_comment || '') && update(it, { manager_comment: e.target.value })} />
          </div>
        );
      })}
    </div>
  );
};

const FreeformList: React.FC<{
  sectionKey: string; appraisalId: string; responses: AppraisalResponse[];
  role: Role; status: string; description?: string;
}> = ({ sectionKey, appraisalId, responses, role, status, description }) => {
  const save = useSaveResponse();
  const items = responses.filter(r => r.section_key === sectionKey);
  const [newText, setNewText] = useState('');
  const canSelf = role === 'employee' && status === 'draft';

  const add = () => {
    if (!newText.trim()) return;
    save.mutate({
      appraisal_id: appraisalId, section_key: sectionKey,
      item_key: `item_${Date.now()}`, item_label: newText.trim(),
    });
    setNewText('');
  };

  return (
    <div className="space-y-3">
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
      <div className="space-y-2">
        {items.map(it => (
          <div key={it.id} className="p-2 rounded border text-sm">{it.item_label || it.self_comment}</div>
        ))}
        {items.length === 0 && <div className="text-xs text-muted-foreground">No entries yet.</div>}
      </div>
      {canSelf && (
        <div className="flex gap-2">
          <Input value={newText} onChange={(e) => setNewText(e.target.value)} placeholder="Add entry…" onKeyDown={(e) => e.key === 'Enter' && add()} />
          <Button size="sm" onClick={add}><Plus className="h-4 w-4" /></Button>
        </div>
      )}
    </div>
  );
};

const GoalsSection: React.FC<{ appraisalId: string; role: Role; status: string }> = ({ appraisalId, role, status }) => {
  const { data: goals = [] } = useAppraisalGoals(appraisalId);
  const save = useSaveGoal(); const del = useDeleteGoal();
  const canSelf = role === 'employee' && status === 'draft';
  const canMgr = role === 'manager' && status === 'self_submitted';
  const [newGoal, setNewGoal] = useState('');

  const add = () => {
    if (!newGoal.trim()) return;
    save.mutate({ appraisal_id: appraisalId, goal_title: newGoal.trim(), sort_order: goals.length });
    setNewGoal('');
  };

  return (
    <div className="space-y-3">
      <div className="space-y-3">
        {goals.map((g) => (
          <Card key={g.id}>
            <CardContent className="p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="font-medium text-sm">{g.goal_title}</div>
                {canSelf && (
                  <Button size="sm" variant="ghost" onClick={() => del.mutate({ id: g.id, appraisal_id: appraisalId })}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
              <div className="grid md:grid-cols-4 gap-2">
                <div><Label className="text-xs">Target</Label><Input disabled={!canSelf} defaultValue={g.target || ''} onBlur={(e) => e.target.value !== (g.target || '') && save.mutate({ id: g.id, appraisal_id: appraisalId, target: e.target.value })} /></div>
                <div><Label className="text-xs">Achievement</Label><Input disabled={!canSelf} defaultValue={g.achievement || ''} onBlur={(e) => e.target.value !== (g.achievement || '') && save.mutate({ id: g.id, appraisal_id: appraisalId, achievement: e.target.value })} /></div>
                <div><Label className="text-xs">Completion %</Label><Input type="number" disabled={!canSelf} defaultValue={g.completion_pct?.toString() || ''} onBlur={(e) => save.mutate({ id: g.id, appraisal_id: appraisalId, completion_pct: e.target.value ? Number(e.target.value) : null })} /></div>
                <div><Label className="text-xs">Manager Rating</Label>
                  <RatingPicker disabled={!canMgr} value={g.manager_rating ?? null} onChange={(v) => save.mutate({ id: g.id, appraisal_id: appraisalId, manager_rating: v })} />
                </div>
              </div>
              <div><Label className="text-xs">Business Impact</Label><Textarea rows={2} disabled={!canSelf} defaultValue={g.business_impact || ''} onBlur={(e) => e.target.value !== (g.business_impact || '') && save.mutate({ id: g.id, appraisal_id: appraisalId, business_impact: e.target.value })} /></div>
            </CardContent>
          </Card>
        ))}
        {goals.length === 0 && <div className="text-xs text-muted-foreground">No KRA goals yet.</div>}
      </div>
      {canSelf && (
        <div className="flex gap-2">
          <Input value={newGoal} onChange={(e) => setNewGoal(e.target.value)} placeholder="Add KRA / goal title" onKeyDown={(e) => e.key === 'Enter' && add()} />
          <Button size="sm" onClick={add}><Plus className="h-4 w-4 mr-1" /> Add Goal</Button>
        </div>
      )}
    </div>
  );
};

const AppraisalDetail: React.FC = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, roles } = useAuth();
  const { tenantId } = useTenantFilter();
  const access = useAppraisalAccess();
  const { data: appraisal, isLoading } = useAppraisal(id);
  const { data: responses = [] } = useAppraisalResponses(id);
  const { data: goals = [] } = useAppraisalGoals(id);
  const { data: signatures = [] } = useAppraisalSignatures(id);
  const upsert = useUpsertAppraisal();
  const addSignature = useAddSignature();
  const createPip = useCreatePipFromAppraisal();
  const [tab, setTab] = useState('goals');
  const [sigOpen, setSigOpen] = useState(false);
  const [pendingTransition, setPendingTransition] = useState<{ to: string; action: string; sigRole: string } | null>(null);

  const role: Role = useMemo(() => {
    if (!appraisal || !user) return 'viewer';
    if (access.isReadOnly) return 'auditor';
    if (appraisal.employee_user_id === user.id) return 'employee';
    if (appraisal.manager_user_id === user.id) return 'manager';
    if (appraisal.dept_head_user_id === user.id) return 'dept_head';
    if (access.hasRole('ceo')) return 'ceo';
    if (access.hasRole('hr_admin')) return 'hr';
    if (access.hasRole(['company_admin', 'super_admin'])) return 'hr';
    return 'viewer';
  }, [appraisal, user, access]);

  // recompute scores when responses change
  useEffect(() => {
    if (!appraisal) return;
    const self = computeSideScore(responses, 'self');
    const mgr = computeSideScore(responses, 'manager');
    if (self !== (appraisal.self_score ?? 0) || mgr !== (appraisal.manager_score ?? 0)) {
      const next = { ...appraisal, self_score: self, manager_score: mgr };
      upsert.mutate({
        id: appraisal.id, self_score: self, manager_score: mgr,
        final_score: computeFinal(next as any),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [responses.length, responses.map(r => `${r.self_rating}-${r.manager_rating}`).join('|')]);

  const sigByRole = useMemo(() => new Map(signatures.map(s => [s.role, s])), [signatures]);

  if (isLoading || !appraisal) {
    return <MainLayout><div className="p-6 text-sm text-muted-foreground">Loading…</div></MainLayout>;
  }

  const techItems = appraisal.department_key ? DEPARTMENT_COMPETENCIES[appraisal.department_key]?.items || [] : [];


  const transition = async (to: string, action: string, patch: Partial<typeof appraisal> = {}) => {
    await upsert.mutateAsync({ id: appraisal.id, status: to as any, ...patch, ...(stageStamp(to)) });
    await logActivity(tenantId, appraisal.id, action, appraisal.status, to);
    // Notify next stakeholder
    const notifyMap: Record<string, string | null | undefined> = {
      self_submitted: appraisal.manager_user_id,
      manager_reviewed: appraisal.dept_head_user_id,
      dept_head_reviewed: null, // HR — broadcast via title only
      hr_reviewed: null,
      final_approved: appraisal.employee_user_id,
      acknowledged: appraisal.manager_user_id,
      revision_required: appraisal.employee_user_id,
    };
    const recipient = notifyMap[to];
    if (recipient) {
      await notifyAppraisal(tenantId, recipient, `Appraisal: ${to.replace(/_/g, ' ')}`, action, appraisal.id);
    }
    toast({ title: 'Status updated', description: to.replace(/_/g, ' ') });
  };

  function stageStamp(to: string): Partial<typeof appraisal> {
    const now = new Date().toISOString();
    if (to === 'self_submitted') return { self_submitted_at: now } as any;
    if (to === 'manager_reviewed') return { manager_reviewed_at: now } as any;
    if (to === 'dept_head_reviewed') return { dept_head_reviewed_at: now } as any;
    if (to === 'hr_reviewed') return { hr_reviewed_at: now } as any;
    if (to === 'final_approved') return { final_approved_at: now, final_rating: finalRatingLabel(appraisal.final_score) } as any;
    if (to === 'acknowledged') return { acknowledged_at: now } as any;
    return {};
  }

  const sigByRole = useMemo(() => new Map(signatures.map(s => [s.role, s])), [signatures]);

  const askSignThenTransition = (to: string, action: string, sigRole: string) => {
    if (sigByRole.has(sigRole)) {
      // already signed earlier — just transition
      transition(to, action);
      return;
    }
    setPendingTransition({ to, action, sigRole });
    setSigOpen(true);
  };

  const handleSignatureSaved = async (dataUrl: string) => {
    if (!pendingTransition) return;
    await addSignature.mutateAsync({
      appraisal_id: appraisal.id, role: pendingTransition.sigRole,
      signature_data_url: dataUrl,
    });
    await transition(pendingTransition.to, pendingTransition.action);
    setPendingTransition(null);
  };

  const downloadPdf = async () => {
    const doc = await generateAppraisalPdf({
      appraisal, responses, goals, signatures,
      cycleName: 'Appraisal Cycle',
    });
    doc.save(`appraisal-${appraisal.id.slice(0, 8)}.pdf`);
  };

  const Actions = () => {
    const status = appraisal.status;
    const buttons: React.ReactNode[] = [];
    if (role === 'employee' && status === 'draft')
      buttons.push(<Button key="submit" onClick={() => askSignThenTransition('self_submitted', 'Self-appraisal submitted', 'employee')}><PenLine className="h-4 w-4 mr-1" /> Sign & Submit Self-Appraisal</Button>);
    if (role === 'manager' && status === 'self_submitted')
      buttons.push(<Button key="mgr" onClick={() => askSignThenTransition('manager_reviewed', 'Manager review completed', 'manager')}><PenLine className="h-4 w-4 mr-1" /> Sign & Submit Manager Review</Button>);
    if (role === 'dept_head' && status === 'manager_reviewed')
      buttons.push(<Button key="dh" onClick={() => askSignThenTransition('dept_head_reviewed', 'Department head review completed', 'dept_head')}><PenLine className="h-4 w-4 mr-1" /> Sign & Approve as Dept Head</Button>);
    if (role === 'hr' && (status === 'dept_head_reviewed' || status === 'manager_reviewed'))
      buttons.push(<Button key="hr" onClick={() => askSignThenTransition('hr_reviewed', 'HR review completed', 'hr')}><PenLine className="h-4 w-4 mr-1" /> Sign & Submit HR Review</Button>);
    // CEO approval — required when HR has recommended promotion or increment
    if (role === 'ceo' && status === 'hr_reviewed' && (appraisal.promotion_recommended || (appraisal.increment_recommended_pct ?? 0) > 0))
      buttons.push(<Button key="ceo" onClick={() => askSignThenTransition('final_approved', 'CEO approved promotion/increment', 'ceo' as any)}><CheckCircle2 className="h-4 w-4 mr-1" /> CEO Approve</Button>);
    if (role === 'hr' && status === 'hr_reviewed' && !appraisal.promotion_recommended && !(appraisal.increment_recommended_pct ?? 0))
      buttons.push(<Button key="final" onClick={() => transition('final_approved', 'Final approval granted')}><CheckCircle2 className="h-4 w-4 mr-1" /> Final Approve</Button>);
    if (role === 'employee' && status === 'final_approved')
      buttons.push(<Button key="ack" onClick={() => askSignThenTransition('acknowledged', 'Employee acknowledged appraisal', 'employee')}><CheckCircle2 className="h-4 w-4 mr-1" /> Sign & Acknowledge</Button>);
    if (role === 'hr' && !['draft', 'final_approved', 'acknowledged'].includes(status))
      buttons.push(<Button key="rev" variant="outline" onClick={() => transition('revision_required', 'Sent back for revision')}>Send Back</Button>);

    // PIP creation — HR only
    if (role === 'hr' && access.can('assign_pip') && appraisal.final_score != null && appraisal.final_score < 60 && ['hr_reviewed', 'final_approved', 'acknowledged'].includes(status))
      buttons.push(<Button key="pip" variant="destructive" onClick={() => createPip.mutate({
        employee_user_id: appraisal.employee_user_id,
        trigger_reason: `Appraisal score ${appraisal.final_score} (${finalRatingLabel(appraisal.final_score)})`,
        improvement_goals: appraisal.manager_improvements || 'See appraisal review.',
        duration_days: 60,
      })}><AlertTriangle className="h-4 w-4 mr-1" /> Create PIP</Button>);

    // PDF — Auditor and other read-only roles may still export
    if (access.can('export_reports') || role !== 'viewer')
      buttons.push(<Button key="pdf" variant="outline" onClick={downloadPdf}><FileDown className="h-4 w-4 mr-1" /> Download PDF</Button>);

    return <>{buttons}</>;
  };

  const canEditReviewer = (target: Role) => !access.isReadOnly && role === target;

  return (
    <MainLayout>
      <SignatureCaptureDialog
        open={sigOpen} onOpenChange={(o) => { setSigOpen(o); if (!o) setPendingTransition(null); }}
        title={pendingTransition ? `Sign as ${pendingTransition.sigRole.replace(/_/g, ' ')}` : 'Sign'}
        onSigned={handleSignatureSaved}
      />
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <CardTitle className="text-xl">Performance Appraisal</CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Department: {appraisal.department_key || '—'} · Designation: {appraisal.designation || '—'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_COLOR[appraisal.status] as any} className="capitalize">{appraisal.status.replace(/_/g, ' ')}</Badge>
                <Badge variant="outline">Viewing as: {role}</Badge>
                {access.isReadOnly && <Badge variant="outline" className="gap-1"><Lock className="h-3 w-3" /> Auditor (Read-only)</Badge>}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
              {[
                ['Self (20%)', appraisal.self_score],
                ['Manager (40%)', appraisal.manager_score],
                ['Dept Head (20%)', appraisal.dept_head_score],
                ['HR (10%)', appraisal.hr_score],
                ['Attendance (5%)', appraisal.attendance_score],
                ['Learning (5%)', appraisal.learning_score],
                ['Final Score', appraisal.final_score],
              ].map(([l, v]) => (
                <div key={l as string} className="p-2 rounded bg-muted/40 text-center">
                  <div className="text-[10px] uppercase text-muted-foreground">{l}</div>
                  <div className="font-semibold text-base">{v != null ? Number(v).toFixed(1) : '—'}</div>
                </div>
              ))}
            </div>
            <div className="text-center text-sm mt-3">
              Final Rating: <span className="font-semibold">{finalRatingLabel(appraisal.final_score)}</span>
            </div>
          </CardContent>
        </Card>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex-wrap h-auto">
            {SECTIONS.map(s => <TabsTrigger key={s.key} value={s.key} className="text-xs">{s.label}</TabsTrigger>)}
            <TabsTrigger value="review" className="text-xs">Manager / HR Review</TabsTrigger>
          </TabsList>

          {SECTIONS.map((s) => (
            <TabsContent key={s.key} value={s.key}>
              <Card><CardHeader className="pb-2"><CardTitle className="text-base">{s.label}</CardTitle>
                {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
              </CardHeader><CardContent>
                {s.type === 'goal_list' && <GoalsSection appraisalId={appraisal.id} role={role} status={appraisal.status} />}
                {s.type === 'rating_grid' && (
                  <>
                    <div className="hidden md:grid md:grid-cols-[1.5fr_1fr_1fr_1fr_1fr] gap-2 text-[10px] uppercase text-muted-foreground pb-2 border-b mb-2">
                      <div>Competency</div><div>Self Rating</div><div>Self Comment</div><div>Manager Rating</div><div>Manager Comment</div>
                    </div>
                    <RatingGrid
                      items={s.key === 'tech' ? techItems : (s.items || (s.key === 'responsibilities' ? RESPONSIBILITIES : BEHAVIOURAL))}
                      sectionKey={s.key} appraisalId={appraisal.id}
                      responses={responses} role={role} status={appraisal.status}
                    />
                    {s.key === 'tech' && techItems.length === 0 && (
                      <p className="text-xs text-muted-foreground">No technical competencies — set the employee's department on the cycle assignment.</p>
                    )}
                  </>
                )}
                {s.type === 'freeform_list' && (
                  <FreeformList sectionKey={s.key} appraisalId={appraisal.id} responses={responses} role={role} status={appraisal.status} description={s.description} />
                )}
              </CardContent></Card>
            </TabsContent>
          ))}

          <TabsContent value="review">
            <Card><CardHeader className="pb-2"><CardTitle className="text-base">Reviewer Summary</CardTitle></CardHeader><CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Manager — Strengths</Label>
                  <Textarea rows={3} disabled={!canEditReviewer('manager')} defaultValue={appraisal.manager_strengths || ''}
                    onBlur={(e) => e.target.value !== (appraisal.manager_strengths || '') && upsert.mutate({ id: appraisal.id, manager_strengths: e.target.value })} />
                </div>
                <div>
                  <Label>Manager — Improvement Areas</Label>
                  <Textarea rows={3} disabled={!canEditReviewer('manager')} defaultValue={appraisal.manager_improvements || ''}
                    onBlur={(e) => e.target.value !== (appraisal.manager_improvements || '') && upsert.mutate({ id: appraisal.id, manager_improvements: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <Label>Manager Comments</Label>
                  <Textarea rows={3} disabled={!canEditReviewer('manager')} defaultValue={appraisal.manager_comments || ''}
                    onBlur={(e) => e.target.value !== (appraisal.manager_comments || '') && upsert.mutate({ id: appraisal.id, manager_comments: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <Label>Department Head Comments</Label>
                  <Textarea rows={3} disabled={!canEditReviewer('dept_head')} defaultValue={appraisal.dept_head_comments || ''}
                    onBlur={(e) => e.target.value !== (appraisal.dept_head_comments || '') && upsert.mutate({ id: appraisal.id, dept_head_comments: e.target.value })} />
                </div>
                <div>
                  <Label>HR Attendance Score (0–100)</Label>
                  <Input type="number" disabled={!canEditReviewer('hr')} defaultValue={appraisal.attendance_score?.toString() || ''}
                    onBlur={(e) => upsert.mutate({ id: appraisal.id, attendance_score: e.target.value ? Number(e.target.value) : null, final_score: computeFinal({ ...appraisal, attendance_score: e.target.value ? Number(e.target.value) : null } as any) })} />
                </div>
                <div>
                  <Label>HR Learning Score (0–100)</Label>
                  <Input type="number" disabled={!canEditReviewer('hr')} defaultValue={appraisal.learning_score?.toString() || ''}
                    onBlur={(e) => upsert.mutate({ id: appraisal.id, learning_score: e.target.value ? Number(e.target.value) : null, final_score: computeFinal({ ...appraisal, learning_score: e.target.value ? Number(e.target.value) : null } as any) })} />
                </div>
                <div>
                  <Label>HR Score (0–100)</Label>
                  <Input type="number" disabled={!canEditReviewer('hr')} defaultValue={appraisal.hr_score?.toString() || ''}
                    onBlur={(e) => upsert.mutate({ id: appraisal.id, hr_score: e.target.value ? Number(e.target.value) : null, final_score: computeFinal({ ...appraisal, hr_score: e.target.value ? Number(e.target.value) : null } as any) })} />
                </div>
                <div>
                  <Label>Dept Head Score (0–100)</Label>
                  <Input type="number" disabled={!canEditReviewer('dept_head')} defaultValue={appraisal.dept_head_score?.toString() || ''}
                    onBlur={(e) => upsert.mutate({ id: appraisal.id, dept_head_score: e.target.value ? Number(e.target.value) : null, final_score: computeFinal({ ...appraisal, dept_head_score: e.target.value ? Number(e.target.value) : null } as any) })} />
                </div>
                <div className="flex items-center gap-2">
                  <Switch disabled={!canEditReviewer('hr') && !canEditReviewer('manager')} checked={appraisal.promotion_recommended}
                    onCheckedChange={(v) => upsert.mutate({ id: appraisal.id, promotion_recommended: v })} />
                  <Label>Promotion Recommended</Label>
                </div>
                <div>
                  <Label>Increment Recommended %</Label>
                  <Input type="number" step="0.5" disabled={!canEditReviewer('hr') && !canEditReviewer('manager')}
                    defaultValue={appraisal.increment_recommended_pct?.toString() || ''}
                    onBlur={(e) => upsert.mutate({ id: appraisal.id, increment_recommended_pct: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="md:col-span-2">
                  <Label>HR Comments</Label>
                  <Textarea rows={3} disabled={!canEditReviewer('hr')} defaultValue={appraisal.hr_comments || ''}
                    onBlur={(e) => e.target.value !== (appraisal.hr_comments || '') && upsert.mutate({ id: appraisal.id, hr_comments: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <Label>Employee Acknowledgement</Label>
                  <Textarea rows={2} disabled={role !== 'employee' || appraisal.status !== 'final_approved'}
                    defaultValue={appraisal.employee_acknowledgement || ''}
                    onBlur={(e) => e.target.value !== (appraisal.employee_acknowledgement || '') && upsert.mutate({ id: appraisal.id, employee_acknowledgement: e.target.value })} />
                </div>
              </div>
            </CardContent></Card>
          </TabsContent>
        </Tabs>

        {signatures.length > 0 && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><PenLine className="h-4 w-4" /> Signatures</CardTitle></CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                {signatures.map((s) => (
                  <div key={s.id} className="border rounded p-2 bg-muted/30">
                    <div className="text-[10px] uppercase text-muted-foreground tracking-wide">{s.role.replace(/_/g, ' ')}</div>
                    <img src={s.signature_data_url} alt={`${s.role} signature`} className="h-14 w-full object-contain bg-white rounded" />
                    <div className="text-xs mt-1">{s.signer_name || '—'}</div>
                    <div className="text-[10px] text-muted-foreground">{new Date(s.signed_at).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Feedback360Card appraisalId={appraisal.id} canReview={role !== 'employee'} />
        <AiSummaryCard appraisalId={appraisal.id} canGenerate={role === 'hr'} />

        <div className="flex flex-wrap items-center justify-end gap-2 sticky bottom-0 bg-background/95 backdrop-blur py-3 border-t">
          <Actions />
        </div>

      </div>
    </MainLayout>
  );
};

export default AppraisalDetail;
