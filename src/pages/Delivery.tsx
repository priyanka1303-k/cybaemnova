import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useDeliveryWorkspace, DELIVERY_STATUS_OPTIONS } from '@/hooks/useDeliveryWorkspace';
import { useAuth } from '@/contexts/AuthContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime, formatTimeRemaining, getTimeRemaining, formatPhone, formatDate } from '@/lib/formatters';
import { SLA_STATUS_LABELS, CLIENT_CATEGORY_LABELS } from '@/types/crm';
import { Loader2, CheckCircle, Eye, MessageSquare, Building2, Phone, Mail, MapPin, Briefcase } from 'lucide-react';

const Delivery: React.FC = () => {
  const { deliveryItems, isLoading, updateDeliveryStatus, updateDeliveryNotes, markDetailsReceived, markWebsiteLive } = useDeliveryWorkspace();
  const { role } = useAuth();
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesValue, setNotesValue] = useState('');

  const isDeliveryRole = role === 'delivery';

  const getStatusVariant = (status: string): 'success' | 'destructive' | 'warning' | 'muted' | 'primary' => {
    switch (status) {
      case 'on_time':
      case 'completed':
        return 'success';
      case 'delayed':
        return 'destructive';
      case 'in_progress':
        return 'primary';
      case 'on_hold':
        return 'muted';
      default:
        return 'warning';
    }
  };

  const handleSaveNotes = async (id: string) => {
    await updateDeliveryNotes.mutateAsync({ id, notes: notesValue });
    setEditingNotes(null);
  };

  // Client Details Dialog Component
  const ClientDetailsDialog = ({ sla }: { sla: any }) => {
    const closure = sla.closures;
    const client = closure?.clients;
    const industry = closure?.industries;

    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button size="sm" variant="ghost" title="View Client Details">
            <Eye className="w-4 h-4" />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Client Details
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Business Info */}
            <div className="p-4 bg-muted rounded-lg space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Business Name</p>
                <p className="font-medium">{client?.business_name || closure?.business_name}</p>
              </div>
              
              {client?.contact_person && (
                <div>
                  <p className="text-sm text-muted-foreground">Contact Person</p>
                  <p className="font-medium">{client.contact_person}</p>
                </div>
              )}

              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-muted-foreground" />
                <p className="font-medium">{formatPhone(client?.mobile || closure?.mobile)}</p>
              </div>

              {(client?.email || closure?.client_email) && (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <p className="font-medium">{client?.email || closure?.client_email}</p>
                </div>
              )}

              {client?.city && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <p className="font-medium">{client.city}</p>
                </div>
              )}

              {industry?.name && (
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-muted-foreground" />
                  <p className="font-medium">{industry.name}</p>
                </div>
              )}
            </div>

            {/* Service Info */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Category</p>
              <p>{CLIENT_CATEGORY_LABELS[closure?.client_category as keyof typeof CLIENT_CATEGORY_LABELS] || 'N/A'}</p>
            </div>

            {closure?.selected_services && closure.selected_services.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Services</p>
                <div className="flex flex-wrap gap-1">
                  {closure.selected_services.map((service: string, idx: number) => (
                    <StatusBadge key={idx} status={service} variant="muted" />
                  ))}
                </div>
              </div>
            )}

            {closure?.website_url && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Website URL</p>
                <a href={closure.website_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline text-sm">
                  {closure.website_url}
                </a>
              </div>
            )}

            {/* Delivery Notes (Visible to Delivery) */}
            {sla.delivery_notes && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Delivery Notes</p>
                <p className="text-sm text-muted-foreground p-2 bg-muted rounded">{sla.delivery_notes}</p>
              </div>
            )}

            {closure?.remarks && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Remarks</p>
                <p className="text-sm text-muted-foreground">{closure.remarks}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <MainLayout allowedRoles={['admin', 'delivery', 'branch_manager', 'sales_executive']}>
      <div className="mb-6">
        <h1 className="page-header">
          {isDeliveryRole ? 'My Delivery Tasks' : 'Delivery SLA'}
        </h1>
        <p className="page-subtitle">
          {isDeliveryRole ? 'Projects assigned to you' : 'Project delivery tracking'}
        </p>
      </div>

      {/* Stats Cards for Delivery Team */}
      {isDeliveryRole && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {deliveryItems.filter(d => d.delivery_status === 'pending' || !d.delivery_status).length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">In Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-primary">
                {deliveryItems.filter(d => d.delivery_status === 'in_progress').length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-success">
                {deliveryItems.filter(d => d.delivery_status === 'completed' || d.website_live_time).length}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="table-header">Deal</TableHead>
                <TableHead className="table-header">Client</TableHead>
                {/* Hide financial columns for delivery role */}
                {!isDeliveryRole && (
                  <TableHead className="table-header">Payment</TableHead>
                )}
                <TableHead className="table-header">Details</TableHead>
                <TableHead className="table-header">Deadline</TableHead>
                <TableHead className="table-header">Status</TableHead>
                <TableHead className="table-header">Delivery Status</TableHead>
                <TableHead className="table-header">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveryItems.map((sla: any) => (
                <TableRow key={sla.id}>
                  <TableCell className="font-medium">#{sla.closures?.deal_number}</TableCell>
                  <TableCell>
                    <div className="font-medium">{sla.closures?.clients?.business_name || sla.closures?.business_name}</div>
                    <div className="text-xs text-muted-foreground">{formatPhone(sla.closures?.mobile)}</div>
                  </TableCell>
                  {/* Hide payment info for delivery */}
                  {!isDeliveryRole && (
                    <TableCell>
                      <StatusBadge status={sla.payment_received ? 'Received' : 'Pending'} variant={sla.payment_received ? 'success' : 'warning'} />
                    </TableCell>
                  )}
                  <TableCell>
                    <StatusBadge status={sla.details_received ? 'Received' : 'Pending'} variant={sla.details_received ? 'success' : 'warning'} />
                  </TableCell>
                  <TableCell>
                    {sla.deadline && !sla.website_live_time && (
                      <span className={getTimeRemaining(sla.deadline).isOverdue ? 'text-destructive font-medium' : ''}>
                        {formatTimeRemaining(sla.deadline)}
                      </span>
                    )}
                    {sla.website_live_time && formatDateTime(sla.deadline)}
                    {!sla.deadline && (
                      sla.expected_delivery_date ? formatDate(sla.expected_delivery_date) : '-'
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={SLA_STATUS_LABELS[sla.sla_status as keyof typeof SLA_STATUS_LABELS]} variant={getStatusVariant(sla.sla_status)} />
                  </TableCell>
                  <TableCell>
                    {/* Delivery status dropdown for delivery role */}
                    {isDeliveryRole ? (
                      <Select
                        value={sla.delivery_status || 'pending'}
                        onValueChange={(value) => updateDeliveryStatus.mutate({ id: sla.id, status: value })}
                      >
                        <SelectTrigger className="w-[130px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DELIVERY_STATUS_OPTIONS.map(opt => (
                            <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <StatusBadge 
                        status={DELIVERY_STATUS_OPTIONS.find(o => o.value === (sla.delivery_status || 'pending'))?.label || 'Pending'} 
                        variant={getStatusVariant(sla.delivery_status || 'pending')} 
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {/* View Client Details */}
                      <ClientDetailsDialog sla={sla} />

                      {/* Add/Edit Notes for Delivery */}
                      {isDeliveryRole && (
                        <Dialog open={editingNotes === sla.id} onOpenChange={(open) => {
                          if (open) {
                            setEditingNotes(sla.id);
                            setNotesValue(sla.delivery_notes || '');
                          } else {
                            setEditingNotes(null);
                          }
                        }}>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="ghost" title="Add Notes">
                              <MessageSquare className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Delivery Notes</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <Textarea
                                value={notesValue}
                                onChange={(e) => setNotesValue(e.target.value)}
                                placeholder="Add your delivery notes..."
                                className="min-h-[100px]"
                              />
                              <div className="flex justify-end gap-2">
                                <Button variant="outline" onClick={() => setEditingNotes(null)}>Cancel</Button>
                                <Button onClick={() => handleSaveNotes(sla.id)} disabled={updateDeliveryNotes.isPending}>
                                  Save Notes
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}

                      {/* Mark Details Received - Only if payment received and details not received */}
                      {sla.payment_received && !sla.details_received && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => markDetailsReceived.mutate(sla.id)}
                          disabled={markDetailsReceived.isPending}
                        >
                          Mark Details Received
                        </Button>
                      )}

                      {/* Mark Live - Only if started and not live yet */}
                      {sla.start_time && !sla.website_live_time && (
                        <Button 
                          size="sm" 
                          onClick={() => markWebsiteLive.mutate(sla.id)}
                          disabled={markWebsiteLive.isPending}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />Mark Live
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {deliveryItems.length === 0 && (
                <TableRow>
                  <TableCell colSpan={isDeliveryRole ? 7 : 8} className="text-center py-8 text-muted-foreground">
                    {isDeliveryRole ? 'No tasks assigned to you yet.' : 'No SLA items yet.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </MainLayout>
  );
};

export default Delivery;
