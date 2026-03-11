import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormData {
  vendor_id: string;
  total_amount: number;
  tax_amount: number;
  discount_amount: number;
  delivery_date: string;
  payment_terms: string;
  notes: string;
}

const AddPurchaseOrderDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { createOrder } = usePurchaseOrders();
  const { vendors } = useVendors();
  const { register, handleSubmit, reset, setValue, watch, formState: { isSubmitting } } = useForm<FormData>({
    defaultValues: { vendor_id: '', total_amount: 0, tax_amount: 0, discount_amount: 0, delivery_date: '', payment_terms: '', notes: '' },
  });

  const total = watch('total_amount') || 0;
  const tax = watch('tax_amount') || 0;
  const discount = watch('discount_amount') || 0;
  const grandTotal = total + tax - discount;

  const onSubmit = async (data: FormData) => {
    await createOrder.mutateAsync({
      vendor_id: data.vendor_id,
      total_amount: data.total_amount,
      tax_amount: data.tax_amount,
      discount_amount: data.discount_amount,
      grand_total: data.total_amount + data.tax_amount - data.discount_amount,
      delivery_date: data.delivery_date || null,
      payment_terms: data.payment_terms || null,
      notes: data.notes || null,
      items: [],
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>New Purchase Order</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Vendor *</Label>
              <Select value={watch('vendor_id')} onValueChange={v => setValue('vendor_id', v)}>
                <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
                <SelectContent>
                  {vendors.filter(v => v.is_active).map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.vendor_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Amount (₹)</Label>
              <Input type="number" min={0} {...register('total_amount', { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Tax (₹)</Label>
              <Input type="number" min={0} {...register('tax_amount', { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Discount (₹)</Label>
              <Input type="number" min={0} {...register('discount_amount', { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Grand Total</Label>
              <Input value={`₹${grandTotal.toLocaleString()}`} disabled />
            </div>
            <div>
              <Label>Delivery Date</Label>
              <Input type="date" {...register('delivery_date')} />
            </div>
            <div>
              <Label>Payment Terms</Label>
              <Input {...register('payment_terms')} placeholder="e.g. Net 30" />
            </div>
            <div className="col-span-2">
              <Label>Notes</Label>
              <Textarea {...register('notes')} rows={2} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting || !watch('vendor_id')}>{isSubmitting ? 'Creating...' : 'Create PO'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddPurchaseOrderDialog;
