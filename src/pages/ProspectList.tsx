import React, { useState, useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';
import { 
  Plus, 
  Upload, 
  Search,
  Users,
  CheckCircle,
  Bot,
  Filter,
  X,
} from 'lucide-react';
import { StatusFilterBar } from '@/components/common/StatusFilterBar';
import { useProspects, SERVICE_CATEGORY_OPTIONS, type ProspectDataScope } from '@/hooks/useProspects';
import { AddProspectDialog } from '@/components/prospects/AddProspectDialog';
import { ImportProspectsDialog } from '@/components/prospects/ImportProspectsDialog';
import { ProspectTable } from '@/components/prospects/ProspectTable';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const CLOSED_STATUSES = ['converted_to_lead', 'not_interested', 'do_not_call'];
const MANAGER_ROLES = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager', 'delivery_manager', 'operations_manager'];

const ProspectList: React.FC = () => {
  const { role } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [enrichmentFilter, setEnrichmentFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string[]>([]);
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState<string>('all');
  const [showAddProspect, setShowAddProspect] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [dataScope, setDataScope] = useState<ProspectDataScope>('all');

  const isManagerRole = MANAGER_ROLES.includes(role || '');
  const { prospects, isLoading: prospectsLoading } = useProspects(undefined, dataScope);

  const isAdmin = role === 'admin' || role === 'branch_manager' || role === 'sales_manager' || role === 'tenant_admin' || role === 'sales_executive';
  const isLeadGenerator = role === 'lead_partner';

  const activeProspects = useMemo(() => 
    prospects.filter(p => !CLOSED_STATUSES.includes(p.status)), 
    [prospects]
  );

  const stats = {
    totalProspects: prospects.length,
    aiProspects: prospects.filter(p => p.source === 'ai_auto_discovery').length,
    totalConverted: prospects.filter(p => p.status === 'converted_to_lead').length,
  };

  // Build assignee options from both assigned_sales_executive_id and prospect_assignments
  const assigneeOptions = useMemo(() => {
    const userMap = new Map<string, string>();
    prospects.forEach(p => {
      if (p.assigned_sales_executive_id && p.assigned_user?.full_name) {
        userMap.set(p.assigned_sales_executive_id, p.assigned_user.full_name);
      }
      (p.prospect_assignments || []).forEach(a => {
        userMap.set(a.user_id, a.full_name);
      });
    });
    return [
      { value: '_unassigned', label: 'Unassigned' },
      ...Array.from(userMap.entries()).map(([id, name]) => ({ value: id, label: name })),
    ];
  }, [prospects]);

  const hasActiveFilters = statusFilter !== 'active' || sourceFilter !== 'all' || 
    priorityFilter !== 'all' || enrichmentFilter !== 'all' || assigneeFilter.length > 0 || 
    serviceCategoryFilter !== 'all' || searchQuery !== '';

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('active');
    setSourceFilter('all');
    setPriorityFilter('all');
    setEnrichmentFilter('all');
    setAssigneeFilter([]);
    setServiceCategoryFilter('all');
  };

  const filteredProspects = useMemo(() => {
    // Determine base set based on status tab
    let baseList = prospects;
    
    if (statusFilter === 'active') {
      baseList = activeProspects;
    } else if (statusFilter === 'converted_to_lead') {
      baseList = prospects.filter(p => p.status === 'converted_to_lead');
    } else if (statusFilter === 'not_interested') {
      baseList = prospects.filter(p => p.status === 'not_interested' || p.status === 'do_not_call');
    } else if (statusFilter === 'all') {
      baseList = prospects;
    }

    return baseList.filter(prospect => {
      const matchesSearch = 
        prospect.business_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        prospect.mobile.includes(searchQuery) ||
        prospect.contact_person?.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Within active view, apply sub-status filtering
      let matchesStatus = true;
      if (statusFilter === 'active' || statusFilter === 'all') {
        // No additional status filter needed — base list already filtered
      } else if (statusFilter === 'follow_up') {
        matchesStatus = prospect.status === 'follow_up_required' || prospect.status === 'callback_scheduled';
      } else if (statusFilter === 'call_attempted') {
        matchesStatus = prospect.status === 'call_attempted' || prospect.status === 'not_reachable' || prospect.status === 'connected' || prospect.status === 'contacted';
      } else if (!['converted_to_lead', 'not_interested'].includes(statusFilter)) {
        matchesStatus = prospect.status === statusFilter;
      }

      const matchesSource = sourceFilter === 'all' || prospect.source === sourceFilter;
      
      let matchesPriority = true;
      if (priorityFilter !== 'all') {
        const score = prospect.ai_score || 0;
        if (priorityFilter === 'high') matchesPriority = score >= 80;
        else if (priorityFilter === 'medium') matchesPriority = score >= 50 && score < 80;
        else if (priorityFilter === 'low') matchesPriority = score < 50;
      }

      let matchesEnrichment = true;
      if (enrichmentFilter !== 'all') {
        if (enrichmentFilter === 'enriched') matchesEnrichment = prospect.ai_score !== null && prospect.ai_score > 0;
        else if (enrichmentFilter === 'partial') matchesEnrichment = !!prospect.intent_signal && (prospect.ai_score === null || prospect.ai_score === 0);
        else if (enrichmentFilter === 'pending') matchesEnrichment = !prospect.intent_signal && (prospect.ai_score === null || prospect.ai_score === 0);
      }

      // Multi-user assignment filter: check both assigned_sales_executive_id and prospect_assignments
      let matchesAssignee = true;
      if (assigneeFilter.length > 0) {
        const wantsUnassigned = assigneeFilter.includes('_unassigned');
        const userIds = assigneeFilter.filter(v => v !== '_unassigned');
        const isUnassigned = !prospect.assigned_sales_executive_id && (!prospect.prospect_assignments || prospect.prospect_assignments.length === 0);
        const directMatch = prospect.assigned_sales_executive_id && userIds.includes(prospect.assigned_sales_executive_id);
        const junctionMatch = (prospect.prospect_assignments || []).some(a => userIds.includes(a.user_id));
        matchesAssignee = !!(
          (wantsUnassigned && isUnassigned) ||
          (userIds.length > 0 && (directMatch || junctionMatch))
        );
      }

      const matchesServiceCategory = serviceCategoryFilter === 'all' || 
        (prospect as any).service_category === serviceCategoryFilter;
      
      return matchesSearch && matchesStatus && matchesSource && matchesPriority && matchesEnrichment && matchesAssignee && matchesServiceCategory;
    });
  }, [prospects, activeProspects, statusFilter, searchQuery, sourceFilter, priorityFilter, enrichmentFilter, assigneeFilter, serviceCategoryFilter]);

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Prospect List</h1>
            <p className="text-muted-foreground">
              {!isManagerRole ? 'Your assigned prospects' : 'Manage and track all prospects'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Data Scope Switcher - only for managers */}
            {isManagerRole && (
              <Tabs value={dataScope} onValueChange={v => setDataScope(v as ProspectDataScope)}>
                <TabsList className="h-8">
                  <TabsTrigger value="my" className="text-xs px-3 h-7">My Data</TabsTrigger>
                  <TabsTrigger value="all" className="text-xs px-3 h-7">All Data</TabsTrigger>
                </TabsList>
              </Tabs>
            )}
            {(isAdmin || isLeadGenerator) && (
              <>
                {isAdmin && (
                  <Button variant="outline" onClick={() => setShowImport(true)}>
                    <Upload className="w-4 h-4 mr-2" />
                    Import Excel
                  </Button>
                )}
                <Button onClick={() => setShowAddProspect(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Prospect
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Users className="w-5 h-5 text-primary" />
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

        {/* Status Filter Bar */}
        <StatusFilterBar
          options={[
            { value: 'active', label: 'Active', count: activeProspects.length },
            { value: 'all', label: 'All', count: prospects.length },
            { value: 'not_called', label: 'New Prospect', count: prospects.filter(p => p.status === 'not_called').length },
            { value: 'call_attempted', label: 'Contact Attempted', count: prospects.filter(p => p.status === 'call_attempted' || p.status === 'connected' || p.status === 'contacted').length },
            { value: 'mail_sent', label: 'Mail Sent', count: prospects.filter(p => p.status === 'mail_sent').length },
            { value: 'follow_up', label: 'Follow-up Scheduled', count: prospects.filter(p => p.status === 'follow_up_required' || p.status === 'callback_scheduled').length },
            { value: 'meeting_scheduled', label: 'Meeting Scheduled', count: prospects.filter(p => p.status === 'meeting_scheduled').length },
            { value: 'requirement_received', label: 'Requirement Received', count: prospects.filter(p => p.status === 'requirement_received').length },
            { value: 'interested', label: 'Interested', count: prospects.filter(p => p.status === 'interested').length },
            { value: 'nurturing', label: 'Nurturing', count: prospects.filter(p => p.status === 'nurturing').length },
            { value: 'proposal_sent', label: 'Proposal Sent', count: prospects.filter(p => p.status === 'proposal_sent').length },
            { value: 'not_interested', label: 'Not Interested', count: prospects.filter(p => p.status === 'not_interested' || p.status === 'do_not_call').length },
            { value: 'converted_to_lead', label: 'Converted to Lead', count: prospects.filter(p => p.status === 'converted_to_lead').length },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />

        {/* Filters */}
        <Card>
          <CardContent className="p-4 space-y-3">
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
              <div className="min-w-[180px] max-w-[220px]">
                <MultiSelect
                  options={assigneeOptions}
                  selected={assigneeFilter}
                  onChange={setAssigneeFilter}
                  placeholder="All Assignees"
                />
              </div>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-muted-foreground">
                  <X className="w-4 h-4 mr-1" />
                  Clear Filters
                </Button>
              )}
            </div>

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
      </div>

      {/* Dialogs */}
      <AddProspectDialog
        open={showAddProspect}
        onOpenChange={setShowAddProspect}
      />
      <ImportProspectsDialog
        open={showImport}
        onOpenChange={setShowImport}
        callLists={[]}
      />
    </MainLayout>
  );
};

export default ProspectList;
