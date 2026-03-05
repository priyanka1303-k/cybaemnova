import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Bot, Search, Filter, TrendingUp, Users, Flame, Snowflake,
  Zap, Target, RefreshCw, BarChart3, Globe, X, ClipboardList,
  Plus, Upload, UserPlus, List, CheckCircle, PhoneCall, Brain, ArrowDownToLine,
} from 'lucide-react';
import { useIntelligenceProspects, type IntelligenceFilters } from '@/hooks/useIntelligenceProspects';
import ProspectIntelligenceTable from '@/components/intelligence/ProspectIntelligenceTable';
import AutoDiscoveryPanel from '@/components/intelligence/AutoDiscoveryPanel';
import { useIntelligenceDiscoveryEngine } from '@/hooks/useIntelligenceDiscoveryEngine';
// Classic prospect list imports
import { useCallLists, useProspects, PROSPECT_STATUS_LABELS, type ProspectSource } from '@/hooks/useProspects';
import { CreateCallListDialog } from '@/components/prospects/CreateCallListDialog';
import { AddProspectDialog } from '@/components/prospects/AddProspectDialog';
import { ImportProspectsDialog } from '@/components/prospects/ImportProspectsDialog';
import { ProspectTable } from '@/components/prospects/ProspectTable';
import { CallListCard } from '@/components/prospects/CallListCard';
import { useAuth } from '@/contexts/AuthContext';
import ImportFromCRMDialog from '@/components/intelligence/ImportFromCRMDialog';
import { useQueryClient } from '@tanstack/react-query';

const ProspectIntelligence: React.FC = () => {
  const { role } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAdmin = role === 'admin' || role === 'branch_manager' || role === 'sales_manager' || role === 'tenant_admin' || role === 'sales_executive';
  const isLeadGenerator = role === 'lead_partner';

  // ── Intelligence Engine state ──────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState(isLeadGenerator ? 'calling' : 'intelligence');
  const [filters, setFilters] = useState<IntelligenceFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const { stats, isLoading: intelligenceLoading } = useIntelligenceProspects(filters);
  const { isRunning, runDiscovery } = useIntelligenceDiscoveryEngine();

  const updateFilter = (key: keyof IntelligenceFilters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value === 'all' ? undefined : value }));
  };
  const clearFilters = () => setFilters({});
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  // ── Classic Prospect List state ────────────────────────────────────────────
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [showCreateList, setShowCreateList] = useState(false);
  const [showAddProspect, setShowAddProspect] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showImportCRM, setShowImportCRM] = useState(false);
  const [callListsTab, setCallListsTab] = useState<'prospects' | 'lists'>('prospects');

  const { callLists, isLoading: listsLoading } = useCallLists();
  const { prospects: classicProspects, isLoading: prospectsLoading } = useProspects(selectedListId || undefined);

  const classicStats = {
    totalLists: callLists.length,
    totalProspects: classicProspects.length,
    totalConverted: classicProspects.filter(p => p.status === 'converted_to_lead').length,
  };

  const filteredProspects = classicProspects.filter(p => {
    const matchesSearch =
      p.business_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.mobile.includes(searchQuery) ||
      p.contact_person?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchesSource = sourceFilter === 'all' || p.source === sourceFilter;
    return matchesSearch && matchesStatus && matchesSource;
  });

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Brain className="w-6 h-6 text-primary" />
              Prospects Hub
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Call Lists · Intelligence Engine · AI Auto Discovery
            </p>
          </div>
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
                  Import from Lead / Client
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
            {activeTab === 'calling' && (isAdmin || isLeadGenerator) && (
              <>
                {isAdmin && (
                  <Button variant="outline" size="sm" onClick={() => setShowImport(true)}>
                    <Upload className="w-4 h-4 mr-2" />
                    Import Excel
                  </Button>
                )}
                {isAdmin && (
                  <Button size="sm" onClick={() => setShowCreateList(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create List
                  </Button>
                )}
              </>
            )}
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

        {/* Stats Row — Calling */}
        {activeTab === 'calling' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Total Lists', value: classicStats.totalLists, icon: List, color: 'text-primary', bg: 'bg-primary/10' },
              { label: 'Total Prospects', value: classicStats.totalProspects, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
              { label: 'Converted', value: classicStats.totalConverted, icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-500/10' },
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
            <TabsTrigger value="calling">
              <PhoneCall className="w-4 h-4 mr-2" />
              Prospect Lists
              {classicStats.totalProspects > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">{classicStats.totalProspects}</Badge>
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
          </TabsList>

          {/* ── Prospect Lists (Classic) ──────────────────────────────────── */}
          <TabsContent value="calling" className="space-y-4">
            <Tabs value={callListsTab} onValueChange={v => setCallListsTab(v as any)}>
              <TabsList>
                <TabsTrigger value="prospects">All Prospects</TabsTrigger>
                <TabsTrigger value="lists">Call Lists</TabsTrigger>
              </TabsList>

              <TabsContent value="prospects" className="space-y-4 mt-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
                      <div className="flex-1 relative min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          placeholder="Search by name, mobile, or contact..."
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <Select value={sourceFilter} onValueChange={setSourceFilter}>
                        <SelectTrigger className="w-[180px]">
                          <SelectValue placeholder="All Sources" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Sources</SelectItem>
                          <SelectItem value="manual">Manual Entry</SelectItem>
                          <SelectItem value="ai_auto_discovery">AI Discovery</SelectItem>
                          <SelectItem value="excel_upload">Excel Upload</SelectItem>
                          <SelectItem value="csv_upload">CSV Upload</SelectItem>
                          <SelectItem value="chrome_extension">Chrome Extension</SelectItem>
                          <SelectItem value="campaign">Campaign</SelectItem>
                          <SelectItem value="api">API</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[160px]">
                          <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          {Object.entries(PROSPECT_STATUS_LABELS).map(([v, l]) => (
                            <SelectItem key={v} value={v}>{l}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={selectedListId || 'all'}
                        onValueChange={v => setSelectedListId(v === 'all' ? null : v)}
                      >
                        <SelectTrigger className="w-[180px]">
                          <SelectValue placeholder="All Lists" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Lists</SelectItem>
                          {callLists.map(list => (
                            <SelectItem key={list.id} value={list.id}>{list.list_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {(selectedListId || isLeadGenerator) && (
                        <Button onClick={() => setShowAddProspect(true)}>
                          <UserPlus className="w-4 h-4 mr-2" />
                          Add Prospect
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
                <ProspectTable
                  prospects={filteredProspects}
                  isLoading={prospectsLoading}
                  isAdmin={isAdmin}
                  isLeadGenerator={isLeadGenerator}
                />
              </TabsContent>

              <TabsContent value="lists" className="mt-4">
                {listsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  </div>
                ) : callLists.length === 0 ? (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                      <List className="w-12 h-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Call Lists Yet</h3>
                      <p className="text-muted-foreground mb-4">Create your first call list to start managing prospects</p>
                      {isAdmin && (
                        <Button onClick={() => setShowCreateList(true)}>
                          <Plus className="w-4 h-4 mr-2" />
                          Create Call List
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {callLists.map(list => (
                      <CallListCard
                        key={list.id}
                        list={list}
                        onSelect={() => setSelectedListId(list.id)}
                        onAddProspect={() => {
                          setSelectedListId(list.id);
                          setShowAddProspect(true);
                        }}
                        isAdmin={isAdmin}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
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
                    <SelectTrigger className="w-[130px]">
                      <SelectValue placeholder="Intent Level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Levels</SelectItem>
                      <SelectItem value="HOT">🔴 HOT</SelectItem>
                      <SelectItem value="WARM">🟠 WARM</SelectItem>
                      <SelectItem value="COLD">🔵 COLD</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={filters.source || 'all'}
                    onValueChange={v => updateFilter('source', v)}
                  >
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder="Source" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Sources</SelectItem>
                      <SelectItem value="ai_discovery">AI Discovery</SelectItem>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="import">Import</SelectItem>
                      <SelectItem value="partner">Partner</SelectItem>
                      <SelectItem value="api">API</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFilters(p => !p)}
                    className="gap-2"
                  >
                    <Filter className="w-4 h-4" />
                    More Filters
                    {activeFilterCount > 2 && (
                      <Badge variant="secondary" className="text-xs">{activeFilterCount - 2}</Badge>
                    )}
                  </Button>
                  {activeFilterCount > 0 && (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      <X className="w-4 h-4 mr-1" /> Clear
                    </Button>
                  )}
                </div>

                {showFilters && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t">
                    <Input
                      placeholder="Country"
                      value={filters.country || ''}
                      onChange={e => updateFilter('country', e.target.value)}
                    />
                    <Input
                      placeholder="State"
                      value={filters.state || ''}
                      onChange={e => updateFilter('state', e.target.value)}
                    />
                    <Input
                      placeholder="City"
                      value={filters.city || ''}
                      onChange={e => updateFilter('city', e.target.value)}
                    />
                    <Input
                      placeholder="Industry"
                      value={filters.industry || ''}
                      onChange={e => updateFilter('industry', e.target.value)}
                    />
                    <Input
                      placeholder="Tech Stack (e.g. AWS)"
                      value={filters.tech_stack || ''}
                      onChange={e => updateFilter('tech_stack', e.target.value)}
                    />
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
                    <Input
                      type="date"
                      value={filters.date_to || ''}
                      onChange={e => updateFilter('date_to', e.target.value)}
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
        </Tabs>
      </div>

      {/* Classic Prospect Dialogs */}
      <CreateCallListDialog open={showCreateList} onOpenChange={setShowCreateList} />
      <AddProspectDialog
        open={showAddProspect}
        onOpenChange={setShowAddProspect}
        callListId={selectedListId}
        callLists={callLists}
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
    </MainLayout>
  );
};

export default ProspectIntelligence;
