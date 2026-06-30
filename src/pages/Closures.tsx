import React, { useState, useMemo, lazy, Suspense } from 'react';
import DealPipelineKanban from '@/components/deals/DealPipelineKanban';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import MainLayout from '@/components/layout/MainLayout';
import { DataImportExportMenu, type ColumnDef } from '@/components/common/DataImportExportMenu';
import { useClosures } from '@/hooks/useClosures';
import { useAuth } from '@/contexts/AuthContext';
import { isFinanceRole, CLIENT_CATEGORY_LABELS } from '@/types/crm';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import StatusBadge from '@/components/common/StatusBadge';
import { UnifiedListToolbar } from '@/components/common/UnifiedListToolbar';
import { SortableTableHead } from '@/components/common/SortableTableHead';
import { SmartFilterBar, getDealSmartFilters } from '@/components/common/SmartFilterBar';
import { BulkActionBar } from '@/components/common/BulkActionBar';
import { TagBadge } from '@/components/tags/TagBadge';
import { useEntityTags } from '@/hooks/useTags';
import DuplicateTagBadge from '@/components/duplicates/DuplicateTagBadge';
import { useTableFilters } from '@/hooks/useTableFilters';
import type { FilterConfig } from '@/hooks/useTableFilters';
import { formatDate, formatCurrency, formatPhone } from '@/lib/formatters';
import { PAYMENT_STATUS_LABELS } from '@/types/crm';
import { Loader2, Pencil, CreditCard, Mail, FileText, Eye, ArrowRightCircle, Trash2, LayoutGrid, List, BarChart3 } from 'lucide-react';
const DealsDashboard = lazy(() => import('@/components/closures/DealsDashboard'));
import AddClosureDialog from '@/components/closures/AddClosureDialog';
import EditClosureDialog from '@/components/closures/EditClosureDialog';
import AssignDeliveryDialog from '@/components/closures/AssignDeliveryDialog';
import PaymentDialog from '@/components/payments/PaymentDialog';
import EmailComposer from '@/components/email/EmailComposer';
import InvoiceDialog from '@/components/invoices/InvoiceDialog';
import ClosureDetailSheet from '@/components/closures/ClosureDetailSheet';
import { LogCallButton } from '@/components/calling/LogCallButton';
import { useBulkDelete } from '@/hooks/useBulkDelete';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';

const Closures: React.FC = () => {
  const { closures, isLoading } = useClosures();
  const { role } = useAuth();
  const bulkDelete = useBulkDelete('closures');
  const { tagsByEntity } = useEntityTags('closures');
  const { toast } = useToast();
  const [editingClosure, setEditingClosure] = useState<any>(null);
  const [selectedClosureId, setSelectedClosureId] = useState<string | null>(null);
  const selectedClosure = selectedClosureId ? closures.find((c: any) => c.id === selectedClosureId) || null : null;
  const [deletingClosure, setDeletingClosure] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [smartFilterType, setSmartFilterType] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'pipeline' | 'dashboard'>('table');
  const isAdminUser = ['admin', 'tenant_admin', 'founder', 'super_admin'].includes(role ?? '');

  const isDeliveryRole = role === 'delivery';
  const hideFinance = !isFinanceRole(role);
  const canAssignDelivery = role === 'admin' || role === 'branch_manager' || role === 'sales_executive' || role === 'sales_manager';

  const dealExportColumns: ColumnDef[] = useMemo(() => [
    { key: 'deal_number', label: 'Deal Number' },
    { key: 'business_name', label: 'Business Name' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'client_email', label: 'Email' },
    { key: 'amount', label: 'Amount' },
    { key: 'currency', label: 'Currency' },
    { key: 'payment_status', label: 'Payment Status', format: (v: string) => PAYMENT_STATUS_LABELS[v as keyof typeof PAYMENT_STATUS_LABELS] || v || '' },
    { key: 'client_category', label: 'Category', format: (v: string) => CLIENT_CATEGORY_LABELS[v as keyof typeof CLIENT_CATEGORY_LABELS] || v || '' },
    { key: 'description', label: 'Description' },
    { key: 'created_at', label: 'Created At', format: (v: string) => v ? new Date(v).toLocaleDateString() : '' },
  ], []);

  const handleDealImport = async (records: Record<string, any>[]) => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('Not authenticated');
    const { data: prof } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
    if (!prof?.tenant_id) throw new Error('Tenant not found');
    const rows = records.map(r => ({
      business_name: r['Business Name'] || r['business_name'] || '',
      mobile: r['Mobile'] || r['mobile'] || '',
      client_email: r['Email'] || r['client_email'] || null,
      amount: parseFloat(r['Amount'] || r['amount']) || 0,
      currency: r['Currency'] || r['currency'] || 'INR',
      payment_status: r['Payment Status'] || r['payment_status'] || 'pending',
      description: r['Description'] || r['description'] || null,
      assigned_to: userData.user.id,
      tenant_id: prof.tenant_id,
    }));
    const { error } = await supabase.from('closures').insert(rows);
    if (error) throw error;
  };

  const filters = useTableFilters({
    defaultSort: { field: 'created_at', direction: 'desc' },
    searchableFields: ['business_name', 'mobile', 'deal_number', 'client_email'],
  });

  // Fetch profiles for owner filter
  const { data: allProfiles = [] } = useQuery({
    queryKey: ['profiles-minimal'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name');
      if (error) throw error;
      return data;
    },
  });

  const filterConfigs: FilterConfig[] = useMemo(() => [
    {
      field: 'payment_status',
      label: 'Payment Status',
      type: 'multiselect',
      options: Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      field: 'client_category',
      label: 'Category',
      type: 'multiselect',
      options: Object.entries(CLIENT_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      field: 'assigned_to',
      label: 'Owner',
      type: 'select',
      options: allProfiles.map((p: any) => ({ value: p.id, label: p.full_name || p.id })),
    },
    { field: 'amount', label: 'Deal Value', type: 'number' },
    { field: 'created_at', label: 'Created Date', type: 'date' },
  ], [allProfiles]);

  // Smart filter counts
  const smartCounts = useMemo(() => {
    if (!closures) return { highValue: 0, stalled: 0, atRisk: 0, duplicates: 0 };
    const staleDays = 14;
    const staleDate = new Date();
    staleDate.setDate(staleDate.getDate() - staleDays);
    return {
      highValue: closures.filter((c: any) => c.amount >= 100000).length,
      stalled: closures.filter((c: any) => new Date(c.updated_at) < staleDate).length,
      atRisk: closures.filter((c: any) => c.payment_status === 'pending' && c.amount >= 50000).length,
      duplicates: closures.filter((c: any) => c.is_duplicate).length,
    };
  }, [closures]);

  const smartFilters = getDealSmartFilters(smartCounts, (type) => {
    setSmartFilterType(prev => prev === type ? null : type);
  });

  const filteredClosures = useMemo(() => {
    if (!closures) return [];
    let data = filters.filterData(closures as any[]) as any[];
    
    if (smartFilterType === 'high_value') {
      data = data.filter((c: any) => c.amount >= 100000);
    } else if (smartFilterType === 'stalled') {
      const staleDate = new Date();
      staleDate.setDate(staleDate.getDate() - 14);
      data = data.filter((c: any) => new Date(c.updated_at) < staleDate);
    } else if (smartFilterType === 'at_risk') {
      data = data.filter((c: any) => c.payment_status === 'pending' && c.amount >= 50000);
    } else if (smartFilterType === 'duplicates') {
      data = data.filter((c: any) => c.is_duplicate);
    }
    
    return filters.paginateData(data) as any[];
  }, [closures, filters, smartFilterType]);

  const totalFiltered = useMemo(() => {
    if (!closures) return 0;
    return filters.filterData(closures as any[]).length;
  }, [closures, filters]);

  const bulkActions = useMemo(() => [
    {
      key: 'payment_status',
      label: 'Payment Status',
      icon: CreditCard,
      field: 'payment_status',
      type: 'select' as const,
      options: Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => ({ value, label })),
    },
  ], []);

  const handleDeleteClosure = async () => {
    if (!deletingClosure) return;
    if (deletingClosure.payment_status === 'paid') {
      toast({ title: 'Cannot delete', description: 'Deals with paid status cannot be deleted.', variant: 'destructive' });
      setDeletingClosure(null);
      return;
    }
    setIsDeleting(true);
    try {
      await bulkDelete.softDelete.mutateAsync([deletingClosure.id]);
      setDeletingClosure(null);
    } catch (e: any) {
      toast({ title: 'Delete failed', description: e.message, variant: 'destructive' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <MainLayout allowedRoles={['admin', 'founder', 'tenant_admin', 'sales_executive', 'sales_manager', 'branch_manager']}>
      <div className="flex justify-between items-end gap-4 pb-4 mb-4 border-b border-border">
        <div className="space-y-0.5">
          <h1 className="text-[22px] font-semibold text-foreground tracking-tight">Closures</h1>
          <p className="text-[13px] text-muted-foreground">Track your closed deals</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center border rounded-md overflow-hidden bg-card">
            <Button variant={viewMode === 'table' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('table')} className="rounded-none h-8 px-3 text-xs">
              <List className="h-3.5 w-3.5 mr-1" /> Table
            </Button>
            <Button variant={viewMode === 'pipeline' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('pipeline')} className="rounded-none h-8 px-3 text-xs">
              <LayoutGrid className="h-3.5 w-3.5 mr-1" /> Pipeline
            </Button>
            <Button variant={viewMode === 'dashboard' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('dashboard')} className="rounded-none h-8 px-3 text-xs">
              <BarChart3 className="h-3.5 w-3.5 mr-1" /> Dashboard
            </Button>
          </div>
          {!isDeliveryRole && <AddClosureDialog />}
        </div>
      </div>


      <div className="mb-2">
        <SmartFilterBar filters={smartFilters} />
      </div>

      <div className="mb-2">
        <UnifiedListToolbar
          filters={filters}
          filterConfigs={filterConfigs}
          searchPlaceholder="Search by business, phone, deal number..."
          module="closures"
          showSavedViews
          actions={
            <DataImportExportMenu
              entityName="Deals"
              data={closures || []}
              columns={dealExportColumns}
              onImport={handleDealImport}
              isAdmin={isAdminUser}
            />
          }
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : viewMode === 'dashboard' ? (
        <Suspense fallback={<div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
          <DealsDashboard />
        </Suspense>
      ) : viewMode === 'pipeline' ? (
        <DealPipelineKanban onDealClick={(dealId) => setSelectedClosureId(dealId)} />
      ) : (
        <div className="bg-card border border-border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={filteredClosures.length > 0 && bulkDelete.selectedCount === filteredClosures.length}
                    onCheckedChange={(checked) => {
                      if (checked) bulkDelete.selectAll(filteredClosures.map((c: any) => c.id));
                      else bulkDelete.clearSelection();
                    }}
                  />
                </TableHead>
                <SortableTableHead field="deal_number" currentSort={filters.state.sort} onSort={filters.toggleSort}>Deal #</SortableTableHead>
                <SortableTableHead field="created_at" currentSort={filters.state.sort} onSort={filters.toggleSort}>Date</SortableTableHead>
                <SortableTableHead field="business_name" currentSort={filters.state.sort} onSort={filters.toggleSort}>Business</SortableTableHead>
                <SortableTableHead field="industry_id" currentSort={filters.state.sort} onSort={filters.toggleSort}>Industry</SortableTableHead>
                {!hideFinance && <SortableTableHead field="amount" currentSort={filters.state.sort} onSort={filters.toggleSort}>Amount</SortableTableHead>}
                {!hideFinance && <SortableTableHead field="payment_status" currentSort={filters.state.sort} onSort={filters.toggleSort}>Payment</SortableTableHead>}
                <TableHead>Tags</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClosures.map((closure: any) => (
                <TableRow 
                  key={closure.id}
                  className={`cursor-pointer hover:bg-muted/50 ${bulkDelete.isSelected(closure.id) ? 'bg-muted/50' : ''}`}
                  onClick={() => setSelectedClosureId(closure.id)}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={bulkDelete.isSelected(closure.id)}
                      onCheckedChange={() => bulkDelete.toggleSelection(closure.id)}
                    />
                  </TableCell>
                  <TableCell className="font-medium text-[13px]">#{closure.deal_number}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(closure.created_at)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] truncate max-w-[180px]">{closure.business_name}</span>
                      {closure.is_duplicate && (
                        <DuplicateTagBadge
                          table="closures"
                          recordId={closure.id}
                          tag={closure.duplicate_tag}
                          score={closure.duplicate_score}
                          compact
                        />
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{formatPhone(closure.mobile)}</div>
                  </TableCell>
                  <TableCell className="text-[13px]">{closure.industries?.name || '-'}</TableCell>
                  {!hideFinance && (
                    <TableCell className="font-semibold">{formatCurrency(closure.amount)}</TableCell>
                  )}
                  {!hideFinance && (
                    <TableCell>
                      <StatusBadge 
                        status={PAYMENT_STATUS_LABELS[closure.payment_status as keyof typeof PAYMENT_STATUS_LABELS] || closure.payment_status} 
                        variant={closure.payment_status === 'paid' ? 'success' : closure.payment_status === 'partial' ? 'primary' : 'warning'} 
                      />
                    </TableCell>
                  )}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-wrap gap-1">
                      {tagsByEntity[closure.id]?.map(tag => (
                        <TagBadge key={tag.id} name={tag.name} color={tag.color} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setSelectedClosureId(closure.id)} title="View Details">
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      {!isDeliveryRole && (
                        <LogCallButton
                          context={{
                            entityType: 'closure',
                            entityId: closure.id,
                            businessName: closure.business_name,
                            mobile: closure.mobile,
                            contactPerson: closure.contact_person,
                            city: closure.city,
                          }}
                        />
                      )}
                      {!hideFinance && (
                        <PaymentDialog closure={closure} trigger={
                          <Button size="icon" variant="ghost" className="h-7 w-7" title="Make Payment"><CreditCard className="w-3.5 h-3.5" /></Button>
                        } />
                      )}
                      {!hideFinance && (
                        <InvoiceDialog closure={closure} trigger={
                          <Button size="icon" variant="ghost" className="h-7 w-7" title="Invoice"><FileText className="w-3.5 h-3.5" /></Button>
                        } />
                      )}
                      {!isDeliveryRole && (
                        <EmailComposer 
                          defaultTo={closure.client_email || ''} closureId={closure.id}
                          trigger={<Button size="icon" variant="ghost" className="h-7 w-7" title="Send Email"><Mail className="w-3.5 h-3.5" /></Button>}
                        />
                      )}
                      {canAssignDelivery && !closure.delivery_owner_id && (
                        <AssignDeliveryDialog closure={closure} />
                      )}
                      {closure.delivery_owner_id && (
                        <StatusBadge status="Delivery Assigned" variant="success" />
                      )}
                      {!isDeliveryRole && (
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingClosure(closure)} title="Edit">
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {role === 'admin' && closure.payment_status !== 'paid' && (
                        <Button
                          size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => setDeletingClosure(closure)} title="Delete Deal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredClosures.length === 0 && !isLoading && (
                <TableRow>
                  <TableCell colSpan={hideFinance ? 7 : 9} className="text-center py-8 text-muted-foreground">
                    {filters.hasActiveFilters || smartFilterType ? 'No matching deals found. Try adjusting your filters.' : 'No closures yet.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {!isLoading && (
        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>Showing {filteredClosures.length} of {totalFiltered} filtered ({closures?.length || 0} total)</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={filters.state.page <= 1} onClick={() => filters.setPage(filters.state.page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={filteredClosures.length < filters.state.pageSize} onClick={() => filters.setPage(filters.state.page + 1)}>Next</Button>
          </div>
        </div>
      )}

      <ClosureDetailSheet
        closure={selectedClosure} open={!!selectedClosure}
        onOpenChange={(open) => !open && setSelectedClosureId(null)}
        onEdit={() => { setEditingClosure(selectedClosure); setSelectedClosureId(null); }}
        isDeliveryRole={isDeliveryRole}
        hideFinance={hideFinance}
      />

      {editingClosure && (
        <EditClosureDialog closure={editingClosure} open={!!editingClosure} onOpenChange={(open) => !open && setEditingClosure(null)} />
      )}

      <BulkActionBar
        selectedIds={bulkDelete.selectedIds}
        entityType="closures"
        tableName="closures"
        onClear={bulkDelete.clearSelection}
        onDelete={() => bulkDelete.softDelete.mutate(Array.from(bulkDelete.selectedIds))}
        isDeleting={bulkDelete.softDelete.isPending}
        canDelete={bulkDelete.canDelete}
        actions={bulkActions}
        queryKeyToInvalidate={['closures']}
      />

      {/* Individual Deal Delete Confirmation */}
      <AlertDialog open={!!deletingClosure} onOpenChange={v => { if (!v) setDeletingClosure(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Deal</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete deal for <strong>{deletingClosure?.business_name}</strong>? This action archives the deal and cannot be easily undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteClosure}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete Deal'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
};

export default Closures;
