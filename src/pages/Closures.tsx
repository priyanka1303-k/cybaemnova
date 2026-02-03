import React, { useState, useMemo, useCallback } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useClosures } from '@/hooks/useClosures';
import { useAuth } from '@/contexts/AuthContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/common/StatusBadge';
import TableSearchFilter, { FilterConfig, ActiveFilter } from '@/components/common/TableSearchFilter';
import { formatDate, formatCurrency, formatPhone } from '@/lib/formatters';
import { CLIENT_CATEGORY_LABELS, PAYMENT_STATUS_LABELS } from '@/types/crm';
import { Loader2, Pencil, CreditCard, Mail, FileText, Truck, ChevronUp, ChevronDown, Eye } from 'lucide-react';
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
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>([]);
  const [sortField, setSortField] = useState<string>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Delivery role should not see financial data
  const isDeliveryRole = role === 'delivery';
  const canAssignDelivery = role === 'admin' || role === 'branch_manager' || role === 'sales_executive';

  // Filter configuration
  const filterConfigs: FilterConfig[] = useMemo(() => [
    {
      id: 'payment_status',
      label: 'Payment Status',
      type: 'multiselect',
      options: Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      id: 'client_category',
      label: 'Category',
      type: 'select',
      options: Object.entries(CLIENT_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      id: 'delivery_status',
      label: 'Delivery',
      type: 'select',
      options: [
        { value: 'assigned', label: 'Assigned' },
        { value: 'not_assigned', label: 'Not Assigned' },
      ],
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
  const filteredClosures = useMemo(() => {
    if (!closures) return [];

    let result = [...closures];

    // Apply search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(closure =>
        closure.business_name?.toLowerCase().includes(query) ||
        closure.mobile?.toLowerCase().includes(query) ||
        closure.deal_number?.toString().includes(query) ||
        closure.client_email?.toLowerCase().includes(query)
      );
    }

    // Apply filters
    activeFilters.forEach(filter => {
      if (filter.id === 'payment_status' && Array.isArray(filter.value)) {
        result = result.filter(closure => (filter.value as string[]).includes(closure.payment_status));
      }
      if (filter.id === 'client_category' && typeof filter.value === 'string') {
        result = result.filter(closure => closure.client_category === filter.value);
      }
      if (filter.id === 'delivery_status' && typeof filter.value === 'string') {
        if (filter.value === 'assigned') {
          result = result.filter(closure => closure.delivery_owner_id !== null);
        } else {
          result = result.filter(closure => closure.delivery_owner_id === null);
        }
      }
    });

    // Apply sort
    result.sort((a, b) => {
      let aVal = a[sortField as keyof typeof a];
      let bVal = b[sortField as keyof typeof b];
      
      if (aVal === null || aVal === undefined) return sortDir === 'asc' ? 1 : -1;
      if (bVal === null || bVal === undefined) return sortDir === 'asc' ? -1 : 1;
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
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
  }, [closures, searchQuery, activeFilters, sortField, sortDir]);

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
    <MainLayout allowedRoles={['admin', 'sales_executive', 'delivery', 'branch_manager']}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-header">Closures</h1>
          <p className="page-subtitle">Track your closed deals</p>
        </div>
        {!isDeliveryRole && <AddClosureDialog />}
      </div>

      {/* Search and Filters */}
      <div className="mb-6">
        <TableSearchFilter
          searchPlaceholder="Search by business, phone, deal number..."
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
                <SortableHeader field="deal_number">Deal #</SortableHeader>
                <SortableHeader field="created_at">Date</SortableHeader>
                <SortableHeader field="business_name">Business</SortableHeader>
                <SortableHeader field="client_category">Category</SortableHeader>
                {/* Hide financial columns for delivery role */}
                {!isDeliveryRole && <SortableHeader field="amount">Amount</SortableHeader>}
                {!isDeliveryRole && <SortableHeader field="payment_status">Payment</SortableHeader>}
                <TableHead className="table-header">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClosures.map((closure) => (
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
                  {/* Hide financial data for delivery role */}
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
                      {/* View Details */}
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => setSelectedClosure(closure)}
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {/* Payment - hidden for delivery */}
                      {!isDeliveryRole && (
                        <PaymentDialog closure={closure} trigger={
                          <Button size="sm" variant="ghost" title="Make Payment">
                            <CreditCard className="w-4 h-4" />
                          </Button>
                        } />
                      )}
                      {/* Invoice - hidden for delivery */}
                      {!isDeliveryRole && (
                        <InvoiceDialog closure={closure} trigger={
                          <Button size="sm" variant="ghost" title="Invoice">
                            <FileText className="w-4 h-4" />
                          </Button>
                        } />
                      )}
                      {/* Email */}
                      {!isDeliveryRole && (
                        <EmailComposer 
                          defaultTo={closure.client_email || ''} 
                          closureId={closure.id}
                          trigger={
                            <Button size="sm" variant="ghost" title="Send Email">
                              <Mail className="w-4 h-4" />
                            </Button>
                          }
                        />
                      )}
                      {/* Assign to Delivery - only for sales/admin/branch_manager when payment received */}
                      {canAssignDelivery && closure.payment_status === 'received' && !closure.delivery_owner_id && (
                        <AssignDeliveryDialog closure={closure} />
                      )}
                      {/* Show delivery assigned badge */}
                      {closure.delivery_owner_id && (
                        <StatusBadge status="Delivery Assigned" variant="success" />
                      )}
                      {/* Edit - hidden for delivery */}
                      {!isDeliveryRole && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => setEditingClosure(closure)}
                          title="Edit"
                        >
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
                    {searchQuery || activeFilters.length > 0 
                      ? 'No matching deals found. Try adjusting your filters.'
                      : 'No closures yet.'}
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
          Showing {filteredClosures.length} of {closures?.length || 0} closures
        </div>
      )}

      {/* Closure Detail Sheet */}
      <ClosureDetailSheet
        closure={selectedClosure}
        open={!!selectedClosure}
        onOpenChange={(open) => !open && setSelectedClosure(null)}
        onEdit={() => {
          setEditingClosure(selectedClosure);
          setSelectedClosure(null);
        }}
        isDeliveryRole={isDeliveryRole}
      />

      {editingClosure && (
        <EditClosureDialog 
          closure={editingClosure} 
          open={!!editingClosure} 
          onOpenChange={(open) => !open && setEditingClosure(null)} 
        />
      )}
    </MainLayout>
  );
};

export default Closures;
