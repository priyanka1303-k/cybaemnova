import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useLeads } from '@/hooks/useLeads';
import { useOwnershipAccess } from '@/hooks/useOwnershipAccess';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDate, formatPhone } from '@/lib/formatters';
import { LEAD_SOURCE_LABELS, CLIENT_CATEGORY_LABELS, CALL_STATUS_LABELS } from '@/types/crm';
import { Loader2, Pencil, ArrowRightCircle, Lock } from 'lucide-react';
import AddLeadDialog from '@/components/leads/AddLeadDialog';
import EditLeadDialog from '@/components/leads/EditLeadDialog';
import ConvertToClosureDialog from '@/components/leads/ConvertToClosureDialog';

const Leads: React.FC = () => {
  const { leads, isLoading, updateLead } = useLeads();
  const { getLeadsPageTitle, canViewAllData } = useOwnershipAccess();
  const [editingLead, setEditingLead] = useState<any>(null);
  const [convertingLead, setConvertingLead] = useState<any>(null);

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
    // Mark lead as converted when successfully converted to closure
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

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive']}>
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
                <TableHead className="table-header">Actions</TableHead>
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
                  <TableCell>{LEAD_SOURCE_LABELS[lead.lead_source as keyof typeof LEAD_SOURCE_LABELS]}</TableCell>
                  <TableCell>{CLIENT_CATEGORY_LABELS[lead.client_category as keyof typeof CLIENT_CATEGORY_LABELS]}</TableCell>
                  <TableCell>
                    <StatusBadge 
                      status={CALL_STATUS_LABELS[lead.call_status as keyof typeof CALL_STATUS_LABELS]} 
                      variant={getStatusVariant(lead.call_status)} 
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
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
                          className="text-success hover:text-success"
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
              {leads.length === 0 && (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No leads yet. Add your first lead!</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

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
    </MainLayout>
  );
};

export default Leads;
