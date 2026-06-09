import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Loader2, Search, UserCircle2, Mail, Phone, MoveRight, Users, Handshake, Store,
  Briefcase, ClipboardList, Crosshair, CheckSquare, CalendarDays, FolderKanban,
  Megaphone, Download, Star, Crown, Building2, MailCheck, PhoneCall, X,
  ScanLine, Archive, ArchiveRestore,

} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import UploadDropzone from '@/components/data-capture/UploadDropzone';

interface ContactRow {
  id: string;
  contact_name: string;
  role_title: string | null;
  email: string | null;
  mobile: string | null;
  is_primary: boolean | null;
  is_decision_maker: boolean | null;
  client_id: string;
  created_at?: string;
  status?: string | null;
  status_updated_at?: string | null;
  status_updated_by?: string | null;
  last_contacted_at?: string | null;
  last_contacted_by?: string | null;
  clients?: { business_name: string | null } | null;
}

const STATUS_OPTIONS: { value: string; label: string; tone: string }[] = [
  { value: 'new', label: 'New', tone: 'bg-slate-100 text-slate-700 border-slate-200' },
  { value: 'contacted', label: 'Contacted', tone: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'follow_up', label: 'Follow-up', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'qualified', label: 'Qualified', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'not_interested', label: 'Not Interested', tone: 'bg-rose-50 text-rose-700 border-rose-200' },
  { value: 'do_not_contact', label: 'Do Not Contact', tone: 'bg-zinc-100 text-zinc-700 border-zinc-300' },
  { value: 'converted', label: 'Converted', tone: 'bg-violet-50 text-violet-700 border-violet-200' },
];
const STATUS_LABEL = (v?: string | null) => STATUS_OPTIONS.find(s => s.value === v)?.label || 'New';
const STATUS_TONE = (v?: string | null) => STATUS_OPTIONS.find(s => s.value === v)?.tone || STATUS_OPTIONS[0].tone;

const timeAgo = (iso?: string | null) => {
  if (!iso) return '';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
};


type MoveTarget =
  | 'lead' | 'deal' | 'customer' | 'vendor' | 'candidate' | 'visitor'
  | 'prospect' | 'task' | 'meeting' | 'project' | 'campaign' | 'call';

type QuickFilter = 'all' | 'primary' | 'decision' | 'with_email' | 'with_mobile';

const Contacts: React.FC = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [movingId, setMovingId] = useState<string | null>(null);
  const [quick, setQuick] = useState<QuickFilter>('all');
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [captureOpen, setCaptureOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [profileMap, setProfileMap] = useState<Record<string, string>>({});

  const loadRows = async () => {
    if (!tenant) return;
    setLoading(true);
    const { data } = await supabase
      .from('client_contacts')
      .select('id, contact_name, role_title, email, mobile, is_primary, is_decision_maker, client_id, created_at, is_active, status, status_updated_at, status_updated_by, last_contacted_at, last_contacted_by, clients(business_name)')
      .eq('tenant_id', tenant.id)
      .eq('is_active', !showArchived)
      .order('is_primary', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1000);
    setRows((data as any) || []);
    setLoading(false);
  };

  useEffect(() => { loadRows(); /* eslint-disable-next-line */ }, [tenant, showArchived]);

  useEffect(() => {
    if (!tenant) return;
    (async () => {
      const { data } = await (supabase as any)
        .from('profiles')
        .select('id, full_name, email')
        .eq('tenant_id', tenant.id)
        .limit(500);
      const map: Record<string, string> = {};
      (data || []).forEach((p: any) => { map[p.id] = p.full_name || p.email || 'User'; });
      setProfileMap(map);
    })();
  }, [tenant]);

  const updateStatus = async (row: ContactRow, status: string) => {
    if (!tenant) return;
    const prev = rows;
    const optimistic = rows.map(r => r.id === row.id ? {
      ...r,
      status,
      status_updated_at: new Date().toISOString(),
      status_updated_by: user?.id || r.status_updated_by,
      ...(['contacted','follow_up','qualified','converted'].includes(status) ? {
        last_contacted_at: new Date().toISOString(),
        last_contacted_by: user?.id || r.last_contacted_by,
      } : {}),
    } : r);
    setRows(optimistic);
    const { error } = await (supabase as any)
      .from('client_contacts')
      .update({ status })
      .eq('id', row.id);
    if (error) {
      setRows(prev);
      toast.error(error.message || 'Failed to update status');
    } else {
      toast.success(`Status updated to ${STATUS_LABEL(status)}`);
    }
  };

  const companies = useMemo(() => {
    const m = new Map<string, string>();
    rows.forEach(r => { if (r.client_id) m.set(r.client_id, r.clients?.business_name || 'Unnamed'); });
    return Array.from(m.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [rows]);


  const filtered = useMemo(() => rows.filter(r => {
    if (quick === 'primary' && !r.is_primary) return false;
    if (quick === 'decision' && !r.is_decision_maker) return false;
    if (quick === 'with_email' && !r.email) return false;
    if (quick === 'with_mobile' && !r.mobile) return false;
    if (companyFilter !== 'all' && r.client_id !== companyFilter) return false;
    if (q) {
      const s = q.toLowerCase();
      return (
        r.contact_name?.toLowerCase().includes(s) ||
        r.email?.toLowerCase().includes(s) ||
        r.mobile?.toLowerCase().includes(s) ||
        r.role_title?.toLowerCase().includes(s) ||
        r.clients?.business_name?.toLowerCase().includes(s)
      );
    }
    return true;
  }), [rows, quick, companyFilter, q]);

  // KPIs (over full set, not filter)
  const kpis = useMemo(() => ({
    total: rows.length,
    primary: rows.filter(r => r.is_primary).length,
    decision: rows.filter(r => r.is_decision_maker).length,
    withEmail: rows.filter(r => !!r.email).length,
    withMobile: rows.filter(r => !!r.mobile).length,
    companies: new Set(rows.map(r => r.client_id).filter(Boolean)).size,
  }), [rows]);

  const allVisibleSelected = filtered.length > 0 && filtered.every(r => selected.has(r.id));
  const toggleAll = () => {
    const next = new Set(selected);
    if (allVisibleSelected) filtered.forEach(r => next.delete(r.id));
    else filtered.forEach(r => next.add(r.id));
    setSelected(next);
  };
  const toggleOne = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };
  const clearSelection = () => setSelected(new Set());

  const exportCsv = (subset: ContactRow[]) => {
    if (subset.length === 0) return toast.error('Nothing to export');
    const headers = ['Name', 'Role', 'Company', 'Email', 'Mobile', 'Primary', 'Decision Maker', 'Status', 'Status Updated', 'Status Updated By'];
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...subset.map(r => [
        r.contact_name, r.role_title || '', r.clients?.business_name || '',
        r.email || '', r.mobile || '',
        r.is_primary ? 'Yes' : 'No', r.is_decision_maker ? 'Yes' : 'No',
        STATUS_LABEL(r.status),
        r.status_updated_at ? new Date(r.status_updated_at).toLocaleString() : '',
        r.status_updated_by ? (profileMap[r.status_updated_by] || '') : '',
      ].map(esc).join(',')),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `contacts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success(`Exported ${subset.length} contacts`);
  };

  const archiveContact = async (id: string) => {
    await (supabase as any).from('client_contacts').update({ is_active: false }).eq('id', id);
  };

  const unarchiveContact = async (id: string) => {
    const { error } = await (supabase as any).from('client_contacts').update({ is_active: true }).eq('id', id);
    if (error) return toast.error(error.message);
    setRows(prev => prev.filter(x => x.id !== id));
    toast.success('Contact restored');
  };


  const handleMove = async (row: ContactRow, target: MoveTarget) => {
    if (!tenant || !user) return;
    setMovingId(row.id);
    try {
      const businessName = row.clients?.business_name || row.contact_name || 'Untitled';
      const tenantId = tenant.id;
      const userId = user.id;
      let goto: string | null = null;

      if (target === 'lead') {
        const { data: inserted, error } = await (supabase as any).from('leads').insert({
          tenant_id: tenantId, assigned_to: userId, created_by: userId,
          lead_source: 'custom_api', call_status: 'new',
          business_name: businessName, contact_person: row.contact_name,
          mobile: row.mobile || 'N/A', email: row.email, city: 'Unknown',
          remarks: `Moved from contact ${row.contact_name}`,
        }).select('id').single();
        if (error) throw error;
        if (inserted?.id) {
          await (supabase as any).from('lead_assignments').upsert({
            lead_id: inserted.id, user_id: userId, assigned_by: userId, tenant_id: tenantId,
          }, { onConflict: 'lead_id,user_id' });
        }
        goto = `/leads`;
      } else if (target === 'deal') {
        const { error } = await (supabase as any).from('closures').insert({
          tenant_id: tenantId, assigned_to: userId,
          business_name: businessName, mobile: row.mobile || 'N/A',
          client_email: row.email, amount: 0, currency: 'INR',
          payment_status: 'pending', description: `Moved from contact ${row.contact_name}`,
        });
        if (error) throw error;
        goto = `/closures`;
      } else if (target === 'customer') {
        // Already linked to a client — just navigate
        goto = `/clients?client=${row.client_id}`;
      } else if (target === 'vendor') {
        const { error } = await (supabase as any).from('vendors').insert({
          tenant_id: tenantId, created_by: userId,
          vendor_name: businessName, email: row.email, phone: row.mobile,
        });
        if (error) throw error;
        goto = `/purchase`;
      } else if (target === 'candidate') {
        const { data: existing } = await (supabase as any)
          .from('job_openings').select('id')
          .eq('tenant_id', tenantId).eq('title', 'OCR Talent Pool').maybeSingle();
        let jobOpeningId = existing?.id;
        if (!jobOpeningId) {
          const { data: job, error: jErr } = await (supabase as any).from('job_openings').insert({
            tenant_id: tenantId, title: 'OCR Talent Pool', department: 'General',
            status: 'open', positions_count: 1, created_by: userId,
            description: 'Auto-created bucket for candidates moved from contacts.',
          }).select('id').single();
          if (jErr) throw jErr;
          jobOpeningId = job.id;
        }
        const { error } = await (supabase as any).from('hr_candidates').insert({
          tenant_id: tenantId, job_opening_id: jobOpeningId,
          full_name: row.contact_name, email: row.email, phone: row.mobile,
          source: 'contact_move', recruitment_status: 'application_received', created_by: userId,
        });
        if (error) throw error;
        goto = `/hr/candidates`;
      } else if (target === 'visitor') {
        const { error } = await (supabase as any).from('visitor_logs').insert({
          tenant_id: tenantId, visitor_name: row.contact_name,
          company_name: row.clients?.business_name || null,
          mobile: row.mobile, email: row.email,
          source: 'contact_move', created_by: userId,
        });
        if (error) throw error;
        goto = `/visitors`;
      } else if (target === 'prospect') {
        const { data: inserted, error } = await (supabase as any).from('prospects').insert({
          tenant_id: tenantId, created_by: userId, assigned_to: userId,
          company_name: row.clients?.business_name || row.contact_name,
          contact_person: row.contact_name, mobile: row.mobile, email: row.email,
          status: 'new', source: 'contact_move',
        }).select('id').single();
        if (error) throw error;
        if (inserted?.id) {
          await (supabase as any).from('prospect_assignments').upsert({
            prospect_id: inserted.id, user_id: userId, assigned_by: userId, tenant_id: tenantId,
          }, { onConflict: 'prospect_id,user_id' });
        }
        goto = `/prospect-intelligence`;
      } else if (target === 'task') {
        const payload: any = {
          tenant_id: tenantId, owner_id: userId, assigned_by: userId,
          title: `Follow up with ${row.contact_name}`,
          description: `Contact: ${row.contact_name} • ${row.email || ''} ${row.mobile || ''}`.trim(),
          status: 'open', priority: 'medium',
        };
        const { error } = await (supabase as any).from('tasks').insert(payload);
        if (error) throw error;
        goto = `/tasks`;
      } else if (target === 'meeting') {
        const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
        const end = new Date(start.getTime() + 30 * 60 * 1000);
        const { error } = await (supabase as any).from('meetings').insert({
          tenant_id: tenantId, created_by: userId, organizer_id: userId,
          title: `Meeting with ${row.contact_name}`,
          start_time: start.toISOString(), end_time: end.toISOString(),
          status: 'scheduled', meeting_type: 'discovery',
        });
        if (error) throw error;
        goto = `/meetings`;
      } else if (target === 'project') {
        const { error } = await (supabase as any).from('projects').insert({
          tenant_id: tenantId, created_by: userId,
          project_name: `${row.clients?.business_name || row.contact_name} – Project`,
          client_id: row.client_id || null, status: 'planning',
        });
        if (error) throw error;
        goto = `/projects`;
      } else if (target === 'campaign') {
        const { error } = await (supabase as any).from('marketing_campaigns').insert({
          tenant_id: tenantId, created_by: userId,
          name: `Outreach – ${row.contact_name}`, channel: 'email', status: 'draft',
        });
        if (error) throw error;
        goto = `/marketing`;
      } else if (target === 'call') {
        if (!row.mobile) throw new Error('Contact has no mobile number');
        const { error } = await (supabase as any).from('daily_call_logs').insert({
          tenant_id: tenantId,
          sales_executive_id: userId,
          business_name: row.clients?.business_name || row.contact_name,
          contact_person: row.contact_name,
          mobile: row.mobile,
          call_type: 'cold_call',
          call_outcome: 'call_back',
          conversion_status: 'pending',
          notes: `Moved from Contacts on ${new Date().toLocaleDateString()}`,
        });
        if (error) throw error;
        goto = `/calling`;
      }

      // Archive original contact (except when moving to "customer" — same client record stays)
      if (target !== 'customer') {
        await archiveContact(row.id);
        setRows(prev => prev.filter(x => x.id !== row.id));
      }

      toast.success(`Moved to ${target} • original contact archived`);
      if (goto) navigate(goto);
    } catch (e: any) {
      console.error('Move failed', e);
      toast.error(e?.message || 'Move failed');
    } finally {
      setMovingId(null);
    }
  };

  const KpiCard: React.FC<{ icon: any; label: string; value: number; tint?: string }> = ({ icon: Icon, label, value, tint }) => (
    <div className="flex items-center gap-3 px-4 py-3 rounded-lg border bg-card">
      <div className={`h-9 w-9 rounded-md flex items-center justify-center ${tint || 'bg-primary/10 text-primary'}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground truncate">{label}</div>
        <div className="text-lg font-semibold leading-tight">{value}</div>
      </div>
    </div>
  );

  const QuickChip: React.FC<{ id: QuickFilter; label: string; count: number }> = ({ id, label, count }) => (
    <button
      onClick={() => setQuick(id)}
      className={`text-xs px-3 py-1.5 rounded-full border transition ${
        quick === id ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-muted'
      }`}
    >
      {label} <span className="opacity-70">·{count}</span>
    </button>
  );

  return (
    <MainLayout>
      <div className="p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold flex items-center gap-2">
              <UserCircle2 className="h-6 w-6 text-primary" /> Contacts
            </h1>
            <p className="text-sm text-muted-foreground">Central relationship hub across CRM, Sales, Service, HR & more</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={showArchived ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setSelected(new Set()); setShowArchived(v => !v); }}
            >
              <Archive className="h-4 w-4 mr-1.5" />
              {showArchived ? 'Viewing Archived' : 'Archived'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCaptureOpen(true)}>
              <ScanLine className="h-4 w-4 mr-1.5" /> Smart Capture
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportCsv(filtered)}>
              <Download className="h-4 w-4 mr-1.5" /> Export
            </Button>
          </div>

        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <KpiCard icon={UserCircle2} label="Total Contacts" value={kpis.total} />
          <KpiCard icon={Star} label="Primary" value={kpis.primary} tint="bg-amber-100 text-amber-700" />
          <KpiCard icon={Crown} label="Decision Makers" value={kpis.decision} tint="bg-purple-100 text-purple-700" />
          <KpiCard icon={MailCheck} label="With Email" value={kpis.withEmail} tint="bg-sky-100 text-sky-700" />
          <KpiCard icon={PhoneCall} label="With Mobile" value={kpis.withMobile} tint="bg-emerald-100 text-emerald-700" />
          <KpiCard icon={Building2} label="Companies" value={kpis.companies} tint="bg-rose-100 text-rose-700" />
        </div>

        {/* Filter bar */}
        <Card>
          <CardContent className="p-3 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
                <Input placeholder="Search name, company, email, mobile…" className="pl-9" value={q} onChange={e => setQ(e.target.value)} />
              </div>
              <Select value={companyFilter} onValueChange={setCompanyFilter}>
                <SelectTrigger className="w-[200px]"><SelectValue placeholder="All companies" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All companies</SelectItem>
                  {companies.map(([id, name]) => (
                    <SelectItem key={id} value={id}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {(q || quick !== 'all' || companyFilter !== 'all') && (
                <Button variant="ghost" size="sm" onClick={() => { setQ(''); setQuick('all'); setCompanyFilter('all'); }}>
                  <X className="h-3.5 w-3.5 mr-1" /> Clear
                </Button>
              )}
              <div className="ml-auto text-xs text-muted-foreground">
                {filtered.length} of {rows.length}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <QuickChip id="all" label="All" count={rows.length} />
              <QuickChip id="primary" label="Primary" count={kpis.primary} />
              <QuickChip id="decision" label="Decision Makers" count={kpis.decision} />
              <QuickChip id="with_email" label="With Email" count={kpis.withEmail} />
              <QuickChip id="with_mobile" label="With Mobile" count={kpis.withMobile} />
            </div>
          </CardContent>
        </Card>

        {/* Bulk bar */}
        {selected.size > 0 && (
          <div className="flex items-center gap-3 px-4 py-2 rounded-md bg-primary/10 border border-primary/20">
            <span className="text-sm font-medium">{selected.size} selected</span>
            <Button size="sm" variant="outline" onClick={() => exportCsv(rows.filter(r => selected.has(r.id)))}>
              <Download className="h-3.5 w-3.5 mr-1" /> Export selected
            </Button>
            <Button size="sm" variant="ghost" onClick={clearSelection}>Clear</Button>
          </div>
        )}

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground text-sm">
                No contacts match. Adjust filters or capture business cards from Data Capture.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox checked={allVisibleSelected} onCheckedChange={toggleAll} />
                    </TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Mobile</TableHead>
                    <TableHead>Tags</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>

                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(r => (
                    <TableRow key={r.id} className={selected.has(r.id) ? 'bg-muted/40' : ''}>
                      <TableCell>
                        <Checkbox checked={selected.has(r.id)} onCheckedChange={() => toggleOne(r.id)} />
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-semibold">
                            {r.contact_name?.slice(0, 2).toUpperCase() || '??'}
                          </div>
                          <span>{r.contact_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{r.role_title || '—'}</TableCell>
                      <TableCell className="text-sm">
                        {r.client_id ? (
                          <Link to={`/clients?client=${r.client_id}`} className="text-primary hover:underline">
                            {r.clients?.business_name || 'View client'}
                          </Link>
                        ) : '—'}
                      </TableCell>
                      <TableCell className="text-sm">
                        {r.email ? (
                          <a href={`mailto:${r.email}`} className="flex items-center gap-1 hover:text-primary">
                            <Mail className="h-3 w-3" /> {r.email}
                          </a>
                        ) : '—'}
                      </TableCell>
                      <TableCell className="text-sm">
                        {r.mobile ? (
                          <a href={`tel:${r.mobile}`} className="flex items-center gap-1 hover:text-primary">
                            <Phone className="h-3 w-3" /> {r.mobile}
                          </a>
                        ) : '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {r.is_primary && <Badge variant="secondary" className="text-xs">Primary</Badge>}
                          {r.is_decision_maker && <Badge className="text-xs">Decision Maker</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 min-w-[150px]">
                          <Select value={r.status || 'new'} onValueChange={(v) => updateStatus(r, v)} disabled={showArchived}>
                            <SelectTrigger className={`h-7 text-xs border ${STATUS_TONE(r.status)}`}>
                              <SelectValue>{STATUS_LABEL(r.status)}</SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {STATUS_OPTIONS.map(s => (
                                <SelectItem key={s.value} value={s.value} className="text-xs">{s.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {r.status_updated_at && (
                            <span
                              className="text-[10px] text-muted-foreground leading-tight"
                              title={`Updated ${new Date(r.status_updated_at).toLocaleString()}${r.status_updated_by ? ` by ${profileMap[r.status_updated_by] || 'User'}` : ''}${r.last_contacted_at ? `\nLast contacted ${new Date(r.last_contacted_at).toLocaleString()}${r.last_contacted_by ? ` by ${profileMap[r.last_contacted_by] || 'User'}` : ''}` : ''}`}
                            >
                              {timeAgo(r.status_updated_at)}
                              {r.status_updated_by && profileMap[r.status_updated_by] ? ` · ${profileMap[r.status_updated_by]}` : ''}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">

                        {showArchived ? (
                          <Button variant="outline" size="sm" onClick={() => unarchiveContact(r.id)}>
                            <ArchiveRestore className="h-3 w-3 mr-1" /> Restore
                          </Button>
                        ) : (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm" disabled={movingId === r.id}>
                                {movingId === r.id ? (
                                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                ) : (
                                  <MoveRight className="h-3 w-3 mr-1" />
                                )}
                                Move to
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuLabel>Convert into…</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleMove(r, 'lead')}><Users className="h-4 w-4 mr-2" /> Lead</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'deal')}><Handshake className="h-4 w-4 mr-2" /> Deal</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'customer')}><UserCircle2 className="h-4 w-4 mr-2" /> Customer (Sales)</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'vendor')}><Store className="h-4 w-4 mr-2" /> Vendor (Purchase)</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'candidate')}><Briefcase className="h-4 w-4 mr-2" /> Candidate (HR)</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'visitor')}><ClipboardList className="h-4 w-4 mr-2" /> Visitor</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleMove(r, 'call')}><Phone className="h-4 w-4 mr-2" /> Call</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'prospect')}><Crosshair className="h-4 w-4 mr-2" /> Prospect</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'task')}><CheckSquare className="h-4 w-4 mr-2" /> Task</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'meeting')}><CalendarDays className="h-4 w-4 mr-2" /> Meeting</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'project')}><FolderKanban className="h-4 w-4 mr-2" /> Project</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleMove(r, 'campaign')}><Megaphone className="h-4 w-4 mr-2" /> Campaign</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>

                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Smart Data Capture Dialog */}
        <Dialog open={captureOpen} onOpenChange={setCaptureOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ScanLine className="h-5 w-5 text-primary" />
                Smart Data Capture
              </DialogTitle>
            </DialogHeader>
            <UploadDropzone
              onUploaded={() => {
                toast.success('Capture uploaded. It will be processed shortly.');
                setCaptureOpen(false);
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default Contacts;
