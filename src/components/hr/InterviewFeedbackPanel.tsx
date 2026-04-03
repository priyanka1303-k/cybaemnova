import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Star, Plus, Trash2, MessageSquare, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useInterviewFeedback, InterviewFeedback, ROUND_TYPES, RECOMMENDATIONS } from '@/hooks/useInterviewFeedback';
import { useHRCandidates, HRCandidate } from '@/hooks/useHRModule';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  candidateId?: string;
  candidate?: HRCandidate;
}

const ScoreInput: React.FC<{ label: string; value: number | null; onChange: (v: number) => void }> = ({ label, value, onChange }) => (
  <div className="space-y-1">
    <Label className="text-xs">{label}</Label>
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={cn(
            'w-8 h-8 rounded-md text-xs font-medium transition-colors border',
            value && n <= value
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-muted/50 text-muted-foreground border-border hover:bg-muted'
          )}
        >
          {n}
        </button>
      ))}
    </div>
  </div>
);

const InterviewFeedbackPanel: React.FC<Props> = ({ candidateId, candidate }) => {
  const { data: feedbacks = [], create, remove, aggregateScores } = useInterviewFeedback(candidateId);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    interviewer_name: '',
    round_type: 'screening',
    interview_date: '',
    technical_skills: null as number | null,
    communication: null as number | null,
    problem_solving: null as number | null,
    culture_fit: null as number | null,
    strengths: '',
    weaknesses: '',
    comments: '',
    recommendation: 'hold' as string,
  });

  const aggregate = aggregateScores(feedbacks);

  const handleSubmit = () => {
    if (!candidateId || !form.interviewer_name) return;
    create.mutate({
      candidate_id: candidateId,
      job_opening_id: candidate?.job_opening_id || null,
      ...form,
    }, {
      onSuccess: () => {
        setShowForm(false);
        setForm({
          interviewer_name: '', round_type: 'screening', interview_date: '',
          technical_skills: null, communication: null, problem_solving: null,
          culture_fit: null, strengths: '', weaknesses: '', comments: '', recommendation: 'hold',
        });
      },
    });
  };

  const getDecisionIcon = (decision: string) => {
    switch (decision) {
      case 'hire': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'reject': return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default: return <TrendingUp className="w-4 h-4 text-amber-600" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Aggregate Score Card */}
      {aggregate && (
        <Card className="border border-primary/20 bg-primary/[0.02]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                {getDecisionIcon(aggregate.autoDecision)}
                AI Suggestion: <span className="capitalize">{aggregate.autoDecision}</span>
              </h4>
              <Badge variant="secondary" className="text-[10px]">{aggregate.totalRounds} round(s)</Badge>
            </div>
            <div className="grid grid-cols-5 gap-3">
              {[
                { label: 'Technical', value: aggregate.technical_skills },
                { label: 'Communication', value: aggregate.communication },
                { label: 'Problem Solving', value: aggregate.problem_solving },
                { label: 'Culture Fit', value: aggregate.culture_fit },
                { label: 'Overall', value: aggregate.overall },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <p className="text-lg font-bold text-foreground">{s.value ?? '—'}</p>
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  <Progress value={(Number(s.value) || 0) * 20} className="h-1 mt-1" />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-3 text-[10px]">
              <span className="text-green-600">✓ Strong Hire: {aggregate.strongHires}</span>
              <span className="text-emerald-600">✓ Hire: {aggregate.hires}</span>
              <span className="text-amber-600">⏸ Hold: {aggregate.holds}</span>
              <span className="text-red-600">✕ Reject: {aggregate.rejects}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">Interview Feedback ({feedbacks.length})</h4>
        <Button size="sm" onClick={() => setShowForm(true)}>
          <Plus className="w-3 h-3 mr-1" />Add Feedback
        </Button>
      </div>

      {/* Feedback Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Submit Interview Feedback</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Interviewer Name *</Label><Input value={form.interviewer_name} onChange={e => setForm(f => ({ ...f, interviewer_name: e.target.value }))} /></div>
              <div><Label>Round Type</Label>
                <Select value={form.round_type} onValueChange={v => setForm(f => ({ ...f, round_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ROUND_TYPES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Interview Date</Label><Input type="date" value={form.interview_date} onChange={e => setForm(f => ({ ...f, interview_date: e.target.value }))} /></div>

            <div className="border rounded-lg p-3 space-y-3 bg-muted/20">
              <p className="text-xs font-semibold text-foreground">Scoring (1-5)</p>
              <div className="grid grid-cols-2 gap-3">
                <ScoreInput label="Technical Skills" value={form.technical_skills} onChange={v => setForm(f => ({ ...f, technical_skills: v }))} />
                <ScoreInput label="Communication" value={form.communication} onChange={v => setForm(f => ({ ...f, communication: v }))} />
                <ScoreInput label="Problem Solving" value={form.problem_solving} onChange={v => setForm(f => ({ ...f, problem_solving: v }))} />
                <ScoreInput label="Culture Fit" value={form.culture_fit} onChange={v => setForm(f => ({ ...f, culture_fit: v }))} />
              </div>
            </div>

            <div><Label>Strengths</Label><Textarea value={form.strengths} onChange={e => setForm(f => ({ ...f, strengths: e.target.value }))} rows={2} placeholder="Key strengths observed..." /></div>
            <div><Label>Weaknesses</Label><Textarea value={form.weaknesses} onChange={e => setForm(f => ({ ...f, weaknesses: e.target.value }))} rows={2} placeholder="Areas of improvement..." /></div>
            <div><Label>Comments</Label><Textarea value={form.comments} onChange={e => setForm(f => ({ ...f, comments: e.target.value }))} rows={2} placeholder="Additional comments..." /></div>

            <div><Label>Recommendation *</Label>
              <div className="grid grid-cols-4 gap-2 mt-1">
                {RECOMMENDATIONS.map(r => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, recommendation: r.value }))}
                    className={cn(
                      'px-2 py-2 rounded-md text-xs font-medium transition-all border',
                      form.recommendation === r.value
                        ? r.color + ' border-current ring-1 ring-current/30'
                        : 'bg-muted/30 text-muted-foreground border-border hover:bg-muted'
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <Button onClick={handleSubmit} disabled={!form.interviewer_name || create.isPending} className="w-full">
              {create.isPending ? 'Submitting...' : 'Submit Feedback'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Feedback History */}
      {feedbacks.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground text-sm">No feedback submitted yet.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {feedbacks.map(fb => (
            <Card key={fb.id} className="border border-border/40">
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm text-foreground">{fb.interviewer_name}</p>
                      <Badge variant="outline" className="text-[10px]">
                        {ROUND_TYPES.find(r => r.value === fb.round_type)?.label || fb.round_type}
                      </Badge>
                      <Badge className={cn('text-[10px]', RECOMMENDATIONS.find(r => r.value === fb.recommendation)?.color)}>
                        {RECOMMENDATIONS.find(r => r.value === fb.recommendation)?.label}
                      </Badge>
                    </div>
                    {fb.interview_date && (
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {format(parseISO(fb.interview_date), 'dd MMM yyyy')}
                      </p>
                    )}
                    <div className="flex gap-3 mt-2 text-[10px]">
                      {fb.technical_skills && <span>Tech: {fb.technical_skills}/5</span>}
                      {fb.communication && <span>Comm: {fb.communication}/5</span>}
                      {fb.problem_solving && <span>PS: {fb.problem_solving}/5</span>}
                      {fb.culture_fit && <span>CF: {fb.culture_fit}/5</span>}
                      {fb.overall_rating && <span className="font-semibold">Overall: {fb.overall_rating}/5</span>}
                    </div>
                    {fb.strengths && <p className="text-xs text-muted-foreground mt-1">💪 {fb.strengths}</p>}
                    {fb.weaknesses && <p className="text-xs text-muted-foreground">⚠️ {fb.weaknesses}</p>}
                    {fb.comments && <p className="text-xs text-muted-foreground italic mt-1">{fb.comments}</p>}
                  </div>
                  <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive" onClick={() => remove.mutate(fb.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default InterviewFeedbackPanel;
