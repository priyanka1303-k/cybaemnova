import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import LeadDetailSheet from '@/components/leads/LeadDetailSheet';
import EditLeadDialog from '@/components/leads/EditLeadDialog';
import MainLayout from '@/components/layout/MainLayout';
import { DataImportExportMenu, type ColumnDef } from '@/components/common/DataImportExportMenu';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Bot, Search, Filter, TrendingUp, Users, Flame, Snowflake,
  Zap, Target, RefreshCw, BarChart3, Globe, X,
  Plus, Upload, UserPlus, CheckCircle, PhoneCall, Brain, ArrowDownToLine, Linkedin,
} from 'lucide-react';
import LinkedInPostAnalyzer from '@/components/prospects/LinkedInPostAnalyzer';
import { useIntelligenceProspects, type IntelligenceFilters } from '@/hooks/useIntelligenceProspects';
import ProspectIntelligenceTable from '@/components/intelligence/ProspectIntelligenceTable';
import AutoDiscoveryPanel from '@/components/intelligence/AutoDiscoveryPanel';
import { useIntelligenceDiscoveryEngine } from '@/hooks/useIntelligenceDiscoveryEngine';
import { useProspects, SERVICE_CATEGORY_OPTIONS, PROSPECT_STATUS_LABELS, type ProspectSource, type ProspectDataScope, useCallLists } from '@/hooks/useProspects';
import { useIndustries } from '@/hooks/useIndustries';
import { AddProspectDialog } from '@/components/prospects/AddProspectDialog';
import { ImportProspectsDialog } from '@/components/prospects/ImportProspectsDialog';
import { ProspectTable } from '@/components/prospects/ProspectTable';
import { ProspectListFilters, applyProspectFilters, DEFAULT_FILTERS, type ProspectFilterState } from '@/components/prospects/ProspectListFilters';
import { useAuth } from '@/contexts/AuthContext';
import { useUsers } from '@/hooks/useUsers';
import { usePermissions } from '@/hooks/usePermissions';
import PermissionGate from '@/components/auth/PermissionGate';
import ImportFromCRMDialog from '@/components/intelligence/ImportFromCRMDialog';
import ProspectConnectorsPanel from '@/components/prospects/ProspectConnectorsPanel';
import ProspectAdminSettingsPanel from '@/components/prospects/ProspectAdminSettingsPanel';
import ProspectHubDashboard from '@/components/prospects/ProspectHubDashboard';
import { useHotProspectNotifications } from '@/hooks/useHotProspectNotifications';
import { Settings, LayoutDashboard } from 'lucide-react';
import ProspectAutomationToggle from '@/components/prospects/ProspectAutomationToggle';

const ProspectIntelligence: React.FC = () => {
  const { role, user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { users = [] } = useUsers();
  const { industries } = useIndustries();
  const isAdmin = role === 'admin' || role === 'tenant_admin' || role === 'founder' || role === 'super_admin';
  const isManager = isAdmin || role === 'branch_manager' || role === 'sales_manager';
  const isLeadGenerator = role === 'lead_partner';

  const [searchParams, setSearchParams] = useSearchParams();
  const [highlightLeadId, setHighlightLeadId] = useState<string | null>(null);
  const [editingHighlightLead, setEditingHighlightLead] = useState<any>(null);

  // Deep-linking: listen to URL search parameters (highlight, id, lead_id, leadId) from email notifications
  useEffect(() => {
    const hId = searchParams.get('highlight') || searchParams.get('id') || searchParams.get('lead_id') || searchParams.get('leadId');
    if (hId) {
      setHighlightLeadId(hId);
    }
  }, [searchParams]);

  // Query single lead record by ID from `leads` table or `prospects` table fallback
  const { data: highlightedLead } = useQuery({
    queryKey: ['lead-highlight-single', highlightLeadId],
    enabled: !!highlightLeadId,
    queryFn: async () => {
      const { data: leadRow } = await supabase
        .from('leads')
        .select('*')
        .eq('id', highlightLeadId!)
        .maybeSingle();

      if (leadRow) return leadRow;

      const { data: prospectRow } = await supabase
        .from('prospects')
        .select('*')
        .eq('id', highlightLeadId!)
        .maybeSingle();

      if (prospectRow) {
        return {
          id: prospectRow.id,
          lead_number: prospectRow.prospect_number || 100,
          business_name: prospectRow.business_name,
          contact_person: prospectRow.contact_person || '—',
          mobile: prospectRow.mobile || '—',
          email: prospectRow.email || null,
          city: prospectRow.city || null,
          call_status: prospectRow.status === 'converted_to_lead' ? 'new' : (prospectRow.status || 'new'),
          lead_source: prospectRow.source || 'telecalling',
          assigned_to: prospectRow.assigned_to,
          created_by_user_id: prospectRow.created_by_user_id,
          tenant_id: prospectRow.tenant_id,
          created_at: prospectRow.created_at,
          updated_at: prospectRow.updated_at,
          remarks: prospectRow.description,
        };
      }
      return null;
    },
  });

  const handleCloseHighlightSheet = () => {
    setHighlightLeadId(null);
    if (searchParams.has('highlight') || searchParams.has('id') || searchParams.has('lead_id') || searchParams.has('leadId')) {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('highlight');
      newParams.delete('id');
      newParams.delete('lead_id');
      newParams.delete('leadId');
      setSearchParams(newParams, { replace: true });
    }
  };

  // ── Intelligence Engine state
  const [activeTab, setActiveTab] = useState('dashboard');
  const [filters, setFilters] = useState<IntelligenceFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const { stats, isLoading: intelligenceLoading } = useIntelligenceProspects(filters);
  const { isRunning, runDiscovery } = useIntelligenceDiscoveryEngine();
  useHotProspectNotifications();

  const updateFilter = (key: keyof IntelligenceFilters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value === 'all' ? undefined : value }));
  };
  const clearFilters = () => setFilters({});
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  // ── Lead List state
  const defaultScope = isAdmin ? 'all' : isManager ? 'team' : 'my';
  const [prospectFilters, setProspectFilters] = useState<ProspectFilterState>({ ...DEFAULT_FILTERS, scope: defaultScope as 'my' | 'team' | 'all' });
  const [showAddProspect, setShowAddProspect] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showImportCRM, setShowImportCRM] = useState(false);
  const { callLists = [] } = useCallLists();

  const industryMap = useMemo(() => {
    const map: Record<string, string> = {};
    industries.forEach((ind) => { map[ind.id] = ind.name; });
    return map;
  }, [industries]);

  const userNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    users.forEach((u: any) => { map[u.id] = u.full_name || u.email || u.id; });
    return map;
  }, [users]);

  const serviceCategoryMap = useMemo(() => {
    const map: Record<string, string> = {};
    SERVICE_CATEGORY_OPTIONS.forEach((opt) => { map[opt.value] = opt.label; });
    return map;
  }, []);

  const prospectExportColumns: ColumnDef[] = useMemo(() => [
    { key: 'business_name', label: 'Business Name' },
    { key: 'contact_person', label: 'Contact Person' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'email', label: 'Email' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State / Province' },
    { key: 'country', label: 'Country' },
    { key: 'website', label: 'Website' },
    { key: 'industry_id', label: 'Industry', format: (v: string) => industryMap[v] || v || '' },
    { key: 'service_category', label: 'Service Category', format: (v: string) => serviceCategoryMap[v] || v || '' },
    { key: 'assigned_to', label: 'Assign To', format: (v: string) => userNameMap[v] || v || '' },
    { key: 'description', label: 'Lead Description' },
    { key: 'notes', label: 'Notes' },
    { key: 'status', label: 'Status' },
    { key: 'source', label: 'Source' },
    { key: 'created_at', label: 'Created At', format: (v: string) => v ? new Date(v).toLocaleDateString() : '' },
  ], [industryMap, serviceCategoryMap, userNameMap]);

  const handleProspectImport = async (records: Record<string, any>[]) => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('Not authenticated');
    const { data: prof } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
    if (!prof?.tenant_id) throw new Error('Tenant not found');

    const resolveIndustryId = (val: any): string | null => {
      const raw = String(val ?? '').trim();
      if (!raw) return null;
      const byId = industries.find((i) => i.id === raw);
      if (byId) return byId.id;
      const byName = industries.find((i) => i.name.toLowerCase() === raw.toLowerCase());
      return byName ? byName.id : null;
    };

    const resolveServiceCategory = (val: any): string | null => {
      const raw = String(val ?? '').trim();
      if (!raw) return null;
      const lower = raw.toLowerCase();
      const matched = SERVICE_CATEGORY_OPTIONS.find(
        (opt) => opt.value.toLowerCase() === lower || opt.label.toLowerCase() === lower
      );
      return matched ? matched.value : raw;
    };

    const resolveAssignedTo = (val: any): string | null => {
      const raw = String(val ?? '').trim();
      if (!raw) return null;
      const lower = raw.toLowerCase();
      const matched = users.find(
        (u: any) =>
          u.id === raw ||
          (u.full_name || '').toLowerCase() === lower ||
          (u.email || '').toLowerCase() === lower
      );
      return matched ? matched.id : null;
    };

    const rows = records.map(r => {
      const websiteRaw = String(r['Website'] || r['website'] || '').trim();
      const website = websiteRaw
        ? (websiteRaw.startsWith('http://') || websiteRaw.startsWith('https://') ? websiteRaw : `https://${websiteRaw}`)
        : null;

      return {
        business_name: String(r['Business Name'] || r['business_name'] || '').trim(),
        contact_person: String(r['Contact Person'] || r['contact_person'] || '').trim() || null,
        mobile: String(r['Mobile'] || r['mobile'] || '').trim() || null,
        email: String(r['Email'] || r['email'] || '').trim() || null,
        city: String(r['City'] || r['city'] || '').trim() || null,
        state: String(r['State / Province'] || r['State'] || r['state'] || '').trim() || null,
        country: String(r['Country'] || r['country'] || '').trim() || null,
        website,
        industry_id: resolveIndustryId(r['Industry'] ?? r['industry_id']),
        service_category: resolveServiceCategory(r['Service Category'] ?? r['service_category']),
        assigned_to: resolveAssignedTo(r['Assign To'] ?? r['assigned_to']),
        description: String(r['Lead Description'] || r['Description'] || r['description'] || '').trim() || null,
        notes: String(r['Notes'] || r['notes'] || '').trim() || null,
        source: 'excel_upload' as const,
        source_detail: String(r['Source'] || r['source'] || '').trim() || null,
        status: 'not_called' as const,
        tenant_id: prof.tenant_id,
      };
    });

    const { error } = await supabase.from('prospects').insert(rows);
    if (error) throw error;
    queryClient.invalidateQueries({ queryKey: ['prospects'] });
  };

  // Pass scope to useProspects for server-side filtering
  const dataScope: ProspectDataScope = prospectFilters.scope;
  const { prospects: classicProspects, isLoading: prospectsLoading } = useProspects(undefined, dataScope);

  const classicStats = {
    totalProspects: classicProspects.filter(p => p.status !== 'converted_to_lead' && p.status !== 'not_interested' && p.status !== 'do_not_call' && !p.is_converted && !p.converted_lead_id).length,
    activeProspects: classicProspects.filter(p => p.status !== 'converted_to_lead' && p.status !== 'not_interested' && p.status !== 'do_not_call' && !p.is_converted && !p.converted_lead_id).length,
    totalConverted: classicProspects.filter(p => p.status === 'converted_to_lead' || p.is_converted || !!p.converted_lead_id).length,
  };

  const filteredProspects = useMemo(() => 
    applyProspectFilters(classicProspects, prospectFilters, user?.id),
    [classicProspects, prospectFilters, user?.id]
  );

  const leadListBadgeCount = useMemo(() => {
    return filteredProspects.length;
  }, [filteredProspects]);

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Brain className="w-6 h-6 text-primary" />
              Lead Hub
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Lead List · Intelligence Engine · AI Auto Discovery
            </p>
          </div>
          <div className="flex items-center gap-4">
            {isAdmin && <ProspectAutomationToggle />}
            <div className="flex gap-2">
            {!isLeadGenerator && (
              <Button variant="outline" size="sm" onClick={() => navigate('/prospect-analytics')}>
                <BarChart3 className="w-4 h-4 mr-2" />
                Analytics
              </Button>
            )}
            {activeTab === 'intelligence' && !isLeadGenerator && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowImportCRM(true)}
                >
                  <ArrowDownToLine className="w-4 h-4 mr-2" />
                  Import from Prospect / Client
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => runDiscovery()}
                  disabled={isRunning}
                >
                  {isRunning
                    ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Running...</>
                    : <><Zap className="w-4 h-4 mr-2" />Quick Discover</>
                  }
                </Button>
                <Button size="sm" onClick={() => setActiveTab('discovery')}>
                  <Target className="w-4 h-4 mr-2" />
                  Auto Discovery
                </Button>
              </>
            )}
            {activeTab === 'calling' && (
              <>
                <DataImportExportMenu
                  entityName="Leads"
                  data={classicProspects || []}
                  columns={prospectExportColumns}
                  onImport={handleProspectImport}
                  isAdmin={isAdmin}
                />
                {(isAdmin || isManager) && (
                  <PermissionGate module="calling_tracker" action="bulk_update">
                    <Button variant="outline" size="sm" onClick={() => setShowImport(true)}>
                      <Upload className="w-4 h-4 mr-2" />
                      Import Excel
                    </Button>
                  </PermissionGate>
                )}
                {(isAdmin || isManager || isLeadGenerator || role === 'sales_executive' || role === 'digital_marketing') && (
                  <Button size="sm" onClick={() => setShowAddProspect(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Lead
                  </Button>
                )}
              </>
            )}
            </div>
          </div>
        </div>

        {/* Stats Row — Intelligence */}
        {activeTab === 'intelligence' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total', value: stats.total, icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
              { label: 'HOT', value: stats.hot, icon: Flame, color: 'text-red-500', bg: 'bg-red-500/10' },
              { label: 'WARM', value: stats.warm, icon: TrendingUp, color: 'text-orange-500', bg: 'bg-orange-500/10' },
              { label: 'COLD', value: stats.cold, icon: Snowflake, color: 'text-blue-500', bg: 'bg-blue-500/10' },
              { label: 'Avg Score', value: stats.avgScore, icon: BarChart3, color: 'text-green-500', bg: 'bg-green-500/10' },
              { label: 'Converted', value: stats.converted, icon: Globe, color: 'text-purple-500', bg: 'bg-purple-500/10' },
            ].map(item => (
              <Card key={item.label}>
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-lg ${item.bg}`}>
                      <item.icon className={`w-4 h-4 ${item.color}`} />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                      <p className="text-xl font-bold">{item.value}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Stats Row — Prospect Lists */}
        {activeTab === 'calling' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { 
                label: prospectFilters.showClosed ? 'Total Leads (Incl. Converted)' : 'Active Leads', 
                value: prospectFilters.showClosed ? filteredProspects.length : classicStats.activeProspects, 
                icon: Users, 
                color: 'text-primary', 
                bg: 'bg-primary/10' 
              },
              { label: 'Converted to Prospects', value: classicStats.totalConverted, icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-500/10' },
            ].map(item => (
              <Card key={item.label}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${item.bg}`}>
                      <item.icon className={`w-5 h-5 ${item.color}`} />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{item.label}</p>
                      <p className="text-2xl font-bold">{item.value}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="dashboard">
              <LayoutDashboard className="w-4 h-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="calling">
              <PhoneCall className="w-4 h-4 mr-2" />
              Lead List
              {leadListBadgeCount > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">{leadListBadgeCount}</Badge>
              )}
            </TabsTrigger>
            {!isLeadGenerator && (
              <TabsTrigger value="intelligence">
                <Brain className="w-4 h-4 mr-2" />
                Intelligence Engine
                {stats.total > 0 && (
                  <Badge variant="secondary" className="ml-2 text-xs">{stats.total}</Badge>
                )}
              </TabsTrigger>
            )}
            {!isLeadGenerator && (
              <TabsTrigger value="discovery">
                <Bot className="w-4 h-4 mr-2" />
                Auto Discovery
              </TabsTrigger>
            )}
            {!isLeadGenerator && (
              <TabsTrigger value="connectors">
                <Globe className="w-4 h-4 mr-2" />
                Connectors
              </TabsTrigger>
            )}
            {!isLeadGenerator && (
              <TabsTrigger value="linkedin">
                <Linkedin className="w-4 h-4 mr-2" />
                LinkedIn Intel
              </TabsTrigger>
            )}
            {isAdmin && (
              <TabsTrigger value="settings">
                <Settings className="w-4 h-4 mr-2" />
                Admin Settings
              </TabsTrigger>
            )}
          </TabsList>

          {/* ── Dashboard ──────────────────────────────────────── */}
          <TabsContent value="dashboard" className="space-y-4">
            <ProspectHubDashboard
              onFilterClick={(tab) => {
                setActiveTab('calling');
                setProspectFilters(prev => ({ ...prev, statusTab: tab }));
              }}
            />
          </TabsContent>

          {/* ── Lead Lists ──────────────────────────────────── */}
          <TabsContent value="calling" className="space-y-4">
            <ProspectListFilters
              filters={prospectFilters}
              onFiltersChange={setProspectFilters}
              prospects={classicProspects}
              users={users}
              isAdmin={isAdmin}
              isManager={isManager}
              currentUserId={user?.id}
              currentUserRole={role || undefined}
            />
            <ProspectTable
              prospects={filteredProspects}
              isLoading={prospectsLoading}
              isAdmin={isAdmin}
              isLeadGenerator={isLeadGenerator}
            />
          </TabsContent>

          {/* ── Intelligence Engine ───────────────────────────────────────── */}
          <TabsContent value="intelligence" className="space-y-4">
            {/* Filter Bar */}
            <Card>
              <CardContent className="p-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search company, domain, contact, city..."
                      value={filters.search || ''}
                      onChange={e => updateFilter('search', e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select
                    value={filters.intent_level || 'all'}
                    onValueChange={v => updateFilter('intent_level', v)}
                  >
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder="Intent" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Intent</SelectItem>
                      <SelectItem value="hot">🔥 HOT</SelectItem>
                      <SelectItem value="warm">🟡 WARM</SelectItem>
                      <SelectItem value="cold">❄️ COLD</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={filters.source || 'all'}
                    onValueChange={v => updateFilter('source', v)}
                  >
                    <SelectTrigger className="w-[160px]">
                      <SelectValue placeholder="Enrichment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Enrichment</SelectItem>
                      <SelectItem value="enriched">Enriched</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="not_enriched">Not Enriched</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFilters(!showFilters)}
                    className="gap-1"
                  >
                    <Filter className="w-4 h-4" />
                    Filters
                    {activeFilterCount > 0 && (
                      <Badge variant="secondary" className="ml-1 text-xs h-5 px-1.5">{activeFilterCount}</Badge>
                    )}
                  </Button>
                  {activeFilterCount > 0 && (
                    <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-muted-foreground">
                      <X className="w-4 h-4" />
                      Clear
                    </Button>
                  )}
                </div>

                {showFilters && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-border">
                    <Select
                      value={filters.industry || 'all'}
                      onValueChange={v => updateFilter('industry', v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Industry" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Industries</SelectItem>
                        <SelectItem value="Technology">Technology</SelectItem>
                        <SelectItem value="Finance">Finance</SelectItem>
                        <SelectItem value="Healthcare">Healthcare</SelectItem>
                        <SelectItem value="Education">Education</SelectItem>
                        <SelectItem value="Retail">Retail</SelectItem>
                        <SelectItem value="Manufacturing">Manufacturing</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filters.employee_range || 'all'}
                      onValueChange={v => updateFilter('employee_range', v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Company Size" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Sizes</SelectItem>
                        <SelectItem value="1-10">1-10</SelectItem>
                        <SelectItem value="11-50">11-50</SelectItem>
                        <SelectItem value="51-200">51-200</SelectItem>
                        <SelectItem value="201-500">201-500</SelectItem>
                        <SelectItem value="500+">500+</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filters.outreach_status || 'all'}
                      onValueChange={v => updateFilter('outreach_status', v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Outreach Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Outreach</SelectItem>
                        <SelectItem value="none">Not Contacted</SelectItem>
                        <SelectItem value="emailed">Emailed</SelectItem>
                        <SelectItem value="called">Called</SelectItem>
                        <SelectItem value="linkedin">LinkedIn</SelectItem>
                        <SelectItem value="replied">Replied</SelectItem>
                        <SelectItem value="meeting_set">Meeting Set</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="date"
                      value={filters.date_from || ''}
                      onChange={e => updateFilter('date_from', e.target.value)}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <ProspectIntelligenceTable filters={filters} />
          </TabsContent>

          {/* ── Auto Discovery ────────────────────────────────────────────── */}
          <TabsContent value="discovery">
            <AutoDiscoveryPanel />
          </TabsContent>

          {/* ── Connectors ────────────────────────────────────────────────── */}
          <TabsContent value="connectors">
            <ProspectConnectorsPanel />
          </TabsContent>

          {/* ── LinkedIn Intel ─────────────────────────────────────────────── */}
          <TabsContent value="linkedin">
            <LinkedInPostAnalyzer />
          </TabsContent>

          {/* ── Admin Settings ─────────────────────────────────────────────── */}
          <TabsContent value="settings">
            <ProspectAdminSettingsPanel />
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <AddProspectDialog
        open={showAddProspect}
        onOpenChange={setShowAddProspect}
      />
      <ImportProspectsDialog
        open={showImport}
        onOpenChange={setShowImport}
        callLists={callLists}
      />
      <ImportFromCRMDialog
        open={showImportCRM}
        onOpenChange={setShowImportCRM}
        onImported={() => {
          queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] });
        }}
      />

      {/* Email Link Deep-linked Lead Sheet */}
      {highlightedLead && (
        <LeadDetailSheet
          lead={highlightedLead}
          open={!!highlightedLead && !!highlightLeadId}
          onOpenChange={(open) => !open && handleCloseHighlightSheet()}
          onEdit={() => setEditingHighlightLead(highlightedLead)}
          onConvert={() => {}}
          canConvert={isAdmin || isManager}
        />
      )}

      {editingHighlightLead && (
        <EditLeadDialog
          lead={editingHighlightLead}
          open={!!editingHighlightLead}
          onOpenChange={(open) => !open && setEditingHighlightLead(null)}
        />
      )}
    </MainLayout>
  );
};

export default ProspectIntelligence;
