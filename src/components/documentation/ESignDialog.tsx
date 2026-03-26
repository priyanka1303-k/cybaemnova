import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useDocumentESign } from '@/hooks/useDocumentESign';
import { PenTool, Send } from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  documentId: string | null;
  documentName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusColors: Record<string, string> = {
  pending: 'secondary',
  sent: 'default',
  viewed: 'outline',
  signed: 'default',
  declined: 'destructive',
};

const ESignDialog = ({ documentId, documentName, open, onOpenChange }: Props) => {
  const { esignRequests, isLoading, sendForSignature } = useDocumentESign(documentId);
  const [showSend, setShowSend] = useState(false);
  const [signerEmail, setSignerEmail] = useState('');
  const [signerName, setSignerName] = useState('');

  const handleSend = () => {
    if (!documentId || !signerEmail || !signerName) return;
    sendForSignature.mutate({ documentId, signerEmail, signerName }, {
      onSuccess: () => { setShowSend(false); setSignerEmail(''); setSignerName(''); },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenTool className="h-5 w-5" /> E-Sign — {documentName}
          </DialogTitle>
        </DialogHeader>

        <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md">
          DocuSign integration tracks signature requests. To enable full DocuSign API integration, configure your DocuSign API credentials in Settings.
        </div>

        {!showSend && (
          <Button onClick={() => setShowSend(true)} className="gap-2 w-fit">
            <Send className="h-4 w-4" /> Send for Signature
          </Button>
        )}

        {showSend && (
          <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
            <div>
              <Label>Signer Name</Label>
              <Input value={signerName} onChange={e => setSignerName(e.target.value)} placeholder="John Doe" />
            </div>
            <div>
              <Label>Signer Email</Label>
              <Input type="email" value={signerEmail} onChange={e => setSignerEmail(e.target.value)} placeholder="john@example.com" />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSend} disabled={!signerEmail || !signerName || sendForSignature.isPending} size="sm">
                {sendForSignature.isPending ? 'Sending...' : 'Send'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowSend(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-4 text-muted-foreground">Loading...</div>
        ) : esignRequests.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">No signature requests yet</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Signer</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sent</TableHead>
                <TableHead>Signed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {esignRequests.map(r => (
                <TableRow key={r.id}>
                  <TableCell>{r.signer_name}</TableCell>
                  <TableCell className="text-xs">{r.signer_email}</TableCell>
                  <TableCell>
                    <Badge variant={statusColors[r.status] as any || 'secondary'} className="capitalize">
                      {r.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">{r.sent_at ? format(new Date(r.sent_at), 'MMM dd') : '—'}</TableCell>
                  <TableCell className="text-xs">{r.signed_at ? format(new Date(r.signed_at), 'MMM dd') : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ESignDialog;
