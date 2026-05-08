import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Trash2, Copy, ExternalLink } from 'lucide-react';
import { usePortalTokens, useSavePortalToken, useDeletePortalToken } from '@/hooks/useFinanceModules';
import { useToast } from '@/hooks/use-toast';

function generateToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24))).map(b => b.toString(16).padStart(2, '0')).join('');
}

function Editor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState({ customer_email: '', customer_name: '', expires_at: '' });
  const save = useSavePortalToken();
  const submit = () => {
    save.mutate({
      ...form,
      token: generateToken(),
      expires_at: form.expires_at || null,
      is_active: true,
    }, { onSuccess: onClose });
  };
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>Issue Portal Access</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Customer Email</Label><Input type="email" value={form.customer_email} onChange={e => setForm({ ...form, customer_email: e.target.value })} /></div>
          <div><Label>Customer Name</Label><Input value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} /></div>
          <div><Label>Expires (optional)</Label><Input type="datetime-local" value={form.expires_at} onChange={e => setForm({ ...form, expires_at: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!form.customer_email || save.isPending}>Generate Link</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function CustomerPortal() {
  const [open, setOpen] = useState(false);
  const { data = [] } = usePortalTokens();
  const del = useDeletePortalToken();
  const { toast } = useToast();

  const portalUrl = (token: string) => `${window.location.origin}/portal/${token}`;
  const copy = (token: string) => {
    navigator.clipboard.writeText(portalUrl(token));
    toast({ title: 'Link copied' });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Customer Portal</h2>
          <p className="text-sm text-muted-foreground">Issue secure self-service links for customers to view invoices and payment history.</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" />New Portal Access</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Active Portal Links ({data.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Customer</TableHead><TableHead>Email</TableHead><TableHead>Expires</TableHead><TableHead>Last Accessed</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map((t: any) => (
                <TableRow key={t.id}>
                  <TableCell>{t.customer_name || '—'}</TableCell>
                  <TableCell>{t.customer_email}</TableCell>
                  <TableCell>{t.expires_at ? new Date(t.expires_at).toLocaleDateString() : 'Never'}</TableCell>
                  <TableCell>{t.last_accessed_at ? new Date(t.last_accessed_at).toLocaleString() : '—'}</TableCell>
                  <TableCell><Badge variant={t.is_active ? 'default' : 'secondary'}>{t.is_active ? 'Active' : 'Disabled'}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => copy(t.token)} title="Copy link"><Copy className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => window.open(portalUrl(t.token), '_blank')} title="Open"><ExternalLink className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => confirm('Revoke?') && del.mutate(t.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No portal links yet</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {open && <Editor open={open} onClose={() => setOpen(false)} />}
    </div>
  );
}
