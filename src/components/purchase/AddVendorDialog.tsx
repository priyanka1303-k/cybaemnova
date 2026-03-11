import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { useVendors, VENDOR_CATEGORY_LABELS } from '@/hooks/useVendors';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormData {
  vendor_name: string;
  contact_person: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  category: string;
  gst_number: string;
  payment_terms: string;
  notes: string;
}

const AddVendorDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { createVendor } = useVendors();
  const { register, handleSubmit, reset, setValue, watch, formState: { isSubmitting } } = useForm<FormData>({
    defaultValues: { vendor_name: '', contact_person: '', email: '', phone: '', address: '', city: '', category: 'general', gst_number: '', payment_terms: '', notes: '' },
  });

  const onSubmit = async (data: FormData) => {
    await createVendor.mutateAsync({
      vendor_name: data.vendor_name,
      contact_person: data.contact_person || null,
      email: data.email || null,
      phone: data.phone || null,
      address: data.address || null,
      city: data.city || null,
      category: data.category,
      gst_number: data.gst_number || null,
      payment_terms: data.payment_terms || null,
      notes: data.notes || null,
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Add Vendor</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Vendor Name *</Label>
              <Input {...register('vendor_name', { required: true })} />
            </div>
            <div>
              <Label>Contact Person</Label>
              <Input {...register('contact_person')} />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" {...register('email')} />
            </div>
            <div>
              <Label>Phone</Label>
              <Input {...register('phone')} />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={watch('category')} onValueChange={v => setValue('category', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(VENDOR_CATEGORY_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>City</Label>
              <Input {...register('city')} />
            </div>
            <div>
              <Label>GST Number</Label>
              <Input {...register('gst_number')} />
            </div>
            <div>
              <Label>Payment Terms</Label>
              <Input {...register('payment_terms')} placeholder="e.g. Net 30" />
            </div>
            <div className="col-span-2">
              <Label>Address</Label>
              <Textarea {...register('address')} rows={2} />
            </div>
            <div className="col-span-2">
              <Label>Notes</Label>
              <Textarea {...register('notes')} rows={2} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Adding...' : 'Add Vendor'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddVendorDialog;
