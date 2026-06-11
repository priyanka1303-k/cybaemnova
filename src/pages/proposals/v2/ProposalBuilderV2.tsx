// Proposal Builder 2.0 — list + create entry point
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProposalsV2List, useCreateProposalV2, useDeleteProposalV2, fetchSourceSnapshot, ProposalV2Template } from '@/hooks/useProposalsV2';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Plus, Sparkles, Trash2, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import MainLayout from '@/components/layout/MainLayout';

const TEMPLATES: { value: ProposalV2Template; label: string }[] = [
  { value: 'software_development', label: 'Software Development' },
  { value: 'crm', label: 'CRM' },
  { value: 'erp', label: 'ERP' },
  { value: 'itsm', label: 'ITSM' },
  { value: 'cloud_services', label: 'Cloud Services' },
  { value: 'cyber_security', label: 'Cyber Security' },
  { value: 'managed_services', label: 'Managed Services' },
  { value: 'consulting', label: 'Consulting' },
  { value: 'training', label: 'Training' },
  { value: 'amc', label: 'AMC' },
  { value: 'recruitment', label: 'Recruitment' },
  { value: 'generic', label: 'Generic' },
];

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-foreground',
  internal_review: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  management_approval: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  customer_shared: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  customer_accepted: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  won: 'bg-emerald-200 text-emerald-900',
  customer_rejected: 'bg-red-100 text-red-800',
  lost: 'bg-red-200 text-red-900',
};

export default function ProposalBuilderV2() {
  const navigate = useNavigate();
  const { data: list = [], isLoading } = useProposalsV2List();
  const create = useCreateProposalV2();
  const del = useDeleteProposalV2();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    template: 'generic' as ProposalV2Template,
    source_type: 'manual' as 'lead' | 'deal' | 'prospect' | 'client' | 'manual',
    source_id: '',
    currency: 'INR',
  });

  const handleCreate = async () => {
    let snapshot: any = {};
    if (form.source_type !== 'manual' && form.source_id) {
      snapshot = await fetchSourceSnapshot(form.source_type, form.source_id);
    }
    const created = await create.mutateAsync({
      title: form.title || `Untitled Proposal — ${new Date().toLocaleDateString()}`,
      template: form.template,
      source_type: form.source_type,
      source_id: form.source_type !== 'manual' ? form.source_id : undefined,
      client_snapshot: snapshot,
      currency: form.currency,
    });
    setOpen(false);
    navigate(`/proposals/v2/${created.id}`);
  };

  return (
    <MainLayout>
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Sparkles className="h-7 w-7 text-primary" />
            Smart Proposal Builder 2.0
          </h1>
          <p className="text-muted-foreground mt-1">
            Generate branded proposals automatically from Leads, Deals, Prospects, Clients or CPQ
          </p>
        </div>
        <Button onClick={() => setOpen(true)} size="lg">
          <Plus className="mr-2 h-4 w-4" /> New Proposal
        </Button>
      </div>

      {isLoading ? (
        <div className="text-muted-foreground">Loading proposals…</div>
      ) : list.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-4">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground" />
            <div>
              <h3 className="font-semibold text-lg">No proposals yet</h3>
              <p className="text-sm text-muted-foreground">Create your first proposal in under a minute.</p>
            </div>
            <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> Create Proposal</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <Card key={p.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">#{p.proposal_number} · v{p.version_number}</div>
                    <CardTitle className="text-base truncate">{p.title}</CardTitle>
                  </div>
                  <Badge className={STATUS_COLORS[p.status] || ''}>{p.status.replace(/_/g, ' ')}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm">
                  <div className="text-muted-foreground">{p.client_company || '—'}</div>
                  <div className="font-semibold text-lg mt-1">
                    {p.currency} {Number(p.total_amount).toLocaleString()}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  {format(new Date(p.created_at), 'dd MMM yyyy')} · {p.template.replace(/_/g, ' ')}
                </div>
                <div className="flex gap-2">
                  <Button asChild size="sm" className="flex-1">
                    <Link to={`/proposals/v2/${p.id}`}>Open <ArrowRight className="ml-1 h-3 w-3" /></Link>
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => {
                    if (confirm('Delete this proposal?')) del.mutate(p.id);
                  }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Proposal</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Proposal Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. CRM Implementation for Acme Corp" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Template</Label>
                <Select value={form.template} onValueChange={(v: ProposalV2Template) => setForm({ ...form, template: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TEMPLATES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Currency</Label>
                <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['INR','USD','SGD','AED','EUR','GBP'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Source</Label>
                <Select value={form.source_type} onValueChange={(v: any) => setForm({ ...form, source_type: v, source_id: '' })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual (no source)</SelectItem>
                    <SelectItem value="lead">From Lead</SelectItem>
                    <SelectItem value="deal">From Deal</SelectItem>
                    <SelectItem value="prospect">From Prospect</SelectItem>
                    <SelectItem value="client">From Client</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.source_type !== 'manual' && (
                <div>
                  <Label>Source ID (UUID)</Label>
                  <Input value={form.source_id} onChange={(e) => setForm({ ...form, source_id: e.target.value })}
                    placeholder="Paste record ID" />
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create & Open Wizard'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </MainLayout>
  );
}
