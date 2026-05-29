import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Building2, ArrowLeft, MapPin, Users, Package, Ticket, CreditCard, Clock, CheckCircle2, XCircle, ShieldCheck, Link2, Search, Pencil, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import MainLayout from '@/components/layout/MainLayout';

const statusTone: Record<string, string> = {
  pending_verification: 'bg-amber-100 text-amber-800 border-amber-200',
  under_review: 'bg-blue-100 text-blue-800 border-blue-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
};

const CompanyDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState('profile');
  const [crmSearch, setCrmSearch] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [userForm, setUserForm] = useState<any>({ role: 'customer' });

  const { data: company, isLoading } = useQuery({
    queryKey: ['portal-company', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('portal_companies').select('*').eq('id', id).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['portal-company-locations', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('portal_company_locations').select('*').eq('company_id', id).order('is_primary', { ascending: false });
      return data || [];
    },
    enabled: !!id,
  });

  const { data: members = [] } = useQuery({
    queryKey: ['portal-company-members', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('portal_company_members')
        .select('id, member_role, status, employee_id, department, approved_at, portal_users:portal_user_id(id, full_name, email, phone, is_active)')
        .eq('company_id', id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!id,
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ['portal-company-tickets', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('support_tickets')
        .select('id, ticket_number, subject, status, priority, sla_breached, created_at')
        .eq('company_id', id)
        .eq('is_archived', false)
        .order('created_at', { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!id,
  });

  const { data: approvals = [] } = useQuery({
    queryKey: ['portal-company-approvals', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('portal_company_approvals').select('*').eq('company_id', id).order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!id,
  });

  const { data: assets = [] } = useQuery({
    queryKey: ['portal-company-assets', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('assets')
        .select('id, asset_tag, name, category, status, location, department, location_id, assigned_user_id, warranty_expiry, health_status')
        .eq('company_id', id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(100);
      return data || [];
    },
    enabled: !!id,
  });

  const { data: linkedClient } = useQuery({
    queryKey: ['portal-company-crm-client', company?.client_id],
    queryFn: async () => {
      if (!company?.client_id) return null;
      const { data } = await supabase
        .from('clients')
        .select('id, business_name, email, mobile, city, total_revenue_collected, total_deals_count, clv_actual')
        .eq('id', company.client_id)
        .maybeSingle();
      return data;
    },
    enabled: !!company?.client_id,
  });

  const { data: crmSuggestions = [] } = useQuery({
    queryKey: ['portal-company-crm-suggestions', id, company?.name, company?.email, company?.phone],
    queryFn: async () => {
      const { data } = await supabase.rpc('fn_suggest_crm_clients', {
        _tenant_id: company.tenant_id,
        _name: company.name,
        _email: company.email,
        _phone: company.phone,
      });
      return data || [];
    },
    enabled: !!company && !company.client_id,
  });

  const { data: crmManualResults = [] } = useQuery({
    queryKey: ['portal-company-crm-search', id, crmSearch],
    queryFn: async () => {
      const { data } = await supabase.rpc('fn_suggest_crm_clients', {
        _tenant_id: company.tenant_id,
        _name: crmSearch,
        _email: null,
        _phone: null,
      });
      return data || [];
    },
    enabled: !!company && crmSearch.trim().length >= 2,
  });

  const linkClient = useMutation({
    mutationFn: async (clientId: string) => {
      const { error } = await supabase.rpc('fn_link_portal_company_to_client', {
        _company_id: id,
        _client_id: clientId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Linked to CRM customer');
      qc.invalidateQueries({ queryKey: ['portal-company', id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const unlinkClient = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('portal_companies').update({ client_id: null }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Unlinked');
      qc.invalidateQueries({ queryKey: ['portal-company', id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async (status: 'approved' | 'rejected' | 'under_review') => {
      const { data: u } = await supabase.auth.getUser();
      const updates: any = { status };
      if (status === 'approved') updates.approved_by = u.user?.id;
      const { error } = await supabase.from('portal_companies').update(updates).eq('id', id);
      if (error) throw error;
      await supabase.from('portal_company_approvals').insert({
        tenant_id: company?.tenant_id,
        company_id: id,
        approver_id: u.user?.id,
        decision: status,
      });
    },
    onSuccess: () => {
      toast.success('Updated');
      qc.invalidateQueries({ queryKey: ['portal-company', id] });
      qc.invalidateQueries({ queryKey: ['portal-company-approvals', id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateMember = useMutation({
    mutationFn: async ({ memberId, status }: { memberId: string; status: 'active' | 'rejected' }) => {
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('portal_company_members')
        .update({ status, approved_by: u.user?.id, approved_at: new Date().toISOString() })
        .eq('id', memberId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Member updated');
      qc.invalidateQueries({ queryKey: ['portal-company-members', id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const saveEdit = useMutation({
    mutationFn: async () => {
      const allowed = ['name','code','industry','website','gst_number','email','phone','address','city','state','country'];
      const updates: any = {};
      for (const k of allowed) if (editForm[k] !== undefined) updates[k] = editForm[k] || null;
      const { error } = await supabase.from('portal_companies').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Company updated');
      qc.invalidateQueries({ queryKey: ['portal-company', id] });
      setEditOpen(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const createUser = useMutation({
    mutationFn: async () => {
      if (!userForm.full_name?.trim() || !userForm.email?.trim() || !userForm.password) {
        throw new Error('Name, email and password are required');
      }
      if (userForm.password.length < 8) throw new Error('Password must be at least 8 characters');
      const { data, error } = await supabase.functions.invoke('support-portal', {
        body: { action: 'admin_create_user', payload: { ...userForm, company_id: id } },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      toast.success('User created and activated');
      qc.invalidateQueries({ queryKey: ['portal-company-members', id] });
      setAddUserOpen(false);
      setUserForm({ role: 'customer' });
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (isLoading || !company) return <MainLayout><div className="p-6 text-muted-foreground">Loading…</div></MainLayout>;



  return (
    <MainLayout>
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/itsm/admin/companies')}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div>
            <h1 className="text-2xl font-semibold flex items-center gap-2">
              <Building2 className="h-6 w-6" /> {company.name}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className={statusTone[company.status] || ''}>
                {company.status.replace('_', ' ')}
              </Badge>
              {company.code && <span className="text-xs text-muted-foreground">Code: {company.code}</span>}
              <span className="text-xs text-muted-foreground">Health: {company.health_score ?? '—'}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button size="sm" variant="outline" onClick={() => { setEditForm(company); setEditOpen(true); }}>
            <Pencil className="h-4 w-4 mr-1" /> Edit
          </Button>
          {company.status !== 'approved' && (
            <Button size="sm" onClick={() => updateStatus.mutate('approved')} disabled={updateStatus.isPending}>
              <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
            </Button>
          )}
          {company.status !== 'under_review' && company.status !== 'approved' && (
            <Button size="sm" variant="outline" onClick={() => updateStatus.mutate('under_review')} disabled={updateStatus.isPending}>
              <ShieldCheck className="h-4 w-4 mr-1" /> Mark Review
            </Button>
          )}
          {company.status !== 'rejected' && (
            <Button size="sm" variant="outline" className="text-rose-600" onClick={() => updateStatus.mutate('rejected')} disabled={updateStatus.isPending}>
              <XCircle className="h-4 w-4 mr-1" /> Reject
            </Button>
          )}
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid grid-cols-3 md:grid-cols-7 w-full">
          <TabsTrigger value="profile"><Building2 className="h-3.5 w-3.5 mr-1" />Profile</TabsTrigger>
          <TabsTrigger value="locations"><MapPin className="h-3.5 w-3.5 mr-1" />Locations</TabsTrigger>
          <TabsTrigger value="users"><Users className="h-3.5 w-3.5 mr-1" />Users</TabsTrigger>
          <TabsTrigger value="assets"><Package className="h-3.5 w-3.5 mr-1" />Assets</TabsTrigger>
          <TabsTrigger value="tickets"><Ticket className="h-3.5 w-3.5 mr-1" />Tickets</TabsTrigger>
          <TabsTrigger value="crm"><Link2 className="h-3.5 w-3.5 mr-1" />CRM</TabsTrigger>
          <TabsTrigger value="audit"><Clock className="h-3.5 w-3.5 mr-1" />Approvals</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <Card><CardContent className="p-6 grid grid-cols-2 gap-4 text-sm">
            {[
              ['Industry', company.industry], ['Website', company.website],
              ['GST Number', company.gst_number], ['Email', company.email],
              ['Phone', company.phone], ['Country', company.country],
              ['State', company.state], ['City', company.city],
              ['Address', company.address], ['CRM Customer ID', company.client_id],
            ].map(([k, v]) => (
              <div key={k}>
                <div className="text-xs uppercase text-muted-foreground">{k}</div>
                <div className="font-medium break-words">{v || '—'}</div>
              </div>
            ))}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="locations" className="mt-4">
          <Card><CardContent className="p-4">
            {locations.length === 0 ? <div className="text-sm text-muted-foreground text-center py-6">No locations yet.</div> :
              <div className="grid md:grid-cols-2 gap-3">
                {locations.map((l: any) => (
                  <div key={l.id} className="border rounded p-3">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{l.name}</div>
                      {l.is_primary && <Badge variant="outline" className="text-xs">Primary</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{l.location_type}</div>
                    <div className="text-xs mt-2">{[l.address, l.city, l.state, l.country].filter(Boolean).join(', ') || '—'}</div>
                  </div>
                ))}
              </div>}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="users" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => { setUserForm({ role: 'customer' }); setAddUserOpen(true); }}>
              <UserPlus className="h-4 w-4 mr-1" /> Add User
            </Button>
          </div>
          <Card><CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2">User</th>
                  <th className="text-left px-4 py-2">Role</th>
                  <th className="text-left px-4 py-2">Employee ID</th>
                  <th className="text-left px-4 py-2">Status</th>
                  <th className="text-right px-4 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-6 text-muted-foreground">No members yet.</td></tr>
                ) : members.map((m: any) => (
                  <tr key={m.id} className="border-t">
                    <td className="px-4 py-2">
                      <div className="font-medium">{m.portal_users?.full_name}</div>
                      <div className="text-xs text-muted-foreground">{m.portal_users?.email}</div>
                    </td>
                    <td className="px-4 py-2 capitalize">{m.member_role.replace('_', ' ')}</td>
                    <td className="px-4 py-2">{m.employee_id || '—'}</td>
                    <td className="px-4 py-2">
                      <Badge variant="outline" className={
                        m.status === 'active' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                        m.status === 'rejected' ? 'bg-rose-100 text-rose-800 border-rose-200' :
                        'bg-amber-100 text-amber-800 border-amber-200'
                      }>{m.status}</Badge>
                    </td>
                    <td className="px-4 py-2 text-right">
                      {m.status === 'pending' && (
                        <div className="inline-flex gap-1">
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => updateMember.mutate({ memberId: m.id, status: 'active' })}>Approve</Button>
                          <Button size="sm" variant="outline" className="h-7 text-xs text-rose-600" onClick={() => updateMember.mutate({ memberId: m.id, status: 'rejected' })}>Reject</Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="tickets" className="mt-4">
          <Card><CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2">Ticket</th>
                  <th className="text-left px-4 py-2">Subject</th>
                  <th className="text-left px-4 py-2">Priority</th>
                  <th className="text-left px-4 py-2">Status</th>
                  <th className="text-left px-4 py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {tickets.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-6 text-muted-foreground">No tickets raised yet.</td></tr>
                ) : tickets.map((t: any) => (
                  <tr key={t.id} className="border-t hover:bg-muted/20 cursor-pointer" onClick={() => navigate(`/itsm/support/tickets/${t.id}`)}>
                    <td className="px-4 py-2 font-mono text-xs">{t.ticket_number}</td>
                    <td className="px-4 py-2">{t.subject}</td>
                    <td className="px-4 py-2 capitalize">{t.priority}</td>
                    <td className="px-4 py-2 capitalize">{t.status}</td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{new Date(t.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          <Card><CardContent className="p-0">
            <ul className="divide-y">
              {approvals.length === 0 ? (
                <li className="p-6 text-center text-sm text-muted-foreground">No approval actions yet.</li>
              ) : approvals.map((a: any) => (
                <li key={a.id} className="p-3 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium capitalize">{a.decision.replace('_', ' ')}</div>
                    {a.notes && <div className="text-xs text-muted-foreground mt-0.5">{a.notes}</div>}
                  </div>
                  <div className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="assets" className="mt-4">
          <Card><CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2">Tag</th>
                  <th className="text-left px-4 py-2">Name</th>
                  <th className="text-left px-4 py-2">Category</th>
                  <th className="text-left px-4 py-2">Location</th>
                  <th className="text-left px-4 py-2">Department</th>
                  <th className="text-left px-4 py-2">Status</th>
                  <th className="text-left px-4 py-2">Health</th>
                </tr>
              </thead>
              <tbody>
                {assets.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-6 text-muted-foreground">No assets linked to this company.</td></tr>
                ) : assets.map((a: any) => (
                  <tr key={a.id} className="border-t hover:bg-muted/20">
                    <td className="px-4 py-2 font-mono text-xs">{a.asset_tag}</td>
                    <td className="px-4 py-2">{a.name}</td>
                    <td className="px-4 py-2 capitalize">{a.category}</td>
                    <td className="px-4 py-2">
                      {locations.find((l: any) => l.id === a.location_id)?.name || a.location || '—'}
                    </td>
                    <td className="px-4 py-2">{a.department || '—'}</td>
                    <td className="px-4 py-2 capitalize">{a.status}</td>
                    <td className="px-4 py-2 capitalize">{a.health_status || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="crm" className="mt-4 space-y-4">
          {linkedClient ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Link2 className="h-4 w-4" /> Linked CRM Customer
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div><div className="text-xs uppercase text-muted-foreground">Business</div><div className="font-medium">{linkedClient.business_name}</div></div>
                  <div><div className="text-xs uppercase text-muted-foreground">Email</div><div className="font-medium">{linkedClient.email || '—'}</div></div>
                  <div><div className="text-xs uppercase text-muted-foreground">Mobile</div><div className="font-medium">{linkedClient.mobile || '—'}</div></div>
                  <div><div className="text-xs uppercase text-muted-foreground">City</div><div className="font-medium">{linkedClient.city || '—'}</div></div>
                  <div><div className="text-xs uppercase text-muted-foreground">Total Revenue</div><div className="font-medium">₹{Number(linkedClient.total_revenue_collected || 0).toLocaleString()}</div></div>
                  <div><div className="text-xs uppercase text-muted-foreground">Total Deals</div><div className="font-medium">{linkedClient.total_deals_count || 0}</div></div>
                  <div><div className="text-xs uppercase text-muted-foreground">CLV (Actual)</div><div className="font-medium">₹{Number(linkedClient.clv_actual || 0).toLocaleString()}</div></div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => navigate(`/crm/clients/${linkedClient.id}`)}>Open Customer 360</Button>
                  <Button size="sm" variant="outline" className="text-rose-600" onClick={() => unlinkClient.mutate()} disabled={unlinkClient.isPending}>Unlink</Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              {crmSuggestions.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Suggested CRM Matches</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                        <tr>
                          <th className="text-left px-4 py-2">Business</th>
                          <th className="text-left px-4 py-2">Email</th>
                          <th className="text-left px-4 py-2">Mobile</th>
                          <th className="text-left px-4 py-2">City</th>
                          <th className="text-left px-4 py-2">Match</th>
                          <th className="text-right px-4 py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {crmSuggestions.map((c: any) => (
                          <tr key={c.client_id} className="border-t">
                            <td className="px-4 py-2 font-medium">{c.business_name}</td>
                            <td className="px-4 py-2">{c.email || '—'}</td>
                            <td className="px-4 py-2">{c.mobile || '—'}</td>
                            <td className="px-4 py-2">{c.city || '—'}</td>
                            <td className="px-4 py-2">
                              <Badge variant="outline">{Math.round(Number(c.match_score || 0) * 100)}%</Badge>
                            </td>
                            <td className="px-4 py-2 text-right">
                              <Button size="sm" className="h-7 text-xs" onClick={() => linkClient.mutate(c.client_id)} disabled={linkClient.isPending}>
                                Link
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Search CRM Customers</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="relative">
                    <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search by business name…"
                      value={crmSearch}
                      onChange={(e) => setCrmSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  {crmSearch.trim().length >= 2 && (
                    <div className="border rounded">
                      {crmManualResults.length === 0 ? (
                        <div className="p-4 text-sm text-muted-foreground text-center">No matches.</div>
                      ) : crmManualResults.map((c: any) => (
                        <div key={c.client_id} className="flex items-center justify-between p-3 border-b last:border-0">
                          <div>
                            <div className="font-medium text-sm">{c.business_name}</div>
                            <div className="text-xs text-muted-foreground">{[c.email, c.mobile, c.city].filter(Boolean).join(' · ')}</div>
                          </div>
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => linkClient.mutate(c.client_id)} disabled={linkClient.isPending}>
                            Link
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit company details</DialogTitle>
            <DialogDescription>{company.name}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {([
              ['name', 'Company name'], ['code', 'Code'], ['industry', 'Industry'],
              ['website', 'Website'], ['gst_number', 'GST / Tax ID'],
              ['email', 'Email'], ['phone', 'Phone'],
              ['city', 'City'], ['state', 'State'], ['country', 'Country'],
            ] as const).map(([key, label]) => (
              <div key={key}>
                <Label className="text-xs">{label}</Label>
                <Input
                  value={editForm[key] ?? ''}
                  onChange={(e) => setEditForm((f: any) => ({ ...f, [key]: e.target.value }))}
                />
              </div>
            ))}
            <div className="md:col-span-2">
              <Label className="text-xs">Address</Label>
              <Textarea
                rows={2}
                value={editForm.address ?? ''}
                onChange={(e) => setEditForm((f: any) => ({ ...f, address: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={() => saveEdit.mutate()} disabled={saveEdit.isPending}>
              {saveEdit.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addUserOpen} onOpenChange={(o) => { if (!o) { setAddUserOpen(false); setUserForm({ role: 'customer' }); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add portal user</DialogTitle>
            <DialogDescription>Create a new user for {company.name}. They will be activated immediately and can log in with the password you set.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="md:col-span-2">
              <Label className="text-xs">Full name *</Label>
              <Input value={userForm.full_name || ''} onChange={(e) => setUserForm((f: any) => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Email *</Label>
              <Input type="email" value={userForm.email || ''} onChange={(e) => setUserForm((f: any) => ({ ...f, email: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Phone</Label>
              <Input value={userForm.phone || ''} onChange={(e) => setUserForm((f: any) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Temporary password * (min 8 chars)</Label>
              <Input type="text" value={userForm.password || ''} onChange={(e) => setUserForm((f: any) => ({ ...f, password: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Role</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={userForm.role || 'customer'}
                onChange={(e) => setUserForm((f: any) => ({ ...f, role: e.target.value }))}
              >
                <option value="customer">End User</option>
                <option value="company_admin">Company Admin</option>
              </select>
            </div>
            <div>
              <Label className="text-xs">Employee ID</Label>
              <Input value={userForm.employee_id || ''} onChange={(e) => setUserForm((f: any) => ({ ...f, employee_id: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Department</Label>
              <Input value={userForm.department || ''} onChange={(e) => setUserForm((f: any) => ({ ...f, department: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAddUserOpen(false); setUserForm({ role: 'customer' }); }}>Cancel</Button>
            <Button onClick={() => createUser.mutate()} disabled={createUser.isPending}>
              {createUser.isPending ? 'Creating…' : 'Create user'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </MainLayout>
  );
};

export default CompanyDetail;
