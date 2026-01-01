import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useLeads } from '@/hooks/useLeads';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDate, formatPhone } from '@/lib/formatters';
import { LEAD_SOURCE_LABELS, CLIENT_CATEGORY_LABELS, CALL_STATUS_LABELS } from '@/types/crm';
import { Plus, Loader2 } from 'lucide-react';

const Leads: React.FC = () => {
  const { leads, isLoading } = useLeads();

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'closed': return 'success';
      case 'interested': return 'primary';
      case 'call_back': return 'warning';
      case 'lost': return 'destructive';
      default: return 'muted';
    }
  };

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive']}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-header">Leads</h1>
          <p className="page-subtitle">Manage your sales leads</p>
        </div>
        <Button><Plus className="w-4 h-4 mr-2" />Add Lead</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="table-header">ID</TableHead>
                <TableHead className="table-header">Date</TableHead>
                <TableHead className="table-header">Business</TableHead>
                <TableHead className="table-header">Contact</TableHead>
                <TableHead className="table-header">Source</TableHead>
                <TableHead className="table-header">Category</TableHead>
                <TableHead className="table-header">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="font-medium">#{lead.lead_number}</TableCell>
                  <TableCell>{formatDate(lead.created_at)}</TableCell>
                  <TableCell>{lead.business_name}</TableCell>
                  <TableCell>
                    <div>{lead.contact_person}</div>
                    <div className="text-xs text-muted-foreground">{formatPhone(lead.mobile)}</div>
                  </TableCell>
                  <TableCell>{LEAD_SOURCE_LABELS[lead.lead_source]}</TableCell>
                  <TableCell>{CLIENT_CATEGORY_LABELS[lead.client_category]}</TableCell>
                  <TableCell>
                    <StatusBadge status={CALL_STATUS_LABELS[lead.call_status]} variant={getStatusVariant(lead.call_status)} />
                  </TableCell>
                </TableRow>
              ))}
              {leads.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No leads yet. Add your first lead!</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </MainLayout>
  );
};

export default Leads;
