import React, { useState, useMemo } from 'react';
import LinkedInPostAnalyzer from '@/components/prospects/LinkedInPostAnalyzer';
import { PROSPECT_PRESET_TAGS, TAG_CATEGORIES } from '@/components/prospects/ProspectTagSystem';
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
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  Linkedin,
} from 'lucide-react';
import { StatusFilterBar } from '@/components/common/StatusFilterBar';
import { SERVICE_CATEGORY_OPTIONS, type ProspectDataScope } from '@/hooks/useProspects';
import { useServerPaginatedProspects } from '@/hooks/useServerPaginatedProspects';
import { AddProspectDialog } from '@/components/prospects/AddProspectDialog';
import { ImportProspectsDialog } from '@/components/prospects/ImportProspectsDialog';
import { ProspectTable } from '@/components/prospects/ProspectTable';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const ProspectList: React.FC = () => {
  const { role } = useAuth();
  const [dataScope, setDataScope] = useState<ProspectDataScope>('all');
  const [showAddProspect, setShowAddProspect] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [viewMode, setViewMode] = useState<'prospects' | 'linkedin'>('prospects');

  const {
    prospects,
    total,
    totalPages,
    page,
    pageSize,
    isLoading,
    filters,
    hasActiveFilters,
    isManagerRole,
    setPage,
    setPageSize,
    updateFilter,
    clearFilters,
  } = useServerPaginatedProspects(dataScope);

  const isAdmin = role === 'admin' || role === 'branch_manager' || role === 'sales_manager' || role === 'tenant_admin' || role === 'sales_executive';
  const isLeadGenerator = role === 'lead_partner';

  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);

  // Build assignee options from current page data (lightweight)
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

  // Page number buttons
  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    const end = Math.min(totalPages, start + maxVisible - 1);
    start = Math.max(1, end - maxVisible + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [page, totalPages]);

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Prospect List</h1>
            <p className="text-sm text-muted-foreground">
              {!isManagerRole ? 'Your assigned prospects' : 'Manage and track all prospects'}
              {total > 0 && <span className="ml-1">· {total.toLocaleString()} total</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isManagerRole && (
              <Tabs value={dataScope} onValueChange={v => setDataScope(v as ProspectDataScope)}>
                <TabsList className="h-8">
                  <TabsTrigger value="my" className="text-xs px-3 h-7">My Data</TabsTrigger>
                  <TabsTrigger value="all" className="text-xs px-3 h-7">All Data</TabsTrigger>
                </TabsList>
              </Tabs>
            )}
            <Button
              variant={viewMode === 'linkedin' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode(viewMode === 'linkedin' ? 'prospects' : 'linkedin')}
              className="gap-1.5"
            >
              <Linkedin className="w-4 h-4" />
              {viewMode === 'linkedin' ? 'Prospect List' : 'LinkedIn Intel'}
            </Button>
            {viewMode === 'prospects' && (isAdmin || isLeadGenerator) && (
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

        {viewMode === 'linkedin' ? (
          <LinkedInPostAnalyzer />
        ) : (
        <>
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
                  <p className="text-2xl font-bold">{total.toLocaleString()}</p>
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
                  <p className="text-2xl font-bold">—</p>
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
                  <p className="text-2xl font-bold">—</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Status Filter Bar */}
        <StatusFilterBar
          options={[
            { value: 'active', label: 'Active' },
            { value: 'all', label: 'All' },
            { value: 'not_called', label: 'New Prospect' },
            { value: 'call_attempted', label: 'Contact Attempted' },
            { value: 'mail_sent', label: 'Mail Sent' },
            { value: 'follow_up', label: 'Follow-up Scheduled' },
            { value: 'meeting_scheduled', label: 'Meeting Scheduled' },
            { value: 'requirement_received', label: 'Requirement Received' },
            { value: 'interested', label: 'Interested' },
            { value: 'nurturing', label: 'Nurturing' },
            { value: 'proposal_sent', label: 'Proposal Sent' },
            { value: 'not_interested', label: 'Not Interested' },
            { value: 'converted_to_lead', label: 'Converted to Lead' },
          ]}
          value={filters.statusTab}
          onChange={(v) => updateFilter('statusTab', v)}
        />

        {/* Filters */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, mobile, email, or contact..."
                    value={filters.search}
                    onChange={(e) => updateFilter('search', e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={filters.source} onValueChange={(v) => updateFilter('source', v)}>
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
              <Select value={filters.priority} onValueChange={(v) => updateFilter('priority', v)}>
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
              <Select value={filters.serviceCategory} onValueChange={(v) => updateFilter('serviceCategory', v)}>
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
              <Select value={filters.enrichment} onValueChange={(v) => updateFilter('enrichment', v)}>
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
              <Select value={filters.tag} onValueChange={(v) => updateFilter('tag', v)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Tags" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tags</SelectItem>
                  {TAG_CATEGORIES.map(cat => (
                    <React.Fragment key={cat.key}>
                      <SelectItem value={`__header_${cat.key}`} disabled className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {cat.icon} {cat.label}
                      </SelectItem>
                      {PROSPECT_PRESET_TAGS.filter(t => t.category === cat.key).map(t => (
                        <SelectItem key={t.label} value={t.label} className="pl-6">{t.emoji} {t.label}</SelectItem>
                      ))}
                    </React.Fragment>
                  ))}
                </SelectContent>
              </Select>
              <div className="min-w-[180px] max-w-[220px]">
                <MultiSelect
                  options={assigneeOptions}
                  selected={filters.assignees}
                  onChange={(v) => updateFilter('assignees', v)}
                  placeholder="All Assignees"
                />
              </div>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
                  <X className="w-4 h-4 mr-1" />
                  Clear Filters
                </Button>
              )}
            </div>

            {hasActiveFilters && (
              <div className="flex items-center gap-2 flex-wrap">
                <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  Showing {total.toLocaleString()} matching prospects
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Prospects Table */}
        <ProspectTable 
          prospects={prospects} 
          isLoading={isLoading}
          isAdmin={isAdmin}
          isLeadGenerator={isLeadGenerator}
        />

        {/* Server-Side Pagination Controls */}
        {total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2">
            <div className="text-sm text-muted-foreground">
              Showing {startItem}–{endItem} of {total.toLocaleString()} records
            </div>

            <div className="flex items-center gap-4">
              {/* Page size selector */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">Rows per page:</span>
                <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
                  <SelectTrigger className="h-8 w-[70px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[15, 25, 50, 100].map(size => (
                      <SelectItem key={size} value={String(size)}>{size}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Page navigation */}
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage(1)} disabled={page <= 1}>
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage(page - 1)} disabled={page <= 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                {pageNumbers.map(p => (
                  <Button
                    key={p}
                    variant={p === page ? 'default' : 'outline'}
                    size="icon"
                    className="h-8 w-8 text-xs"
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </Button>
                ))}

                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage(totalPages)} disabled={page >= totalPages}>
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </div>

              {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            </div>
          </div>
        )}
        </>
        )}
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
