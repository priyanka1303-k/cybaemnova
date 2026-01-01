import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useClosures } from '@/hooks/useClosures';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDate, formatCurrency, formatPhone } from '@/lib/formatters';
import { CLIENT_CATEGORY_LABELS, PAYMENT_STATUS_LABELS } from '@/types/crm';
import { Plus, Loader2 } from 'lucide-react';

const Closures: React.FC = () => {
  const { closures, isLoading } = useClosures();

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive', 'delivery']}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-header">Closures</h1>
          <p className="page-subtitle">Track your closed deals</p>
        </div>
        <Button><Plus className="w-4 h-4 mr-2" />New Deal</Button>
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
                <TableHead className="table-header">Amount</TableHead>
                <TableHead className="table-header">Payment</TableHead>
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
                  <TableCell>{CLIENT_CATEGORY_LABELS[closure.client_category]}</TableCell>
                  <TableCell className="font-semibold">{formatCurrency(closure.amount)}</TableCell>
                  <TableCell>
                    <StatusBadge 
                      status={PAYMENT_STATUS_LABELS[closure.payment_status]} 
                      variant={closure.payment_status === 'received' ? 'success' : 'warning'} 
                    />
                  </TableCell>
                </TableRow>
              ))}
              {closures.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No closures yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </MainLayout>
  );
};

export default Closures;
