import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Plus, 
  Upload, 
  UserPlus, 
  Search,
  List,
  Users,
  PhoneCall,
  CheckCircle,
  Bot,
  RefreshCw,
} from 'lucide-react';
import { useCallLists, useProspects, PROSPECT_STATUS_LABELS, type ProspectSource } from '@/hooks/useProspects';
import { CreateCallListDialog } from '@/components/prospects/CreateCallListDialog';
import { AddProspectDialog } from '@/components/prospects/AddProspectDialog';
import { ImportProspectsDialog } from '@/components/prospects/ImportProspectsDialog';
import { ProspectTable } from '@/components/prospects/ProspectTable';
import { CallListCard } from '@/components/prospects/CallListCard';
import { useAuth } from '@/contexts/AuthContext';
import { useAIDiscoverySync } from '@/hooks/useAIDiscoverySync';
import { getDiscoveryConfig } from '@/lib/discoveryStorage';

const ProspectList: React.FC = () => {
  const { role } = useAuth();
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [showCreateList, setShowCreateList] = useState(false);
  const [showAddProspect, setShowAddProspect] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const { callLists, isLoading: listsLoading } = useCallLists();
  const { prospects, isLoading: prospectsLoading } = useProspects(selectedListId || undefined);
  const { syncNow } = useAIDiscoverySync();

  const isAdmin = role === 'admin' || role === 'branch_manager';
  const discoveryConfig = getDiscoveryConfig();

  // Calculate stats
  const stats = {
    totalLists: callLists.length,
    totalProspects: prospects.length,
    aiProspects: prospects.filter(p => p.source === 'ai_auto_discovery').length,
    totalConverted: prospects.filter(p => p.status === 'converted_to_lead').length,
  };

  // Filter prospects
  const filteredProspects = prospects.filter(prospect => {
    const matchesSearch = 
      prospect.business_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prospect.mobile.includes(searchQuery) ||
      prospect.contact_person?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || prospect.status === statusFilter;
    const matchesSource = sourceFilter === 'all' || prospect.source === sourceFilter;
    
    return matchesSearch && matchesStatus && matchesSource;
  });

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Prospect List</h1>
            <p className="text-muted-foreground">Pre-calling management and list control</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => syncNow()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Sync AI
            </Button>
            {isAdmin && (
              <>
                <Button variant="outline" onClick={() => setShowImport(true)}>
                  <Upload className="w-4 h-4 mr-2" />
                  Import Excel
                </Button>
                <Button onClick={() => setShowCreateList(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create List
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <List className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Lists</p>
                  <p className="text-2xl font-bold">{stats.totalLists}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Users className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Prospects</p>
                  <p className="text-2xl font-bold">{stats.totalProspects}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-500/10">
                  <Bot className="w-5 h-5 text-purple-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">AI Discovered</p>
                  <p className="text-2xl font-bold">{stats.aiProspects}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Converted to Leads</p>
                  <p className="text-2xl font-bold">{stats.totalConverted}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AI Discovery Status Banner */}
        {discoveryConfig.enabled && (
          <Card className="border-purple-200 bg-purple-50/50 dark:border-purple-800 dark:bg-purple-950/20">
            <CardContent className="p-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bot className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <div className="text-sm">
                  <span className="font-medium text-purple-700 dark:text-purple-300">AI Auto Discovery: </span>
                  <Badge variant={discoveryConfig.status === 'running' ? 'default' : 'secondary'} className="ml-1">
                    {discoveryConfig.status === 'running' ? 'Running' : discoveryConfig.status === 'error' ? 'Error' : 'Active'}
                  </Badge>
                  {discoveryConfig.lastRunAt && (
                    <span className="text-muted-foreground ml-3">
                      Last run: {new Date(discoveryConfig.lastRunAt).toLocaleString()}
                    </span>
                  )}
                  <span className="text-muted-foreground ml-3">
                    Today: {discoveryConfig.totalDiscoveredToday}/{discoveryConfig.dailyCap}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Content */}
        <Tabs defaultValue="prospects" className="space-y-4">
          <TabsList>
            <TabsTrigger value="prospects">All Prospects</TabsTrigger>
            <TabsTrigger value="lists">Call Lists</TabsTrigger>
          </TabsList>

          <TabsContent value="prospects" className="space-y-4">
            {/* Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by name, mobile, or contact..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <Select value={sourceFilter} onValueChange={setSourceFilter}>
                    <SelectTrigger className="w-[200px]">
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
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      {Object.entries(PROSPECT_STATUS_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedListId || 'all'} onValueChange={(v) => setSelectedListId(v === 'all' ? null : v)}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="All Lists" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Lists</SelectItem>
                      {callLists.map(list => (
                        <SelectItem key={list.id} value={list.id}>{list.list_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedListId && (
                    <Button onClick={() => setShowAddProspect(true)}>
                      <UserPlus className="w-4 h-4 mr-2" />
                      Add Prospect
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Prospects Table */}
            <ProspectTable 
              prospects={filteredProspects} 
              isLoading={prospectsLoading}
              isAdmin={isAdmin}
            />
          </TabsContent>

          <TabsContent value="lists" className="space-y-4">
            {listsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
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
      </div>

      {/* Dialogs */}
      <CreateCallListDialog
        open={showCreateList}
        onOpenChange={setShowCreateList}
      />
      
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
    </MainLayout>
  );
};

export default ProspectList;
