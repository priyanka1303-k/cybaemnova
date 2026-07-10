import React, { useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { usePurchaseRequests } from '@/hooks/usePurchaseRequests';
import { useDepartmentBudgets } from '@/hooks/useDepartmentBudgets';
import { AlertTriangle } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDepartment?: string;
  lockDepartment?: boolean;
}

interface FormData {
  item_name: string;
  item_description: string;
  quantity: number;
  estimated_budget: number;
  department: string;
  priority: string;
  reason: string;
  required_date: string;
}

const AddPurchaseRequestDialog: React.FC<Props> = ({ open, onOpenChange, defaultDepartment = '', lockDepartment = false }) => {
  const { createRequest } = usePurchaseRequests();
  const { validateBudget } = useDepartmentBudgets();
  const { register, handleSubmit, reset, setValue, watch, formState: { isSubmitting } } = useForm<FormData>({
    defaultValues: { quantity: 1, estimated_budget: 0, priority: 'medium', department: defaultDepartment, item_name: '', item_description: '', reason: '', required_date: '' },
  });

  const dept = watch('department');
  const budget = watch('estimated_budget');

  const budgetCheck = useMemo(() => {
    if (!dept || !budget) return null;
    return validateBudget(dept, budget);
  }, [dept, budget, validateBudget]);

  const onSubmit = async (data: FormData) => {
    if (budgetCheck && !budgetCheck.allowed) return;
    await createRequest.mutateAsync({
      item_name: data.item_name,
      item_description: data.item_description || null,
      quantity: data.quantity,
      estimated_budget: data.estimated_budget,
      department: (lockDepartment ? defaultDepartment : data.department) || null,
      priority: data.priority,
      reason: data.reason || null,
      required_date: data.required_date || null,
    });
    reset({ quantity: 1, estimated_budget: 0, priority: 'medium', department: defaultDepartment, item_name: '', item_description: '', reason: '', required_date: '' });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>New Purchase Request</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Item Name *</Label>
              <Input {...register('item_name', { required: true })} placeholder="e.g. Dell Laptop, Adobe License" />
            </div>
            <div className="col-span-2">
              <Label>Description</Label>
              <Textarea {...register('item_description')} placeholder="Specifications, model, etc." rows={2} />
            </div>
            <div>
              <Label>Quantity *</Label>
              <Input type="number" min={1} {...register('quantity', { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Estimated Budget (₹)</Label>
              <Input type="number" min={0} {...register('estimated_budget', { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Department</Label>
              <Input {...register('department')} placeholder="e.g. Engineering" readOnly={lockDepartment} className={lockDepartment ? 'bg-muted cursor-not-allowed' : ''} />
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={watch('priority')} onValueChange={v => setValue('priority', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Required Date</Label>
              <Input type="date" {...register('required_date')} />
            </div>
            <div className="col-span-2">
              <Label>Reason / Justification</Label>
              <Textarea {...register('reason')} placeholder="Why is this purchase needed?" rows={2} />
            </div>
          </div>

          {/* Budget Validation Warning */}
          {budgetCheck?.warning && (
            <div className={`p-3 rounded-lg flex items-start gap-2 ${budgetCheck.allowed ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800' : 'bg-destructive/10 border border-destructive/30'}`}>
              <AlertTriangle className={`w-4 h-4 mt-0.5 shrink-0 ${budgetCheck.allowed ? 'text-amber-600' : 'text-destructive'}`} />
              <div>
                <p className={`text-xs font-medium ${budgetCheck.allowed ? 'text-amber-800 dark:text-amber-300' : 'text-destructive'}`}>
                  {budgetCheck.allowed ? 'Budget Warning' : 'Budget Exceeded'}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{budgetCheck.warning}</p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting || (budgetCheck !== null && !budgetCheck.allowed)}>
              {isSubmitting ? 'Creating...' : 'Submit Request'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddPurchaseRequestDialog;
