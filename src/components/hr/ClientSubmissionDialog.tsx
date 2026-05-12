import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useClientSubmissions, CLIENT_SUBMISSION_STATUSES, ClientSubmissionStatus } from '@/hooks/useHRClientSubmissions';
import type { HRCandidate } from '@/hooks/useHRModule';

interface Props {
  candidate: HRCandidate;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

const ClientSubmissionDialog: React.FC<Props> = ({ candidate, open, onOpenChange }) => {
  const { create } = useClientSubmissions();
  const [clientName, setClientName] = useState('');
  const [status, setStatus] = useState<ClientSubmissionStatus>('submitted');
  const [feedback, setFeedback] = useState('');
  const [remarks, setRemarks] = useState('');
  const [rounds, setRounds] = useState(0);

  const handleSubmit = async () => {
    if (!clientName.trim()) return;
    await create.mutateAsync({
      candidate_id: candidate.id,
      job_opening_id: candidate.job_opening_id,
      client_name: clientName.trim(),
      status,
      feedback: feedback || null,
      remarks: remarks || null,
      rounds_completed: rounds,
    });
    setClientName(''); setFeedback(''); setRemarks(''); setRounds(0); setStatus('submitted');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Submit {candidate.full_name} to client</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Client name *</Label>
            <Input value={clientName} onChange={e => setClientName(e.target.value)} placeholder="e.g. Acme Corp" className="h-9" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Status</Label>
              <Select value={status} onValueChange={v => setStatus(v as ClientSubmissionStatus)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CLIENT_SUBMISSION_STATUSES.map(s => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Rounds completed</Label>
              <Input type="number" min={0} value={rounds} onChange={e => setRounds(parseInt(e.target.value) || 0)} className="h-9" />
            </div>
          </div>
          <div>
            <Label className="text-xs">Client feedback</Label>
            <Textarea value={feedback} onChange={e => setFeedback(e.target.value)} rows={2} />
          </div>
          <div>
            <Label className="text-xs">Internal remarks</Label>
            <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!clientName.trim() || create.isPending}>
            {create.isPending ? 'Saving…' : 'Submit'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ClientSubmissionDialog;
