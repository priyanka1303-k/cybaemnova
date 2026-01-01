import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { usePerformance } from '@/hooks/usePerformance';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import StatusBadge from '@/components/common/StatusBadge';
import { formatCurrency } from '@/lib/formatters';
import { Loader2 } from 'lucide-react';
import { DAILY_TARGET } from '@/types/crm';

const Performance: React.FC = () => {
  const { performanceData, isLoading } = usePerformance();

  return (
    <MainLayout allowedRoles={['admin']}>
      <div className="mb-6">
        <h1 className="page-header">Performance</h1>
        <p className="page-subtitle">Team performance overview</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="table-header">Sales Executive</TableHead>
                <TableHead className="table-header">Today's Deals</TableHead>
                <TableHead className="table-header">Today's Revenue</TableHead>
                <TableHead className="table-header">Target ({DAILY_TARGET})</TableHead>
                <TableHead className="table-header">Monthly Deals</TableHead>
                <TableHead className="table-header">Monthly Revenue</TableHead>
                <TableHead className="table-header">Incentive</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {performanceData.map((perf) => (
                <TableRow key={perf.salesExecutiveId}>
                  <TableCell className="font-medium">{perf.salesExecutiveName}</TableCell>
                  <TableCell>{perf.dealsToday}</TableCell>
                  <TableCell>{formatCurrency(perf.revenueToday)}</TableCell>
                  <TableCell>
                    <StatusBadge status={perf.targetMet ? 'Met' : 'Not Met'} variant={perf.targetMet ? 'success' : 'warning'} />
                  </TableCell>
                  <TableCell>{perf.monthlyDeals}</TableCell>
                  <TableCell>{formatCurrency(perf.monthlyRevenue)}</TableCell>
                  <TableCell className="font-semibold text-success">{formatCurrency(perf.monthlyIncentive)}</TableCell>
                </TableRow>
              ))}
              {performanceData.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No performance data yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </MainLayout>
  );
};

export default Performance;
