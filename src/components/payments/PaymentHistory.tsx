import React from 'react';
import { usePaymentHistory } from '@/hooks/usePayments';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import StatusBadge from '@/components/common/StatusBadge';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { CreditCard, Loader2 } from 'lucide-react';

const PaymentHistory: React.FC = () => {
  const { data: payments, isLoading } = usePaymentHistory();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  const getStatusVariant = (status: string): 'success' | 'warning' | 'destructive' | 'muted' => {
    switch (status) {
      case 'success': return 'success';
      case 'pending': return 'warning';
      case 'failed': return 'destructive';
      default: return 'muted';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="w-5 h-5" />
          Payment History
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Deal</TableHead>
              <TableHead>Gateway</TableHead>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments?.map((payment: any) => (
              <TableRow key={payment.id}>
                <TableCell>{formatDate(payment.created_at)}</TableCell>
                <TableCell>
                  <div className="font-medium">
                    {payment.closures?.business_name || 'N/A'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    #{payment.closures?.deal_number}
                  </div>
                </TableCell>
                <TableCell className="uppercase font-medium">
                  {payment.payment_gateway}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {payment.transaction_id || '-'}
                </TableCell>
                <TableCell className="font-semibold">
                  {formatCurrency(payment.amount)}
                </TableCell>
                <TableCell>
                  <StatusBadge 
                    status={payment.status} 
                    variant={getStatusVariant(payment.status)}
                  />
                </TableCell>
              </TableRow>
            ))}
            {(!payments || payments.length === 0) && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No payment transactions yet
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default PaymentHistory;
