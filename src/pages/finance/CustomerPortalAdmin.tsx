import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Trash2, Copy, ExternalLink, Users, KeyRound, ShieldCheck, Clock } from 'lucide-react';
import { usePortalTokens, useSavePortalToken, useDeletePortalToken } from '@/hooks/useFinanceModules';
import { useToast } from '@/hooks/use-toast';
import PageHeader from '@/components/finance/ui/PageHeader';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import { formatDistanceToNow } from 'date-fns';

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
    } as any, { onSuccess: onClose });
  };
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">Issue Portal Access</DialogTitle>
          <p className="text-sm text-muted-foreground">Generate a secure self-service link the customer can use to view invoices and pay.</p>
        </DialogHeader>
        <div className="space-y-3 pt-2">
          <div><Label>Customer Email</Label><Input type="email" value={form.customer_email} onChange={e => setForm({ ...form, customer_email: e.target.value })} placeholder="finance@acme.com" /></div>
          <div><Label>Customer Name</Label><Input value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} placeholder="Acme Corp" /></div>
          <div><Label>Expires (optional)</Label><Input type="datetime-local" value={form.expires_at} onChange={e => setForm({ ...form, expires_at: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!form.customer_email || save.isPending}>
            <KeyRound className="h-4 w-4 mr-1.5" /> Generate Link
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function CustomerPortal() {
  const [open, setOpen] = useState(false);
  const [chip, setChip] = useState('all');
  const { data = [], isLoading } = usePortalTokens();
  const del = useDeletePortalToken();
  const { toast } = useToast();

  const portalUrl = (token: string) => `${window.location.origin}/portal/${token}`;
  const copy = (token: string) => {
    navigator.clipboard.writeText(portalUrl(token));
    toast({ title: 'Portal link copied', description: 'Share the secure link with your customer.' });
  };

  const stats = useMemo(() => {
    const list = data as any[];
    const active = list.filter(t => t.is_active).length;
    const accessed = list.filter(t => t.last_accessed_at).length;
    const expiringSoon = list.filter(t => {
      if (!t.expires_at) return false;
      const days = (new Date(t.expires_at).getTime() - Date.now()) / 86400000;
      return days > 0 && days <= 7;
    }).length;
    return { total: list.length, active, accessed, expiringSoon };
  }, [data]);

  const filtered = useMemo(() => {
    const list = data as any[];
    if (chip === 'active') return list.filter(t => t.is_active);
    if (chip === 'inactive') return list.filter(t => !t.is_active);
    if (chip === 'accessed') return list.filter(t => t.last_accessed_at);
    return list;
  }, [data, chip]);

  const chips = [
    { label: 'All', value: 'all', count: data.length },
    { label: 'Active', value: 'active', count: (data as any[]).filter(t => t.is_active).length },
    { label: 'Accessed', value: 'accessed', count: (data as any[]).filter(t => t.last_accessed_at).length },
    { label: 'Disabled', value: 'inactive', count: (data as any[]).filter(t => !t.is_active).length },
  ];

  const cols: SmartColumn<any>[] = [
    { key: 'customer_name', header: 'Customer', cell: r => (
      <div className="flex flex-col">
        <span className="font-medium">{r.customer_name || '—'}</span>
        <span className="text-xs text-muted-foreground">{r.customer_email}</span>
      </div>
    ), sortable: true, accessor: r => r.customer_name || r.customer_email },
    { key: 'expires_at', header: 'Expires', cell: r => r.expires_at
      ? <span className="text-sm">{new Date(r.expires_at).toLocaleDateString()}</span>
      : <Badge variant="outline" className="text-[10px]">NEVER</Badge> },
    { key: 'last_accessed_at', header: 'Last Accessed', cell: r => r.last_accessed_at
      ? <span className="text-sm text-muted-foreground">{formatDistanceToNow(new Date(r.last_accessed_at), { addSuffix: true })}</span>
      : <span className="text-muted-foreground">—</span> },
    { key: 'is_active', header: 'Status', cell: r => (
      <Badge variant={r.is_active ? 'default' : 'secondary'} className="text-[10px]">
        {r.is_active ? 'ACTIVE' : 'DISABLED'}
      </Badge>
    )},
    { key: '_actions', header: '', align: 'right', cell: r => (
      <div className="flex justify-end gap-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); copy(r.token); }} title="Copy link">
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); window.open(portalUrl(r.token), '_blank'); }} title="Open portal">
          <ExternalLink className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); if (confirm('Revoke this portal access?')) del.mutate(r.id); }}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Portal"
        subtitle="Issue secure self-service links for customers to view invoices and payment history"
        actions={
          <Button onClick={() => setOpen(true)} className="shadow-sm">
            <Plus className="h-4 w-4 mr-1.5" /> New Portal Access
          </Button>
        }
        kpis={
          <>
            <KPIWidget label="Total Links" value={stats.total} icon={Users} accent="revenue" format={n => n.toString()} />
            <KPIWidget label="Active" value={stats.active} icon={ShieldCheck} accent="collected" format={n => n.toString()} />
            <KPIWidget label="Engaged" value={stats.accessed} icon={KeyRound} accent="ai" format={n => n.toString()} subtitle="customers signed in" />
            <KPIWidget label="Expiring Soon" value={stats.expiringSoon} icon={Clock} accent="overdue" format={n => n.toString()} subtitle="within 7 days" />
          </>
        }
      />

      <SmartTable
        rows={filtered}
        columns={cols}
        loading={isLoading}
        rowKey={r => r.id}
        searchKeys={['customer_email', 'customer_name'] as any}
        filterChips={chips}
        activeChip={chip}
        onChipChange={setChip}
        emptyTitle="No portal links yet"
        emptyHint="Issue secure access so customers can self-serve invoices, statements and receipts."
      />

      {open && <Editor open={open} onClose={() => setOpen(false)} />}
    </div>
  );
}
