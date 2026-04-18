import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useAgreementSharing } from '@/hooks/useAgreementSharing';
import { useToast } from '@/hooks/use-toast';
import { Copy, Mail, MessageCircle, Link2, Loader2, Trash2, Eye } from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agreementId: string;
  agreementTitle: string;
  agreementNumber: string;
  defaultEmail?: string;
  defaultName?: string;
}

export const ShareAgreementDialog: React.FC<Props> = ({
  open, onOpenChange, agreementId, agreementTitle, agreementNumber, defaultEmail, defaultName,
}) => {
  const { toast } = useToast();
  const { shares, createShareLink, revokeShareLink, buildShareUrl } = useAgreementSharing(agreementId);
  const [email, setEmail] = useState(defaultEmail || '');
  const [name, setName] = useState(defaultName || '');
  const [allowSigning, setAllowSigning] = useState(true);
  const [expiresInDays, setExpiresInDays] = useState<number | ''>(30);

  const handleCreate = async () => {
    await createShareLink.mutateAsync({
      recipient_email: email.trim() || undefined,
      recipient_name: name.trim() || undefined,
      allow_signing: allowSigning,
      expires_in_days: expiresInDays === '' ? undefined : Number(expiresInDays),
    });
  };

  const copyLink = (token: string) => {
    navigator.clipboard.writeText(buildShareUrl(token));
    toast({ title: 'Link copied' });
  };

  const sendEmail = (token: string, recipient: string | null) => {
    const url = buildShareUrl(token);
    const subject = encodeURIComponent(`Agreement: ${agreementTitle} (${agreementNumber})`);
    const body = encodeURIComponent(
      `Hello,\n\nPlease review and sign the agreement at the link below:\n\n${url}\n\nThank you.`
    );
    window.open(`mailto:${recipient || ''}?subject=${subject}&body=${body}`, '_blank');
  };

  const sendWhatsapp = (token: string) => {
    const url = buildShareUrl(token);
    const text = encodeURIComponent(
      `Please review the agreement "${agreementTitle}" (${agreementNumber}):\n${url}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Share Agreement</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
            <div className="text-sm font-medium">Create a new share link</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="rname">Recipient Name</Label>
                <Input id="rname" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" />
              </div>
              <div>
                <Label htmlFor="remail">Recipient Email</Label>
                <Input id="remail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jane@acme.com" />
              </div>
              <div>
                <Label htmlFor="exp">Expires in (days)</Label>
                <Input
                  id="exp"
                  type="number"
                  min={1}
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(e.target.value === '' ? '' : Number(e.target.value))}
                />
              </div>
              <div className="flex items-center gap-3 pt-6">
                <Switch id="sign" checked={allowSigning} onCheckedChange={setAllowSigning} />
                <Label htmlFor="sign" className="cursor-pointer">Allow recipient to sign</Label>
              </div>
            </div>
            <Button onClick={handleCreate} disabled={createShareLink.isPending} className="w-full">
              {createShareLink.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <Link2 className="h-4 w-4 mr-2" /> Generate Link
            </Button>
          </div>

          <div>
            <div className="text-sm font-medium mb-2">Active links</div>
            {shares.length === 0 ? (
              <div className="text-sm text-muted-foreground border rounded-lg p-6 text-center">
                No share links yet
              </div>
            ) : (
              <div className="space-y-2">
                {shares.map(s => (
                  <div key={s.id} className={`border rounded-lg p-3 ${!s.is_active ? 'opacity-50' : ''}`}>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">
                          {s.recipient_name || s.recipient_email || 'Public link'}
                        </span>
                        {s.allow_signing && <Badge variant="secondary" className="text-xs">Signing enabled</Badge>}
                        {!s.is_active && <Badge variant="destructive" className="text-xs">Revoked</Badge>}
                        <Badge variant="outline" className="text-xs gap-1">
                          <Eye className="h-3 w-3" /> {s.view_count}
                        </Badge>
                      </div>
                      {s.is_active && (
                        <Button variant="ghost" size="icon" onClick={() => revokeShareLink.mutate(s.id)}>
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mb-2 font-mono truncate">
                      {buildShareUrl(s.share_token)}
                    </div>
                    <div className="text-xs text-muted-foreground mb-2">
                      Created {format(new Date(s.created_at), 'dd MMM yyyy')}
                      {s.expires_at && ` · Expires ${format(new Date(s.expires_at), 'dd MMM yyyy')}`}
                      {s.last_viewed_at && ` · Last viewed ${format(new Date(s.last_viewed_at), 'dd MMM yyyy HH:mm')}`}
                    </div>
                    {s.is_active && (
                      <div className="flex gap-2 flex-wrap">
                        <Button size="sm" variant="outline" onClick={() => copyLink(s.share_token)}>
                          <Copy className="h-3 w-3 mr-1" /> Copy
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => sendEmail(s.share_token, s.recipient_email)}>
                          <Mail className="h-3 w-3 mr-1" /> Email
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => sendWhatsapp(s.share_token)}>
                          <MessageCircle className="h-3 w-3 mr-1" /> WhatsApp
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
