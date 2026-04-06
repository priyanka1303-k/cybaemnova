import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { TEMPLATE_TYPE_LABELS } from '@/hooks/usePOTemplates';
import { Separator } from '@/components/ui/separator';
import { Check, X, Download, Eye, Send, Clock, ChevronRight, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { usePOApprovals } from '@/hooks/usePOApprovals';
import { PO_STATUS_LABELS } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { useOrganizationProfile } from '@/hooks/useOrganizationProfile';
import { generatePurchaseOrderHtml, previewPurchaseOrder, downloadPurchaseOrderPdf, type POPdfData, type POPdfItem } from '@/lib/purchaseOrderPdf';
import AssignedUsersSection from '@/components/shared/AssignedUsersSection';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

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

const statusColor = (s: string) => {
  if (['approved', 'delivered', 'closed'].includes(s)) return 'default';
  if (['rejected', 'cancelled'].includes(s)) return 'destructive';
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
  const [approvalComment] = useState('');
  const [rejectComment, setRejectComment] = useState('');
  const [showReject, setShowReject] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  if (!order) return null;

  const vendor = vendors.find(v => v.id === order.vendor_id);
  const nextStatuses = NEXT_STATUSES[order.status] || [];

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
      templateType: order.template_type || 'standard',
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

      // Update status to 'sent' if currently approved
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
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-primary" />
            PO-{order.po_number}
            <Badge variant={statusColor(order.status) as any} className="text-[10px] ml-2">
              {EXTENDED_STATUSES[order.status] || order.status}
            </Badge>
            {order.template_type && order.template_type !== 'standard' && (
              <Badge variant="outline" className="text-[9px] ml-1">
                {TEMPLATE_TYPE_LABELS[order.template_type] || order.template_type}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Quick Info */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground text-xs">Vendor</span>
              <p className="font-medium">{order.vendor?.vendor_name || '—'}</p>
            </div>
            <div>
              <span className="text-muted-foreground text-xs">Grand Total</span>
              <p className="font-medium">₹{Number(order.grand_total).toLocaleString('en-IN')}</p>
            </div>
            <div>
              <span className="text-muted-foreground text-xs">Delivery</span>
              <p className="font-medium">{order.delivery_date ? format(new Date(order.delivery_date), 'dd MMM yyyy') : '—'}</p>
            </div>
            <div>
              <span className="text-muted-foreground text-xs">Payment</span>
              <Badge variant="outline" className="text-[10px] capitalize">{order.payment_status}</Badge>
            </div>
          </div>

          {/* Service Details */}
          {order.template_type === 'service' && order.service_details && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Service Details</h4>
              <div className="border rounded-md p-3 bg-muted/10 space-y-1.5 text-xs">
                {Object.entries(order.service_details as Record<string, string>).filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <span className="text-muted-foreground capitalize min-w-[120px]">{k.replace(/_/g, ' ')}:</span>
                    <span className="font-medium">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AMC Details */}
          {order.template_type === 'amc' && order.amc_details && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">AMC Details</h4>
              <div className="border rounded-md p-3 bg-muted/10 space-y-1.5 text-xs">
                {Object.entries(order.amc_details as Record<string, string>).filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <span className="text-muted-foreground capitalize min-w-[120px]">{k.replace(/_/g, ' ')}:</span>
                    <span className="font-medium">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Custom Content (Blank template) */}
          {order.template_type === 'blank' && order.custom_content && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Custom Content</h4>
              <div className="border rounded-md p-4 prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: order.custom_content }} />
            </div>
          )}

          {/* Items Table */}
          {order.items && order.items.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Items</h4>
              <div className="border rounded-md overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left px-3 py-2 text-xs font-medium">#</th>
                      <th className="text-left px-3 py-2 text-xs font-medium">Item</th>
                      <th className="text-center px-3 py-2 text-xs font-medium">Qty</th>
                      <th className="text-right px-3 py-2 text-xs font-medium">Price</th>
                      <th className="text-right px-3 py-2 text-xs font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item: any, i: number) => (
                      <tr key={i} className="border-t">
                        <td className="px-3 py-2 text-xs text-muted-foreground">{i + 1}</td>
                        <td className="px-3 py-2">
                          <div className="font-medium text-xs">{item.name || item.item_name}</div>
                          {item.description && <div className="text-[10px] text-muted-foreground">{item.description}</div>}
                        </td>
                        <td className="text-center px-3 py-2 text-xs">{item.quantity}</td>
                        <td className="text-right px-3 py-2 text-xs">₹{Number(item.unit_price).toLocaleString('en-IN')}</td>
                        <td className="text-right px-3 py-2 text-xs font-medium">₹{Number(item.total || (item.quantity * item.unit_price)).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-64 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>₹{Number(order.total_amount).toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>₹{Number(order.tax_amount).toLocaleString('en-IN')}</span></div>
              {Number(order.discount_amount) > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span className="text-destructive">-₹{Number(order.discount_amount).toLocaleString('en-IN')}</span></div>}
              <Separator />
              <div className="flex justify-between font-bold text-primary"><span>Grand Total</span><span>₹{Number(order.grand_total).toLocaleString('en-IN')}</span></div>
            </div>
          </div>

          <Separator />

          {/* Approval Section */}
          {(approvals.length > 0 || order.status === 'draft') && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-3">Approvals</h4>
              {order.status === 'draft' && (
                <Button
                  size="sm"
                  onClick={() => submitForApproval.mutateAsync({ poId: order.id, grandTotal: Number(order.grand_total) })}
                  disabled={submitForApproval.isPending}
                  className="mb-3"
                >
                  <Send className="w-3 h-3 mr-1" />
                  {submitForApproval.isPending ? 'Submitting...' : 'Submit for Approval'}
                </Button>
              )}
              <div className="space-y-2">
                {approvals.map(a => (
                  <div key={a.id} className="flex items-center justify-between p-3 rounded-md border bg-card">
                    <div className="flex items-center gap-2">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${a.status === 'approved' ? 'bg-green-100 text-green-700' : a.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {a.status === 'approved' ? <Check className="w-3 h-3" /> : a.status === 'rejected' ? <X className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      </div>
                      <div>
                        <p className="text-xs font-medium">Level {a.level_order}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {a.approver?.full_name || (a.status === 'pending' ? 'Awaiting approval' : '—')}
                          {a.acted_at && ` • ${format(new Date(a.acted_at), 'dd MMM, HH:mm')}`}
                        </p>
                        {a.comments && <p className="text-[10px] text-muted-foreground mt-1 italic">{a.comments}</p>}
                      </div>
                    </div>
                    {a.status === 'pending' && (
                      <div className="flex gap-1">
                        {showReject === a.id ? (
                          <div className="flex flex-col gap-1 items-end">
                            <Textarea
                              value={rejectComment}
                              onChange={e => setRejectComment(e.target.value)}
                              placeholder="Reason for rejection..."
                              className="text-xs h-16 w-48"
                            />
                            <div className="flex gap-1">
                              <Button size="sm" variant="outline" className="text-[10px] h-6" onClick={() => setShowReject(null)}>Cancel</Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="text-[10px] h-6"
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
                              className="text-[10px] h-7 text-green-600 border-green-200 hover:bg-green-50"
                              onClick={() => approveLevel.mutateAsync({ approvalId: a.id, poId: order.id, comments: approvalComment || undefined })}
                            >
                              <Check className="w-3 h-3 mr-1" />Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-[10px] h-7 text-red-600 border-red-200 hover:bg-red-50"
                              onClick={() => setShowReject(a.id)}
                            >
                              <X className="w-3 h-3 mr-1" />Reject
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Status Timeline */}
          {history.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-3">Status Timeline</h4>
              <div className="relative pl-6 space-y-3">
                <div className="absolute left-2 top-1 bottom-1 w-px bg-border" />
                {history.map((h, i) => (
                  <div key={h.id} className="relative">
                    <div className={`absolute -left-4 w-3 h-3 rounded-full border-2 ${i === history.length - 1 ? 'bg-primary border-primary' : 'bg-background border-muted-foreground/30'}`} />
                    <div className="text-xs">
                      <div className="flex items-center gap-1.5">
                        {h.from_status && (
                          <>
                            <Badge variant="outline" className="text-[9px] py-0 px-1">{EXTENDED_STATUSES[h.from_status] || h.from_status}</Badge>
                            <ChevronRight className="w-3 h-3 text-muted-foreground" />
                          </>
                        )}
                        <Badge variant="secondary" className="text-[9px] py-0 px-1">{EXTENDED_STATUSES[h.to_status] || h.to_status}</Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {h.changer?.full_name || 'System'} • {format(new Date(h.created_at), 'dd MMM yyyy, HH:mm')}
                      </p>
                      {h.comments && <p className="text-[10px] text-muted-foreground italic mt-0.5">{h.comments}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Status Update */}
          {nextStatuses.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Update Status</h4>
              <div className="flex gap-2">
                {nextStatuses.map(s => (
                  <Button
                    key={s}
                    size="sm"
                    variant="outline"
                    onClick={() => updatePOStatus.mutateAsync({ poId: order.id, fromStatus: order.status, toStatus: s })}
                    disabled={updatePOStatus.isPending}
                  >
                    {EXTENDED_STATUSES[s] || s}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => previewPurchaseOrder(buildPdfData())}>
              <Eye className="w-3 h-3 mr-1" />Preview
            </Button>
            <Button size="sm" variant="outline" onClick={() => downloadPurchaseOrderPdf(buildPdfData())}>
              <Download className="w-3 h-3 mr-1" />Download PDF
            </Button>
            {vendor?.email && ['approved', 'sent'].includes(order.status) && (
              <Button size="sm" onClick={handleSendEmail} disabled={sendingEmail}>
                <Send className="w-3 h-3 mr-1" />{sendingEmail ? 'Sending...' : 'Email to Vendor'}
              </Button>
            )}
          </div>

          <AssignedUsersSection entityType="purchase_order" entityId={order.id} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PurchaseOrderDetailDialog;
