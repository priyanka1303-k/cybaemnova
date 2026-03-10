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
  Filter,
  X,
} from 'lucide-react';
import { StatusFilterBar } from '@/components/common/StatusFilterBar';
import { useCallLists, useProspects, PROSPECT_STATUS_LABELS, SERVICE_CATEGORY_OPTIONS, type ProspectSource } from '@/hooks/useProspects';
import { CreateCallListDialog } from '@/components/prospects/CreateCallListDialog';
import { AddProspectDialog } from '@/components/prospects/AddProspectDialog';
import { ImportProspectsDialog } from '@/components/prospects/ImportProspectsDialog';
import { ProspectTable } from '@/components/prospects/ProspectTable';
import { CallListCard } from '@/components/prospects/CallListCard';
import { useAuth } from '@/contexts/AuthContext';
import { useUsers } from '@/hooks/useUsers';

const ProspectList: React.FC = () => {
  const { role } = useAuth();
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [enrichmentFilter, setEnrichmentFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState<string>('all');
  const [showCreateList, setShowCreateList] = useState(false);
  const [showAddProspect, setShowAddProspect] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const { callLists, isLoading: listsLoading } = useCallLists();
  const { prospects, isLoading: prospectsLoading } = useProspects(selectedListId || undefined);
  const { users = [] } = useUsers();

  const isAdmin = role === 'admin' || role === 'branch_manager' || role === 'sales_manager' || role === 'tenant_admin' || role === 'sales_executive';
  const isLeadGenerator = role === 'lead_partner';

  // Calculate stats
  const stats = {
    totalLists: callLists.length,
    totalProspects: prospects.length,
    aiProspects: prospects.filter(p => p.source === 'ai_auto_discovery').length,
    totalConverted: prospects.filter(p => p.status === 'converted_to_lead').length,
  };

  // Unique assignees for filter
  const assigneeOptions = [...new Map(
    prospects
      .filter(p => p.assigned_sales_executive_id && p.assigned_user?.full_name)
      .map(p => [p.assigned_sales_executive_id!, p.assigned_user!.full_name])
  ).entries()];

  const hasActiveFilters = statusFilter !== 'all' || sourceFilter !== 'all' || 
    priorityFilter !== 'all' || enrichmentFilter !== 'all' || assigneeFilter !== 'all' || 
    serviceCategoryFilter !== 'all' || searchQuery !== '';

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSourceFilter('all');
    setPriorityFilter('all');
    setEnrichmentFilter('all');
    setAssigneeFilter('all');
    setServiceCategoryFilter('all');
  };

  // Filter prospects
  const filteredProspects = prospects.filter(prospect => {
    const matchesSearch = 
      prospect.business_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prospect.mobile.includes(searchQuery) ||
      prospect.contact_person?.toLowerCase().includes(searchQuery.toLowerCase());
    
    let matchesStatus = true;
    if (statusFilter === 'follow_up') {
      matchesStatus = prospect.status === 'follow_up_required' || prospect.status === 'callback_scheduled';
    } else if (statusFilter === 'not_interested') {
      matchesStatus = prospect.status === 'not_interested' || prospect.status === 'do_not_call';
    } else if (statusFilter === 'call_attempted') {
      matchesStatus = prospect.status === 'call_attempted' || prospect.status === 'not_reachable' || prospect.status === 'connected' || prospect.status === 'contacted';
    } else if (statusFilter !== 'all') {
      matchesStatus = prospect.status === statusFilter;
    }
    const matchesSource = sourceFilter === 'all' || prospect.source === sourceFilter;
    
    // Priority filter based on AI score
    let matchesPriority = true;
    if (priorityFilter !== 'all') {
      const score = prospect.ai_score || 0;
      if (priorityFilter === 'high') matchesPriority = score >= 80;
      else if (priorityFilter === 'medium') matchesPriority = score >= 50 && score < 80;
      else if (priorityFilter === 'low') matchesPriority = score < 50;
    }

    // Enrichment filter
    let matchesEnrichment = true;
    if (enrichmentFilter !== 'all') {
      if (enrichmentFilter === 'enriched') matchesEnrichment = prospect.ai_score !== null && prospect.ai_score > 0;
      else if (enrichmentFilter === 'partial') matchesEnrichment = !!prospect.intent_signal && (prospect.ai_score === null || prospect.ai_score === 0);
      else if (enrichmentFilter === 'pending') matchesEnrichment = !prospect.intent_signal && (prospect.ai_score === null || prospect.ai_score === 0);
    }

    // Assignee filter
    const matchesAssignee = assigneeFilter === 'all' || 
      (assigneeFilter === 'unassigned' ? !prospect.assigned_sales_executive_id : prospect.assigned_sales_executive_id === assigneeFilter);

    // Service category filter
    const matchesServiceCategory = serviceCategoryFilter === 'all' || 
      (prospect as any).service_category === serviceCategoryFilter;
    
    return matchesSearch && matchesStatus && matchesSource && matchesPriority && matchesEnrichment && matchesAssignee && matchesServiceCategory;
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
            {(isAdmin || isLeadGenerator) && (
              <>
                {isAdmin && (
                  <Button variant="outline" onClick={() => setShowImport(true)}>
                    <Upload className="w-4 h-4 mr-2" />
                    Import Excel
                  </Button>
                )}
                {isAdmin && (
                  <Button onClick={() => setShowCreateList(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create List
                  </Button>
                )}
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

        {/* Main Content */}
        <Tabs defaultValue="prospects" className="space-y-4">
          <TabsList>
            <TabsTrigger value="prospects">All Prospects</TabsTrigger>
            <TabsTrigger value="lists">Call Lists</TabsTrigger>
          </TabsList>

          <TabsContent value="prospects" className="space-y-4">
            {/* Status Filter Bar */}
            <StatusFilterBar
              options={[
                { value: 'all', label: 'All', count: prospects.length },
                { value: 'not_called', label: 'New Prospect', count: prospects.filter(p => p.status === 'not_called').length },
                { value: 'call_attempted', label: 'Contact Attempted', count: prospects.filter(p => p.status === 'call_attempted' || p.status === 'connected' || p.status === 'contacted').length },
                { value: 'mail_sent', label: 'Mail Sent', count: prospects.filter(p => p.status === 'mail_sent').length },
                { value: 'follow_up', label: 'Follow-up Scheduled', count: prospects.filter(p => p.status === 'follow_up_required' || p.status === 'callback_scheduled').length },
                { value: 'meeting_scheduled', label: 'Meeting Scheduled', count: prospects.filter(p => p.status === 'meeting_scheduled').length },
                { value: 'requirement_received', label: 'Requirement Received', count: prospects.filter(p => p.status === 'requirement_received').length },
                { value: 'interested', label: 'Interested', count: prospects.filter(p => p.status === 'interested').length },
                { value: 'not_interested', label: 'Not Interested', count: prospects.filter(p => p.status === 'not_interested' || p.status === 'do_not_call').length },
                { value: 'nurturing', label: 'Nurturing', count: prospects.filter(p => p.status === 'nurturing').length },
                { value: 'proposal_sent', label: 'Proposal Sent', count: prospects.filter(p => p.status === 'proposal_sent').length },
                { value: 'converted_to_lead', label: 'Converted to Lead', count: prospects.filter(p => p.status === 'converted_to_lead').length },
              ]}
              value={statusFilter}
              onChange={setStatusFilter}
            />

            {/* Filters */}
            <Card>
              <CardContent className="p-4 space-y-3">
                {/* Row 1: Search + Primary filters */}
                <div className="flex flex-col sm:flex-row gap-3">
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
                    <SelectTrigger className="w-[160px]">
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
                </div>

                {/* Row 2: Advanced filters */}
                <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
                  <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue placeholder="All Priorities" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priorities</SelectItem>
                      <SelectItem value="high">High (HOT)</SelectItem>
                      <SelectItem value="medium">Medium (WARM)</SelectItem>
                      <SelectItem value="low">Low (COLD)</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={serviceCategoryFilter} onValueChange={setServiceCategoryFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Service Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {SERVICE_CATEGORY_OPTIONS.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={enrichmentFilter} onValueChange={setEnrichmentFilter}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue placeholder="Enrichment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Enrichment</SelectItem>
                      <SelectItem value="enriched">Enriched</SelectItem>
                      <SelectItem value="partial">Partial</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All Assignees" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Assignees</SelectItem>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {assigneeOptions.map(([id, name]) => (
                        <SelectItem key={id} value={id}>{name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedListId || 'all'} onValueChange={(v) => setSelectedListId(v === 'all' ? null : v)}>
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
                  {selectedListId && isAdmin && (
                    <Button onClick={() => setShowAddProspect(true)}>
                      <UserPlus className="w-4 h-4 mr-2" />
                      Add Prospect
                    </Button>
                  )}
                  {hasActiveFilters && (
                    <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-muted-foreground">
                      <X className="w-4 h-4 mr-1" />
                      Clear Filters
                    </Button>
                  )}
                </div>

                {/* Active filter badges */}
                {hasActiveFilters && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      Showing {filteredProspects.length} of {prospects.length} prospects
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Prospects Table */}
            <ProspectTable 
              prospects={filteredProspects} 
              isLoading={prospectsLoading}
              isAdmin={isAdmin}
              isLeadGenerator={isLeadGenerator}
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
