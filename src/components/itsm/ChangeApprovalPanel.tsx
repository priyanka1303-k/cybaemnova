import React, { useState, useMemo } from 'react';
import { ShieldCheck, ThumbsUp, ThumbsDown, MinusCircle, Send } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { useChangeApprovals, useCabMembers, useChangeRiskAssessment, useSubmitApproval, useSaveRiskAssessment, useRequestApprovals } from '@/hooks/useChangeManagement';
import { useAuth } from '@/contexts/AuthContext';

const RISK_BAND = (s: number) => s <= 8 ? { label: 'Low', cls: 'bg-green-500/10 text-green-700 border-green-500/30' }
  : s <= 27 ? { label: 'Medium', cls: 'bg-blue-500/10 text-blue-700 border-blue-500/30' }
  : s <= 64 ? { label: 'High', cls: 'bg-orange-500/10 text-orange-700 border-orange-500/30' }
  : { label: 'Critical', cls: 'bg-red-500/10 text-red-700 border-red-500/30' };

interface Props { changeRequestId: string; status: string; }

export const ChangeApprovalPanel: React.FC<Props> = ({ changeRequestId, status }) => {
  const { user } = useAuth();
  const { data: approvals = [] } = useChangeApprovals(changeRequestId);
  const { data: cab = [] } = useCabMembers();
  const { data: riskRow } = useChangeRiskAssessment(changeRequestId);
  const submit = useSubmitApproval(changeRequestId);
  const saveRisk = useSaveRiskAssessment(changeRequestId);
  const request = useRequestApprovals();

  const [comments, setComments] = useState('');
  const [risk, setRisk] = useState<any>(null);
  const [approverInput, setApproverInput] = useState('');
  const current = useMemo(() => (approvals as any[]).find(a => a.approver_id === user?.id), [approvals, user]);
  const r = risk ?? riskRow ?? { business_impact: 1, technical_complexity: 1, rollback_difficulty: 1, user_count_affected: 0, downtime_required_minutes: 0 };
  const computedScore = (r.business_impact || 1) * (r.technical_complexity || 1) * (r.rollback_difficulty || 1);
  const band = RISK_BAND(computedScore);

  return (
    <div className="space-y-4 mt-4 pt-4 border-t">
      <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /><h4 className="font-semibold">Risk Assessment & CAB Approval</h4></div>

      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium">Risk Matrix</div>
          <Badge variant="outline" className={band.cls}>Score {computedScore} · {band.label}</Badge>
        </div>
        {[
          { k: 'business_impact', label: 'Business Impact' },
          { k: 'technical_complexity', label: 'Technical Complexity' },
          { k: 'rollback_difficulty', label: 'Rollback Difficulty' },
        ].map(({ k, label }) => (
          <div key={k}>
            <div className="flex justify-between text-xs mb-1"><Label>{label}</Label><span className="text-muted-foreground">{r[k]} / 5</span></div>
            <Slider value={[r[k] || 1]} min={1} max={5} step={1} onValueChange={v => setRisk({ ...r, [k]: v[0] })} />
          </div>
        ))}
        <div className="grid grid-cols-2 gap-3">
          <div><Label className="text-xs">Users Affected</Label><Input type="number" value={r.user_count_affected ?? 0} onChange={e => setRisk({ ...r, user_count_affected: Number(e.target.value) })} /></div>
          <div><Label className="text-xs">Downtime (min)</Label><Input type="number" value={r.downtime_required_minutes ?? 0} onChange={e => setRisk({ ...r, downtime_required_minutes: Number(e.target.value) })} /></div>
        </div>
        <Button size="sm" variant="outline" onClick={() => saveRisk.mutate({ ...((riskRow as any) || {}), ...r })}>Save Risk Assessment</Button>
      </Card>

      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium">Approval Status ({approvals.length})</div>
          <Badge variant="outline" className="capitalize">{status?.replace('_',' ')}</Badge>
        </div>
        {approvals.length === 0 && (
          <div className="text-sm text-muted-foreground">
            No approval requests yet. {cab.length > 0 ? `${cab.length} CAB members on file.` : 'Add approver IDs to request approval:'}
            <div className="flex gap-2 mt-2">
              <Input placeholder="Comma-separated user IDs" value={approverInput} onChange={e => setApproverInput(e.target.value)} />
              <Button size="sm" onClick={() => {
                const ids = approverInput.split(',').map(x => x.trim()).filter(Boolean);
                if (ids.length) request.mutate({ changeRequestId, approverIds: ids });
              }}><Send className="h-3 w-3 mr-1" />Request</Button>
            </div>
          </div>
        )}
        {(approvals as any[]).map(a => (
          <div key={a.id} className="flex items-center justify-between text-sm p-2 rounded border">
            <div><div className="font-mono text-xs">{a.approver_id?.slice(0,8)}…</div><div className="text-xs text-muted-foreground">{a.comments || '—'}</div></div>
            <Badge variant="outline" className={
              a.decision === 'approved' ? 'bg-green-500/10 text-green-700 border-green-500/30' :
              a.decision === 'rejected' ? 'bg-red-500/10 text-red-700 border-red-500/30' :
              a.decision === 'abstain' ? 'bg-muted' : 'bg-yellow-500/10 text-yellow-700 border-yellow-500/30'
            }>{a.decision}</Badge>
          </div>
        ))}

        {current && current.decision === 'pending' && (
          <div className="space-y-2 pt-2 border-t">
            <Label className="text-xs">Your Decision</Label>
            <Textarea rows={2} value={comments} onChange={e => setComments(e.target.value)} placeholder="Optional comments…" />
            <div className="flex gap-2">
              <Button size="sm" onClick={() => submit.mutate({ decision: 'approved', comments })}><ThumbsUp className="h-3 w-3 mr-1" />Approve</Button>
              <Button size="sm" variant="destructive" onClick={() => submit.mutate({ decision: 'rejected', comments })}><ThumbsDown className="h-3 w-3 mr-1" />Reject</Button>
              <Button size="sm" variant="outline" onClick={() => submit.mutate({ decision: 'abstain', comments })}><MinusCircle className="h-3 w-3 mr-1" />Abstain</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
