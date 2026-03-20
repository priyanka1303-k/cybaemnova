import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Upload, 
  Sparkles, 
  Filter,
  TrendingUp,
  Users,
  Zap,
  Target,
  RefreshCw,
  Plus,
  Building2,
  MapPin,
  Brain,
  ArrowUpRight,
  Loader2,
  ShieldAlert,
  Workflow,
  Search as SearchIcon,
  GitCompare,
  Bell,
  FlaskConical,
  Linkedin,
} from 'lucide-react';
import { useAIProspects, AIProspect, AIProspectFilters } from '@/hooks/useAIProspects';
import { useAIAccessControl } from '@/hooks/useAIAccessControl';
import { useAuth } from '@/contexts/AuthContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ImportAIProspectsDialog from '@/components/ai-prospects/ImportAIProspectsDialog';
import AddAIProspectDialog from '@/components/ai-prospects/AddAIProspectDialog';
import AIProspectDetailPanel from '@/components/ai-prospects/AIProspectDetailPanel';
import DailyHotLeadsQueue from '@/components/ai-prospects/DailyHotLeadsQueue';
import AISearchBar from '@/components/ai-prospects/AISearchBar';
import WorkflowBuilder from '@/components/ai-prospects/WorkflowBuilder';
import LookalikesCard from '@/components/ai-prospects/LookalikesCard';
import ResearchAgentCard from '@/components/ai-prospects/ResearchAgentCard';
import ITSignalsCard from '@/components/ai-prospects/ITSignalsCard';
import SalesNavigatorImport from '@/components/ai-prospects/SalesNavigatorImport';
import ConvertToLeadDialog from '@/components/ai-prospects/ConvertToLeadDialog';
import AutoDiscoveryStatusBadge from '@/components/ai-prospects/AutoDiscoveryStatusBadge';
import ImportFromCRMToProspectsDialog from '@/components/ai-prospects/ImportFromCRMToProspectsDialog';
import { useAutoDiscoveryEngine } from '@/hooks/useAutoDiscoveryEngine';

const AIProspects: React.FC = () => {
  const { hasAIProspectingAccess, isLoading: accessLoading } = useAIAccessControl();
  const { role } = useAuth();
  const [filters, setFilters] = useState<AIProspectFilters>({});
  const [selectedProspects, setSelectedProspects] = useState<string[]>([]);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedProspect, setSelectedProspect] = useState<AIProspect | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('prospects');
  const [convertDialogProspect, setConvertDialogProspect] = useState<AIProspect | null>(null);
  const [showCRMImportDialog, setShowCRMImportDialog] = useState(false);

  // Auto Discovery Engine (JSON/localStorage based)
  const {
    config: discoveryConfig,
    prospects: discoveredProspects,
    isRunning: discoveryRunning,
    forceRun: forceDiscovery,
  } = useAutoDiscoveryEngine();

  const { 
    prospects, 
    isLoading, 
    stats, 
    isEnriching,
    isConverting,
    enrichProspects,
    refetch,
    convertToLeadAsync,
  } = useAIProspects(filters);

  // Merge discovered (localStorage) prospects with DB prospects for display
  const mergedProspects = React.useMemo(() => {
    const dbProspects = prospects || [];
    const dbIds = new Set(dbProspects.map(p => p.company_name?.toLowerCase()));
    // Add localStorage prospects that aren't already in DB
    const uniqueDiscovered = discoveredProspects
      .filter(dp => !dbIds.has(dp.company_name.toLowerCase()))
      .map(dp => ({
        ...dp,
        id: dp.id,
        tenant_id: null,
        assigned_to: null,
        assigned_at: null,
        primary_contact_linkedin: null,
        company_linkedin_url: null,
        domain: dp.website,
        enrichment_status: null,
        last_enriched_at: null,
        created_at: dp.discovered_at,
        updated_at: dp.updated_at,
        created_by: null,
        tags: null,
        notes: dp.ai_research_summary,
        data_sources: dp.discovery_signals,
      } as unknown as AIProspect));
    return [...dbProspects, ...uniqueDiscovered];
  }, [prospects, discoveredProspects]);


  const liveSelectedProspect = React.useMemo(() => {
    if (!selectedProspect) return null;
    return mergedProspects.find((p) => p.id === selectedProspect.id) || selectedProspect;
  }, [mergedProspects, selectedProspect]);

  // Show loading while checking access
  if (accessLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  // Block access if user doesn't have AI Prospecting permission
  if (role !== 'admin' && !hasAIProspectingAccess()) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <Card className="max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                <ShieldAlert className="w-6 h-6 text-destructive" />
              </div>
              <CardTitle>Access Restricted</CardTitle>
              <CardDescription>
                You don't have permission to access AI Prospects. Contact your administrator to request access.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button variant="outline" onClick={() => window.history.back()}>
                Go Back
              </Button>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    );
  }

  const handleConvertToLead = (prospectId: string) => {
    const prospect = mergedProspects?.find(p => p.id === prospectId);
    if (prospect) {
      setConvertDialogProspect(prospect);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProspects(mergedProspects?.map(p => p.id) || []);
    } else {
      setSelectedProspects([]);
    }
  };

  const handleSelectProspect = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedProspects([...selectedProspects, id]);
    } else {
      setSelectedProspects(selectedProspects.filter(p => p !== id));
    }
  };

  const handleBulkEnrich = async () => {
    if (selectedProspects.length === 0) return;
    await enrichProspects(selectedProspects);
    setSelectedProspects([]);
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-green-600 bg-green-100';
    if (score >= 40) return 'text-amber-600 bg-amber-100';
    return 'text-slate-600 bg-slate-100';
  };

  const getIntentBadge = (level: string) => {
    const variants: Record<string, string> = {
      high: 'bg-red-100 text-red-700 border-red-200',
      medium: 'bg-amber-100 text-amber-700 border-amber-200',
      low: 'bg-slate-100 text-slate-600 border-slate-200',
    };
    return variants[level] || variants.low;
  };

  const getClassificationBadge = (classification: string) => {
    const variants: Record<string, string> = {
      hot: 'bg-gradient-to-r from-orange-500 to-red-500 text-white',
      warm: 'bg-gradient-to-r from-amber-400 to-orange-400 text-white',
      cold: 'bg-slate-200 text-slate-700',
    };
    return variants[classification] || variants.cold;
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Brain className="w-7 h-7 text-primary" />
              AI Prospect Intelligence
            </h1>
            <p className="text-muted-foreground">
              Discover, enrich, and score B2B prospects with AI-powered insights
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" onClick={() => setShowImportDialog(true)}>
              <Upload className="w-4 h-4 mr-2" />
              Import CSV
            </Button>
            <Button variant="outline" onClick={() => setShowCRMImportDialog(true)}>
              <ArrowUpRight className="w-4 h-4 mr-2" />
              Import from CRM
            </Button>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Prospect
            </Button>
          </div>
        </div>

        {/* Auto Discovery Status */}
        <AutoDiscoveryStatusBadge
          config={discoveryConfig}
          isRunning={discoveryRunning}
          onForceRun={forceDiscovery}
          prospectCount={discoveredProspects.length}
        />

        {/* Main Tabbed Interface */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 lg:w-auto lg:inline-grid">
            <TabsTrigger value="prospects" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Prospects</span>
            </TabsTrigger>
            <TabsTrigger value="import" className="flex items-center gap-2">
              <Linkedin className="w-4 h-4" />
              <span className="hidden sm:inline">LinkedIn Import</span>
            </TabsTrigger>
            <TabsTrigger value="search" className="flex items-center gap-2">
              <SearchIcon className="w-4 h-4" />
              <span className="hidden sm:inline">AI Search</span>
            </TabsTrigger>
            <TabsTrigger value="lookalikes" className="flex items-center gap-2">
              <GitCompare className="w-4 h-4" />
              <span className="hidden sm:inline">Lookalikes</span>
            </TabsTrigger>
            <TabsTrigger value="signals" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Intent Signals</span>
            </TabsTrigger>
            <TabsTrigger value="workflows" className="flex items-center gap-2">
              <Workflow className="w-4 h-4" />
              <span className="hidden sm:inline">Workflows</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab: LinkedIn Import / Sales Navigator */}
          <TabsContent value="import" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <SalesNavigatorImport 
                onProspectCreated={(id) => {
                  refetch();
                  const prospect = mergedProspects?.find(p => p.id === id);
                  if (prospect) setSelectedProspect(prospect);
                }}
              />
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Brain className="w-5 h-5 text-primary" />
                    How It Works
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">1</div>
                      <div>
                        <p className="font-medium text-sm">Find in Sales Navigator</p>
                        <p className="text-xs text-muted-foreground">Search for companies or leads in LinkedIn Sales Navigator</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">2</div>
                      <div>
                        <p className="font-medium text-sm">Copy the URL</p>
                        <p className="text-xs text-muted-foreground">Copy the company page or profile URL from your browser</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">3</div>
                      <div>
                        <p className="font-medium text-sm">Paste & Import</p>
                        <p className="text-xs text-muted-foreground">Paste the URL and let Cybaem Nova AI do the rest</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">4</div>
                      <div>
                        <p className="font-medium text-sm">Get AI Insights</p>
                        <p className="text-xs text-muted-foreground">Receive intent scoring, service recommendations, and outreach templates</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tab: Prospects Directory */}
          <TabsContent value="prospects" className="space-y-6">
            {/* AI Search Bar */}
            <AISearchBar 
              onResultSelect={(id) => {
                const prospect = mergedProspects?.find(p => p.id === id);
                if (prospect) setSelectedProspect(prospect);
              }}
            />

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
              <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    <span className="text-2xl font-bold">{stats?.total || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Total Prospects</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-red-500/10 to-orange-500/10 border-red-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-red-500" />
                    <span className="text-2xl font-bold text-red-600">{stats?.hot || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Hot Leads</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-amber-500/10 to-yellow-500/10 border-amber-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-amber-500" />
                    <span className="text-2xl font-bold text-amber-600">{stats?.warm || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Warm Leads</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-slate-400" />
                    <span className="text-2xl font-bold">{stats?.cold || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Cold Leads</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border-purple-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-500" />
                    <span className="text-2xl font-bold text-purple-600">{stats?.highIntent || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">High Intent</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-green-500" />
                    <span className="text-2xl font-bold text-green-600">{stats?.enriched || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">AI Enriched</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <ArrowUpRight className="w-5 h-5 text-blue-500" />
                    <span className="text-2xl font-bold text-blue-600">{stats?.converted || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Converted</p>
                </CardContent>
              </Card>
            </div>

            {/* Search and Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by company, contact, or email..."
                      className="pl-10"
                      value={filters.search || ''}
                      onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Select
                      value={filters.leadClassification || 'all'}
                      onValueChange={(value) => setFilters({ 
                        ...filters, 
                        leadClassification: value === 'all' ? undefined : value as 'hot' | 'warm' | 'cold' 
                      })}
                    >
                      <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Classification" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Scores</SelectItem>
                        <SelectItem value="hot">🔥 Hot</SelectItem>
                        <SelectItem value="warm">🌡️ Warm</SelectItem>
                        <SelectItem value="cold">❄️ Cold</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filters.intentLevel || 'all'}
                      onValueChange={(value) => setFilters({ 
                        ...filters, 
                        intentLevel: value === 'all' ? undefined : value as 'low' | 'medium' | 'high' 
                      })}
                    >
                      <SelectTrigger className="w-[130px]">
                        <SelectValue placeholder="Intent" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Intent</SelectItem>
                        <SelectItem value="high">High Intent</SelectItem>
                        <SelectItem value="medium">Medium Intent</SelectItem>
                        <SelectItem value="low">Low Intent</SelectItem>
                      </SelectContent>
                    </Select>
                    <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
                      <CollapsibleTrigger asChild>
                        <Button variant="outline" size="icon">
                          <Filter className="w-4 h-4" />
                        </Button>
                      </CollapsibleTrigger>
                    </Collapsible>
                  </div>
                </div>

                <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
                  <CollapsibleContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t">
                      <div>
                        <label className="text-sm font-medium mb-1 block">Industry</label>
                        <Input
                          placeholder="e.g. Technology"
                          value={filters.industry || ''}
                          onChange={(e) => setFilters({ ...filters, industry: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">Country</label>
                        <Input
                          placeholder="e.g. India"
                          value={filters.country || ''}
                          onChange={(e) => setFilters({ ...filters, country: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">City</label>
                        <Input
                          placeholder="e.g. Mumbai"
                          value={filters.city || ''}
                          onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">Status</label>
                        <Select
                          value={filters.status || 'all'}
                          onValueChange={(value) => setFilters({ ...filters, status: value === 'all' ? undefined : value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="new">New</SelectItem>
                            <SelectItem value="enriched">Enriched</SelectItem>
                            <SelectItem value="contacted">Contacted</SelectItem>
                            <SelectItem value="qualified">Qualified</SelectItem>
                            <SelectItem value="converted">Converted</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </CardContent>
            </Card>

            {/* Bulk Actions */}
            {selectedProspects.length > 0 && (
              <Card className="border-primary bg-primary/5">
                <CardContent className="p-4 flex items-center justify-between">
                  <span className="font-medium">
                    {selectedProspects.length} prospect{selectedProspects.length > 1 ? 's' : ''} selected
                  </span>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => setSelectedProspects([])}
                    >
                      Clear Selection
                    </Button>
                    <Button 
                      onClick={handleBulkEnrich}
                      disabled={isEnriching}
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      {isEnriching ? 'Enriching...' : 'AI Enrich Selected'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Daily HOT Leads Queue */}
            <DailyHotLeadsQueue 
              onSelectProspect={(lead) => setSelectedProspect(lead)}
            />

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Prospects Table */}
              <Card className="lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Prospects</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <ScrollArea className="h-[600px]">
                    {isLoading ? (
                      <div className="p-4 space-y-4">
                        {[...Array(5)].map((_, i) => (
                          <Skeleton key={i} className="h-16 w-full" />
                        ))}
                      </div>
                    ) : prospects?.length === 0 ? (
                      <div className="p-8 text-center text-muted-foreground">
                        <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p className="text-lg font-medium">No prospects yet</p>
                        <p className="text-sm mb-4">Import prospects or add them manually to get started</p>
                        <div className="flex justify-center gap-2">
                          <Button variant="outline" onClick={() => setShowImportDialog(true)}>
                            <Upload className="w-4 h-4 mr-2" />
                            Import CSV
                          </Button>
                          <Button onClick={() => setShowAddDialog(true)}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add Manually
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-10">
                              <Checkbox
                                checked={selectedProspects.length === prospects?.length}
                                onCheckedChange={handleSelectAll}
                              />
                            </TableHead>
                            <TableHead>Company</TableHead>
                            <TableHead>Contact</TableHead>
                            <TableHead className="text-center">Score</TableHead>
                            <TableHead className="text-center">Intent</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {mergedProspects?.map((prospect) => (
                            <TableRow 
                              key={prospect.id}
                              className="cursor-pointer hover:bg-muted/50"
                              onClick={() => setSelectedProspect(prospect)}
                            >
                              <TableCell onClick={(e) => e.stopPropagation()}>
                                <Checkbox
                                  checked={selectedProspects.includes(prospect.id)}
                                  onCheckedChange={(checked) => handleSelectProspect(prospect.id, checked as boolean)}
                                />
                              </TableCell>
                              <TableCell>
                                <div className="flex items-start gap-2">
                                  <Building2 className="w-4 h-4 mt-1 text-muted-foreground shrink-0" />
                                  <div>
                                    <p className="font-medium">{prospect.company_name}</p>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                      {prospect.industry && <span>{prospect.industry}</span>}
                                      {prospect.city && (
                                        <>
                                          <span>•</span>
                                          <span className="flex items-center gap-1">
                                            <MapPin className="w-3 h-3" />
                                            {prospect.city}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                {prospect.primary_contact_name ? (
                                  <div className="text-sm">
                                    <p className="font-medium">{prospect.primary_contact_name}</p>
                                    <p className="text-xs text-muted-foreground">{prospect.primary_contact_title}</p>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-sm">No contact</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center">
                                <div className="flex flex-col items-center gap-1">
                                  <Badge className={getClassificationBadge(prospect.lead_classification || 'cold')}>
                                    {prospect.lead_score ?? 0}
                                  </Badge>
                                  <Progress value={prospect.lead_score ?? 0} className="h-1 w-12" />
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className={getIntentBadge(prospect.intent_level || 'low')}>
                                  {prospect.intent_level || 'low'}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary" className="capitalize">
                                  {prospect.status}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Detail Panel */}
              <div className="lg:col-span-1">
                {liveSelectedProspect ? (
                  <AIProspectDetailPanel 
                    prospect={liveSelectedProspect} 
                    onClose={() => setSelectedProspect(null)}
                    onEnrich={() => enrichProspects([liveSelectedProspect.id])}
                    onConvertToLead={handleConvertToLead}
                    isEnriching={isEnriching}
                    isConverting={isConverting}
                  />
                ) : (
                  <Card className="h-[600px] flex items-center justify-center">
                    <div className="text-center text-muted-foreground p-8">
                      <Brain className="w-16 h-16 mx-auto mb-4 opacity-30" />
                      <p className="text-lg font-medium">Select a prospect</p>
                      <p className="text-sm">Click on a prospect to view AI insights and details</p>
                    </div>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Tab: AI Search */}
          <TabsContent value="search" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SearchIcon className="w-5 h-5 text-primary" />
                  AI-Powered Natural Language Search
                </CardTitle>
                <CardDescription>
                  Search prospects using natural language like "Companies hiring DevOps engineers in Pune" or "Funded startups needing cloud support"
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AISearchBar 
                  onResultSelect={(id) => {
                    const prospect = mergedProspects?.find(p => p.id === id);
                    if (prospect) {
                      setSelectedProspect(prospect);
                      setActiveTab('prospects');
                    }
                  }}
                />
              </CardContent>
            </Card>

            {/* Empty state with guidance */}
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <FlaskConical className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="text-lg font-medium mb-2">Try AI Search Examples</h3>
                <div className="space-y-2 text-sm text-muted-foreground max-w-md mx-auto">
                  <p>"Show me hot leads in the technology sector"</p>
                  <p>"Companies with 50-200 employees hiring IT managers"</p>
                  <p>"Funded startups in Mumbai that may need cybersecurity"</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Lookalikes */}
          <TabsContent value="lookalikes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GitCompare className="w-5 h-5 text-primary" />
                  Company Lookalike Discovery
                </CardTitle>
                <CardDescription>
                  Find companies similar to your best clients or hottest prospects. Select a reference company to discover lookalikes.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {selectedProspect ? (
                  <LookalikesCard 
                    sourceProspectId={selectedProspect.id}
                    onViewProspect={(id) => {
                      const prospect = mergedProspects?.find(p => p.id === id);
                      if (prospect) setSelectedProspect(prospect);
                    }}
                  />
                ) : (
                  <div className="text-center py-12">
                    <GitCompare className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="text-lg font-medium mb-2">Select a Reference Company</h3>
                    <p className="text-muted-foreground mb-4">
                      Go to the Prospects tab and select a HOT lead or high-performing company to discover lookalikes
                    </p>
                    <Button onClick={() => setActiveTab('prospects')}>
                      Browse Prospects
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Instructions */}
            <Card className="bg-muted/30">
              <CardContent className="py-6">
                <h4 className="font-medium mb-2">How Lookalikes Work</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• AI analyzes industry, company size, tech stack, and growth patterns</li>
                  <li>• Matches are ranked by similarity score (higher = better fit)</li>
                  <li>• Lookalikes are refreshed periodically with new data</li>
                  <li>• Select a client or HOT prospect as reference for best results</li>
                </ul>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Intent Signals */}
          <TabsContent value="signals" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-primary" />
                  Buying Intent Signals
                </CardTitle>
                <CardDescription>
                  View IT hiring signals, technology adoption indicators, funding news, and other buying intent signals for your prospects
                </CardDescription>
              </CardHeader>
              <CardContent>
                {liveSelectedProspect ? (
                  <div className="grid md:grid-cols-2 gap-6">
                    <ITSignalsCard prospectId={liveSelectedProspect.id} />
                    <ResearchAgentCard 
                      prospectId={liveSelectedProspect.id}
                      companyName={liveSelectedProspect.company_name}
                    />
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Bell className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="text-lg font-medium mb-2">Select a Prospect to View Signals</h3>
                    <p className="text-muted-foreground mb-4">
                      Choose a prospect from the directory to view their buying intent signals and AI research
                    </p>
                    <Button onClick={() => setActiveTab('prospects')}>
                      Browse Prospects
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Signal Types Legend */}
            <Card className="bg-muted/30">
              <CardContent className="py-6">
                <h4 className="font-medium mb-3">Signal Types Tracked</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    <span>Job Postings</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span>Funding Events</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                    <span>Tech Adoption</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span>Security Concerns</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                    <span>Expansion</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-cyan-500"></div>
                    <span>Cloud Migration</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                    <span>Hiring Burst</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
                    <span>Website Visits</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Workflows */}
          <TabsContent value="workflows" className="space-y-6">
            <WorkflowBuilder />
          </TabsContent>
        </Tabs>

        {/* Dialogs */}
        <ImportAIProspectsDialog 
          open={showImportDialog} 
          onOpenChange={setShowImportDialog} 
        />
        <ImportFromCRMToProspectsDialog
          open={showCRMImportDialog}
          onOpenChange={setShowCRMImportDialog}
          onImported={() => refetch()}
        />
        <AddAIProspectDialog 
          open={showAddDialog} 
          onOpenChange={setShowAddDialog} 
        />
        <ConvertToLeadDialog
          prospect={convertDialogProspect}
          open={!!convertDialogProspect}
          onOpenChange={(open) => !open && setConvertDialogProspect(null)}
          onSuccess={() => {
            setConvertDialogProspect(null);
            setSelectedProspect(null);
          }}
        />
      </div>
    </MainLayout>
  );
};

export default AIProspects;
