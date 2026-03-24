import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  useAMCContracts, useCreateAMC, useUpdateAMC,
  useServiceVisits, useCreateServiceVisit, useUpdateServiceVisit,
  useGenerateVisits, type AMCContract
} from '@/hooks/useAMC';
import { useAMCRenewals, useCreateRenewal, useProcessRenewal, useExpiringContracts } from '@/hooks/useAMCRenewals';
import { useAssets } from '@/hooks/useAssets';
import { useITAlerts } from '@/hooks/useITOperations';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Plus, Search, Loader2, FileText, Calendar, DollarSign, Clock,
  AlertTriangle, CheckCircle, Wrench, Shield, MapPin, Phone,
  RefreshCw, Eye, Edit, MoreHorizontal, Settings, Server,
  Activity, Zap, BarChart3, RotateCcw, XCircle, ArrowRight
} from 'lucide-react';
import { format, differenceInDays, addDays } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  expired: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  pending_renewal: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  cancelled: 'bg-muted text-muted-foreground',
};

const visitStatusColors: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  in_progress: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  cancelled: 'bg-muted text-muted-foreground',
  missed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const renewalStatusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const AMCManagement: React.FC = () => {
  const { data: contracts, isLoading } = useAMCContracts();
  const { data: visits } = useServiceVisits();
  const { data: assets } = useAssets();
  const { data: alerts } = useITAlerts();
  const { data: renewals } = useAMCRenewals();
  const expiringContracts = useExpiringContracts();
  const createAMC = useCreateAMC();
  const updateAMC = useUpdateAMC();
  const createVisit = useCreateServiceVisit();
  const updateVisit = useUpdateServiceVisit();
  const generateVisits = useGenerateVisits();
  const createRenewal = useCreateRenewal();
  const processRenewal = useProcessRenewal();

  const { data: clients } = useQuery({
    queryKey: ['clients-list'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name').order('business_name');
      return data || [];
    },
  });

  const { data: engineers } = useQuery({
    queryKey: ['engineers-list'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name').order('full_name');
      return data || [];
    },
  });

  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('dashboard');
  const [showCreate, setShowCreate] = useState(false);
  const [showVisit, setShowVisit] = useState(false);
  const [editContract, setEditContract] = useState<AMCContract | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [visitForm, setVisitForm] = useState<Record<string, any>>({});

  const filtered = (contracts || []).filter(c =>
    !search || c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.contract_number.toLowerCase().includes(search.toLowerCase()) ||
    (c.client_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const now = new Date();
  const stats = {
    total: contracts?.length || 0,
    active: contracts?.filter(c => c.status === 'active').length || 0,
    expiringSoon: contracts?.filter(c => {
      const days = differenceInDays(new Date(c.end_date), now);
      return days > 0 && days <= 30;
    }).length || 0,
    expired: contracts?.filter(c => c.status === 'expired').length || 0,
    totalValue: contracts?.reduce((s, c) => s + (c.contract_value || 0), 0) || 0,
    monthlyRevenue: contracts?.filter(c => c.status === 'active').reduce((s, c) => {
      const freq = c.billing_frequency;
      if (freq === 'monthly') return s + c.contract_value;
      if (freq === 'quarterly') return s + c.contract_value / 3;
      if (freq === 'yearly') return s + c.contract_value / 12;
      return s;
    }, 0) || 0,
    upcomingVisits: (visits || []).filter(v => v.status === 'scheduled' && new Date(v.visit_date) >= now).length,
    completedVisits: (visits || []).filter(v => v.status === 'completed').length,
    coveredAssets: (assets || []).filter((a: any) => a.amc_contract_id).length,
    activeAlerts: (alerts || []).filter(a => a.status === 'active').length,
    pendingRenewals: renewals?.filter(r => r.status === 'pending').length || 0,
    completedRenewals: renewals?.filter(r => r.status === 'completed').length || 0,
  };

  const slaCompliance = stats.completedVisits > 0
    ? Math.round((stats.completedVisits / ((stats.completedVisits + (visits || []).filter(v => v.status === 'missed').length) || 1)) * 100)
    : 100;

  const handleCreate = () => {
    createAMC.mutate({
      contract_number: form.contract_number,
      title: form.title,
      description: form.description,
      client_id: form.client_id || null,
      start_date: form.start_date,
      end_date: form.end_date,
      contract_value: parseFloat(form.contract_value || '0'),
      billing_frequency: form.billing_frequency || 'monthly',
      sla_response_hours: parseInt(form.sla_response_hours || '4'),
      sla_resolution_hours: parseInt(form.sla_resolution_hours || '24'),
      auto_renew: form.auto_renew === 'true',
      support_type: form.support_type || 'remote',
      visit_frequency: form.visit_frequency || 'monthly',
      contract_type: form.contract_type || 'amc',
    } as any, { onSuccess: () => { setShowCreate(false); setForm({}); } });
  };

  const handleEdit = (c: AMCContract) => {
    setEditContract(c);
    setForm({
      contract_number: c.contract_number, title: c.title, description: c.description || '',
      client_id: c.client_id || '', start_date: c.start_date, end_date: c.end_date,
      contract_value: String(c.contract_value), billing_frequency: c.billing_frequency,
      sla_response_hours: String(c.sla_response_hours), sla_resolution_hours: String(c.sla_resolution_hours),
      auto_renew: String(c.auto_renew), support_type: c.support_type, visit_frequency: c.visit_frequency,
      contract_type: c.contract_type, status: c.status,
    });
  };

  const handleUpdate = () => {
    if (!editContract) return;
    updateAMC.mutate({
      id: editContract.id,
      title: form.title, description: form.description,
      client_id: form.client_id || null,
      start_date: form.start_date, end_date: form.end_date,
      contract_value: parseFloat(form.contract_value || '0'),
      billing_frequency: form.billing_frequency,
      sla_response_hours: parseInt(form.sla_response_hours || '4'),
      sla_resolution_hours: parseInt(form.sla_resolution_hours || '24'),
      auto_renew: form.auto_renew === 'true',
      support_type: form.support_type, visit_frequency: form.visit_frequency,
      contract_type: form.contract_type, status: form.status,
    } as any, { onSuccess: () => { setEditContract(null); setForm({}); } });
  };

  const handleScheduleVisit = () => {
    createVisit.mutate({
      contract_id: visitForm.contract_id,
      visit_date: visitForm.visit_date,
      summary: visitForm.summary,
      visit_type: visitForm.visit_type || 'scheduled',
      engineer_id: visitForm.engineer_id || null,
      asset_id: visitForm.asset_id || null,
    } as any, { onSuccess: () => { setShowVisit(false); setVisitForm({}); } });
  };

  const handleInitiateRenewal = (contract: AMCContract) => {
    createRenewal.mutate(contract);
  };

  const ContractFormFields = () => (
    <div className="grid gap-3 max-h-[70vh] overflow-y-auto pr-1">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Contract # *</Label><Input value={form.contract_number || ''} onChange={e => setForm(f => ({ ...f, contract_number: e.target.value }))} placeholder="AMC-2026-001" /></div>
        <div><Label>Title *</Label><Input value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Client</Label>
          <Select value={form.client_id || ''} onValueChange={v => setForm(f => ({ ...f, client_id: v }))}>
            <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
            <SelectContent>{clients?.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Contract Type</Label>
          <Select value={form.contract_type || 'amc'} onValueChange={v => setForm(f => ({ ...f, contract_type: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="amc">AMC</SelectItem>
              <SelectItem value="on_demand">On-Demand Support</SelectItem>
              <SelectItem value="managed_services">Managed Services</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Support Type</Label>
          <Select value={form.support_type || 'remote'} onValueChange={v => setForm(f => ({ ...f, support_type: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="remote">Remote</SelectItem>
              <SelectItem value="onsite">Onsite</SelectItem>
              <SelectItem value="hybrid">Hybrid</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div><Label>Visit Frequency</Label>
          <Select value={form.visit_frequency || 'monthly'} onValueChange={v => setForm(f => ({ ...f, visit_frequency: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="biweekly">Bi-Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Start Date *</Label><Input type="date" value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
        <div><Label>End Date *</Label><Input type="date" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Contract Value (₹)</Label><Input type="number" value={form.contract_value || ''} onChange={e => setForm(f => ({ ...f, contract_value: e.target.value }))} /></div>
        <div><Label>Billing Frequency</Label>
          <Select value={form.billing_frequency || 'monthly'} onValueChange={v => setForm(f => ({ ...f, billing_frequency: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>SLA Response (hrs)</Label><Input type="number" value={form.sla_response_hours || '4'} onChange={e => setForm(f => ({ ...f, sla_response_hours: e.target.value }))} /></div>
        <div><Label>SLA Resolution (hrs)</Label><Input type="number" value={form.sla_resolution_hours || '24'} onChange={e => setForm(f => ({ ...f, sla_resolution_hours: e.target.value }))} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Auto Renew</Label>
          <Select value={form.auto_renew || 'false'} onValueChange={v => setForm(f => ({ ...f, auto_renew: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="true">Yes</SelectItem>
              <SelectItem value="false">No</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {editContract && (
          <div><Label>Status</Label>
            <Select value={form.status || 'active'} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
                <SelectItem value="pending_renewal">Pending Renewal</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      <div><Label>Description</Label><Textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
    </div>
  );

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">AMC & IT Support</h1>
            <p className="text-xs text-muted-foreground">Manage contracts, renewals, service visits, and billing</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowVisit(true)}>
              <Calendar className="w-4 h-4 mr-1" /> Schedule Visit
            </Button>
            <Button size="sm" onClick={() => { setShowCreate(true); setForm({}); }}>
              <Plus className="w-4 h-4 mr-1" /> New Contract
            </Button>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-6 w-full max-w-3xl">
            <TabsTrigger value="dashboard"><BarChart3 className="w-3 h-3 mr-1" />Dashboard</TabsTrigger>
            <TabsTrigger value="contracts"><FileText className="w-3 h-3 mr-1" />Contracts</TabsTrigger>
            <TabsTrigger value="renewals" className="relative">
              <RotateCcw className="w-3 h-3 mr-1" />Renewals
              {stats.pendingRenewals > 0 && (
                <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[9px] rounded-full w-4 h-4 flex items-center justify-center">
                  {stats.pendingRenewals}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="visits"><Calendar className="w-3 h-3 mr-1" />Visits</TabsTrigger>
            <TabsTrigger value="assets"><Server className="w-3 h-3 mr-1" />Assets</TabsTrigger>
            <TabsTrigger value="billing"><DollarSign className="w-3 h-3 mr-1" />Billing</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Active Contracts', value: stats.active, icon: <CheckCircle className="w-4 h-4 text-green-500" />, color: 'text-green-600' },
                { label: 'Monthly Revenue', value: `₹${Math.round(stats.monthlyRevenue).toLocaleString()}`, icon: <DollarSign className="w-4 h-4 text-blue-500" />, color: 'text-blue-600' },
                { label: 'Expiring (30d)', value: stats.expiringSoon, icon: <AlertTriangle className="w-4 h-4 text-yellow-500" />, color: stats.expiringSoon > 0 ? 'text-yellow-600' : '' },
                { label: 'Pending Renewals', value: stats.pendingRenewals, icon: <RotateCcw className="w-4 h-4 text-orange-500" />, color: stats.pendingRenewals > 0 ? 'text-orange-600' : '' },
              ].map(s => (
                <Card key={s.label}>
                  <CardContent className="p-3 flex items-center gap-3">
                    {s.icon}
                    <div><p className="text-xs text-muted-foreground">{s.label}</p><p className={`text-lg font-bold ${s.color}`}>{s.value}</p></div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-4 mt-4">
              {/* SLA Compliance */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">SLA Compliance</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Progress value={slaCompliance} className="flex-1" />
                    <span className="text-lg font-bold">{slaCompliance}%</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                    <div className="bg-muted/50 rounded p-2"><p className="text-xs text-muted-foreground">Completed</p><p className="font-bold text-green-600">{stats.completedVisits}</p></div>
                    <div className="bg-muted/50 rounded p-2"><p className="text-xs text-muted-foreground">Upcoming</p><p className="font-bold text-blue-600">{stats.upcomingVisits}</p></div>
                    <div className="bg-muted/50 rounded p-2"><p className="text-xs text-muted-foreground">Covered Assets</p><p className="font-bold">{stats.coveredAssets}</p></div>
                  </div>
                </CardContent>
              </Card>

              {/* Renewal Alerts */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2">
                  <RotateCcw className="w-4 h-4" /> Renewal Alerts
                </CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {expiringContracts.critical.length > 0 && expiringContracts.critical.map((c: any) => (
                    <div key={c.id} className="flex items-center justify-between p-2 rounded bg-red-50 dark:bg-red-900/20 text-sm">
                      <div>
                        <p className="font-medium">{c.title}</p>
                        <p className="text-xs text-muted-foreground">{c.clients?.business_name || 'No client'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-red-100 text-red-800 text-[10px]">
                          {differenceInDays(new Date(c.end_date), now)}d left
                        </Badge>
                        <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => handleInitiateRenewal(c)}>
                          Renew
                        </Button>
                      </div>
                    </div>
                  ))}
                  {expiringContracts.urgent.map((c: any) => (
                    <div key={c.id} className="flex items-center justify-between p-2 rounded bg-orange-50 dark:bg-orange-900/20 text-sm">
                      <div>
                        <p className="font-medium">{c.title}</p>
                        <p className="text-xs text-muted-foreground">{c.clients?.business_name || 'No client'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-orange-100 text-orange-800 text-[10px]">
                          {differenceInDays(new Date(c.end_date), now)}d left
                        </Badge>
                        <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => handleInitiateRenewal(c)}>
                          Renew
                        </Button>
                      </div>
                    </div>
                  ))}
                  {expiringContracts.warning.map((c: any) => (
                    <div key={c.id} className="flex items-center justify-between p-2 rounded bg-yellow-50 dark:bg-yellow-900/20 text-sm">
                      <div>
                        <p className="font-medium">{c.title}</p>
                        <p className="text-xs text-muted-foreground">{c.clients?.business_name || 'No client'}</p>
                      </div>
                      <Badge className="bg-yellow-100 text-yellow-800 text-[10px]">
                        {differenceInDays(new Date(c.end_date), now)}d left
                      </Badge>
                    </div>
                  ))}
                  {!expiringContracts.critical.length && !expiringContracts.urgent.length && !expiringContracts.warning.length && (
                    <p className="text-sm text-muted-foreground text-center py-4">No upcoming renewals</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Upcoming Visits */}
            <Card className="mt-4">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Upcoming Service Visits</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Contract</TableHead>
                      <TableHead>Engineer</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(visits || []).filter(v => v.status === 'scheduled' && new Date(v.visit_date) >= now)
                      .slice(0, 8).map(v => (
                        <TableRow key={v.id}>
                          <TableCell className="text-xs">{format(new Date(v.visit_date), 'dd MMM yyyy')}</TableCell>
                          <TableCell className="text-xs">{v.contract_title || '—'}</TableCell>
                          <TableCell className="text-xs">{v.engineer_name || 'Unassigned'}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px]">{v.visit_type}</Badge></TableCell>
                          <TableCell><Badge className={`text-[10px] ${visitStatusColors[v.status] || ''}`}>{v.status}</Badge></TableCell>
                        </TableRow>
                      ))}
                    {!(visits || []).filter(v => v.status === 'scheduled').length && (
                      <TableRow><TableCell colSpan={5} className="text-center py-4 text-muted-foreground text-sm">No upcoming visits</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Contracts Tab */}
          <TabsContent value="contracts">
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-8" placeholder="Search contracts..." value={search} onChange={e => setSearch(e.target.value)} />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Contract</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>SLA</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Days Left</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.length === 0 ? (
                        <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No contracts found</TableCell></TableRow>
                      ) : filtered.map(c => {
                        const daysLeft = differenceInDays(new Date(c.end_date), now);
                        return (
                          <TableRow key={c.id}>
                            <TableCell>
                              <p className="font-medium text-sm">{c.title}</p>
                              <p className="text-xs text-muted-foreground">{c.contract_number}</p>
                            </TableCell>
                            <TableCell className="text-xs">{c.client_name || '—'}</TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-0.5">
                                <Badge variant="outline" className="text-[10px] w-fit">{(c.contract_type || 'amc').replace('_', ' ')}</Badge>
                                <span className="text-[10px] text-muted-foreground capitalize">{c.support_type}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs">
                              {format(new Date(c.start_date), 'dd MMM yy')} — {format(new Date(c.end_date), 'dd MMM yy')}
                            </TableCell>
                            <TableCell className="text-xs">
                              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{c.sla_response_hours}h / {c.sla_resolution_hours}h</span>
                            </TableCell>
                            <TableCell className="text-sm font-medium">₹{c.contract_value.toLocaleString()}</TableCell>
                            <TableCell><Badge className={`text-[10px] ${statusColors[c.status] || ''}`}>{c.status.replace('_', ' ')}</Badge></TableCell>
                            <TableCell>
                              <span className={`text-xs font-medium ${daysLeft <= 0 ? 'text-red-500' : daysLeft <= 30 ? 'text-yellow-500' : 'text-green-500'}`}>
                                {daysLeft <= 0 ? 'Expired' : `${daysLeft}d`}
                              </span>
                            </TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="w-4 h-4" /></Button></DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleEdit(c)}><Edit className="w-3 h-3 mr-2" />Edit</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleInitiateRenewal(c)}>
                                    <RotateCcw className="w-3 h-3 mr-2" />Initiate Renewal
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => generateVisits.mutate(c)}><RefreshCw className="w-3 h-3 mr-2" />Auto-Generate Visits</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => { setVisitForm({ contract_id: c.id }); setShowVisit(true); }}><Calendar className="w-3 h-3 mr-2" />Schedule Visit</DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Renewals Tab */}
          <TabsContent value="renewals">
            <div className="grid md:grid-cols-4 gap-3 mb-4">
              <Card>
                <CardContent className="p-3 text-center">
                  <p className="text-xs text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold text-yellow-600">{stats.pendingRenewals}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <p className="text-xs text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-green-600">{stats.completedRenewals}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <p className="text-xs text-muted-foreground">Expiring ≤7d</p>
                  <p className="text-2xl font-bold text-red-600">{expiringContracts.critical.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <p className="text-xs text-muted-foreground">Expiring ≤30d</p>
                  <p className="text-2xl font-bold text-orange-600">{expiringContracts.critical.length + expiringContracts.urgent.length + expiringContracts.warning.length}</p>
                </CardContent>
              </Card>
            </div>

            {/* Expiry Timeline */}
            <Card className="mb-4">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Expiry Timeline</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { label: 'Critical (≤7 days)', items: expiringContracts.critical, color: 'border-l-red-500 bg-red-50 dark:bg-red-900/10' },
                    { label: 'Urgent (8-15 days)', items: expiringContracts.urgent, color: 'border-l-orange-500 bg-orange-50 dark:bg-orange-900/10' },
                    { label: 'Warning (16-30 days)', items: expiringContracts.warning, color: 'border-l-yellow-500 bg-yellow-50 dark:bg-yellow-900/10' },
                    { label: 'Upcoming (31-60 days)', items: expiringContracts.upcoming, color: 'border-l-blue-500 bg-blue-50 dark:bg-blue-900/10' },
                  ].map(group => (
                    <div key={group.label}>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">{group.label} ({group.items.length})</p>
                      {group.items.length === 0 ? (
                        <p className="text-xs text-muted-foreground pl-3">None</p>
                      ) : group.items.map((c: any) => (
                        <div key={c.id} className={`flex items-center justify-between p-2 rounded border-l-4 mb-1 ${group.color}`}>
                          <div>
                            <p className="text-sm font-medium">{c.title}</p>
                            <p className="text-xs text-muted-foreground">{c.clients?.business_name} • Expires {format(new Date(c.end_date), 'dd MMM yyyy')}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium">₹{c.contract_value?.toLocaleString()}</span>
                            <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => handleInitiateRenewal(c)} disabled={createRenewal.isPending}>
                              <RotateCcw className="w-3 h-3 mr-1" />Renew
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Renewal Records */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Renewal Records</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Contract</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Proposed Value</TableHead>
                      <TableHead>Proposed Period</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!renewals?.length ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-sm">No renewal records</TableCell></TableRow>
                    ) : renewals.map(r => (
                      <TableRow key={r.id}>
                        <TableCell className="text-sm font-medium">{r.contract_title || '—'}</TableCell>
                        <TableCell className="text-xs">{r.client_name || '—'}</TableCell>
                        <TableCell className="text-sm font-medium">₹{(r.proposed_value || 0).toLocaleString()}</TableCell>
                        <TableCell className="text-xs">
                          {r.proposed_start_date && r.proposed_end_date
                            ? `${format(new Date(r.proposed_start_date), 'dd MMM yy')} — ${format(new Date(r.proposed_end_date), 'dd MMM yy')}`
                            : '—'}
                        </TableCell>
                        <TableCell className="text-xs">{r.assigned_name || 'Unassigned'}</TableCell>
                        <TableCell><Badge className={`text-[10px] ${renewalStatusColors[r.status] || ''}`}>{r.status}</Badge></TableCell>
                        <TableCell className="text-xs">{format(new Date(r.created_at), 'dd MMM yy')}</TableCell>
                        <TableCell>
                          {r.status === 'pending' && (
                            <div className="flex gap-1">
                              <Button size="sm" variant="outline" className="h-6 text-xs text-green-600" onClick={() => processRenewal.mutate({ renewal: r, action: 'approve' })} disabled={processRenewal.isPending}>
                                <CheckCircle className="w-3 h-3 mr-1" />Approve
                              </Button>
                              <Button size="sm" variant="ghost" className="h-6 text-xs text-red-600" onClick={() => processRenewal.mutate({ renewal: r, action: 'reject' })} disabled={processRenewal.isPending}>
                                <XCircle className="w-3 h-3" />
                              </Button>
                            </div>
                          )}
                          {r.status === 'completed' && r.renewed_at && (
                            <span className="text-xs text-green-600">Renewed {format(new Date(r.renewed_at), 'dd MMM yy')}</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Visits Tab */}
          <TabsContent value="visits">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Contract</TableHead>
                      <TableHead>Engineer</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Summary</TableHead>
                      <TableHead>Cost</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!visits?.length ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No service visits</TableCell></TableRow>
                    ) : visits.map(v => (
                      <TableRow key={v.id}>
                        <TableCell className="text-xs">{format(new Date(v.visit_date), 'dd MMM yyyy')}</TableCell>
                        <TableCell className="text-xs">{v.contract_title || '—'}</TableCell>
                        <TableCell className="text-xs">{v.engineer_name || 'Unassigned'}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{v.visit_type}</Badge></TableCell>
                        <TableCell><Badge className={`text-[10px] ${visitStatusColors[v.status] || ''}`}>{v.status}</Badge></TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">{v.summary || '—'}</TableCell>
                        <TableCell className="text-xs">{v.cost ? `₹${v.cost}` : '—'}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="w-4 h-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {v.status === 'scheduled' && (
                                <DropdownMenuItem onClick={() => updateVisit.mutate({ id: v.id, status: 'in_progress' } as any)}>
                                  <Activity className="w-3 h-3 mr-2" />Start Visit
                                </DropdownMenuItem>
                              )}
                              {v.status === 'in_progress' && (
                                <DropdownMenuItem onClick={() => updateVisit.mutate({ id: v.id, status: 'completed' } as any)}>
                                  <CheckCircle className="w-3 h-3 mr-2" />Complete
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => updateVisit.mutate({ id: v.id, status: 'cancelled' } as any)}>
                                Cancel
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Assets Tab */}
          <TabsContent value="assets">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">AMC-Covered Assets</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Asset</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Health</TableHead>
                      <TableHead>Last Service</TableHead>
                      <TableHead>Next Visit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!(assets || []).filter((a: any) => a.amc_contract_id).length ? (
                      <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-sm">
                        No assets linked to AMC contracts. Link assets from the Asset Management page.
                      </TableCell></TableRow>
                    ) : (assets || []).filter((a: any) => a.amc_contract_id).map((a: any) => (
                      <TableRow key={a.id}>
                        <TableCell>
                          <p className="font-medium text-sm">{a.name}</p>
                          <p className="text-xs text-muted-foreground">{a.asset_tag}</p>
                        </TableCell>
                        <TableCell className="text-xs capitalize">{a.category?.replace('_', ' ')}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{a.status}</Badge></TableCell>
                        <TableCell>
                          <Badge className={`text-[10px] ${
                            a.health_status === 'healthy' ? 'bg-green-100 text-green-800' :
                            a.health_status === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>{a.health_status || 'healthy'}</Badge>
                        </TableCell>
                        <TableCell className="text-xs">{a.last_service_date ? format(new Date(a.last_service_date), 'dd MMM yy') : '—'}</TableCell>
                        <TableCell className="text-xs">{a.next_visit_date ? format(new Date(a.next_visit_date), 'dd MMM yy') : '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Billing Tab */}
          <TabsContent value="billing">
            <div className="grid md:grid-cols-3 gap-3 mb-4">
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground">Monthly Revenue</p>
                  <p className="text-2xl font-bold text-primary">₹{Math.round(stats.monthlyRevenue).toLocaleString()}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground">Total Contract Value</p>
                  <p className="text-2xl font-bold">₹{stats.totalValue.toLocaleString()}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground">Renewal Pipeline</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    ₹{contracts?.filter(c => differenceInDays(new Date(c.end_date), now) <= 60 && differenceInDays(new Date(c.end_date), now) >= 0)
                      .reduce((s, c) => s + c.contract_value, 0).toLocaleString() || '0'}
                  </p>
                </CardContent>
              </Card>
            </div>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Contract Billing Summary</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Contract</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Billing</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Next Due</TableHead>
                      <TableHead>Auto Renew</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contracts?.filter(c => c.status === 'active').map(c => {
                      const freq = c.billing_frequency;
                      const perPeriod = freq === 'monthly' ? c.contract_value :
                        freq === 'quarterly' ? c.contract_value : c.contract_value;
                      return (
                        <TableRow key={c.id}>
                          <TableCell className="text-sm font-medium">{c.title}</TableCell>
                          <TableCell className="text-xs">{c.client_name || '—'}</TableCell>
                          <TableCell className="text-xs capitalize">{freq}</TableCell>
                          <TableCell className="text-sm font-medium">₹{perPeriod.toLocaleString()}</TableCell>
                          <TableCell className="text-xs">{format(addDays(new Date(), 30), 'dd MMM yy')}</TableCell>
                          <TableCell>{c.auto_renew ? <CheckCircle className="w-4 h-4 text-green-500" /> : <span className="text-xs text-muted-foreground">No</span>}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Create Contract Dialog */}
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Create AMC Contract</DialogTitle></DialogHeader>
            <ContractFormFields />
            <Button onClick={handleCreate} disabled={!form.contract_number || !form.title || !form.start_date || !form.end_date || createAMC.isPending} className="mt-2">
              {createAMC.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />} Create Contract
            </Button>
          </DialogContent>
        </Dialog>

        {/* Edit Contract Dialog */}
        <Dialog open={!!editContract} onOpenChange={o => { if (!o) { setEditContract(null); setForm({}); } }}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Edit Contract</DialogTitle></DialogHeader>
            <ContractFormFields />
            <Button onClick={handleUpdate} disabled={updateAMC.isPending} className="mt-2">
              {updateAMC.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Edit className="w-4 h-4 mr-1" />} Update Contract
            </Button>
          </DialogContent>
        </Dialog>

        {/* Schedule Visit Dialog */}
        <Dialog open={showVisit} onOpenChange={setShowVisit}>
          <DialogContent>
            <DialogHeader><DialogTitle>Schedule Service Visit</DialogTitle></DialogHeader>
            <div className="grid gap-3">
              <div><Label>Contract *</Label>
                <Select value={visitForm.contract_id || ''} onValueChange={v => setVisitForm(f => ({ ...f, contract_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select contract" /></SelectTrigger>
                  <SelectContent>
                    {contracts?.filter(c => c.status === 'active').map(c =>
                      <SelectItem key={c.id} value={c.id}>{c.contract_number} - {c.title}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Visit Date *</Label><Input type="date" value={visitForm.visit_date || ''} onChange={e => setVisitForm(f => ({ ...f, visit_date: e.target.value }))} /></div>
                <div><Label>Visit Type</Label>
                  <Select value={visitForm.visit_type || 'scheduled'} onValueChange={v => setVisitForm(f => ({ ...f, visit_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="emergency">Emergency</SelectItem>
                      <SelectItem value="follow_up">Follow-Up</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Engineer</Label>
                <Select value={visitForm.engineer_id || ''} onValueChange={v => setVisitForm(f => ({ ...f, engineer_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Assign engineer" /></SelectTrigger>
                  <SelectContent>
                    {engineers?.map(e => <SelectItem key={e.id} value={e.id}>{e.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Summary</Label><Textarea value={visitForm.summary || ''} onChange={e => setVisitForm(f => ({ ...f, summary: e.target.value }))} rows={2} /></div>
              <Button onClick={handleScheduleVisit} disabled={!visitForm.contract_id || !visitForm.visit_date || createVisit.isPending}>
                {createVisit.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Calendar className="w-4 h-4 mr-1" />} Schedule Visit
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default AMCManagement;
