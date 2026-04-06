import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2, FileText, ChevronRight, Link } from 'lucide-react';
import { useForm, useFieldArray } from 'react-hook-form';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { usePurchaseRequests } from '@/hooks/usePurchaseRequests';
import { TEMPLATE_TYPE_LABELS, TEMPLATE_TYPE_ICONS } from '@/hooks/usePOTemplates';
import ServicePOFields, { defaultServiceDetails } from './ServicePOFields';
import AMCPOFields, { defaultAMCDetails } from './AMCPOFields';
import POFreeFormEditor from './POFreeFormEditor';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ItemRow {
  name: string;
  description: string;
  quantity: number;
  unit_price: number;
}

interface FormData {
  vendor_id: string;
  delivery_date: string;
  payment_terms: string;
  notes: string;
  delivery_address: string;
  items: ItemRow[];
  delivery_instructions: string;
  tax_type: string;
}

const TEMPLATE_TYPES = ['standard', 'detailed', 'service', 'amc', 'blank'] as const;
type TemplateType = (typeof TEMPLATE_TYPES)[number];

const TEMPLATE_DESCRIPTIONS: Record<TemplateType, string> = {
  standard: 'Regular product purchase with items table and totals.',
  detailed: 'Complex orders with extended descriptions, tax breakdown, and delivery instructions.',
  service: 'For services like IT support, consulting, with SLA references.',
  amc: 'Annual Maintenance Contracts with contract terms and visit schedules.',
  blank: 'Fully customizable with rich text editor — add any content you need.',
};

const AddPurchaseOrderDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { createOrder } = usePurchaseOrders();
  const { vendors } = useVendors();
  const { requests } = usePurchaseRequests();
  const [vendorId, setVendorId] = useState('');
  const [templateType, setTemplateType] = useState<TemplateType>('standard');
  const [serviceDetails, setServiceDetails] = useState(defaultServiceDetails);
  const [amcDetails, setAmcDetails] = useState(defaultAMCDetails);
  const [customContent, setCustomContent] = useState('');
  const [linkedPRId, setLinkedPRId] = useState('');

  const { register, handleSubmit, reset, control, watch, setValue, formState: { isSubmitting } } = useForm<FormData>({
    defaultValues: {
      vendor_id: '',
      delivery_date: '',
      payment_terms: '',
      notes: '',
      delivery_address: '',
      delivery_instructions: '',
      tax_type: 'gst_18',
      items: [{ name: '', description: '', quantity: 1, unit_price: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watchItems = watch('items');
  const watchTaxType = watch('tax_type');

  const subtotal = (watchItems || []).reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0), 0);
  const taxRate = templateType === 'detailed'
    ? (watchTaxType === 'gst_18' ? 0.18 : watchTaxType === 'gst_12' ? 0.12 : watchTaxType === 'gst_5' ? 0.05 : 0)
    : 0.18;
  const taxAmount = Math.round(subtotal * taxRate * 100) / 100;
  const grandTotal = subtotal + taxAmount;

  const showItemsTable = templateType !== 'blank';

  const onSubmit = async (data: FormData) => {
    const items = showItemsTable
      ? data.items.filter(i => i.name.trim()).map(i => ({
          name: i.name,
          description: i.description,
          quantity: Number(i.quantity),
          unit_price: Number(i.unit_price),
          total: Number(i.quantity) * Number(i.unit_price),
        }))
      : [];

    await createOrder.mutateAsync({
      vendor_id: vendorId,
      purchase_request_id: linkedPRId || null,
      total_amount: subtotal,
      tax_amount: taxAmount,
      discount_amount: 0,
      grand_total: grandTotal,
      delivery_date: data.delivery_date || null,
      delivery_address: data.delivery_address || null,
      payment_terms: data.payment_terms || null,
      notes: data.notes || null,
      items,
      template_type: templateType,
      custom_content: templateType === 'blank' ? customContent : null,
      service_details: templateType === 'service' ? serviceDetails : null,
      amc_details: templateType === 'amc' ? amcDetails : null,
    });
    reset();
    setVendorId('');
    setTemplateType('standard');
    setServiceDetails(defaultServiceDetails);
    setAmcDetails(defaultAMCDetails);
    setCustomContent('');
    setLinkedPRId('');
    onOpenChange(false);
  };

  // Approved PRs available for linking
  const approvedPRs = requests.filter(r => r.status === 'approved');

  const handlePRSelect = (prId: string) => {
    setLinkedPRId(prId);
    const pr = requests.find(r => r.id === prId);
    if (pr) {
      if (pr.vendor_id) setVendorId(pr.vendor_id);
      if (pr.required_date) setValue('delivery_date', pr.required_date.split('T')[0]);
      // Auto-populate items from PR
      setValue('items', [{
        name: pr.item_name,
        description: pr.item_description || '',
        quantity: pr.quantity,
        unit_price: Math.round(pr.estimated_budget / pr.quantity),
      }]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-background border-b px-6 py-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-lg">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <FileText className="w-4 h-4 text-primary" />
              </div>
              New Purchase Order
            </DialogTitle>
            <DialogDescription className="text-xs">
              Select a template and fill in the details to create a new purchase order.
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="px-6 pb-6 space-y-6">
          {/* Step 1: Template Selector */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">1</span>
              <h3 className="text-sm font-semibold">Choose Template</h3>
            </div>
            <div className="grid grid-cols-5 gap-2.5">
              {TEMPLATE_TYPES.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTemplateType(t)}
                  className={`group relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 text-center ${
                    templateType === t
                      ? 'border-primary bg-primary/5 shadow-md shadow-primary/10'
                      : 'border-border hover:border-primary/30 hover:bg-muted/40 hover:shadow-sm'
                  }`}
                >
                  <span className="text-2xl">{TEMPLATE_TYPE_ICONS[t]}</span>
                  <span className={`text-[10px] font-semibold leading-tight transition-colors ${
                    templateType === t ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                  }`}>
                    {TEMPLATE_TYPE_LABELS[t]}
                  </span>
                  {templateType === t && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                      <ChevronRight className="w-2.5 h-2.5 text-primary-foreground" />
                    </div>
                  )}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/30 rounded-lg px-3 py-2">
              <span className="font-semibold text-foreground">{TEMPLATE_TYPE_LABELS[templateType]}:</span>{' '}
              {TEMPLATE_DESCRIPTIONS[templateType]}
            </p>
          </div>

          <Separator />

          {/* Step 2: Vendor & Order Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">2</span>
              <h3 className="text-sm font-semibold">Order Information</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {/* Link to Purchase Request */}
              <div className="col-span-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Link className="w-3 h-3" />Link to Purchase Request
                </Label>
                <Select value={linkedPRId} onValueChange={handlePRSelect}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Link to an approved PR (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {approvedPRs.map(pr => (
                      <SelectItem key={pr.id} value={pr.id}>
                        PR-{pr.request_number} — {pr.item_name} ({pr.quantity} units)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {linkedPRId && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      PR-{requests.find(r => r.id === linkedPRId)?.request_number} linked
                    </Badge>
                    <Button type="button" variant="ghost" size="sm" className="h-5 text-[10px] text-muted-foreground" onClick={() => setLinkedPRId('')}>
                      Unlink
                    </Button>
                  </div>
                )}
              </div>
              <div className="col-span-2">
                <Label className="text-xs font-medium">Vendor <span className="text-destructive">*</span></Label>
                <Select value={vendorId} onValueChange={setVendorId}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select a vendor..." /></SelectTrigger>
                  <SelectContent>
                    {vendors.filter(v => v.is_active).map(v => (
                      <SelectItem key={v.id} value={v.id}>{v.vendor_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-medium">Delivery Date</Label>
                <Input type="date" {...register('delivery_date')} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs font-medium">Payment Terms</Label>
                <Input {...register('payment_terms')} placeholder="e.g. Net 30" className="mt-1" />
              </div>
              <div className="col-span-2">
                <Label className="text-xs font-medium">Delivery Address</Label>
                <Input {...register('delivery_address')} placeholder="Delivery address" className="mt-1" />
              </div>
            </div>
          </div>

          {/* Detailed Extra Fields */}
          {templateType === 'detailed' && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-accent text-accent-foreground text-[10px] font-bold">⚙</span>
                  <h3 className="text-sm font-semibold">Extended Details</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 p-4 rounded-xl border bg-muted/20">
                  <div>
                    <Label className="text-xs font-medium">Tax Type</Label>
                    <Select value={watchTaxType} onValueChange={v => setValue('tax_type', v)}>
                      <SelectTrigger className="mt-1 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gst_18">GST 18%</SelectItem>
                        <SelectItem value="gst_12">GST 12%</SelectItem>
                        <SelectItem value="gst_5">GST 5%</SelectItem>
                        <SelectItem value="no_tax">No Tax</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs font-medium">Delivery Instructions</Label>
                    <Textarea {...register('delivery_instructions')} rows={2} placeholder="Special delivery instructions..." className="mt-1 text-xs" />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Service PO Fields */}
          {templateType === 'service' && (
            <>
              <Separator />
              <ServicePOFields value={serviceDetails} onChange={setServiceDetails} />
            </>
          )}

          {/* AMC PO Fields */}
          {templateType === 'amc' && (
            <>
              <Separator />
              <AMCPOFields value={amcDetails} onChange={setAmcDetails} />
            </>
          )}

          {/* Blank / Free Form Editor */}
          {templateType === 'blank' && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-accent text-accent-foreground text-[10px] font-bold">✏</span>
                  <h3 className="text-sm font-semibold">Custom Content</h3>
                </div>
                <POFreeFormEditor content={customContent} onChange={setCustomContent} />
              </div>
            </>
          )}

          {/* Step 3: Items Table */}
          {showItemsTable && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">3</span>
                    <h3 className="text-sm font-semibold">Line Items</h3>
                  </div>
                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => append({ name: '', description: '', quantity: 1, unit_price: 0 })}>
                    <Plus className="w-3 h-3 mr-1" />Add Item
                  </Button>
                </div>

                {/* Items Header */}
                <div className="hidden md:grid grid-cols-12 gap-2 px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  <div className={templateType === 'detailed' ? 'col-span-3' : 'col-span-4'}>Item Name</div>
                  <div className={templateType === 'detailed' ? 'col-span-4' : 'col-span-3'}>Description</div>
                  <div className="col-span-2 text-center">Quantity</div>
                  <div className="col-span-2 text-center">Unit Price</div>
                  <div className="col-span-1"></div>
                </div>

                <div className="space-y-2">
                  {fields.map((field, index) => {
                    const lineTotal = (Number(watchItems?.[index]?.quantity) || 0) * (Number(watchItems?.[index]?.unit_price) || 0);
                    return (
                      <div key={field.id} className="grid grid-cols-12 gap-2 items-center p-3 rounded-xl border bg-card hover:shadow-sm transition-shadow">
                        <div className={templateType === 'detailed' ? 'col-span-3' : 'col-span-4'}>
                          <Input {...register(`items.${index}.name`)} placeholder="Item name *" className="text-xs h-8" />
                        </div>
                        <div className={templateType === 'detailed' ? 'col-span-4' : 'col-span-3'}>
                          <Input {...register(`items.${index}.description`)} placeholder={templateType === 'detailed' ? 'Detailed description...' : 'Description'} className="text-xs h-8" />
                        </div>
                        <div className="col-span-2">
                          <Input type="number" min={1} {...register(`items.${index}.quantity`, { valueAsNumber: true })} placeholder="Qty" className="text-xs h-8 text-center" />
                        </div>
                        <div className="col-span-2">
                          <Input type="number" min={0} {...register(`items.${index}.unit_price`, { valueAsNumber: true })} placeholder="₹ Price" className="text-xs h-8 text-right" />
                        </div>
                        <div className="col-span-1 flex items-center justify-center gap-1">
                          {fields.length > 1 && (
                            <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive/60 hover:text-destructive" onClick={() => remove(index)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                        {lineTotal > 0 && (
                          <div className="col-span-12 text-right text-[10px] text-muted-foreground pr-10 -mt-1">
                            Line total: <span className="font-semibold text-foreground">₹{lineTotal.toLocaleString('en-IN')}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Totals */}
          {showItemsTable && subtotal > 0 && (
            <div className="flex justify-end">
              <div className="w-64 space-y-1.5 text-sm p-4 rounded-xl bg-muted/30 border">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Tax ({(taxRate * 100).toFixed(0)}%)</span>
                  <span className="tabular-nums">₹{taxAmount.toLocaleString('en-IN')}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-primary text-base">
                  <span>Grand Total</span>
                  <span className="tabular-nums">₹{grandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <Label className="text-xs font-medium">Notes / Remarks</Label>
            <Textarea {...register('notes')} rows={2} placeholder="Add any additional notes..." className="mt-1" />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="px-6">Cancel</Button>
            <Button type="submit" disabled={isSubmitting || !vendorId} className="px-6 shadow-sm">
              {isSubmitting ? (
                <><div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-primary-foreground border-t-transparent mr-2" />Creating...</>
              ) : (
                <><FileText className="w-3.5 h-3.5 mr-2" />Create Purchase Order</>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddPurchaseOrderDialog;
