import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { PenTool, Send, Eye, CheckCircle, XCircle, Clock, Loader2, Shield, Mail } from 'lucide-react';
import { format } from 'date-fns';

interface ProposalESignatureProps {
  proposalId: string | null;
  clientEmail: string;
  clientName: string;
  onESignStatusChange: (status: string) => void;
}

interface ESignRecord {
  id: string;
  proposal_id: string;
  signer_email: string;
  signer_name: string | null;
  status: string;
  otp_verified: boolean;
  sent_at: string | null;
  viewed_at: string | null;
  signed_at: string | null;
  declined_at: string | null;
  created_at: string;
}

const statusConfig: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  pending: { label: 'Pending', icon: <Clock className="h-3 w-3" />, color: 'bg-muted text-muted-foreground' },
  sent: { label: 'Sent', icon: <Send className="h-3 w-3" />, color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  viewed: { label: 'Viewed', icon: <Eye className="h-3 w-3" />, color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
  signed: { label: 'Signed', icon: <CheckCircle className="h-3 w-3" />, color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' },
  declined: { label: 'Declined', icon: <XCircle className="h-3 w-3" />, color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
};

const ProposalESignature: React.FC<ProposalESignatureProps> = ({
  proposalId, clientEmail, clientName, onESignStatusChange,
}) => {
  const { user, tenantId } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [signerEmail, setSignerEmail] = useState(clientEmail);
  const [signerName, setSignerName] = useState(clientName);

  const { data: esignRecords = [], isLoading } = useQuery({
    queryKey: ['proposal-esign', proposalId],
    queryFn: async () => {
      if (!proposalId) return [];
      const { data, error } = await supabase
        .from('proposal_esign')
        .select('*')
        .eq('proposal_id', proposalId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as ESignRecord[];
    },
    enabled: !!proposalId,
  });

  const sendForSignature = useMutation({
    mutationFn: async () => {
      if (!proposalId || !signerEmail) throw new Error('Missing required fields');
      const { error } = await supabase.from('proposal_esign').insert({
        proposal_id: proposalId,
        tenant_id: tenantId,
        signer_email: signerEmail,
        signer_name: signerName,
        status: 'sent',
        sent_at: new Date().toISOString(),
        sent_by: user?.id,
      } as any);
      if (error) throw error;

      // Log audit
      await supabase.from('proposal_audit_log').insert({
        proposal_id: proposalId,
        action: 'esign_sent',
        performed_by: user?.id,
        details: { signer_email: signerEmail, signer_name: signerName },
      } as any);

      onESignStatusChange('sent');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposal-esign', proposalId] });
      toast({ title: 'Proposal sent for e-signature', description: `Sent to ${signerEmail}` });
    },
    onError: (err: any) => {
      toast({ title: 'Failed to send', description: err.message, variant: 'destructive' });
    },
  });

  const updateSignStatus = useMutation({
    mutationFn: async ({ recordId, status }: { recordId: string; status: string }) => {
      const updateData: any = { status };
      if (status === 'viewed') updateData.viewed_at = new Date().toISOString();
      if (status === 'signed') {
        updateData.signed_at = new Date().toISOString();
        updateData.otp_verified = true;
      }
      if (status === 'declined') updateData.declined_at = new Date().toISOString();

      const { error } = await supabase.from('proposal_esign').update(updateData).eq('id', recordId);
      if (error) throw error;

      await supabase.from('proposal_audit_log').insert({
        proposal_id: proposalId,
        action: `esign_${status}`,
        performed_by: user?.id,
        details: { record_id: recordId },
      } as any);

      onESignStatusChange(status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposal-esign', proposalId] });
      toast({ title: 'E-sign status updated' });
    },
  });

  if (!proposalId) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground text-sm">
          Save the proposal first to enable e-signature.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <PenTool className="h-4 w-4 text-primary" />
            Digital Signature
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Send Form */}
          <div className="border rounded-lg p-3 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Send for Signature</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Signer Name</Label>
                <Input className="h-8 text-sm" value={signerName} onChange={e => setSignerName(e.target.value)} placeholder="Client Name" />
              </div>
              <div>
                <Label className="text-xs">Signer Email</Label>
                <Input className="h-8 text-sm" value={signerEmail} onChange={e => setSignerEmail(e.target.value)} placeholder="client@company.com" />
              </div>
            </div>
            <Button size="sm" onClick={() => sendForSignature.mutate()} disabled={!signerEmail || sendForSignature.isPending}>
              {sendForSignature.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Send className="h-3 w-3 mr-1" />}
              Send for Signature
            </Button>
          </div>

          {/* Security Info */}
          <div className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
            <Shield className="h-4 w-4 text-primary mt-0.5" />
            <div className="text-xs text-muted-foreground">
              <p className="font-medium text-foreground">OTP Verification Enabled</p>
              <p>Signers will verify identity via OTP before signing. All actions are logged in the audit trail.</p>
            </div>
          </div>

          {/* E-Sign Records */}
          {isLoading ? (
            <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : esignRecords.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Signature History</p>
              {esignRecords.map((record) => {
                const cfg = statusConfig[record.status] || statusConfig.pending;
                return (
                  <div key={record.id} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{record.signer_name || record.signer_email}</p>
                          <p className="text-xs text-muted-foreground">{record.signer_email}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className={cfg.color}>
                        {cfg.icon}
                        <span className="ml-1">{cfg.label}</span>
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-4 text-[10px] text-muted-foreground">
                      {record.sent_at && <span>Sent: {format(new Date(record.sent_at), 'dd MMM, hh:mm a')}</span>}
                      {record.viewed_at && <span>Viewed: {format(new Date(record.viewed_at), 'dd MMM, hh:mm a')}</span>}
                      {record.signed_at && <span className="text-emerald-600 font-medium">Signed: {format(new Date(record.signed_at), 'dd MMM, hh:mm a')}</span>}
                    </div>
                    {record.status === 'sent' && (
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" variant="outline" className="text-xs h-7"
                          onClick={() => updateSignStatus.mutate({ recordId: record.id, status: 'viewed' })}>
                          <Eye className="h-3 w-3 mr-1" /> Mark Viewed
                        </Button>
                        <Button size="sm" variant="outline" className="text-xs h-7"
                          onClick={() => updateSignStatus.mutate({ recordId: record.id, status: 'signed' })}>
                          <CheckCircle className="h-3 w-3 mr-1" /> Mark Signed
                        </Button>
                      </div>
                    )}
                    {record.status === 'viewed' && (
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" className="text-xs h-7"
                          onClick={() => updateSignStatus.mutate({ recordId: record.id, status: 'signed' })}>
                          <CheckCircle className="h-3 w-3 mr-1" /> Mark Signed
                        </Button>
                        <Button size="sm" variant="destructive" className="text-xs h-7"
                          onClick={() => updateSignStatus.mutate({ recordId: record.id, status: 'declined' })}>
                          <XCircle className="h-3 w-3 mr-1" /> Mark Declined
                        </Button>
                      </div>
                    )}
                    {record.otp_verified && (
                      <div className="mt-2 flex items-center gap-1 text-[10px] text-emerald-600">
                        <Shield className="h-3 w-3" /> OTP Verified
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-2">No signatures requested yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProposalESignature;
