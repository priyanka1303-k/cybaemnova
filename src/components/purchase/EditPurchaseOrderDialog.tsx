import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2, Save } from 'lucide-react';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { TEMPLATE_TYPE_LABELS, TEMPLATE_TYPE_ICONS } from '@/hooks/usePOTemplates';
import ServicePOFields, { defaultServiceDetails } from './ServicePOFields';
import AMCPOFields, { defaultAMCDetails } from './AMCPOFields';
import POFreeFormEditor from './POFreeFormEditor';
import { Separator } from '@/components/ui/separator';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: any;
}

const EditPurchaseOrderDialog: React.FC<Props> = ({ open, onOpenChange, order }) => {
  const { updateOrder } = usePurchaseOrders();
  const { vendors } = useVendors();
  const [vendorId, setVendorId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [notes, setNotes] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [items, setItems] = useState<{ name: string; description: string; quantity: number; unit_price: number }[]>([]);
  const [serviceDetails, setServiceDetails] = useState(defaultServiceDetails);
  const [amcDetails, setAmcDetails] = useState(defaultAMCDetails);
  const [customContent, setCustomContent] = useState('');
  const [saving, setSaving] = useState(false);

  const templateType = order?.template_type || 'standard';
  const showItemsTable = templateType !== 'blank';

  useEffect(() => {
    if (order && open) {
      setVendorId(order.vendor_id || '');
      setDeliveryDate(order.delivery_date?.split('T')[0] || '');
      setPaymentTerms(order.payment_terms || '');
      setNotes(order.notes || '');
      setDeliveryAddress(order.delivery_address || '');
      setItems(
        (order.items || []).map((i: any) => ({
          name: i.name || '',
          description: i.description || '',
          quantity: Number(i.quantity) || 1,
          unit_price: Number(i.unit_price) || 0,
        }))
      );
      setServiceDetails(order.service_details || defaultServiceDetails);
      setAmcDetails(order.amc_details || defaultAMCDetails);
      setCustomContent(order.custom_content || '');
    }
  }, [order, open]);

  const subtotal = items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  const taxAmount = Math.round(subtotal * 0.18 * 100) / 100;
  const grandTotal = subtotal + taxAmount;

  const updateItem = (idx: number, field: string, value: any) => {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const finalItems = showItemsTable
        ? items.filter(i => i.name.trim()).map(i => ({
            name: i.name,
            description: i.description,
            quantity: Number(i.quantity),
            unit_price: Number(i.unit_price),
            total: Number(i.quantity) * Number(i.unit_price),
          }))
        : [];

      await updateOrder.mutateAsync({
        id: order.id,
        vendor_id: vendorId,
        total_amount: subtotal,
        tax_amount: taxAmount,
        discount_amount: 0,
        grand_total: grandTotal,
        delivery_date: deliveryDate || null,
        delivery_address: deliveryAddress || null,
        payment_terms: paymentTerms || null,
        notes: notes || null,
        items: finalItems,
        custom_content: templateType === 'blank' ? customContent : null,
        service_details: templateType === 'service' ? serviceDetails : null,
        amc_details: templateType === 'amc' ? amcDetails : null,
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Save className="w-5 h-5 text-primary" />
            Edit PO-{order.po_number}
          </DialogTitle>
          <DialogDescription>
            <span className="text-xs">{TEMPLATE_TYPE_ICONS[templateType]} {TEMPLATE_TYPE_LABELS[templateType] || 'Standard'}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Vendor & Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Vendor</Label>
              <Select value={vendorId} onValueChange={setVendorId}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Select vendor" /></SelectTrigger>
                <SelectContent>
                  {vendors.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.vendor_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Delivery Date</Label>
              <Input type="date" value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} className="h-9" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Payment Terms</Label>
              <Input value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} className="h-9" placeholder="e.g. Net 30" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Delivery Address</Label>
              <Input value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} className="h-9" />
            </div>
          </div>

          {/* Service / AMC specific */}
          {templateType === 'service' && (
            <ServicePOFields details={serviceDetails} onChange={setServiceDetails} />
          )}
          {templateType === 'amc' && (
            <AMCPOFields details={amcDetails} onChange={setAmcDetails} />
          )}

          {/* Free-form editor */}
          {templateType === 'blank' && (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Content</Label>
              <POFreeFormEditor content={customContent} onChange={setCustomContent} />
            </div>
          )}

          {/* Items table */}
          {showItemsTable && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold">Line Items</Label>
                  <Button type="button" variant="outline" size="sm" onClick={() => setItems([...items, { name: '', description: '', quantity: 1, unit_price: 0 }])}>
                    <Plus className="w-3.5 h-3.5 mr-1" />Add Item
                  </Button>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <div className="grid grid-cols-[1fr_1fr_80px_100px_40px] gap-2 p-2 bg-muted/40 text-xs font-medium text-muted-foreground">
                    <span>Item Name</span><span>Description</span><span>Qty</span><span>Unit Price</span><span></span>
                  </div>
                  {items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_1fr_80px_100px_40px] gap-2 p-2 border-t items-center">
                      <Input value={item.name} onChange={e => updateItem(idx, 'name', e.target.value)} className="h-8 text-sm" />
                      <Input value={item.description} onChange={e => updateItem(idx, 'description', e.target.value)} className="h-8 text-sm" />
                      <Input type="number" value={item.quantity} onChange={e => updateItem(idx, 'quantity', Number(e.target.value))} className="h-8 text-sm" />
                      <Input type="number" value={item.unit_price} onChange={e => updateItem(idx, 'unit_price', Number(e.target.value))} className="h-8 text-sm" />
                      <Button type="button" variant="ghost" size="sm" onClick={() => setItems(items.filter((_, i) => i !== idx))} disabled={items.length <= 1}>
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex justify-end">
                  <div className="space-y-1 text-right text-sm">
                    <p className="text-muted-foreground">Subtotal: <span className="font-semibold text-foreground">₹{subtotal.toLocaleString('en-IN')}</span></p>
                    <p className="text-muted-foreground">Tax (18%): <span className="font-semibold text-foreground">₹{taxAmount.toLocaleString('en-IN')}</span></p>
                    <p className="font-bold text-primary">Grand Total: ₹{grandTotal.toLocaleString('en-IN')}</p>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Notes</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Internal notes..." />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !vendorId}>
              <Save className="w-4 h-4 mr-1" />{saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditPurchaseOrderDialog;
