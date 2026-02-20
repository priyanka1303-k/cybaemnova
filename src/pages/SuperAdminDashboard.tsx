import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import CreateTenantDialog from '@/components/saas/CreateTenantDialog';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import {
  Building2, Users, CreditCard, TrendingUp, Shield,
  Search, Filter, Globe, Settings2
} from 'lucide-react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';

interface TenantRow {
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
  is_read_only: boolean;
  created_at: string;
}

interface SubRow {
  tenant_id: string;
  plan_name: string;
  billing_interval: string;
  active_users: number;
  price_per_user: number;
  is_active: boolean;
  current_period_end: string | null;
  current_period_start: string | null;
}

interface MemberCount {
  tenant_id: string;
  count: number;
}

const SuperAdminDashboardContent: React.FC = () => {
  const { role } = useAuth();
  const { toast } = useToast();
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [memberCounts, setMemberCounts] = useState<MemberCount[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateTenant, setShowCreateTenant] = useState(false);

  // Pricing config
  const [basePrice, setBasePrice] = useState(1999);
  const [yearlyDiscount, setYearlyDiscount] = useState(5);
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    if (role !== 'super_admin') return;
    fetchData();
  }, [role]);

  const fetchData = async () => {
    setLoading(true);
    const [tenantsRes, subsRes, configRes] = await Promise.all([
      supabase.from('tenants').select('*').order('created_at', { ascending: false }),
      supabase.from('tenant_subscriptions').select('*'),
      supabase.from('platform_pricing_config').select('*').limit(1).maybeSingle(),
    ]);

    if (tenantsRes.data) {
      setTenants(tenantsRes.data as unknown as TenantRow[]);
      // Fetch member counts for each tenant
      const tenantIds = tenantsRes.data.map((t: any) => t.id);
      if (tenantIds.length > 0) {
        const { data: members } = await supabase
          .from('tenant_memberships')
          .select('tenant_id')
          .eq('is_active', true)
          .in('tenant_id', tenantIds);
        
        if (members) {
          const counts: Record<string, number> = {};
          members.forEach((m: any) => {
            counts[m.tenant_id] = (counts[m.tenant_id] || 0) + 1;
          });
          setMemberCounts(Object.entries(counts).map(([tenant_id, count]) => ({ tenant_id, count })));
        }
      }
    }
    if (subsRes.data) setSubs(subsRes.data as unknown as SubRow[]);
    if (configRes.data) {
      const c = configRes.data as any;
      setBasePrice(c.base_price_per_user || 1999);
      setYearlyDiscount(c.yearly_discount_percent || 5);
    }
    setLoading(false);
  };

  const saveConfig = async () => {
    setSavingConfig(true);
    const { error } = await supabase
      .from('platform_pricing_config')
      .update({
        base_price_per_user: basePrice,
        yearly_discount_percent: yearlyDiscount,
        updated_at: new Date().toISOString(),
      })
      .neq('id', '00000000-0000-0000-0000-000000000000'); // update all rows
    
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Pricing config saved', description: 'Changes apply to new subscriptions only.' });
    }
    setSavingConfig(false);
  };

  // Role guard is now handled by SuperAdminLayout

  const getSubForTenant = (tenantId: string) => subs.find(s => s.tenant_id === tenantId);
  const getMemberCount = (tenantId: string) => memberCounts.find(m => m.tenant_id === tenantId)?.count || 0;

  const filtered = tenants.filter(t => {
    if (search && !t.name.toLowerCase().includes(search.toLowerCase()) && !t.slug.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'trial') return t.status === 'trial';
    if (filter === 'active') return t.status === 'active';
    if (filter === 'expired') return t.status === 'locked' || t.status === 'suspended';
    if (filter === 'paying') {
      const sub = getSubForTenant(t.id);
      return sub?.is_active && t.status === 'active';
    }
    return true;
  });

  // Metrics
  const totalTenants = tenants.length;
  const trialTenants = tenants.filter(t => t.status === 'trial').length;
  const activePaying = tenants.filter(t => {
    const sub = getSubForTenant(t.id);
    return sub?.is_active && t.status === 'active';
  }).length;
  const mrr = subs.filter(s => s.is_active).reduce((sum, s) => {
    if (s.billing_interval === 'yearly') {
      return sum + (s.price_per_user * s.active_users * 12 * (1 - yearlyDiscount / 100)) / 12;
    }
    return sum + s.price_per_user * s.active_users;
  }, 0);
  const arr = mrr * 12;

  const statusBadge = (status: string) => {
    const map: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      trial: 'outline', active: 'default', locked: 'destructive',
      suspended: 'destructive', cancelled: 'secondary',
    };
    const colorMap: Record<string, string> = {
      active: 'badge-success',
      trial: 'badge-warning',
      locked: 'badge-destructive',
      suspended: 'badge-destructive',
      cancelled: 'badge-muted',
    };
    return <Badge variant="outline" className={colorMap[status] || 'badge-muted'}>{status?.toUpperCase()}</Badge>;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Platform Overview</h1>
          <p className="text-muted-foreground text-sm">Cybaem Tech CRM SaaS Management</p>
        </div>
        <Button onClick={() => setShowCreateTenant(true)}>
          <Building2 className="h-4 w-4 mr-2" /> Create Tenant
        </Button>
      </div>

      <CreateTenantDialog
        open={showCreateTenant}
        onOpenChange={setShowCreateTenant}
        onSuccess={fetchData}
      />

      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Building2 className="h-3.5 w-3.5" /> Total Tenants
              </div>
              <p className="text-2xl font-bold">{totalTenants}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Users className="h-3.5 w-3.5" /> On Trial
              </div>
              <p className="text-2xl font-bold">{trialTenants}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <CreditCard className="h-3.5 w-3.5" /> Paying
              </div>
              <p className="text-2xl font-bold">{activePaying}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <TrendingUp className="h-3.5 w-3.5" /> MRR
              </div>
              <p className="text-2xl font-bold">₹{Math.round(mrr).toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Globe className="h-3.5 w-3.5" /> ARR
              </div>
              <p className="text-2xl font-bold">₹{Math.round(arr).toLocaleString()}</p>
            </CardContent>
          </Card>
        </div>

        {/* Pricing Management */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Settings2 className="h-4 w-4" /> Pricing Management
            </CardTitle>
            <CardDescription>Changes apply to new subscriptions only</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-4 flex-wrap">
              <div>
                <label className="text-xs text-muted-foreground">Base Price / User / Month (₹)</label>
                <Input type="number" value={basePrice} onChange={e => setBasePrice(Number(e.target.value))} className="w-40 mt-1" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Yearly Discount (%)</label>
                <Input type="number" value={yearlyDiscount} onChange={e => setYearlyDiscount(Number(e.target.value))} className="w-32 mt-1" />
              </div>
              <Button onClick={saveConfig} disabled={savingConfig} size="sm">
                {savingConfig ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Separator />

        {/* Customer Table */}
        <div>
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search tenants..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-44">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tenants</SelectItem>
                <SelectItem value="trial">Trial Users</SelectItem>
                <SelectItem value="paying">Paying Customers</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="expired">Expired / Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left py-3 px-4 font-medium">Company</th>
                    <th className="text-left py-3 px-4 font-medium">Country</th>
                    <th className="text-center py-3 px-4 font-medium">Status</th>
                    <th className="text-center py-3 px-4 font-medium">Users</th>
                    <th className="text-center py-3 px-4 font-medium">Billing</th>
                    <th className="text-right py-3 px-4 font-medium">MRR</th>
                    <th className="text-left py-3 px-4 font-medium">Trial Expires</th>
                    <th className="text-left py-3 px-4 font-medium">Next Billing</th>
                    <th className="text-left py-3 px-4 font-medium">Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={9} className="text-center py-8 text-muted-foreground">No tenants found</td></tr>
                  ) : filtered.map(t => {
                    const sub = getSubForTenant(t.id);
                    const users = getMemberCount(t.id) || sub?.active_users || 0;
                    const tenantMrr = sub?.is_active
                      ? sub.billing_interval === 'yearly'
                        ? (sub.price_per_user * sub.active_users * 12 * (1 - yearlyDiscount / 100)) / 12
                        : sub.price_per_user * sub.active_users
                      : 0;

                    return (
                      <tr key={t.id} className="border-b hover:bg-muted/20">
                        <td className="py-3 px-4">
                          <div>
                            <p className="font-medium">{t.name}</p>
                            <p className="text-xs text-muted-foreground">{t.company_domain || t.slug}</p>
                          </div>
                        </td>
                        <td className="py-3 px-4">{t.country}</td>
                        <td className="py-3 px-4 text-center">{statusBadge(t.status)}</td>
                        <td className="py-3 px-4 text-center">{users}</td>
                        <td className="py-3 px-4 text-center">
                          {sub ? (
                            <Badge variant="outline">{sub.billing_interval}</Badge>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-medium">
                          {tenantMrr > 0 ? `₹${Math.round(tenantMrr).toLocaleString()}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {t.trial_expires_at ? format(new Date(t.trial_expires_at), 'MMM dd, yyyy') : '—'}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {sub?.current_period_end ? format(new Date(sub.current_period_end), 'MMM dd, yyyy') : '—'}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {format(new Date(t.created_at), 'MMM dd, yyyy')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

const SuperAdminDashboard: React.FC = () => (
  <SuperAdminLayout>
    <SuperAdminDashboardContent />
  </SuperAdminLayout>
);

export default SuperAdminDashboard;
