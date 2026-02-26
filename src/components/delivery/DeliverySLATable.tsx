import React, { useState } from 'react';
import { useDeliveryWorkspace, DELIVERY_STATUS_OPTIONS } from '@/hooks/useDeliveryWorkspace';
import { useAuth } from '@/contexts/AuthContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import StatusBadge from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { formatDateTime, formatTimeRemaining, getTimeRemaining, formatPhone, formatDate } from '@/lib/formatters';
import { SLA_STATUS_LABELS } from '@/types/crm';
import { Loader2, CheckCircle, Eye, MessageSquare, Building2, Phone, Mail, MapPin, Briefcase, ClipboardList } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DeliveryFilters } from '@/hooks/useDeliveryFilters';

interface Props {
  filters: DeliveryFilters;
}

const DeliverySLATable: React.FC<Props> = ({ filters }) => {
  const { deliveryItems, isLoading, updateDeliveryStatus, updateDeliveryNotes, markDetailsReceived, markWebsiteLive } = useDeliveryWorkspace();
  const { role } = useAuth();
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesValue, setNotesValue] = useState('');

  const isDeliveryRole = role === 'delivery';
  const isManagerRole = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager', 'delivery_manager'].includes(role || '');

  // Apply client-side filtering based on selected filters (RLS handles access control)
  const filteredItems = deliveryItems.filter((sla: any) => {
    if (filters.status) {
      const deliveryStatus = sla.delivery_status || 'pending';
      if (deliveryStatus !== filters.status) return false;
    }
    return true;
  });

  const handleSaveNotes = async (id: string) => {
    await updateDeliveryNotes.mutateAsync({ id, notes: notesValue });
    setEditingNotes(null);
  };

  const ClientDetailsDialog = ({ sla }: { sla: any }) => {
    const closure = sla.closures;
    const client = closure?.clients;
    const industry = closure?.industries;
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0"><Eye className="w-3.5 h-3.5" /></Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Building2 className="w-4 h-4" />Client Details</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-muted/50 rounded-lg space-y-3">
              <div><p className="text-[11px] text-muted-foreground">Business Name</p><p className="text-sm font-medium">{client?.business_name || closure?.business_name}</p></div>
              {client?.contact_person && <div><p className="text-[11px] text-muted-foreground">Contact</p><p className="text-sm font-medium">{client.contact_person}</p></div>}
              <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-muted-foreground" /><p className="text-sm">{formatPhone(client?.mobile || closure?.mobile)}</p></div>
              {(client?.email || closure?.client_email) && <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-muted-foreground" /><p className="text-sm">{client?.email || closure?.client_email}</p></div>}
              {client?.city && <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-muted-foreground" /><p className="text-sm">{client.city}</p></div>}
              {industry?.name && <div className="flex items-center gap-2"><Briefcase className="w-3.5 h-3.5 text-muted-foreground" /><p className="text-sm">{industry.name}</p></div>}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <>
      {isDeliveryRole && (
        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { label: 'Pending', value: filteredItems.filter((d: any) => d.delivery_status === 'pending' || !d.delivery_status).length },
            { label: 'In Progress', value: filteredItems.filter((d: any) => d.delivery_status === 'in_progress').length, className: 'text-primary' },
            { label: 'Completed', value: filteredItems.filter((d: any) => d.delivery_status === 'completed' || d.website_live_time).length, className: 'text-success' },
          ].map(s => (
            <div key={s.label} className="bg-card border rounded-lg p-3">
              <p className={cn('text-lg font-bold tabular-nums', s.className)}>{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      )}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
      ) : filteredItems.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No delivery items" description={isDeliveryRole ? 'No tasks assigned to you yet.' : 'No SLA items match your filters.'} />
      ) : (
        <div className="bg-card border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Deal</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Client</TableHead>
                {!isDeliveryRole && <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Payment</TableHead>}
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Details</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Deadline</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Status</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Delivery</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((sla: any) => (
                <TableRow key={sla.id} className="hover:bg-muted/40">
                  <TableCell className="text-sm font-medium">#{sla.closures?.deal_number}</TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">{sla.closures?.clients?.business_name || sla.closures?.business_name}</p>
                    <p className="text-[11px] text-muted-foreground">{formatPhone(sla.closures?.mobile)}</p>
                  </TableCell>
                  {!isDeliveryRole && <TableCell><StatusBadge status={sla.payment_received ? 'Received' : 'Pending'} variant={sla.payment_received ? 'success' : 'warning'} /></TableCell>}
                  <TableCell><StatusBadge status={sla.details_received ? 'Received' : 'Pending'} variant={sla.details_received ? 'success' : 'warning'} /></TableCell>
                  <TableCell className="text-sm">
                    {sla.deadline && !sla.website_live_time && <span className={getTimeRemaining(sla.deadline).isOverdue ? 'text-destructive font-medium' : ''}>{formatTimeRemaining(sla.deadline)}</span>}
                    {sla.website_live_time && formatDateTime(sla.deadline)}
                    {!sla.deadline && (sla.expected_delivery_date ? formatDate(sla.expected_delivery_date) : '—')}
                  </TableCell>
                  <TableCell><StatusBadge status={SLA_STATUS_LABELS[sla.sla_status as keyof typeof SLA_STATUS_LABELS]} variant={sla.sla_status === 'on_time' ? 'success' : sla.sla_status === 'delayed' ? 'destructive' : 'warning'} /></TableCell>
                  <TableCell>
                    {isDeliveryRole ? (
                      <Select value={sla.delivery_status || 'pending'} onValueChange={(value) => updateDeliveryStatus.mutate({ id: sla.id, status: value })}>
                        <SelectTrigger className="w-[120px] h-7 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{DELIVERY_STATUS_OPTIONS.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}</SelectContent>
                      </Select>
                    ) : (
                      <StatusBadge status={DELIVERY_STATUS_OPTIONS.find(o => o.value === (sla.delivery_status || 'pending'))?.label || 'Pending'} variant={sla.delivery_status === 'completed' ? 'success' : sla.delivery_status === 'in_progress' ? 'primary' : 'warning'} />
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <ClientDetailsDialog sla={sla} />
                      {isDeliveryRole && (
                        <Dialog open={editingNotes === sla.id} onOpenChange={(open) => { if (open) { setEditingNotes(sla.id); setNotesValue(sla.delivery_notes || ''); } else { setEditingNotes(null); } }}>
                          <DialogTrigger asChild><Button size="sm" variant="ghost" className="h-7 w-7 p-0"><MessageSquare className="w-3.5 h-3.5" /></Button></DialogTrigger>
                          <DialogContent>
                            <DialogHeader><DialogTitle>Delivery Notes</DialogTitle></DialogHeader>
                            <div className="space-y-4">
                              <Textarea value={notesValue} onChange={(e) => setNotesValue(e.target.value)} placeholder="Add delivery notes..." className="min-h-[100px]" />
                              <div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => setEditingNotes(null)}>Cancel</Button><Button size="sm" onClick={() => handleSaveNotes(sla.id)} disabled={updateDeliveryNotes.isPending}>Save</Button></div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                      {sla.payment_received && !sla.details_received && <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => markDetailsReceived.mutate(sla.id)}>Details ✓</Button>}
                      {sla.start_time && !sla.website_live_time && <Button size="sm" className="h-7 text-xs" onClick={() => markWebsiteLive.mutate(sla.id)}><CheckCircle className="w-3 h-3 mr-1" />Live</Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
};

export default DeliverySLATable;
