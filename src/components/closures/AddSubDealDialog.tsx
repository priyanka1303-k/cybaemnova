import React from 'react';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CURRENCY_OPTIONS } from '@/types/crm';

interface SubDealFormData {
  name: string;
  amount: number;
  currency: string;
  status: string;
  description: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: SubDealFormData) => void;
  isPending: boolean;
  defaultValues?: Partial<SubDealFormData>;
  mode?: 'add' | 'edit';
}

const AddSubDealDialog: React.FC<Props> = ({ open, onOpenChange, onSubmit, isPending, defaultValues, mode = 'add' }) => {
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<SubDealFormData>({
    defaultValues: {
      name: defaultValues?.name || '',
      amount: defaultValues?.amount || 0,
      currency: defaultValues?.currency || 'INR',
      status: defaultValues?.status || 'active',
      description: defaultValues?.description || '',
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        name: defaultValues?.name || '',
        amount: defaultValues?.amount || 0,
        currency: defaultValues?.currency || 'INR',
        status: defaultValues?.status || 'active',
        description: defaultValues?.description || '',
      });
    }
  }, [open, defaultValues, reset]);

  const currency = watch('currency');
  const status = watch('status');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === 'edit' ? 'Edit Sub-Deal' : 'Add Sub-Deal'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Sub-Deal Name *</Label>
            <Input id="name" placeholder="e.g. Meta Ads" {...register('name', { required: 'Name is required' })} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount *</Label>
              <Input id="amount" type="number" min={0} step="0.01" {...register('amount', { required: true, valueAsNumber: true, min: 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Currency</Label>
              <Select value={currency} onValueChange={(v) => setValue('currency', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CURRENCY_OPTIONS.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setValue('status', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="paused">Paused</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea id="description" rows={2} placeholder="Details about this component..." {...register('description')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : mode === 'edit' ? 'Update' : 'Add Sub-Deal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddSubDealDialog;
