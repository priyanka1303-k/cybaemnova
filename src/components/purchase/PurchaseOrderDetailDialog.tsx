import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { TEMPLATE_TYPE_LABELS, TEMPLATE_TYPE_ICONS } from '@/hooks/usePOTemplates';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent } from '@/components/ui/card';
import { Check, X, Download, Eye, Send, Clock, ChevronRight, FileText, Building2, CalendarDays, CreditCard, Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { usePOApprovals } from '@/hooks/usePOApprovals';
import { PO_STATUS_LABELS } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { useOrganizationProfile } from '@/hooks/useOrganizationProfile';
import { generatePurchaseOrderHtml, previewPurchaseOrder, downloadPurchaseOrderPdf, type POPdfData, type POPdfItem } from '@/lib/purchaseOrderPdf';
import AssignedUsersSection from '@/components/shared/AssignedUsersSection';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGoodsReceived, GRN_STATUS_LABELS } from '@/hooks/useGoodsReceived';
import { usePurchasePayments, PAYMENT_STATUS_LABELS } from '@/hooks/usePurchasePayments';
import { usePurchaseRequests, PR_STATUS_LABELS } from '@/hooks/usePurchaseRequests';
import LinkedRecordsSection from './LinkedRecordsSection';
import ProcurementLifecycleBar from './ProcurementLifecycleBar';

interface PurchaseOrder {
  id: string;
  po_number: number;
  grand_total: number;
  total_amount: number;
  tax_amount: number;
  discount_amount: number;
  status: string;
  payment_status: string;
  delivery_date: string | null;
  delivery_address: string | null;
  payment_terms: string | null;
  notes: string | null;
  items: any[];
  vendor_id: string;
  created_by: string;
  created_at: string;
  approved_by: string | null;
  approved_at: string | null;
  vendor?: { vendor_name: string } | null;
  creator?: { full_name: string } | null;
  template_type?: string | null;
  custom_content?: string | null;
  service_details?: Record<string, string> | null;
  amc_details?: Record<string, string> | null;
  purchase_request_id?: string | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: PurchaseOrder | null;
}

const EXTENDED_STATUSES: Record<string, string> = {
  ...PO_STATUS_LABELS,
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  rejected: 'Rejected',
  closed: 'Closed',
};

const statusVariant = (s: string): 'default' | 'destructive' | 'secondary' | 'outline' => {
  if (['approved', 'delivered', 'closed'].includes(s)) return 'default';
  if (['rejected', 'cancelled'].includes(s)) return 'destructive';
  if (['pending_approval', 'draft'].includes(s)) return 'outline';
  return 'secondary';
};

const NEXT_STATUSES: Record<string, string[]> = {
  approved: ['sent'],
  sent: ['acknowledged'],
  acknowledged: ['in_transit'],
  in_transit: ['delivered'],
  delivered: ['closed'],
};

const PurchaseOrderDetailDialog: React.FC<Props> = ({ open, onOpenChange, order }) => {
  const { approvals, history, submitForApproval, approveLevel, rejectLevel, updatePOStatus } = usePOApprovals(order?.id);
  const { vendors } = useVendors();
  const { orgProfile } = useOrganizationProfile();
  const { toast } = useToast();
  const { grns } = useGoodsReceived();
  const { payments } = usePurchasePayments();
  const { requests } = usePurchaseRequests();
  const [approvalComment] = useState('');
  const [rejectComment, setRejectComment] = useState('');
  const [showReject, setShowReject] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  if (!order) return null;

  const vendor = vendors.find(v => v.id === order.vendor_id);
  const nextStatuses = NEXT_STATUSES[order.status] || [];
  const templateType = order.template_type || 'standard';

  // Linked records
  const linkedPR = order.purchase_request_id ? requests.find(r => r.id === order.purchase_request_id) : null;
  const linkedGRNs = grns.filter(g => g.purchase_order_id === order.id);
  const linkedPayments = payments.filter(p => p.purchase_order_id === order.id);

  const linkedRecords = [
    ...(linkedPR ? [{
      id: linkedPR.id,
      type: 'purchase_request' as const,
      label: 'Purchase Request',
      number: `PR-${linkedPR.request_number}`,
      status: PR_STATUS_LABELS[linkedPR.status] || linkedPR.status,
      statusVariant: 'outline' as 'outline',
      amount: linkedPR.estimated_budget,
      date: linkedPR.created_at,
    }] : []),
    ...linkedGRNs.map(g => ({
      id: g.id,
      type: 'grn' as const,
      label: 'GRN',
      number: `GRN-${g.grn_number}`,
      status: GRN_STATUS_LABELS[g.status] || g.status,
      statusVariant: (g.status === 'verified' ? 'default' : 'outline') as 'default' | 'outline',
      date: g.received_date,
      vendor: g.vendor?.vendor_name,
    })),
    ...linkedPayments.map(p => ({
      id: p.id,
      type: 'payment' as const,
      label: 'Payment',
      number: `PAY-${p.payment_number}`,
      status: PAYMENT_STATUS_LABELS[p.status] || p.status,
      statusVariant: (p.status === 'paid' ? 'default' : 'outline') as 'default' | 'outline',
      amount: Number(p.paid_amount),
      date: p.created_at,
    })),
  ];

  const buildPdfData = (): POPdfData => {
    const items: POPdfItem[] = (order.items || []).map((item: any) => ({
      name: item.name || item.item_name || 'Item',
      description: item.description || '',
      quantity: Number(item.quantity) || 1,
      unit_price: Number(item.unit_price) || 0,
      total: Number(item.total) || (Number(item.quantity) || 1) * (Number(item.unit_price) || 0),
    }));

    return {
      poNumber: `PO-${order.po_number}`,
      poDate: format(new Date(order.created_at), 'dd MMM yyyy'),
      deliveryDate: order.delivery_date ? format(new Date(order.delivery_date), 'dd MMM yyyy') : undefined,
      paymentTerms: order.payment_terms || undefined,
      notes: order.notes || undefined,
      status: order.status,
      templateType,
      companyName: orgProfile?.company_name || 'Company',
      companyLogo: orgProfile?.logo_url || undefined,
      companyAddress: [orgProfile?.address_line1, orgProfile?.city, orgProfile?.state, orgProfile?.country].filter(Boolean).join(', ') || undefined,
      companyEmail: orgProfile?.primary_email || undefined,
      companyPhone: orgProfile?.primary_phone || undefined,
      companyWebsite: orgProfile?.website || undefined,
      companyGst: orgProfile?.gst_number || undefined,
      brandColor: orgProfile?.brand_color_primary || undefined,
      vendorName: vendor?.vendor_name || order.vendor?.vendor_name || 'Vendor',
      vendorAddress: vendor?.address || undefined,
      vendorCity: vendor?.city || undefined,
      vendorCountry: vendor?.country || undefined,
      vendorEmail: vendor?.email || undefined,
      vendorPhone: vendor?.phone || undefined,
      vendorGst: vendor?.gst_number || undefined,
      vendorContactPerson: vendor?.contact_person || undefined,
      items,
      subtotal: Number(order.total_amount) || 0,
      taxAmount: Number(order.tax_amount) || 0,
      discountAmount: Number(order.discount_amount) || 0,
      grandTotal: Number(order.grand_total) || 0,
      currency: 'INR',
      customContent: order.custom_content || undefined,
      serviceDetails: (order.service_details as Record<string, string>) || undefined,
      amcDetails: (order.amc_details as Record<string, string>) || undefined,
    };
  };

  const handleSendEmail = async () => {
    if (!vendor?.email) {
      toast({ title: 'No vendor email', description: 'This vendor has no email address configured.', variant: 'destructive' });
      return;
    }
    setSendingEmail(true);
    try {
      const pdfData = buildPdfData();
      const html = generatePurchaseOrderHtml(pdfData);
      const { error } = await supabase.functions.invoke('send-po-email', {
        body: {
          vendorEmail: vendor.email,
          vendorName: vendor.vendor_name,
          poNumber: `PO-${order.po_number}`,
          poHtml: html,
          grandTotal: order.grand_total,
          companyName: orgProfile?.company_name || 'Company',
        },
      });
      if (error) throw error;

      if (order.status === 'approved') {
        await updatePOStatus.mutateAsync({
          poId: order.id,
          fromStatus: order.status,
          toStatus: 'sent',
          comments: `Sent to vendor via email: ${vendor.email}`,
        });
      }

      toast({ title: 'Email sent', description: `PO sent to ${vendor.email}` });
    } catch (e: any) {
      toast({ title: 'Send failed', description: e.message, variant: 'destructive' });
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-background border-b px-6 py-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/10">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-lg font-bold">PO-{order.po_number}</span>
                  <Badge variant={statusVariant(order.status)} className="text-[10px] font-medium">
                    {EXTENDED_STATUSES[order.status] || order.status}
                  </Badge>
                  <Badge variant="outline" className="text-[9px] gap-1">
                    {TEMPLATE_TYPE_ICONS[templateType]} {TEMPLATE_TYPE_LABELS[templateType] || 'Standard'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Created {format(new Date(order.created_at), 'dd MMM yyyy, hh:mm a')} by {order.creator?.full_name || 'System'}
                </p>
              </div>
            </DialogTitle>
          </DialogHeader>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 mt-3">
            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => previewPurchaseOrder(buildPdfData())}>
              <Eye className="w-3.5 h-3.5 mr-1.5" />Preview
            </Button>
            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => downloadPurchaseOrderPdf(buildPdfData())}>
              <Download className="w-3.5 h-3.5 mr-1.5" />Download PDF
            </Button>
            {vendor?.email && ['approved', 'sent'].includes(order.status) && (
              <Button size="sm" className="h-8 text-xs" onClick={handleSendEmail} disabled={sendingEmail}>
                <Send className="w-3.5 h-3.5 mr-1.5" />{sendingEmail ? 'Sending...' : 'Email to Vendor'}
              </Button>
            )}
            {order.status === 'draft' && (
              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={() => submitForApproval.mutateAsync({ poId: order.id, grandTotal: Number(order.grand_total) })}
                disabled={submitForApproval.isPending}
              >
                <Send className="w-3.5 h-3.5 mr-1.5" />
                {submitForApproval.isPending ? 'Submitting...' : 'Submit for Approval'}
              </Button>
            )}
            {nextStatuses.length > 0 && nextStatuses.map(s => (
              <Button
                key={s}
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={() => updatePOStatus.mutateAsync({ poId: order.id, fromStatus: order.status, toStatus: s })}
                disabled={updatePOStatus.isPending}
              >
                <ChevronRight className="w-3 h-3 mr-1" />{EXTENDED_STATUSES[s] || s}
              </Button>
            ))}
          </div>
        </div>

        {/* Lifecycle Bar */}
        <div className="px-6 pt-4">
          <ProcurementLifecycleBar
            purchaseRequestLinked={!!linkedPR}
            poStatus={order.status}
            grnCount={linkedGRNs.length}
            paymentCount={linkedPayments.length}
          />
        </div>

        {/* Body - Tabbed Content */}
        <div className="px-6 pb-6 pt-4">
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="w-full justify-start bg-muted/30 mb-4">
              <TabsTrigger value="details" className="text-xs">Details</TabsTrigger>
              <TabsTrigger value="linked" className="text-xs">
                Linked Records
                {linkedRecords.length > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-[9px] font-bold">
                    {linkedRecords.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="approvals" className="text-xs">
                Approvals
                {approvals.filter(a => a.status === 'pending').length > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-warning text-warning-foreground text-[9px] font-bold">
                    {approvals.filter(a => a.status === 'pending').length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="timeline" className="text-xs">Timeline</TabsTrigger>
              <TabsTrigger value="team" className="text-xs">Team</TabsTrigger>
            </TabsList>

            {/* Details Tab */}
            <TabsContent value="details" className="space-y-5 mt-0">
              {/* Info Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Vendor', value: order.vendor?.vendor_name || '—', icon: Building2, color: 'text-foreground' },
                  { label: 'Grand Total', value: `₹${Number(order.grand_total).toLocaleString('en-IN')}`, icon: CreditCard, color: 'text-primary' },
                  { label: 'Delivery Date', value: order.delivery_date ? format(new Date(order.delivery_date), 'dd MMM yyyy') : '—', icon: CalendarDays, color: 'text-foreground' },
                  { label: 'Payment', value: order.payment_status, icon: CreditCard, color: order.payment_status === 'paid' ? 'text-success' : 'text-warning' },
                ].map(info => (
                  <Card key={info.label} className="border shadow-none">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <info.icon className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{info.label}</span>
                      </div>
                      <p className={`text-sm font-semibold capitalize ${info.color}`}>{info.value}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Template-Specific Sections */}
              {templateType === 'service' && order.service_details && (
                <Card className="border shadow-none">
                  <CardContent className="p-4">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <Pencil className="w-3 h-3" /> Service Details
                    </h4>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                      {Object.entries(order.service_details as Record<string, string>).filter(([, v]) => v).map(([k, v]) => (
                        <div key={k} className="flex flex-col">
                          <span className="text-[10px] text-muted-foreground capitalize">{k.replace(/_/g, ' ')}</span>
                          <span className="text-xs font-medium">{v}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {templateType === 'amc' && order.amc_details && (
                <Card className="border shadow-none">
                  <CardContent className="p-4">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <Pencil className="w-3 h-3" /> AMC Details
                    </h4>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                      {Object.entries(order.amc_details as Record<string, string>).filter(([, v]) => v).map(([k, v]) => (
                        <div key={k} className="flex flex-col">
                          <span className="text-[10px] text-muted-foreground capitalize">{k.replace(/_/g, ' ')}</span>
                          <span className="text-xs font-medium">{v}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {templateType === 'blank' && order.custom_content && (
                <Card className="border shadow-none">
                  <CardContent className="p-4">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Custom Content</h4>
                    <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: order.custom_content }} />
                  </CardContent>
                </Card>
              )}

              {/* Items Table */}
              {order.items && order.items.length > 0 && (
                <Card className="border shadow-none overflow-hidden">
                  <CardContent className="p-0">
                    <div className="px-4 py-3 border-b bg-muted/20">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Line Items ({order.items.length})</h4>
                    </div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/10">
                          <th className="text-left px-4 py-2.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider w-8">#</th>
                          <th className="text-left px-4 py-2.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Item</th>
                          <th className="text-center px-4 py-2.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider w-16">Qty</th>
                          <th className="text-right px-4 py-2.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider w-24">Price</th>
                          <th className="text-right px-4 py-2.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider w-24">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.items.map((item: any, i: number) => (
                          <tr key={i} className="border-b last:border-0 hover:bg-muted/5">
                            <td className="px-4 py-2.5 text-xs text-muted-foreground">{i + 1}</td>
                            <td className="px-4 py-2.5">
                              <div className="font-medium text-xs">{item.name || item.item_name}</div>
                              {item.description && <div className="text-[10px] text-muted-foreground mt-0.5">{item.description}</div>}
                            </td>
                            <td className="text-center px-4 py-2.5 text-xs tabular-nums">{item.quantity}</td>
                            <td className="text-right px-4 py-2.5 text-xs tabular-nums">₹{Number(item.unit_price).toLocaleString('en-IN')}</td>
                            <td className="text-right px-4 py-2.5 text-xs font-semibold tabular-nums">₹{Number(item.total || (item.quantity * item.unit_price)).toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {/* Totals Footer */}
                    <div className="border-t bg-muted/10 px-4 py-3">
                      <div className="flex justify-end">
                        <div className="w-64 space-y-1 text-xs">
                          <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span className="tabular-nums">₹{Number(order.total_amount).toLocaleString('en-IN')}</span></div>
                          <div className="flex justify-between text-muted-foreground"><span>Tax</span><span className="tabular-nums">₹{Number(order.tax_amount).toLocaleString('en-IN')}</span></div>
                          {Number(order.discount_amount) > 0 && <div className="flex justify-between text-destructive"><span>Discount</span><span className="tabular-nums">-₹{Number(order.discount_amount).toLocaleString('en-IN')}</span></div>}
                          <Separator className="my-1" />
                          <div className="flex justify-between font-bold text-sm text-primary"><span>Grand Total</span><span className="tabular-nums">₹{Number(order.grand_total).toLocaleString('en-IN')}</span></div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Notes */}
              {order.notes && (
                <Card className="border shadow-none">
                  <CardContent className="p-4">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Notes</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{order.notes}</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Linked Records Tab */}
            <TabsContent value="linked" className="mt-0">
              <LinkedRecordsSection records={linkedRecords} emptyMessage="No linked records. Link a Purchase Request, GRN, or Payment to this PO." />
            </TabsContent>

            {/* Approvals Tab */}
            <TabsContent value="approvals" className="space-y-4 mt-0">
              {approvals.length === 0 ? (
                <div className="text-center py-12">
                  <div className="p-3 rounded-full bg-muted inline-flex mb-3">
                    <Check className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">No approval workflow configured for this PO.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {approvals.map(a => (
                    <Card key={a.id} className="border shadow-none">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                              a.status === 'approved' ? 'bg-success/10 text-success' :
                              a.status === 'rejected' ? 'bg-destructive/10 text-destructive' :
                              'bg-warning/10 text-warning'
                            }`}>
                              {a.status === 'approved' ? <Check className="w-4 h-4" /> : a.status === 'rejected' ? <X className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                            </div>
                            <div>
                              <p className="text-xs font-semibold">Level {a.level_order} Approval</p>
                              <p className="text-[10px] text-muted-foreground">
                                {a.approver?.full_name || (a.status === 'pending' ? 'Awaiting approval' : '—')}
                                {a.acted_at && ` • ${format(new Date(a.acted_at), 'dd MMM yyyy, HH:mm')}`}
                              </p>
                              {a.comments && <p className="text-[10px] text-muted-foreground mt-1 italic bg-muted/30 rounded px-2 py-1">{a.comments}</p>}
                            </div>
                          </div>
                          {a.status === 'pending' && (
                            <div className="flex gap-2">
                              {showReject === a.id ? (
                                <div className="flex flex-col gap-2 items-end">
                                  <Textarea
                                    value={rejectComment}
                                    onChange={e => setRejectComment(e.target.value)}
                                    placeholder="Reason for rejection..."
                                    className="text-xs h-16 w-52"
                                  />
                                  <div className="flex gap-2">
                                    <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => setShowReject(null)}>Cancel</Button>
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      className="text-xs h-7"
                                      disabled={!rejectComment.trim()}
                                      onClick={() => {
                                        rejectLevel.mutateAsync({ approvalId: a.id, poId: order.id, comments: rejectComment });
                                        setShowReject(null);
                                        setRejectComment('');
                                      }}
                                    >
                                      Confirm Reject
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-xs h-8 text-success border-success/30 hover:bg-success/5"
                                    onClick={() => approveLevel.mutateAsync({ approvalId: a.id, poId: order.id, comments: approvalComment || undefined })}
                                  >
                                    <Check className="w-3.5 h-3.5 mr-1" />Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-xs h-8 text-destructive border-destructive/30 hover:bg-destructive/5"
                                    onClick={() => setShowReject(a.id)}
                                  >
                                    <X className="w-3.5 h-3.5 mr-1" />Reject
                                  </Button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Timeline Tab */}
            <TabsContent value="timeline" className="mt-0">
              {history.length === 0 ? (
                <div className="text-center py-12">
                  <div className="p-3 rounded-full bg-muted inline-flex mb-3">
                    <Clock className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">No status changes recorded yet.</p>
                </div>
              ) : (
                <div className="relative pl-8 space-y-4">
                  <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-border" />
                  {history.map((h, i) => (
                    <div key={h.id} className="relative">
                      <div className={`absolute -left-5 w-4 h-4 rounded-full border-2 ${
                        i === history.length - 1
                          ? 'bg-primary border-primary shadow-sm shadow-primary/20'
                          : 'bg-background border-muted-foreground/20'
                      }`} />
                      <Card className="border shadow-none">
                        <CardContent className="p-3">
                          <div className="flex items-center gap-2 mb-1">
                            {h.from_status && (
                              <>
                                <Badge variant="outline" className="text-[9px] py-0 px-1.5">{EXTENDED_STATUSES[h.from_status] || h.from_status}</Badge>
                                <ChevronRight className="w-3 h-3 text-muted-foreground" />
                              </>
                            )}
                            <Badge variant="secondary" className="text-[9px] py-0 px-1.5">{EXTENDED_STATUSES[h.to_status] || h.to_status}</Badge>
                          </div>
                          <p className="text-[10px] text-muted-foreground">
                            {h.changer?.full_name || 'System'} • {format(new Date(h.created_at), 'dd MMM yyyy, HH:mm')}
                          </p>
                          {h.comments && <p className="text-[10px] text-muted-foreground italic mt-1 bg-muted/30 rounded px-2 py-1">{h.comments}</p>}
                        </CardContent>
                      </Card>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Team Tab */}
            <TabsContent value="team" className="mt-0">
              <AssignedUsersSection entityType="purchase_order" entityId={order.id} />
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PurchaseOrderDetailDialog;
