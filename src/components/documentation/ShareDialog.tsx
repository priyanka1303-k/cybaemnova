import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useDocumentShares } from '@/hooks/useDocumentShares';
import { Link2, Copy, Eye, Download, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface Props {
  documentId: string | null;
  documentName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ShareDialog = ({ documentId, documentName, open, onOpenChange }: Props) => {
  const { shares, isLoading, createShare, deactivateShare, getShareUrl } = useDocumentShares(documentId);
  const { toast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [password, setPassword] = useState('');
  const [usePassword, setUsePassword] = useState(false);
  const [useExpiry, setUseExpiry] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [maxDownloads, setMaxDownloads] = useState<number | ''>('');

  const handleCreate = () => {
    if (!documentId) return;
    createShare.mutate({
      documentId,
      password: usePassword ? password : undefined,
      expiresAt: useExpiry ? new Date(expiresAt).toISOString() : undefined,
      maxDownloads: maxDownloads ? Number(maxDownloads) : undefined,
    }, {
      onSuccess: () => {
        setShowCreate(false);
        setPassword('');
        setExpiresAt('');
        setMaxDownloads('');
      },
    });
  };

  const copyLink = (token: string) => {
    navigator.clipboard.writeText(getShareUrl(token));
    toast({ title: 'Link copied to clipboard' });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5" /> Share — {documentName}
          </DialogTitle>
        </DialogHeader>

        {!showCreate && (
          <Button onClick={() => setShowCreate(true)} className="gap-2 w-fit">
            <Link2 className="h-4 w-4" /> Create Share Link
          </Button>
        )}

        {showCreate && (
          <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
            <div className="flex items-center justify-between">
              <Label>Password Protection</Label>
              <Switch checked={usePassword} onCheckedChange={setUsePassword} />
            </div>
            {usePassword && (
              <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" />
            )}
            <div className="flex items-center justify-between">
              <Label>Set Expiry</Label>
              <Switch checked={useExpiry} onCheckedChange={setUseExpiry} />
            </div>
            {useExpiry && (
              <Input type="datetime-local" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} />
            )}
            <div>
              <Label>Max Downloads (optional)</Label>
              <Input type="number" value={maxDownloads} onChange={e => setMaxDownloads(e.target.value ? Number(e.target.value) : '')} placeholder="Unlimited" />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreate} disabled={createShare.isPending} size="sm">
                {createShare.isPending ? 'Creating...' : 'Create Link'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-4 text-muted-foreground">Loading shares...</div>
        ) : shares.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">No active share links</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Link</TableHead>
                <TableHead>Protected</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead><Eye className="h-3 w-3 inline mr-1" />Views</TableHead>
                <TableHead><Download className="h-3 w-3 inline mr-1" />Downloads</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shares.map(s => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-xs max-w-[120px] truncate">{s.share_token.slice(0, 12)}...</TableCell>
                  <TableCell>{s.password_hash ? <Badge>Yes</Badge> : '—'}</TableCell>
                  <TableCell className="text-xs">{s.expires_at ? format(new Date(s.expires_at), 'MMM dd, yyyy') : 'Never'}</TableCell>
                  <TableCell>{s.view_count}</TableCell>
                  <TableCell>{s.download_count}{s.max_downloads ? `/${s.max_downloads}` : ''}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button variant="ghost" size="icon" onClick={() => copyLink(s.share_token)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deactivateShare.mutate(s.id)}>
                      <XCircle className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ShareDialog;
