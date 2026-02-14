import React, { useState, useMemo, useCallback } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useLeads } from '@/hooks/useLeads';
import { useOwnershipAccess } from '@/hooks/useOwnershipAccess';
import { useServices } from '@/hooks/useServices';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import StatusBadge from '@/components/common/StatusBadge';
import TableSearchFilter, { FilterConfig, ActiveFilter } from '@/components/common/TableSearchFilter';
import { formatDate, formatPhone } from '@/lib/formatters';
import { LEAD_SOURCE_LABELS, CLIENT_CATEGORY_LABELS, CALL_STATUS_LABELS } from '@/types/crm';
import { Loader2, Pencil, ArrowRightCircle, Lock, ChevronUp, ChevronDown, FileText, Eye } from 'lucide-react';
import AddLeadDialog from '@/components/leads/AddLeadDialog';
import EditLeadDialog from '@/components/leads/EditLeadDialog';
import ConvertToClosureDialog from '@/components/leads/ConvertToClosureDialog';
import LeadDetailSheet from '@/components/leads/LeadDetailSheet';
import { useBulkDelete } from '@/hooks/useBulkDelete';
import { BulkDeleteBar } from '@/components/common/BulkDeleteBar';

const Leads: React.FC = () => {
  const { leads, isLoading, updateLead } = useLeads();
  const { getLeadsPageTitle, canViewAllData } = useOwnershipAccess();
  const { services } = useServices();
  const bulkDelete = useBulkDelete('leads');
  const [bulkDeps, setBulkDeps] = useState<any[]>([]);
  const [bulkBlockers, setBulkBlockers] = useState<string[]>([]);
  const [editingLead, setEditingLead] = useState<any>(null);
  const [convertingLead, setConvertingLead] = useState<any>(null);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>([]);
  const [sortField, setSortField] = useState<string>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Filter configuration
  const filterConfigs: FilterConfig[] = useMemo(() => [
    {
      id: 'call_status',
      label: 'Status',
      type: 'multiselect',
      options: Object.entries(CALL_STATUS_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      id: 'lead_source',
      label: 'Source',
      type: 'multiselect',
      options: Object.entries(LEAD_SOURCE_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      id: 'client_category',
      label: 'Category',
      type: 'select',
      options: Object.entries(CLIENT_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
    },
  ], []);

  // Handle filter changes
  const handleFilterChange = useCallback((filterId: string, value: any) => {
    if (value === null || (Array.isArray(value) && value.length === 0)) {
      setActiveFilters(prev => prev.filter(f => f.id !== filterId));
    } else {
      const config = filterConfigs.find(f => f.id === filterId);
      const label = Array.isArray(value) 
        ? `${config?.label}: ${value.length} selected`
        : `${config?.label}: ${value}`;
      
      setActiveFilters(prev => {
        const existing = prev.find(f => f.id === filterId);
        if (existing) {
          return prev.map(f => f.id === filterId ? { ...f, value, label } : f);
        }
        return [...prev, { id: filterId, value, label }];
      });
    }
  }, [filterConfigs]);

  const handleClearFilter = useCallback((filterId: string) => {
    setActiveFilters(prev => prev.filter(f => f.id !== filterId));
  }, []);

  const handleClearAll = useCallback(() => {
    setActiveFilters([]);
    setSearchQuery('');
  }, []);

  // Toggle sort
  const handleSort = useCallback((field: string) => {
    if (sortField === field) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }, [sortField]);

  // Filter and sort data
  const filteredLeads = useMemo(() => {
    if (!leads) return [];

    let result = [...leads];

    // Apply search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(lead =>
        lead.business_name?.toLowerCase().includes(query) ||
        lead.contact_person?.toLowerCase().includes(query) ||
        lead.mobile?.toLowerCase().includes(query) ||
        lead.city?.toLowerCase().includes(query) ||
        lead.email?.toLowerCase().includes(query)
      );
    }

    // Apply filters
    activeFilters.forEach(filter => {
      if (filter.id === 'call_status' && Array.isArray(filter.value)) {
        result = result.filter(lead => (filter.value as string[]).includes(lead.call_status));
      }
      if (filter.id === 'lead_source' && Array.isArray(filter.value)) {
        result = result.filter(lead => (filter.value as string[]).includes(lead.lead_source));
      }
      if (filter.id === 'client_category' && typeof filter.value === 'string') {
        result = result.filter(lead => lead.client_category === filter.value);
      }
    });

    // Apply sort
    result.sort((a, b) => {
      let aVal = a[sortField as keyof typeof a];
      let bVal = b[sortField as keyof typeof b];
      
      if (aVal === null || aVal === undefined) return sortDir === 'asc' ? 1 : -1;
      if (bVal === null || bVal === undefined) return sortDir === 'asc' ? -1 : 1;
      
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      
      if (aVal instanceof Date || (typeof aVal === 'string' && !isNaN(Date.parse(aVal)))) {
        const aDate = new Date(aVal).getTime();
        const bDate = new Date(bVal as string).getTime();
        return sortDir === 'asc' ? aDate - bDate : bDate - aDate;
      }
      
      return 0;
    });

    return result;
  }, [leads, searchQuery, activeFilters, sortField, sortDir]);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'closed': return 'success';
      case 'interested': return 'primary';
      case 'call_back': return 'warning';
      case 'lost': return 'destructive';
      default: return 'muted';
    }
  };

  const handleConversionComplete = async () => {
    if (convertingLead) {
      await updateLead.mutateAsync({
        id: convertingLead.id,
        call_status: 'closed',
        is_converted: true,
        converted_at: new Date().toISOString(),
      });
    }
    setConvertingLead(null);
  };

  const SortableHeader: React.FC<{ field: string; children: React.ReactNode }> = ({ field, children }) => (
    <TableHead 
      className="table-header cursor-pointer hover:bg-muted/50 select-none"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {children}
        {sortField === field && (
          sortDir === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
        )}
      </div>
    </TableHead>
  );

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive', 'branch_manager']}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-header flex items-center gap-2">
            {getLeadsPageTitle()}
            {!canViewAllData && <Lock className="w-4 h-4 text-muted-foreground" />}
          </h1>
          <p className="page-subtitle">
            {canViewAllData ? 'Manage all sales leads' : 'Leads assigned to you'}
          </p>
        </div>
        <AddLeadDialog />
      </div>

      {/* Search and Filters */}
      <div className="mb-6">
        <TableSearchFilter
          searchPlaceholder="Search by business, contact, phone, city..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          filters={filterConfigs}
          activeFilters={activeFilters}
          onFilterChange={handleFilterChange}
          onClearFilter={handleClearFilter}
          onClearAll={handleClearAll}
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                {bulkDelete.canDelete && (
                  <TableHead className="w-10">
                    <Checkbox
                      checked={filteredLeads.length > 0 && bulkDelete.selectedCount === filteredLeads.length}
                      onCheckedChange={(checked) => {
                        if (checked) bulkDelete.selectAll(filteredLeads.map(l => l.id));
                        else bulkDelete.clearSelection();
                      }}
                    />
                  </TableHead>
                )}
                <SortableHeader field="lead_number">ID</SortableHeader>
                <SortableHeader field="created_at">Date</SortableHeader>
                <SortableHeader field="business_name">Business</SortableHeader>
                <SortableHeader field="contact_person">Contact</SortableHeader>
                <SortableHeader field="lead_source">Source</SortableHeader>
                <SortableHeader field="call_status">Status</SortableHeader>
                <TableHead className="table-header">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLeads.map((lead) => (
                <TableRow 
                  key={lead.id} 
                  className={`cursor-pointer hover:bg-muted/50 ${bulkDelete.isSelected(lead.id) ? 'bg-muted/50' : ''}`}
                  onClick={() => setSelectedLead(lead)}
                >
                  {bulkDelete.canDelete && (
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={bulkDelete.isSelected(lead.id)}
                        onCheckedChange={() => bulkDelete.toggleSelection(lead.id)}
                      />
                    </TableCell>
                  )}
                  <TableCell className="font-medium">#{lead.lead_number}</TableCell>
                  <TableCell>{formatDate(lead.created_at)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {lead.business_name}
                      {lead.quotation_requested && (
                        <Badge variant="outline" className="text-xs">
                          <FileText className="w-3 h-3 mr-1" />
                          Quotation
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>{lead.contact_person}</div>
                    <div className="text-xs text-muted-foreground">{formatPhone(lead.mobile)}</div>
                  </TableCell>
                  <TableCell>{LEAD_SOURCE_LABELS[lead.lead_source as keyof typeof LEAD_SOURCE_LABELS]}</TableCell>
                  <TableCell>
                    <StatusBadge 
                      status={CALL_STATUS_LABELS[lead.call_status as keyof typeof CALL_STATUS_LABELS]} 
                      variant={getStatusVariant(lead.call_status)} 
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => setSelectedLead(lead)}
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => setEditingLead(lead)}
                        title="Edit Lead"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      {lead.call_status !== 'closed' && lead.call_status !== 'lost' && (
                        <Button 
                          size="sm" 
                          variant="ghost"
                          className="text-green-600 hover:text-green-700"
                          onClick={() => setConvertingLead(lead)}
                          title="Convert to Deal"
                        >
                          <ArrowRightCircle className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredLeads.length === 0 && !isLoading && (
                <TableRow>
                  <TableCell colSpan={bulkDelete.canDelete ? 8 : 7} className="text-center py-8 text-muted-foreground">
                    {searchQuery || activeFilters.length > 0 
                      ? 'No matching leads found. Try adjusting your filters.'
                      : 'No leads yet. Add your first lead!'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Results count */}
      {!isLoading && (
        <div className="mt-4 text-sm text-muted-foreground">
          Showing {filteredLeads.length} of {leads?.length || 0} leads
        </div>
      )}

      {/* Lead Detail Sheet */}
      <LeadDetailSheet
        lead={selectedLead}
        open={!!selectedLead}
        onOpenChange={(open) => !open && setSelectedLead(null)}
        onEdit={() => {
          setEditingLead(selectedLead);
          setSelectedLead(null);
        }}
        onConvert={() => {
          setConvertingLead(selectedLead);
          setSelectedLead(null);
        }}
      />

      {editingLead && (
        <EditLeadDialog 
          lead={editingLead} 
          open={!!editingLead} 
          onOpenChange={(open) => !open && setEditingLead(null)} 
        />
      )}

      {convertingLead && (
        <ConvertToClosureDialog
          lead={convertingLead}
          open={!!convertingLead}
          onOpenChange={(open) => !open && setConvertingLead(null)}
          onSuccess={handleConversionComplete}
        />
      )}

      <BulkDeleteBar
        selectedCount={bulkDelete.selectedCount}
        entityLabel={bulkDelete.entityLabel}
        onDelete={() => bulkDelete.softDelete.mutate(Array.from(bulkDelete.selectedIds))}
        onClear={bulkDelete.clearSelection}
        isDeleting={bulkDelete.softDelete.isPending}
        canDelete={bulkDelete.canDelete}
        dependencies={bulkDeps}
        blockers={bulkBlockers}
        onCheckDependencies={async () => {
          const result = await bulkDelete.checkDependencies(Array.from(bulkDelete.selectedIds));
          setBulkDeps(result.dependencies);
          setBulkBlockers(result.blockers);
        }}
      />
    </MainLayout>
  );
};

export default Leads;
