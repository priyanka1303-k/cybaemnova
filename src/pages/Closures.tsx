import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useClosures } from '@/hooks/useClosures';
import { useAuth } from '@/contexts/AuthContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDate, formatCurrency, formatPhone } from '@/lib/formatters';
import { CLIENT_CATEGORY_LABELS, PAYMENT_STATUS_LABELS } from '@/types/crm';
import { Loader2, Pencil, CreditCard, Mail, FileText, Truck } from 'lucide-react';
import AddClosureDialog from '@/components/closures/AddClosureDialog';
import EditClosureDialog from '@/components/closures/EditClosureDialog';
import AssignDeliveryDialog from '@/components/closures/AssignDeliveryDialog';
import PaymentDialog from '@/components/payments/PaymentDialog';
import EmailComposer from '@/components/email/EmailComposer';
import InvoiceDialog from '@/components/invoices/InvoiceDialog';

const Closures: React.FC = () => {
  const { closures, isLoading } = useClosures();
  const { role } = useAuth();
  const [editingClosure, setEditingClosure] = useState<any>(null);

  // Delivery role should not see financial data
  const isDeliveryRole = role === 'delivery';
  const canAssignDelivery = role === 'admin' || role === 'branch_manager' || role === 'sales_executive';

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive', 'delivery']}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-header">Closures</h1>
          <p className="page-subtitle">Track your closed deals</p>
        </div>
        {!isDeliveryRole && <AddClosureDialog />}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="table-header">Deal #</TableHead>
                <TableHead className="table-header">Date</TableHead>
                <TableHead className="table-header">Business</TableHead>
                <TableHead className="table-header">Category</TableHead>
                {/* Hide financial columns for delivery role */}
                {!isDeliveryRole && <TableHead className="table-header">Amount</TableHead>}
                {!isDeliveryRole && <TableHead className="table-header">Payment</TableHead>}
                <TableHead className="table-header">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {closures.map((closure) => (
                <TableRow key={closure.id}>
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
                    <div className="flex items-center gap-1">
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
              {closures.length === 0 && (
                <TableRow><TableCell colSpan={isDeliveryRole ? 5 : 7} className="text-center py-8 text-muted-foreground">No closures yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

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
