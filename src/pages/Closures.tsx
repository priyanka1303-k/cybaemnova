import React, { useState, useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useClosures } from '@/hooks/useClosures';
import { useAuth } from '@/contexts/AuthContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/common/StatusBadge';
import { UnifiedListToolbar } from '@/components/common/UnifiedListToolbar';
import { SortableTableHead } from '@/components/common/SortableTableHead';
import { useTableFilters } from '@/hooks/useTableFilters';
import type { FilterConfig } from '@/hooks/useTableFilters';
import { formatDate, formatCurrency, formatPhone } from '@/lib/formatters';
import { CLIENT_CATEGORY_LABELS, PAYMENT_STATUS_LABELS } from '@/types/crm';
import { Loader2, Pencil, CreditCard, Mail, FileText, Truck, Eye } from 'lucide-react';
import AddClosureDialog from '@/components/closures/AddClosureDialog';
import EditClosureDialog from '@/components/closures/EditClosureDialog';
import AssignDeliveryDialog from '@/components/closures/AssignDeliveryDialog';
import PaymentDialog from '@/components/payments/PaymentDialog';
import EmailComposer from '@/components/email/EmailComposer';
import InvoiceDialog from '@/components/invoices/InvoiceDialog';
import ClosureDetailSheet from '@/components/closures/ClosureDetailSheet';

const Closures: React.FC = () => {
  const { closures, isLoading } = useClosures();
  const { role } = useAuth();
  const [editingClosure, setEditingClosure] = useState<any>(null);
  const [selectedClosure, setSelectedClosure] = useState<any>(null);

  const isDeliveryRole = role === 'delivery';
  const canAssignDelivery = role === 'admin' || role === 'branch_manager' || role === 'sales_executive';

  const filters = useTableFilters({
    defaultSort: { field: 'created_at', direction: 'desc' },
    searchableFields: ['business_name', 'mobile', 'deal_number', 'client_email'],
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
      type: 'select',
      options: Object.entries(CLIENT_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      field: 'created_at',
      label: 'Created',
      type: 'date',
    },
    {
      field: 'amount',
      label: 'Amount',
      type: 'number',
    },
  ], []);

  const filteredClosures = useMemo(() => {
    if (!closures) return [];
    return filters.paginateData(filters.filterData(closures as any[])) as any[];
  }, [closures, filters]);

  const totalFiltered = useMemo(() => {
    if (!closures) return 0;
    return filters.filterData(closures as any[]).length;
  }, [closures, filters]);

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive', 'delivery', 'branch_manager']}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-header">Closures</h1>
          <p className="page-subtitle">Track your closed deals</p>
        </div>
        {!isDeliveryRole && <AddClosureDialog />}
      </div>

      <div className="mb-6">
        <UnifiedListToolbar
          filters={filters}
          filterConfigs={filterConfigs}
          searchPlaceholder="Search by business, phone, deal number..."
          module="closures"
          showSavedViews
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableTableHead field="deal_number" currentSort={filters.state.sort} onSort={filters.toggleSort}>Deal #</SortableTableHead>
                <SortableTableHead field="created_at" currentSort={filters.state.sort} onSort={filters.toggleSort}>Date</SortableTableHead>
                <SortableTableHead field="business_name" currentSort={filters.state.sort} onSort={filters.toggleSort}>Business</SortableTableHead>
                <SortableTableHead field="client_category" currentSort={filters.state.sort} onSort={filters.toggleSort}>Category</SortableTableHead>
                {!isDeliveryRole && <SortableTableHead field="amount" currentSort={filters.state.sort} onSort={filters.toggleSort}>Amount</SortableTableHead>}
                {!isDeliveryRole && <SortableTableHead field="payment_status" currentSort={filters.state.sort} onSort={filters.toggleSort}>Payment</SortableTableHead>}
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClosures.map((closure: any) => (
                <TableRow 
                  key={closure.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setSelectedClosure(closure)}
                >
                  <TableCell className="font-medium">#{closure.deal_number}</TableCell>
                  <TableCell>{formatDate(closure.created_at)}</TableCell>
                  <TableCell>
                    <div>{closure.business_name}</div>
                    <div className="text-xs text-muted-foreground">{formatPhone(closure.mobile)}</div>
                  </TableCell>
                  <TableCell>{CLIENT_CATEGORY_LABELS[closure.client_category as keyof typeof CLIENT_CATEGORY_LABELS]}</TableCell>
                  {!isDeliveryRole && (
                    <TableCell className="font-semibold">{formatCurrency(closure.amount)}</TableCell>
                  )}
                  {!isDeliveryRole && (
                    <TableCell>
                      <StatusBadge 
                        status={PAYMENT_STATUS_LABELS[closure.payment_status as keyof typeof PAYMENT_STATUS_LABELS]} 
                        variant={closure.payment_status === 'received' ? 'success' : 'warning'} 
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button size="sm" variant="ghost" onClick={() => setSelectedClosure(closure)} title="View Details">
                        <Eye className="w-4 h-4" />
                      </Button>
                      {!isDeliveryRole && (
                        <PaymentDialog closure={closure} trigger={
                          <Button size="sm" variant="ghost" title="Make Payment"><CreditCard className="w-4 h-4" /></Button>
                        } />
                      )}
                      {!isDeliveryRole && (
                        <InvoiceDialog closure={closure} trigger={
                          <Button size="sm" variant="ghost" title="Invoice"><FileText className="w-4 h-4" /></Button>
                        } />
                      )}
                      {!isDeliveryRole && (
                        <EmailComposer 
                          defaultTo={closure.client_email || ''} closureId={closure.id}
                          trigger={<Button size="sm" variant="ghost" title="Send Email"><Mail className="w-4 h-4" /></Button>}
                        />
                      )}
                      {canAssignDelivery && closure.payment_status === 'received' && !closure.delivery_owner_id && (
                        <AssignDeliveryDialog closure={closure} />
                      )}
                      {closure.delivery_owner_id && (
                        <StatusBadge status="Delivery Assigned" variant="success" />
                      )}
                      {!isDeliveryRole && (
                        <Button size="sm" variant="ghost" onClick={() => setEditingClosure(closure)} title="Edit">
                          <Pencil className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredClosures.length === 0 && !isLoading && (
                <TableRow>
                  <TableCell colSpan={isDeliveryRole ? 5 : 7} className="text-center py-8 text-muted-foreground">
                    {filters.hasActiveFilters ? 'No matching deals found. Try adjusting your filters.' : 'No closures yet.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {!isLoading && (
        <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <span>Showing {filteredClosures.length} of {totalFiltered} filtered ({closures?.length || 0} total)</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={filters.state.page <= 1} onClick={() => filters.setPage(filters.state.page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={filteredClosures.length < filters.state.pageSize} onClick={() => filters.setPage(filters.state.page + 1)}>Next</Button>
          </div>
        </div>
      )}

      <ClosureDetailSheet
        closure={selectedClosure} open={!!selectedClosure}
        onOpenChange={(open) => !open && setSelectedClosure(null)}
        onEdit={() => { setEditingClosure(selectedClosure); setSelectedClosure(null); }}
        isDeliveryRole={isDeliveryRole}
      />

      {editingClosure && (
        <EditClosureDialog closure={editingClosure} open={!!editingClosure} onOpenChange={(open) => !open && setEditingClosure(null)} />
      )}
    </MainLayout>
  );
};

export default Closures;
