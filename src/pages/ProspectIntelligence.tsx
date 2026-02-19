import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Bot, Search, Filter, TrendingUp, Users, Flame, Snowflake,
  Zap, Target, RefreshCw, BarChart3, Globe, X,
} from 'lucide-react';
import { useIntelligenceProspects, type IntelligenceFilters } from '@/hooks/useIntelligenceProspects';
import ProspectIntelligenceTable from '@/components/intelligence/ProspectIntelligenceTable';
import AutoDiscoveryPanel from '@/components/intelligence/AutoDiscoveryPanel';
import { useIntelligenceDiscoveryEngine } from '@/hooks/useIntelligenceDiscoveryEngine';

const ProspectIntelligence: React.FC = () => {
  const [activeTab, setActiveTab] = useState('prospects');
  const [filters, setFilters] = useState<IntelligenceFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const { stats, isLoading } = useIntelligenceProspects(filters);
  const { isRunning, runDiscovery } = useIntelligenceDiscoveryEngine();

  const updateFilter = (key: keyof IntelligenceFilters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value === 'all' ? undefined : value }));
  };

  const clearFilters = () => setFilters({});
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Bot className="w-6 h-6 text-primary" />
              Prospect Intelligence Engine
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Apollo-style signal-based B2B discovery · Intent scoring · Real-time enrichment
            </p>
          </div>
          <div className="flex gap-2">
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
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Card className="col-span-1">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary/10">
                  <Users className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total</p>
                  <p className="text-xl font-bold">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="col-span-1 border-red-200 dark:border-red-900">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-red-500/10">
                  <Flame className="w-4 h-4 text-red-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">HOT</p>
                  <p className="text-xl font-bold text-red-600 dark:text-red-400">{stats.hot}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="col-span-1 border-orange-200 dark:border-orange-900">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-orange-500/10">
                  <TrendingUp className="w-4 h-4 text-orange-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">WARM</p>
                  <p className="text-xl font-bold text-orange-600 dark:text-orange-400">{stats.warm}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="col-span-1 border-blue-200 dark:border-blue-900">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-500/10">
                  <Snowflake className="w-4 h-4 text-blue-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">COLD</p>
                  <p className="text-xl font-bold text-blue-600 dark:text-blue-400">{stats.cold}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="col-span-1">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-green-500/10">
                  <BarChart3 className="w-4 h-4 text-green-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Avg Score</p>
                  <p className="text-xl font-bold">{stats.avgScore}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="col-span-1">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-purple-500/10">
                  <Globe className="w-4 h-4 text-purple-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Converted</p>
                  <p className="text-xl font-bold">{stats.converted}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="prospects">
              <Users className="w-4 h-4 mr-2" />
              Prospect List
              {stats.total > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">{stats.total}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="discovery">
              <Bot className="w-4 h-4 mr-2" />
              Auto Discovery
            </TabsTrigger>
          </TabsList>

          <TabsContent value="prospects" className="space-y-4">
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
                      <X className="w-4 h-4 mr-1" />
                      Clear
                    </Button>
                  )}
                </div>

                {/* Extended Filters */}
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
                      placeholder="From Date"
                      value={filters.date_from || ''}
                      onChange={e => updateFilter('date_from', e.target.value)}
                    />
                    <Input
                      type="date"
                      placeholder="To Date"
                      value={filters.date_to || ''}
                      onChange={e => updateFilter('date_to', e.target.value)}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <ProspectIntelligenceTable filters={filters} />
          </TabsContent>

          <TabsContent value="discovery">
            <AutoDiscoveryPanel />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default ProspectIntelligence;
