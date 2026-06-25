import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Users2, Plus } from 'lucide-react';
import { use360Feedback, useUpsert360Feedback } from '@/hooks/useAppraisalPhase3';
import { useAuth } from '@/contexts/AuthContext';

const RELATIONSHIPS = [
  { value: 'peer', label: 'Peer' },
  { value: 'subordinate', label: 'Subordinate' },
  { value: 'cross_functional', label: 'Cross-functional' },
  { value: 'external', label: 'External' },
] as const;

export const Feedback360Card: React.FC<{ appraisalId: string; canReview: boolean }> = ({ appraisalId, canReview }) => {
  const { data: list = [] } = use360Feedback(appraisalId);
  const upsert = useUpsert360Feedback();
  const { user } = useAuth();
  const mine = list.find((f) => f.reviewer_id === user?.id);
  const others = list.filter((f) => f.reviewer_id !== user?.id && f.status === 'submitted');

  const [open, setOpen] = useState(false);
  const [rel, setRel] = useState<string>(mine?.reviewer_relationship || 'peer');
  const [anon, setAnon] = useState<boolean>(mine?.is_anonymous ?? true);
  const [score, setScore] = useState<string>(mine?.overall_score?.toString() || '');
  const [strengths, setStrengths] = useState(mine?.strengths || '');
  const [improvements, setImprovements] = useState(mine?.improvements || '');

  const avg = others.length ? (others.reduce((a, b) => a + Number(b.overall_score || 0), 0) / others.length).toFixed(1) : '—';

  const submit = (status: 'pending' | 'submitted') => {
    upsert.mutate({
      appraisal_id: appraisalId,
      reviewer_relationship: rel as any,
      is_anonymous: anon,
      overall_score: score ? Number(score) : null,
      strengths, improvements, status,
      submitted_at: status === 'submitted' ? new Date().toISOString() : null,
    }, { onSuccess: () => { if (status === 'submitted') setOpen(false); } });
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center justify-between">
          <span className="flex items-center gap-2"><Users2 className="h-4 w-4" /> 360° Feedback</span>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">{others.length} reviewers · avg {avg}/100</Badge>
            {canReview && <Button size="sm" variant="outline" onClick={() => setOpen((v) => !v)}><Plus className="h-3 w-3 mr-1" />{mine ? 'Edit my review' : 'Add review'}</Button>}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {open && canReview && (
          <div className="border rounded p-3 space-y-2 bg-muted/30">
            <div className="grid md:grid-cols-3 gap-2">
              <div>
                <Label className="text-xs">Relationship</Label>
                <Select value={rel} onValueChange={setRel}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>{RELATIONSHIPS.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Overall Score (0–100)</Label>
                <Input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} className="h-8" />
              </div>
              <div className="flex items-end gap-2">
                <Switch checked={anon} onCheckedChange={setAnon} id="anon-360" />
                <Label htmlFor="anon-360" className="text-xs">Anonymous</Label>
              </div>
            </div>
            <div>
              <Label className="text-xs">Strengths</Label>
              <Textarea rows={2} value={strengths} onChange={(e) => setStrengths(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Improvement areas</Label>
              <Textarea rows={2} value={improvements} onChange={(e) => setImprovements(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => submit('pending')}>Save draft</Button>
              <Button size="sm" onClick={() => submit('submitted')}>Submit</Button>
            </div>
          </div>
        )}
        {others.length === 0 && !open && <p className="text-xs text-muted-foreground">No submitted 360° reviews yet.</p>}
        <div className="space-y-2">
          {others.map((f) => (
            <div key={f.id} className="border rounded p-2 text-xs bg-muted/20">
              <div className="flex items-center justify-between">
                <span className="font-medium capitalize">{f.is_anonymous ? 'Anonymous' : 'Reviewer'} · {f.reviewer_relationship.replace('_', ' ')}</span>
                <span className="font-semibold">{f.overall_score ?? '—'}/100</span>
              </div>
              {f.strengths && <p className="mt-1"><span className="text-muted-foreground">Strengths:</span> {f.strengths}</p>}
              {f.improvements && <p><span className="text-muted-foreground">Improvements:</span> {f.improvements}</p>}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default Feedback360Card;
