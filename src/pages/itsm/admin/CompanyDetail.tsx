import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Building2, ArrowLeft, MapPin, Users, Package, Ticket, CreditCard, Clock, CheckCircle2, XCircle, ShieldCheck, Link2, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';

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

  if (isLoading || !company) return <div className="p-6 text-muted-foreground">Loading…</div>;

  return (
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
        <div className="flex gap-2">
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

        <TabsContent value="users" className="mt-4">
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

        <TabsContent value="billing" className="mt-4">
          <Card><CardContent className="p-6 text-sm text-muted-foreground text-center">
            Billing, contracts, and SLA configuration coming in Phase 3.
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CompanyDetail;
