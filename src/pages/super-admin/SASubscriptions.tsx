import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import {
  CreditCard, Search, Filter, Users, TrendingUp, Globe,
  Pause, Play, Clock, XCircle, ArrowDown, Building2, RefreshCw
} from 'lucide-react';

interface TenantSub {
  id: string;
  name: string;
  slug: string;
  company_domain: string | null;
  country: string;
  currency: string;
  status: string;
  plan: string;
  max_users: number;
  trial_starts_at: string | null;
  trial_expires_at: string | null;
  created_at: string;
}

interface SubRecord {
  id: string;
  tenant_id: string;
  plan_name: string;
  billing_interval: string;
  active_users: number;
  price_per_user: number;
  is_active: boolean;
  current_period_start: string | null;
  current_period_end: string | null;
  addon_keys: string[] | null;
}

const SASubscriptions: React.FC = () => {
  const { toast } = useToast();
  const [tenants, setTenants] = useState<TenantSub[]>([]);
  const [subs, setSubs] = useState<SubRecord[]>([]);
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [actionDialog, setActionDialog] = useState<{ type: string; tenant: TenantSub | null }>({ type: '', tenant: null });
  const [trialDays, setTrialDays] = useState(7);
  const [processing, setProcessing] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const [tRes, sRes] = await Promise.all([
      supabase.from('tenants').select('*').order('created_at', { ascending: false }),
      supabase.from('tenant_subscriptions').select('*'),
    ]);
    const tenantList = (tRes.data || []) as unknown as TenantSub[];
    setTenants(tenantList);
    setSubs((sRes.data || []) as unknown as SubRecord[]);

    if (tenantList.length > 0) {
      const { data: members } = await supabase
        .from('tenant_memberships')
        .select('tenant_id')
        .eq('is_active', true)
        .in('tenant_id', tenantList.map(t => t.id));
      const counts: Record<string, number> = {};
      (members || []).forEach((m: any) => { counts[m.tenant_id] = (counts[m.tenant_id] || 0) + 1; });
      setMemberCounts(counts);
    }
    setLoading(false);
  };

  const getSubForTenant = (id: string) => subs.find(s => s.tenant_id === id);

  const filtered = tenants.filter(t => {
    if (search && !t.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'trial') return t.status === 'trial';
    if (filter === 'active') return t.status === 'active';
    if (filter === 'suspended') return t.status === 'suspended' || t.status === 'locked';
    if (filter === 'paying') { const s = getSubForTenant(t.id); return s?.is_active && t.status === 'active'; }
    return true;
  });

  // Metrics
  const totalMRR = subs.filter(s => s.is_active).reduce((sum, s) => sum + s.price_per_user * s.active_users, 0);
  const totalARR = totalMRR * 12;
  const totalUsers = Object.values(memberCounts).reduce((a, b) => a + b, 0);

  const handleAction = async () => {
    if (!actionDialog.tenant) return;
    setProcessing(true);
    const t = actionDialog.tenant;

    try {
      switch (actionDialog.type) {
        case 'suspend':
          await supabase.from('tenants').update({ status: 'suspended', is_read_only: true }).eq('id', t.id);
          await supabase.from('tenant_subscriptions').update({ is_active: false }).eq('tenant_id', t.id);
          toast({ title: 'Subscription suspended', description: `${t.name} has been suspended.` });
          break;
        case 'resume':
          await supabase.from('tenants').update({ status: 'active', is_read_only: false }).eq('id', t.id);
          await supabase.from('tenant_subscriptions').update({ is_active: true }).eq('tenant_id', t.id);
          toast({ title: 'Subscription resumed', description: `${t.name} is now active.` });
          break;
        case 'extend_trial': {
          const newExpiry = new Date();
          newExpiry.setDate(newExpiry.getDate() + trialDays);
          await supabase.from('tenants').update({
            trial_expires_at: newExpiry.toISOString(),
            status: 'trial',
            is_read_only: false,
          }).eq('id', t.id);
          toast({ title: 'Trial extended', description: `${t.name} trial extended by ${trialDays} days.` });
          break;
        }
        case 'downgrade':
          await supabase.from('tenant_subscriptions').update({
            plan_name: 'core',
            addon_keys: [],
          }).eq('tenant_id', t.id);
          toast({ title: 'Downgraded to Core', description: `${t.name} has been downgraded.` });
          break;
        case 'cancel':
          await supabase.from('tenants').update({ status: 'cancelled', is_read_only: true }).eq('id', t.id);
          await supabase.from('tenant_subscriptions').update({ is_active: false }).eq('tenant_id', t.id);
          toast({ title: 'Tenant cancelled', description: `${t.name} subscription cancelled.` });
          break;
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }

    setProcessing(false);
    setActionDialog({ type: '', tenant: null });
    fetchData();
  };

  const statusBadge = (status: string) => {
    const map: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      trial: 'outline', active: 'default', locked: 'destructive',
      suspended: 'destructive', cancelled: 'secondary',
    };
    return <Badge variant={map[status] || 'outline'}>{status?.toUpperCase()}</Badge>;
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CreditCard className="h-6 w-6" /> Subscription Management
          </h1>
          <p className="text-muted-foreground text-sm">Manage all tenant subscriptions, billing, and lifecycle</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Building2 className="h-3.5 w-3.5" /> Total Tenants</div>
            <p className="text-2xl font-bold">{tenants.length}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Users className="h-3.5 w-3.5" /> Total Users</div>
            <p className="text-2xl font-bold">{totalUsers}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><TrendingUp className="h-3.5 w-3.5" /> MRR</div>
            <p className="text-2xl font-bold">₹{Math.round(totalMRR).toLocaleString()}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Globe className="h-3.5 w-3.5" /> ARR</div>
            <p className="text-2xl font-bold">₹{Math.round(totalARR).toLocaleString()}</p>
          </CardContent></Card>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search tenants..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-44"><Filter className="h-4 w-4 mr-2" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="trial">Trial</SelectItem>
              <SelectItem value="paying">Paying</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        {/* Tenant Table */}
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Plan</TableHead>
                  <TableHead className="text-center">Billing</TableHead>
                  <TableHead className="text-center">Users</TableHead>
                  <TableHead className="text-right">MRR</TableHead>
                  <TableHead>Trial Expires</TableHead>
                  <TableHead>Next Billing</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No tenants found</TableCell></TableRow>
                ) : filtered.map(t => {
                  const sub = getSubForTenant(t.id);
                  const users = memberCounts[t.id] || sub?.active_users || 0;
                  const tenantMrr = sub?.is_active ? sub.price_per_user * sub.active_users : 0;

                  return (
                    <TableRow key={t.id}>
                      <TableCell>
                        <p className="font-medium">{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.company_domain || t.slug}</p>
                      </TableCell>
                      <TableCell className="text-center">{statusBadge(t.status)}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline">{sub?.plan_name || t.plan || 'core'}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {sub ? <Badge variant="outline">{sub.billing_interval}</Badge> : '—'}
                      </TableCell>
                      <TableCell className="text-center">{users}</TableCell>
                      <TableCell className="text-right font-medium">
                        {tenantMrr > 0 ? `₹${Math.round(tenantMrr).toLocaleString()}` : '—'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {t.trial_expires_at ? format(new Date(t.trial_expires_at), 'MMM dd, yyyy') : '—'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {sub?.current_period_end ? format(new Date(sub.current_period_end), 'MMM dd, yyyy') : '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 justify-center">
                          {t.status !== 'suspended' && t.status !== 'cancelled' && (
                            <Button variant="ghost" size="sm" onClick={() => setActionDialog({ type: 'suspend', tenant: t })} title="Suspend">
                              <Pause className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {(t.status === 'suspended' || t.status === 'locked') && (
                            <Button variant="ghost" size="sm" onClick={() => setActionDialog({ type: 'resume', tenant: t })} title="Resume">
                              <Play className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {t.status === 'trial' && (
                            <Button variant="ghost" size="sm" onClick={() => setActionDialog({ type: 'extend_trial', tenant: t })} title="Extend Trial">
                              <Clock className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => setActionDialog({ type: 'downgrade', tenant: t })} title="Downgrade">
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          {t.status !== 'cancelled' && (
                            <Button variant="ghost" size="sm" onClick={() => setActionDialog({ type: 'cancel', tenant: t })} title="Cancel" className="text-destructive hover:text-destructive">
                              <XCircle className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Action Dialog */}
        <Dialog open={!!actionDialog.type} onOpenChange={(open) => !open && setActionDialog({ type: '', tenant: null })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="capitalize">{actionDialog.type.replace('_', ' ')} — {actionDialog.tenant?.name}</DialogTitle>
              <DialogDescription>
                {actionDialog.type === 'suspend' && 'This will suspend the tenant and make their account read-only.'}
                {actionDialog.type === 'resume' && 'This will reactivate the tenant subscription.'}
                {actionDialog.type === 'extend_trial' && 'Extend the trial period for this tenant.'}
                {actionDialog.type === 'downgrade' && 'Remove all add-ons and downgrade to Core plan only.'}
                {actionDialog.type === 'cancel' && 'This will permanently cancel the tenant subscription.'}
              </DialogDescription>
            </DialogHeader>
            {actionDialog.type === 'extend_trial' && (
              <div className="space-y-2">
                <Label>Extend by (days)</Label>
                <Input type="number" value={trialDays} onChange={e => setTrialDays(Number(e.target.value))} min={1} max={90} />
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setActionDialog({ type: '', tenant: null })}>Cancel</Button>
              <Button
                variant={actionDialog.type === 'cancel' || actionDialog.type === 'suspend' ? 'destructive' : 'default'}
                onClick={handleAction}
                disabled={processing}
              >
                {processing ? 'Processing...' : 'Confirm'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SASubscriptions;
