import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2, FileText } from 'lucide-react';
import { useForm, useFieldArray } from 'react-hook-form';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { TEMPLATE_TYPE_LABELS, TEMPLATE_TYPE_ICONS } from '@/hooks/usePOTemplates';
import ServicePOFields, { defaultServiceDetails } from './ServicePOFields';
import AMCPOFields, { defaultAMCDetails } from './AMCPOFields';
import POFreeFormEditor from './POFreeFormEditor';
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
  // Detailed extra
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
  const [vendorId, setVendorId] = useState('');
  const [templateType, setTemplateType] = useState<TemplateType>('standard');
  const [serviceDetails, setServiceDetails] = useState(defaultServiceDetails);
  const [amcDetails, setAmcDetails] = useState(defaultAMCDetails);
  const [customContent, setCustomContent] = useState('');

  const { register, handleSubmit, reset, control, watch, formState: { isSubmitting } } = useForm<FormData>({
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

  const subtotal = (watchItems || []).reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0), 0);
  const taxRate = templateType === 'detailed' ? (watch('tax_type') === 'gst_18' ? 0.18 : watch('tax_type') === 'gst_12' ? 0.12 : watch('tax_type') === 'gst_5' ? 0.05 : 0) : 0.18;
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
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            New Purchase Order
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Template Selector */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wide">Select Template</Label>
            <div className="grid grid-cols-5 gap-2">
              {TEMPLATE_TYPES.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTemplateType(t)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border-2 transition-all text-center ${
                    templateType === t
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border hover:border-primary/40 hover:bg-muted/30'
                  }`}
                >
                  <span className="text-lg">{TEMPLATE_TYPE_ICONS[t]}</span>
                  <span className="text-[10px] font-semibold leading-tight">{TEMPLATE_TYPE_LABELS[t]}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Badge variant="outline" className="text-[9px] px-1.5 py-0">{TEMPLATE_TYPE_LABELS[templateType]}</Badge>
              {TEMPLATE_DESCRIPTIONS[templateType]}
            </p>
          </div>

          {/* Common Fields: Vendor, Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label className="text-xs">Vendor *</Label>
              <Select value={vendorId} onValueChange={setVendorId}>
                <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
                <SelectContent>
                  {vendors.filter(v => v.is_active).map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.vendor_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Delivery Date</Label>
              <Input type="date" {...register('delivery_date')} />
            </div>
            <div>
              <Label className="text-xs">Payment Terms</Label>
              <Input {...register('payment_terms')} placeholder="e.g. Net 30" />
            </div>
            <div className="col-span-2">
              <Label className="text-xs">Delivery Address</Label>
              <Input {...register('delivery_address')} placeholder="Delivery address" />
            </div>
          </div>

          {/* Detailed: Extra fields */}
          {templateType === 'detailed' && (
            <div className="grid grid-cols-2 gap-3 p-3 rounded-md border bg-muted/10">
              <h4 className="col-span-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Extended Details</h4>
              <div>
                <Label className="text-xs">Tax Type</Label>
                <Select value={watch('tax_type')} onValueChange={v => {/* setValue handled by register */ }}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gst_18">GST 18%</SelectItem>
                    <SelectItem value="gst_12">GST 12%</SelectItem>
                    <SelectItem value="gst_5">GST 5%</SelectItem>
                    <SelectItem value="no_tax">No Tax</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Delivery Instructions</Label>
                <Textarea {...register('delivery_instructions')} rows={2} placeholder="Special delivery instructions..." className="text-xs" />
              </div>
            </div>
          )}

          {/* Service PO Fields */}
          {templateType === 'service' && (
            <ServicePOFields value={serviceDetails} onChange={setServiceDetails} />
          )}

          {/* AMC PO Fields */}
          {templateType === 'amc' && (
            <AMCPOFields value={amcDetails} onChange={setAmcDetails} />
          )}

          {/* Blank / Free Form Editor */}
          {templateType === 'blank' && (
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wide">Custom Content</Label>
              <POFreeFormEditor content={customContent} onChange={setCustomContent} />
            </div>
          )}

          {/* Items Table (all except blank) */}
          {showItemsTable && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs font-semibold uppercase tracking-wide">Items</Label>
                <Button type="button" size="sm" variant="outline" onClick={() => append({ name: '', description: '', quantity: 1, unit_price: 0 })}>
                  <Plus className="w-3 h-3 mr-1" />Add Item
                </Button>
              </div>
              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-12 gap-2 items-start p-2 rounded border bg-muted/20">
                    <div className={templateType === 'detailed' ? 'col-span-3' : 'col-span-4'}>
                      <Input {...register(`items.${index}.name`)} placeholder="Item name *" className="text-xs" />
                    </div>
                    <div className={templateType === 'detailed' ? 'col-span-4' : 'col-span-3'}>
                      <Input {...register(`items.${index}.description`)} placeholder={templateType === 'detailed' ? 'Detailed description...' : 'Description'} className="text-xs" />
                    </div>
                    <div className="col-span-2">
                      <Input type="number" min={1} {...register(`items.${index}.quantity`, { valueAsNumber: true })} placeholder="Qty" className="text-xs" />
                    </div>
                    <div className="col-span-2">
                      <Input type="number" min={0} {...register(`items.${index}.unit_price`, { valueAsNumber: true })} placeholder="Price" className="text-xs" />
                    </div>
                    <div className="col-span-1 flex items-center justify-center">
                      {fields.length > 1 && (
                        <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive" onClick={() => remove(index)}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                    <div className="col-span-12 text-right text-[10px] text-muted-foreground pr-10">
                      Line total: ₹{((Number(watchItems?.[index]?.quantity) || 0) * (Number(watchItems?.[index]?.unit_price) || 0)).toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Totals */}
          {showItemsTable && (
            <div className="flex justify-end">
              <div className="w-56 space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Tax ({(taxRate * 100).toFixed(0)}%)</span><span>₹{taxAmount.toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between font-bold border-t pt-1 text-primary"><span>Grand Total</span><span>₹{grandTotal.toLocaleString('en-IN')}</span></div>
              </div>
            </div>
          )}

          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea {...register('notes')} rows={2} />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting || !vendorId}>
              {isSubmitting ? 'Creating...' : 'Create PO'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddPurchaseOrderDialog;
