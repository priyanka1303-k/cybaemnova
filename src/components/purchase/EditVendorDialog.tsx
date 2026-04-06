import React, { useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { useVendors, VENDOR_CATEGORY_LABELS, type Vendor } from '@/hooks/useVendors';
import { Save } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendor: Vendor | null;
}

interface FormData {
  vendor_name: string;
  contact_person: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  category: string;
  gst_number: string;
  pan_number: string;
  payment_terms: string;
  notes: string;
}

const EditVendorDialog: React.FC<Props> = ({ open, onOpenChange, vendor }) => {
  const { updateVendor } = useVendors();
  const { register, handleSubmit, reset, setValue, watch, formState: { isSubmitting } } = useForm<FormData>();

  useEffect(() => {
    if (vendor && open) {
      reset({
        vendor_name: vendor.vendor_name || '',
        contact_person: vendor.contact_person || '',
        email: vendor.email || '',
        phone: vendor.phone || '',
        address: vendor.address || '',
        city: vendor.city || '',
        country: vendor.country || '',
        category: vendor.category || 'general',
        gst_number: vendor.gst_number || '',
        pan_number: vendor.pan_number || '',
        payment_terms: vendor.payment_terms || '',
        notes: vendor.notes || '',
      });
    }
  }, [vendor, open, reset]);

  const onSubmit = async (data: FormData) => {
    if (!vendor) return;
    await updateVendor.mutateAsync({
      id: vendor.id,
      vendor_name: data.vendor_name,
      contact_person: data.contact_person || null,
      email: data.email || null,
      phone: data.phone || null,
      address: data.address || null,
      city: data.city || null,
      country: data.country || null,
      category: data.category,
      gst_number: data.gst_number || null,
      pan_number: data.pan_number || null,
      payment_terms: data.payment_terms || null,
      notes: data.notes || null,
    });
    onOpenChange(false);
  };

  if (!vendor) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Save className="w-5 h-5 text-primary" />
            Edit Vendor
          </DialogTitle>
          <DialogDescription>Update vendor information</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label className="text-xs font-medium">Vendor Name *</Label>
              <Input {...register('vendor_name', { required: true })} className="h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium">Contact Person</Label>
              <Input {...register('contact_person')} className="h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium">Email</Label>
              <Input type="email" {...register('email')} className="h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium">Phone</Label>
              <Input {...register('phone')} className="h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium">Category</Label>
              <Select value={watch('category')} onValueChange={v => setValue('category', v)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(VENDOR_CATEGORY_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-medium">City</Label>
              <Input {...register('city')} className="h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium">Country</Label>
              <Input {...register('country')} className="h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium">GST Number</Label>
              <Input {...register('gst_number')} className="h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium">PAN Number</Label>
              <Input {...register('pan_number')} className="h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium">Payment Terms</Label>
              <Input {...register('payment_terms')} className="h-9" placeholder="e.g. Net 30" />
            </div>
            <div className="col-span-2">
              <Label className="text-xs font-medium">Address</Label>
              <Textarea {...register('address')} rows={2} />
            </div>
            <div className="col-span-2">
              <Label className="text-xs font-medium">Notes</Label>
              <Textarea {...register('notes')} rows={2} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              <Save className="w-4 h-4 mr-1" />{isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditVendorDialog;
