import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Send,
  Link,
  Mail,
  Globe,
  CheckCircle,
  XCircle,
  Clock,
  Copy,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useQuotationAcceptance } from '@/hooks/useQuotationAcceptance';
import { formatDate } from '@/lib/formatters';
import { toast } from '@/hooks/use-toast';

interface QuotationAcceptanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotationId: string;
  clientName: string;
  clientEmail: string;
  proposalId?: string;
}

const QuotationAcceptanceDialog: React.FC<QuotationAcceptanceDialogProps> = ({
  open,
  onOpenChange,
  quotationId,
  clientName,
  clientEmail,
  proposalId,
}) => {
  const {
    acceptance,
    acceptanceHistory,
    sendForAcceptance,
    adminOverride,
    getAcceptanceLink,
    canOverride,
  } = useQuotationAcceptance(quotationId);

  const [sendVia, setSendVia] = useState<'email' | 'portal' | 'link'>('email');
  const [overrideDialogOpen, setOverrideDialogOpen] = useState(false);
  const [overrideStatus, setOverrideStatus] = useState<'approved' | 'rejected'>('approved');
  const [overrideReason, setOverrideReason] = useState('');

  const handleSend = async () => {
    await sendForAcceptance.mutateAsync({
      quotation_id: quotationId,
      proposal_id: proposalId,
      client_name: clientName,
      client_email: clientEmail,
      send_via: sendVia,
    });
  };

  const handleCopyLink = () => {
    if (acceptance) {
      navigator.clipboard.writeText(getAcceptanceLink(acceptance.acceptance_token));
      toast({ title: 'Link copied to clipboard' });
    }
  };

  const handleOverride = async () => {
    await adminOverride.mutateAsync({
      quotation_id: quotationId,
      new_status: overrideStatus,
      reason: overrideReason,
    });
    setOverrideDialogOpen(false);
    setOverrideReason('');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      case 'pending':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'expired':
        return <Badge variant="outline"><AlertTriangle className="w-3 h-3 mr-1" />Expired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="w-5 h-5" />
              Client Acceptance
            </DialogTitle>
            <DialogDescription>
              Send quotation for client approval or rejection
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {acceptance ? (
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Status</span>
                    {getStatusBadge(acceptance.status)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Sent to</span>
                    <span className="text-sm">{acceptance.client_email}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Sent at</span>
                    <span className="text-sm">{formatDate(acceptance.sent_at || '')}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Expires</span>
                    <span className="text-sm">{formatDate(acceptance.token_expires_at)}</span>
                  </div>
                </div>

                {acceptance.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={handleCopyLink}>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Link
                    </Button>
                    <Button onClick={handleSend} disabled={sendForAcceptance.isPending}>
                      {sendForAcceptance.isPending ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4 mr-2" />
                      )}
                      Resend
                    </Button>
                  </div>
                )}

                {canOverride && acceptance.status === 'pending' && (
                  <div className="pt-2 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setOverrideDialogOpen(true)}
                    >
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      Admin Override
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Client Name</Label>
                    <Input value={clientName} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label>Client Email</Label>
                    <Input value={clientEmail} disabled />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Send Via</Label>
                  <Select value={sendVia} onValueChange={(v) => setSendVia(v as any)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4" />
                          Email
                        </div>
                      </SelectItem>
                      <SelectItem value="portal">
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4" />
                          Client Portal
                        </div>
                      </SelectItem>
                      <SelectItem value="link">
                        <div className="flex items-center gap-2">
                          <Link className="w-4 h-4" />
                          Secure Link
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  className="w-full"
                  onClick={handleSend}
                  disabled={sendForAcceptance.isPending}
                >
                  {sendForAcceptance.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 mr-2" />
                  )}
                  Send for Acceptance
                </Button>
              </div>
            )}

            {acceptanceHistory.length > 1 && (
              <div className="pt-4 border-t">
                <p className="text-sm font-medium mb-2">History</p>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {acceptanceHistory.slice(1).map((a) => (
                    <div key={a.id} className="flex items-center justify-between text-sm py-1">
                      <span>{formatDate(a.sent_at || a.created_at)}</span>
                      {getStatusBadge(a.status)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={overrideDialogOpen} onOpenChange={setOverrideDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="w-5 h-5" />
              Admin Override
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Set Status To</Label>
              <Select value={overrideStatus} onValueChange={(v) => setOverrideStatus(v as any)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reason (will be logged)</Label>
              <Textarea
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Explain why you're overriding..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOverrideDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleOverride}
              disabled={!overrideReason.trim() || adminOverride.isPending}
            >
              {adminOverride.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Override Status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default QuotationAcceptanceDialog;
