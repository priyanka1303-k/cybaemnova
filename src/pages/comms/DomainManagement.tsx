import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import {
  Plus, ShieldCheck, RefreshCw, Trash2, Copy, Check, Loader2, Sparkles,
} from 'lucide-react';

/* ---------- DNS helpers via Google DoH (no server needed) ---------- */
async function resolveTxt(name: string): Promise<string[]> {
  try {
    const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=TXT`);
    const j = await r.json();
    return (j.Answer || [])
      .filter((a: any) => a.type === 16)
      .map((a: any) => String(a.data || '').replace(/^"|"$/g, '').replace(/"\s*"/g, ''));
  } catch { return []; }
}

const DEFAULT_SELECTOR = 'nova';

function makeSpfRecord() {
  return 'v=spf1 include:_spf.google.com include:amazonses.com ~all';
}
function makeDmarcRecord(domain: string) {
  return `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}; ruf=mailto:dmarc@${domain}; fo=1; adkim=s; aspf=s; pct=100`;
}
// Deterministic mock DKIM public key (real provisioning happens on ESP side)
function makeDkimRecord() {
  const key = 'MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDNovaFuturaPlaceholderKeyReplaceWithProvisionedFromESPxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxwIDAQAB';
  return `v=DKIM1; k=rsa; p=${key}`;
}

function CopyBtn({ text }: { text: string }) {
  const [c, setC] = useState(false);
  return (
    <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => {
      navigator.clipboard.writeText(text);
      setC(true); setTimeout(() => setC(false), 1200);
    }}>
      {c ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
    </Button>
  );
}

/* ---------- Add Domain Dialog ---------- */
function AddDomainDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: () => void }) {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const [domain, setDomain] = useState('');
  const [selector, setSelector] = useState(DEFAULT_SELECTOR);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const d = domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) { toast({ title: 'Invalid domain', variant: 'destructive' }); return; }
    if (!tenant?.id) return;
    setSaving(true);
    const spf_record = makeSpfRecord();
    const dmarc_record = makeDmarcRecord(d);
    const dkim_record = makeDkimRecord();
    const { error } = await supabase.from('domain_authentications').insert({
      tenant_id: tenant.id,
      created_by: user?.id ?? null,
      domain_name: d,
      spf_host: d,
      spf_record,
      dmarc_host: `_dmarc.${d}`,
      dmarc_record,
      dkim_selector: selector,
      dkim_host: `${selector}._domainkey.${d}`,
      dkim_record,
      verification_status: 'pending',
    });
    setSaving(false);
    if (error) { toast({ title: 'Failed to add domain', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Domain added', description: 'Publish the DNS records shown, then click Verify.' });
    setDomain(''); setSelector(DEFAULT_SELECTOR);
    onOpenChange(false);
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Sending Domain</DialogTitle>
          <DialogDescription>SPF, DKIM and DMARC records are generated automatically.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Domain</Label>
            <Input placeholder="marketing.acme.com" value={domain} onChange={e => setDomain(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">DKIM Selector</Label>
            <Input value={selector} onChange={e => setSelector(e.target.value.replace(/[^a-z0-9-]/gi, '').toLowerCase())} />
            <p className="text-[11px] text-muted-foreground mt-1">Used as <code>{selector}._domainkey.{domain || 'yourdomain.com'}</code></p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={saving || !domain}>
            {saving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Plus className="h-3.5 w-3.5 mr-1.5" />}
            Add & Generate Records
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- DNS Records Dialog ---------- */
function RecordsDialog({ row, open, onOpenChange }: { row: any; open: boolean; onOpenChange: (o: boolean) => void }) {
  if (!row) return null;
  const rows = [
    { name: 'SPF (TXT)', host: row.spf_host, value: row.spf_record, ok: row.spf_verified },
    { name: 'DKIM (TXT)', host: row.dkim_host, value: row.dkim_record, ok: row.dkim_verified },
    { name: 'DMARC (TXT)', host: row.dmarc_host, value: row.dmarc_record, ok: row.dmarc_verified },
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>DNS Records — {row.domain_name}</DialogTitle>
          <DialogDescription>Publish these TXT records at your DNS provider, then click Verify.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {rows.map(r => (
            <div key={r.name} className="rounded-md border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold">{r.name}</div>
                {r.ok ? <Badge className="text-[10px]">Verified</Badge> : <Badge variant="outline" className="text-[10px]">Pending</Badge>}
              </div>
              <div className="grid grid-cols-[80px_1fr_auto] gap-2 items-center text-[12px]">
                <span className="text-muted-foreground">Host</span>
                <code className="bg-muted px-2 py-1 rounded truncate">{r.host}</code>
                <CopyBtn text={r.host || ''} />
                <span className="text-muted-foreground">Value</span>
                <code className="bg-muted px-2 py-1 rounded text-[11px] break-all">{r.value}</code>
                <CopyBtn text={r.value || ''} />
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Main Panel ---------- */
export default function DomainManagement() {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const qc = useQueryClient();
  const tenantId = tenant?.id;
  const [addOpen, setAddOpen] = useState(false);
  const [recordsRow, setRecordsRow] = useState<any | null>(null);
  const [deleteRow, setDeleteRow] = useState<any | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ['comms.domains', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('domain_authentications').select('*').eq('tenant_id', tenantId!).order('created_at', { ascending: false });
      return data || [];
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ['comms.domains', tenantId] });

  const verify = async (row: any) => {
    setVerifyingId(row.id);
    const [spfTxt, dkimTxt, dmarcTxt] = await Promise.all([
      resolveTxt(row.spf_host || row.domain_name),
      resolveTxt(row.dkim_host || ''),
      resolveTxt(row.dmarc_host || `_dmarc.${row.domain_name}`),
    ]);
    const spf_verified = spfTxt.some(t => t.toLowerCase().startsWith('v=spf1'));
    const dkim_verified = dkimTxt.some(t => t.toLowerCase().includes('v=dkim1') && t.toLowerCase().includes('p='));
    const dmarc_verified = dmarcTxt.some(t => t.toLowerCase().startsWith('v=dmarc1'));
    const allOk = spf_verified && dkim_verified && dmarc_verified;
    const status = allOk ? 'verified' : (spf_verified || dkim_verified || dmarc_verified ? 'partial' : 'pending');
    const { error } = await supabase.from('domain_authentications').update({
      spf_verified, dkim_verified, dmarc_verified,
      verification_status: status,
      last_verified_at: new Date().toISOString(),
    }).eq('id', row.id);
    setVerifyingId(null);
    if (error) { toast({ title: 'Verification failed', description: error.message, variant: 'destructive' }); return; }
    toast({
      title: allOk ? 'Domain verified' : 'Verification checked',
      description: `SPF: ${spf_verified ? '✓' : '✗'}  DKIM: ${dkim_verified ? '✓' : '✗'}  DMARC: ${dmarc_verified ? '✓' : '✗'}`,
    });
    refresh();
  };

  const remove = async () => {
    if (!deleteRow) return;
    const { error } = await supabase.from('domain_authentications').delete().eq('id', deleteRow.id);
    if (error) { toast({ title: 'Delete failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Domain removed' });
    setDeleteRow(null);
    refresh();
  };

  const rows = q.data || [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Domain Management"
        subtitle="SPF, DKIM, DMARC and DNS health for every sending domain"
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={refresh}>
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />Refresh
            </Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5 mr-1.5" />Add Domain
            </Button>
          </div>
        }
      />

      <div className="rounded-md border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="text-left px-3 py-2">Domain</th>
              <th className="text-left px-3 py-2">SPF</th>
              <th className="text-left px-3 py-2">DKIM</th>
              <th className="text-left px-3 py-2">DMARC</th>
              <th className="text-left px-3 py-2">Status</th>
              <th className="text-left px-3 py-2">Last checked</th>
              <th className="text-right px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {q.isLoading && (
              <tr><td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">Loading…</td></tr>
            )}
            {!q.isLoading && rows.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">
                No domains configured. Add a sending domain to unlock deliverability.
              </td></tr>
            )}
            {rows.map((d: any) => {
              const st = d.verification_status || 'pending';
              return (
                <tr key={d.id} className="border-t hover:bg-muted/30">
                  <td className="px-3 py-2 font-medium">{d.domain_name}</td>
                  <td className="px-3 py-2">{d.spf_verified ? <Badge className="text-[10px]">Pass</Badge> : <Badge variant="outline" className="text-[10px]">—</Badge>}</td>
                  <td className="px-3 py-2">{d.dkim_verified ? <Badge className="text-[10px]">Pass</Badge> : <Badge variant="outline" className="text-[10px]">—</Badge>}</td>
                  <td className="px-3 py-2">{d.dmarc_verified ? <Badge className="text-[10px]">Pass</Badge> : <Badge variant="outline" className="text-[10px]">—</Badge>}</td>
                  <td className="px-3 py-2">
                    <Badge variant={st === 'verified' ? 'default' : 'outline'} className="text-[10px] capitalize">{st}</Badge>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs">
                    {d.last_verified_at ? new Date(d.last_verified_at).toLocaleString() : '—'}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setRecordsRow(d)}>
                        <ShieldCheck className="h-3.5 w-3.5 mr-1" />Records
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => verify(d)} disabled={verifyingId === d.id}>
                        {verifyingId === d.id
                          ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          : <><RefreshCw className="h-3.5 w-3.5 mr-1" />Verify</>}
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive" onClick={() => setDeleteRow(d)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Alert>
        <Sparkles className="h-4 w-4" />
        <AlertDescription className="text-xs">
          Verification checks TXT records live over DNS-over-HTTPS. DNS changes may take up to 72 hours to propagate globally.
        </AlertDescription>
      </Alert>

      <AddDomainDialog open={addOpen} onOpenChange={setAddOpen} onCreated={refresh} />
      <RecordsDialog row={recordsRow} open={!!recordsRow} onOpenChange={(o) => !o && setRecordsRow(null)} />

      <AlertDialog open={!!deleteRow} onOpenChange={(o) => !o && setDeleteRow(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove domain?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteRow?.domain_name} will be removed from sending domains. DNS records at your provider are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
