import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Phone, PhoneOff, Clock, Building2, User, MapPin } from 'lucide-react';
import { type Prospect, useProspects, PROSPECT_STATUS_LABELS } from '@/hooks/useProspects';
import { useDailyCallLogs } from '@/hooks/useDailyCallLogs';

interface ProspectCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prospect: Prospect;
}

const CALL_OUTCOMES = [
  { value: 'connected', label: 'Connected' },
  { value: 'not_reachable', label: 'Not Reachable' },
  { value: 'interested', label: 'Interested' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'callback_scheduled', label: 'Callback Required' },
  { value: 'do_not_call', label: 'Do Not Call' },
];

export const ProspectCallDialog: React.FC<ProspectCallDialogProps> = ({
  open,
  onOpenChange,
  prospect,
}) => {
  const navigate = useNavigate();
  const { updateProspect, recordCallHistory, convertToLead } = useProspects();
  const { createCallLog } = useDailyCallLogs();
  
  const [isCallActive, setIsCallActive] = useState(false);
  const [callStartTime, setCallStartTime] = useState<Date | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [outcome, setOutcome] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [callbackDate, setCallbackDate] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Timer effect
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isCallActive && callStartTime) {
      interval = setInterval(() => {
        setElapsed(Math.floor((Date.now() - callStartTime.getTime()) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isCallActive, callStartTime]);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setIsCallActive(false);
      setCallStartTime(null);
      setElapsed(0);
      setOutcome('');
      setNotes('');
      setCallbackDate('');
    }
  }, [open]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartCall = () => {
    setIsCallActive(true);
    setCallStartTime(new Date());
  };

  const handleStopCall = () => {
    setIsCallActive(false);
  };

  const handleSaveOutcome = async () => {
    if (!outcome) return;

    setIsSaving(true);
    try {
      // Create call log entry
      const callLogData = await createCallLog.mutateAsync({
        business_name: prospect.business_name,
        contact_person: prospect.contact_person || undefined,
        mobile: prospect.mobile,
        city: prospect.city || undefined,
        call_type: 'cold_call',
        call_outcome: outcome as any,
        notes: notes || undefined,
        call_duration_seconds: elapsed,
        prospect_id: prospect.id,
      });

      // Record in prospect call history
      await recordCallHistory.mutateAsync({
        prospect_id: prospect.id,
        call_log_id: callLogData.id,
        outcome,
        notes,
        duration_seconds: elapsed,
      });

      // Update prospect status
      await updateProspect.mutateAsync({
        id: prospect.id,
        status: outcome as any,
        last_call_date: new Date().toISOString(),
        next_callback_date: callbackDate ? new Date(callbackDate).toISOString() : null,
      });

      onOpenChange(false);

      // If interested, offer to convert to lead
      if (outcome === 'interested') {
        // Navigate to calling tracker with conversion prompt
        navigate('/calling');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleConvertToLead = async () => {
    setIsSaving(true);
    try {
      await convertToLead.mutateAsync(prospect.id);
      onOpenChange(false);
      navigate('/leads');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Call Prospect</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Prospect Info */}
          <div className="p-4 rounded-lg bg-muted/50 space-y-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium">{prospect.business_name}</span>
            </div>
            {prospect.contact_person && (
              <div className="flex items-center gap-2 text-sm">
                <User className="w-4 h-4 text-muted-foreground" />
                <span>{prospect.contact_person}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <a href={`tel:${prospect.mobile}`} className="text-primary hover:underline">
                {prospect.mobile}
              </a>
            </div>
            {prospect.city && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <span>{prospect.city}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span>Attempt #{prospect.call_attempt_count + 1}</span>
            </div>
          </div>

          {/* Call Timer */}
          <div className="text-center py-4 border rounded-lg">
            <div className="text-4xl font-mono font-bold mb-4">
              {formatDuration(elapsed)}
            </div>
            <div className="flex justify-center gap-4">
              {!isCallActive ? (
                <Button size="lg" onClick={handleStartCall}>
                  <Phone className="w-5 h-5 mr-2" />
                  Start Call
                </Button>
              ) : (
                <Button size="lg" variant="destructive" onClick={handleStopCall}>
                  <PhoneOff className="w-5 h-5 mr-2" />
                  End Call
                </Button>
              )}
            </div>
          </div>

          {/* Outcome Selection */}
          <div className="space-y-4">
            <div>
              <Label>Call Outcome *</Label>
              <Select value={outcome} onValueChange={setOutcome}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select outcome" />
                </SelectTrigger>
                <SelectContent>
                  {CALL_OUTCOMES.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {outcome === 'callback_scheduled' && (
              <div>
                <Label>Callback Date & Time</Label>
                <input
                  type="datetime-local"
                  value={callbackDate}
                  onChange={(e) => setCallbackDate(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border rounded-md bg-background"
                />
              </div>
            )}

            <div>
              <Label>Notes</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about the call..."
                className="mt-1"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-between pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <div className="flex gap-2">
              {outcome === 'interested' && (
                <Button 
                  variant="secondary"
                  onClick={handleConvertToLead}
                  disabled={isSaving}
                >
                  Convert to Prospect
                </Button>
              )}
              <Button 
                onClick={handleSaveOutcome} 
                disabled={!outcome || isSaving}
              >
                {isSaving ? 'Saving...' : 'Save Outcome'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
