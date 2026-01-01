import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useDeliverySla } from '@/hooks/useDeliverySla';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime, formatTimeRemaining, getTimeRemaining } from '@/lib/formatters';
import { SLA_STATUS_LABELS } from '@/types/crm';
import { Loader2, CheckCircle } from 'lucide-react';

const Delivery: React.FC = () => {
  const { slaItems, isLoading, markDetailsReceived, markWebsiteLive } = useDeliverySla();

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'on_time': return 'success';
      case 'delayed': return 'destructive';
      default: return 'warning';
    }
  };

  return (
    <MainLayout allowedRoles={['admin', 'delivery']}>
      <div className="mb-6">
        <h1 className="page-header">Delivery SLA</h1>
        <p className="page-subtitle">Project delivery tracking</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="table-header">Deal</TableHead>
                <TableHead className="table-header">Payment</TableHead>
                <TableHead className="table-header">Details</TableHead>
                <TableHead className="table-header">Start Time</TableHead>
                <TableHead className="table-header">Deadline</TableHead>
                <TableHead className="table-header">Status</TableHead>
                <TableHead className="table-header">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {slaItems.map((sla: any) => (
                <TableRow key={sla.id}>
                  <TableCell className="font-medium">#{sla.closures?.deal_number}</TableCell>
                  <TableCell>
                    <StatusBadge status={sla.payment_received ? 'Received' : 'Pending'} variant={sla.payment_received ? 'success' : 'warning'} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={sla.details_received ? 'Received' : 'Pending'} variant={sla.details_received ? 'success' : 'warning'} />
                  </TableCell>
                  <TableCell>{sla.start_time ? formatDateTime(sla.start_time) : '-'}</TableCell>
                  <TableCell>
                    {sla.deadline && !sla.website_live_time && (
                      <span className={getTimeRemaining(sla.deadline).isOverdue ? 'text-destructive font-medium' : ''}>
                        {formatTimeRemaining(sla.deadline)}
                      </span>
                    )}
                    {sla.website_live_time && formatDateTime(sla.deadline)}
                    {!sla.deadline && '-'}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={SLA_STATUS_LABELS[sla.sla_status]} variant={getStatusVariant(sla.sla_status)} />
                  </TableCell>
                  <TableCell>
                    {sla.payment_received && !sla.details_received && (
                      <Button size="sm" variant="outline" onClick={() => markDetailsReceived.mutate(sla.id)}>
                        Mark Details Received
                      </Button>
                    )}
                    {sla.start_time && !sla.website_live_time && (
                      <Button size="sm" onClick={() => markWebsiteLive.mutate(sla.id)}>
                        <CheckCircle className="w-4 h-4 mr-1" />Mark Live
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {slaItems.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No SLA items yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </MainLayout>
  );
};

export default Delivery;
