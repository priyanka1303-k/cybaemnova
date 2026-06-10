import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, CheckCircle2, XCircle, Clock, Search, ExternalLink, ShieldCheck, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import MainLayout from '@/components/layout/MainLayout';

type Company = {
  id: string;
  name: string;
  code: string | null;
  industry: string | null;
  city: string | null;
  email: string | null;
  phone: string | null;
  status: 'pending_verification' | 'under_review' | 'approved' | 'rejected';
  health_score: number | null;
  created_at: string;
  client_id: string | null;
  website?: string | null;
  gst_number?: string | null;
  address?: string | null;
  state?: string | null;
  country?: string | null;
};

const statusMeta: Record<string, { label: string; tone: string; icon: React.ComponentType<any> }> = {
  pending_verification: { label: 'Pending', tone: 'bg-amber-100 text-amber-800 border-amber-200', icon: Clock },
  under_review: { label: 'Under Review', tone: 'bg-blue-100 text-blue-800 border-blue-200', icon: ShieldCheck },
  approved: { label: 'Approved', tone: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: CheckCircle2 },
  rejected: { label: 'Rejected', tone: 'bg-rose-100 text-rose-800 border-rose-200', icon: XCircle },
};

const Companies: React.FC = () => {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<'all' | Company['status']>('all');
  const [search, setSearch] = useState('');
  const [decision, setDecision] = useState<{ company: Company; action: 'approved' | 'rejected' | 'under_review' } | null>(null);
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState<Company | null>(null);
  const [editForm, setEditForm] = useState<Partial<Company>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<Partial<Company> & { auto_approve?: boolean }>({ auto_approve: true });

  const { data: companies = [], isLoading } = useQuery({
    queryKey: ['portal-companies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('portal_companies')
        .select('id, name, code, industry, city, email, phone, status, health_score, created_at, client_id, website, gst_number, address, state, country')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Company[];
    },
  });

  const { data: counts } = useQuery({
    queryKey: ['portal-companies-counts'],
    queryFn: async () => {
      const { data } = await supabase
        .from('portal_companies')
        .select('status');
      const all = (data || []) as { status: Company['status'] }[];
      return {
        all: all.length,
        pending_verification: all.filter(x => x.status === 'pending_verification').length,
        under_review: all.filter(x => x.status === 'under_review').length,
        approved: all.filter(x => x.status === 'approved').length,
        rejected: all.filter(x => x.status === 'rejected').length,
      };
    },
  });

  const filtered = useMemo(() => {
    return companies.filter(c => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [companies, statusFilter, search]);

  const decide = useMutation({
    mutationFn: async () => {
      if (!decision) return;
      const { company, action } = decision;
      const { data: u } = await supabase.auth.getUser();
      const approverId = u.user?.id;

      const updates: any = { status: action };
      if (action === 'approved') updates.approved_by = approverId;
      if (action === 'rejected') updates.rejection_reason = notes || null;

      const { error: e1 } = await supabase
        .from('portal_companies')
        .update(updates)
        .eq('id', company.id);
      if (e1) throw e1;

      const { error: e2 } = await supabase.from('portal_company_approvals').insert({
        tenant_id: (await supabase.from('portal_companies').select('tenant_id').eq('id', company.id).single()).data?.tenant_id,
        company_id: company.id,
        approver_id: approverId,
        decision: action,
        notes: notes || null,
      });
      if (e2) throw e2;
    },
    onSuccess: () => {
      toast.success(`Company ${decision?.action.replace('_', ' ')}`);
      qc.invalidateQueries({ queryKey: ['portal-companies'] });
      qc.invalidateQueries({ queryKey: ['portal-companies-counts'] });
      setDecision(null);
      setNotes('');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const saveEdit = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      const allowed = ['name','code','industry','website','gst_number','email','phone','address','city','state','country'] as const;
      const updates: any = {};
      for (const k of allowed) if (editForm[k] !== undefined) updates[k] = (editForm as any)[k] || null;
      const { error } = await supabase.from('portal_companies').update(updates).eq('id', editing.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Company updated');
      qc.invalidateQueries({ queryKey: ['portal-companies'] });
      qc.invalidateQueries({ queryKey: ['portal-company', editing?.id] });
      setEditing(null);
      setEditForm({});
    },
    onError: (e: any) => toast.error(e.message),
  });

  const createCompany = useMutation({
    mutationFn: async () => {
      if (!createForm.name?.trim()) throw new Error('Company name is required');
      const { data, error } = await supabase.functions.invoke('support-portal', {
        body: { action: 'admin_create_company', payload: createForm },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: (data: any) => {
      if (data?.invite?.sent_to) {
        toast.success(`Company created. Activation email sent to ${data.invite.sent_to}.`);
      } else if (data?.invite?.error) {
        toast.warning(`Company created, but invite email failed: ${data.invite.error}`);
      } else {
        toast.success('Company created');
      }
      qc.invalidateQueries({ queryKey: ['portal-companies'] });
      qc.invalidateQueries({ queryKey: ['portal-companies-counts'] });
      setCreateOpen(false);
      setCreateForm({ auto_approve: true });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const resendInvite = useMutation({
    mutationFn: async (company_id: string) => {
      const { data, error } = await supabase.functions.invoke('support-portal', {
        body: { action: 'admin_resend_invite', payload: { company_id } },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: (data: any) => toast.success(`Invite sent to ${data.sent_to}`),
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <MainLayout>
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <Building2 className="h-6 w-6" /> Customer Companies
          </h1>
          <p className="text-sm text-muted-foreground">Approve, manage and govern customer organizations using the Self-Service Portal.</p>
        </div>
        <Button onClick={() => { setCreateForm({ auto_approve: true }); setCreateOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Add Company
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {([
          { key: 'all', label: 'Total', value: counts?.all ?? 0, tone: 'text-foreground' },
          { key: 'pending_verification', label: 'Pending', value: counts?.pending_verification ?? 0, tone: 'text-amber-600' },
          { key: 'under_review', label: 'Under Review', value: counts?.under_review ?? 0, tone: 'text-blue-600' },
          { key: 'approved', label: 'Approved', value: counts?.approved ?? 0, tone: 'text-emerald-600' },
          { key: 'rejected', label: 'Rejected', value: counts?.rejected ?? 0, tone: 'text-rose-600' },
        ] as const).map(k => (
          <button
            key={k.key}
            onClick={() => setStatusFilter(k.key as any)}
            className={`text-left rounded border p-3 transition ${statusFilter === k.key ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/30'}`}
          >
            <div className="text-xs text-muted-foreground">{k.label}</div>
            <div className={`text-2xl font-semibold ${k.tone}`}>{k.value}</div>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">All Companies</CardTitle>
          <div className="flex items-center gap-2">
            <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="pending_verification">Pending</TabsTrigger>
                <TabsTrigger value="under_review">Review</TabsTrigger>
                <TabsTrigger value="approved">Approved</TabsTrigger>
                <TabsTrigger value="rejected">Rejected</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative w-60">
              <Search className="h-4 w-4 absolute left-2 top-2.5 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…" className="pl-8 h-9" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2">Company</th>
                  <th className="text-left px-4 py-2">Industry</th>
                  <th className="text-left px-4 py-2">City</th>
                  <th className="text-left px-4 py-2">Contact</th>
                  <th className="text-left px-4 py-2">Health</th>
                  <th className="text-left px-4 py-2">Status</th>
                  <th className="text-right px-4 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">Loading…</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">No companies match these filters.</td></tr>
                ) : filtered.map(c => {
                  const meta = statusMeta[c.status];
                  const Icon = meta.icon;
                  return (
                    <tr key={c.id} className="border-t hover:bg-muted/20">
                      <td className="px-4 py-2">
                        <button onClick={() => navigate(`/itsm/admin/companies/${c.id}`)} className="text-left">
                          <div className="font-medium">{c.name}</div>
                          <div className="text-xs text-muted-foreground">{c.code || '—'}</div>
                        </button>
                      </td>
                      <td className="px-4 py-2">{c.industry || '—'}</td>
                      <td className="px-4 py-2">{c.city || '—'}</td>
                      <td className="px-4 py-2">
                        <div className="text-xs">{c.email || '—'}</div>
                        <div className="text-xs text-muted-foreground">{c.phone || ''}</div>
                      </td>
                      <td className="px-4 py-2"><span className="font-mono text-xs">{c.health_score ?? '—'}</span></td>
                      <td className="px-4 py-2">
                        <Badge variant="outline" className={`gap-1 ${meta.tone}`}><Icon className="h-3 w-3" />{meta.label}</Badge>
                      </td>
                      <td className="px-4 py-2 text-right">
                        <div className="inline-flex gap-1">
                          {c.status !== 'approved' && (
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setDecision({ company: c, action: 'approved' }); setNotes(''); }}>
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />Approve
                            </Button>
                          )}
                          {c.status !== 'rejected' && c.status !== 'approved' && (
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setDecision({ company: c, action: 'under_review' }); setNotes(''); }}>
                              <ShieldCheck className="h-3.5 w-3.5 mr-1" />Review
                            </Button>
                          )}
                          {c.status !== 'rejected' && (
                            <Button size="sm" variant="outline" className="h-7 text-xs text-rose-600" onClick={() => { setDecision({ company: c, action: 'rejected' }); setNotes(''); }}>
                              <XCircle className="h-3.5 w-3.5 mr-1" />Reject
                            </Button>
                          )}
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setEditing(c); setEditForm(c); }}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="outline" className="h-7 text-xs" title="Resend activation email" onClick={() => resendInvite.mutate(c.id)} disabled={resendInvite.isPending}>
                            Resend invite
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => navigate(`/itsm/admin/companies/${c.id}`)}>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!decision} onOpenChange={(o) => !o && setDecision(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decision?.action === 'approved' && 'Approve company'}
              {decision?.action === 'rejected' && 'Reject company'}
              {decision?.action === 'under_review' && 'Mark under review'}
            </DialogTitle>
            <DialogDescription>{decision?.company.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">
              {decision?.action === 'approved' && 'Approving will create a CRM customer record, activate all pending memberships, and unlock ticket creation for the company\'s users.'}
              {decision?.action === 'rejected' && 'Rejection blocks ticket creation. The reason below will be visible in the audit log.'}
              {decision?.action === 'under_review' && 'Use this while verifying GST / domain / authenticity before final approval.'}
            </div>
            <Textarea
              rows={3}
              placeholder={decision?.action === 'rejected' ? 'Rejection reason (required for audit)' : 'Notes (optional)'}
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDecision(null)}>Cancel</Button>
            <Button
              onClick={() => decide.mutate()}
              disabled={decide.isPending || (decision?.action === 'rejected' && !notes.trim())}
              className={decision?.action === 'rejected' ? 'bg-rose-600 hover:bg-rose-700' : ''}
            >
              {decide.isPending ? 'Saving…' : 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) { setEditing(null); setEditForm({}); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit company</DialogTitle>
            <DialogDescription>{editing?.name}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {([
              ['name', 'Company name'], ['code', 'Code'], ['industry', 'Industry'],
              ['website', 'Website'], ['gst_number', 'GST / Tax ID'],
              ['email', 'Email'], ['phone', 'Phone'],
              ['address', 'Address'], ['city', 'City'],
              ['state', 'State'], ['country', 'Country'],
            ] as const).map(([key, label]) => (
              <div key={key} className={key === 'address' ? 'md:col-span-2' : ''}>
                <Label className="text-xs">{label}</Label>
                <Input
                  value={(editForm as any)[key] ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditing(null); setEditForm({}); }}>Cancel</Button>
            <Button onClick={() => saveEdit.mutate()} disabled={saveEdit.isPending}>
              {saveEdit.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={(o) => { if (!o) { setCreateOpen(false); setCreateForm({ auto_approve: true }); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add new customer company</DialogTitle>
            <DialogDescription>Create a company directly on behalf of a customer. By default it will be auto-approved.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {([
              ['name', 'Company name *'], ['code', 'Code'], ['industry', 'Industry'],
              ['website', 'Website'], ['gst_number', 'GST / Tax ID'],
              ['email', 'Company email'], ['phone', 'Phone'],
              ['address', 'Address'], ['city', 'City'],
              ['state', 'State'], ['country', 'Country'],
            ] as const).map(([key, label]) => (
              <div key={key} className={key === 'address' ? 'md:col-span-2' : ''}>
                <Label className="text-xs">{label}</Label>
                <Input
                  value={(createForm as any)[key] ?? ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              </div>
            ))}
            <div className="md:col-span-2 border-t pt-3 mt-1">
              <div className="text-xs font-medium text-muted-foreground mb-2">Primary administrator (will receive an activation email)</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Contact name</Label>
                  <Input
                    value={(createForm as any).contact_name ?? ''}
                    onChange={(e) => setCreateForm((f) => ({ ...f, contact_name: e.target.value } as any))}
                    placeholder="e.g. Rohan Bhosale"
                  />
                </div>
                <div>
                  <Label className="text-xs">Contact email</Label>
                  <Input
                    type="email"
                    value={(createForm as any).contact_email ?? (createForm as any).email ?? ''}
                    onChange={(e) => setCreateForm((f) => ({ ...f, contact_email: e.target.value } as any))}
                    placeholder="admin@company.com"
                  />
                </div>
                <div>
                  <Label className="text-xs">Contact phone</Label>
                  <Input
                    value={(createForm as any).contact_phone ?? ''}
                    onChange={(e) => setCreateForm((f) => ({ ...f, contact_phone: e.target.value } as any))}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                If provided, we'll create a Company Admin login and email them a secure link to set their password and start managing their team.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input
                type="checkbox"
                checked={createForm.auto_approve !== false}
                onChange={(e) => setCreateForm((f) => ({ ...f, auto_approve: e.target.checked }))}
              />
              Auto-approve (instantly activate company)
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateOpen(false); setCreateForm({ auto_approve: true }); }}>Cancel</Button>
            <Button onClick={() => createCompany.mutate()} disabled={createCompany.isPending || !createForm.name?.trim()}>
              {createCompany.isPending ? 'Creating…' : 'Create company'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </MainLayout>
  );
};

export default Companies;
