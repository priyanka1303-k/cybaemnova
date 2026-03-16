import React, { useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { usePurchaseRequests, PurchaseRequest } from '@/hooks/usePurchaseRequests';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle } from 'lucide-react';

interface Props {
  request: PurchaseRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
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

// Status-based field editability
const getEditableFields = (status: string, isManager: boolean, isRequester: boolean): Set<string> => {
  const allFields = new Set(['item_name', 'item_description', 'quantity', 'estimated_budget', 'priority', 'required_date', 'reason', 'department']);

  if (['draft', 'requested', 'rejected'].includes(status)) {
    // Requester or manager can edit all fields
    if (isRequester || isManager) return allFields;
    return new Set<string>();
  }

  if (status === 'under_review') {
    // Only managers can edit during review
    if (isManager) return allFields;
    return new Set<string>();
  }

  if (['approved', 'ordered'].includes(status)) {
    // Limited editing - only managers, only certain fields
    if (isManager) return new Set(['priority', 'required_date', 'reason']);
    return new Set<string>();
  }

  // delivered, closed - no editing
  return new Set<string>();
};

const EditPurchaseRequestDialog: React.FC<Props> = ({ request, open, onOpenChange }) => {
  const { user, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const isManager = role === 'admin' || role === 'tenant_admin' || role === 'founder' || role === 'purchase_manager';
  const isRequester = user?.id === request.requested_by;
  const editableFields = getEditableFields(request.status, isManager, isRequester);
  const canEdit = editableFields.size > 0;

  const { register, handleSubmit, reset, setValue, watch, formState: { isSubmitting } } = useForm<FormData>({
    defaultValues: {
      item_name: request.item_name,
      item_description: request.item_description || '',
      quantity: request.quantity,
      estimated_budget: Number(request.estimated_budget),
      department: request.department || '',
      priority: request.priority,
      reason: request.reason || '',
      required_date: request.required_date ? request.required_date.split('T')[0] : '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        item_name: request.item_name,
        item_description: request.item_description || '',
        quantity: request.quantity,
        estimated_budget: Number(request.estimated_budget),
        department: request.department || '',
        priority: request.priority,
        reason: request.reason || '',
        required_date: request.required_date ? request.required_date.split('T')[0] : '',
      });
    }
  }, [open, request, reset]);

  const onSubmit = async (data: FormData) => {
    try {
      // Build only changed fields
      const changes: Record<string, any> = {};
      const changeLog: string[] = [];

      if (editableFields.has('item_name') && data.item_name !== request.item_name) {
        changes.item_name = data.item_name;
        changeLog.push(`Item Name: "${request.item_name}" → "${data.item_name}"`);
      }
      if (editableFields.has('item_description') && (data.item_description || null) !== (request.item_description || null)) {
        changes.item_description = data.item_description || null;
        changeLog.push(`Description updated`);
      }
      if (editableFields.has('quantity') && data.quantity !== request.quantity) {
        changes.quantity = data.quantity;
        changeLog.push(`Quantity: ${request.quantity} → ${data.quantity}`);
      }
      if (editableFields.has('estimated_budget') && data.estimated_budget !== Number(request.estimated_budget)) {
        changes.estimated_budget = data.estimated_budget;
        changeLog.push(`Budget: ₹${Number(request.estimated_budget).toLocaleString()} → ₹${data.estimated_budget.toLocaleString()}`);
      }
      if (editableFields.has('department') && (data.department || null) !== (request.department || null)) {
        changes.department = data.department || null;
        changeLog.push(`Department: "${request.department || '—'}" → "${data.department || '—'}"`);
      }
      if (editableFields.has('priority') && data.priority !== request.priority) {
        changes.priority = data.priority;
        changeLog.push(`Priority: ${request.priority} → ${data.priority}`);
      }
      if (editableFields.has('reason') && (data.reason || null) !== (request.reason || null)) {
        changes.reason = data.reason || null;
        changeLog.push(`Reason updated`);
      }
      const newDate = data.required_date || null;
      const oldDate = request.required_date ? request.required_date.split('T')[0] : null;
      if (editableFields.has('required_date') && newDate !== oldDate) {
        changes.required_date = newDate;
        changeLog.push(`Required Date: ${oldDate || '—'} → ${newDate || '—'}`);
      }

      if (Object.keys(changes).length === 0) {
        toast({ title: 'No changes', description: 'No fields were modified.' });
        onOpenChange(false);
        return;
      }

      // Update the purchase request
      changes.updated_at = new Date().toISOString();
      const { error } = await supabase.from('purchase_requests').update(changes as any).eq('id', request.id);
      if (error) throw error;

      // Record edit in approval history for audit trail
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      await supabase.from('purchase_approval_history').insert([{
        tenant_id: profile?.tenant_id,
        purchase_request_id: request.id,
        action: 'edited',
        from_status: request.status,
        to_status: request.status,
        performed_by: user!.id,
        comments: `Fields updated:\n${changeLog.join('\n')}`,
      }] as any);

      // If priority changed, update SLA on linked tasks
      if (changes.priority) {
        const SLA_HOURS: Record<string, Record<string, number>> = {
          urgent: { review: 4, quotation: 8, selection: 4, po_creation: 4, delivery: 8 },
          high: { review: 8, quotation: 16, selection: 8, po_creation: 8, delivery: 16 },
          medium: { review: 16, quotation: 24, selection: 16, po_creation: 16, delivery: 24 },
          low: { review: 24, quotation: 48, selection: 24, po_creation: 24, delivery: 48 },
        };
        const slaConfig = SLA_HOURS[changes.priority] || SLA_HOURS.medium;
        const slaMapping: Record<string, string> = {
          'Review Purchase Request': 'review',
          'Vendor Quotation Collection': 'quotation',
          'Vendor Selection': 'selection',
          'Purchase Order Creation': 'po_creation',
          'Delivery Confirmation': 'delivery',
        };

        const { data: tasks } = await supabase.from('purchase_activities')
          .select('id, title')
          .eq('purchase_request_id', request.id)
          .neq('status', 'completed');

        if (tasks) {
          for (const task of tasks) {
            const titleKey = Object.keys(slaMapping).find(k => task.title.includes(k));
            if (titleKey) {
              await supabase.from('purchase_activities').update({
                priority: changes.priority,
                sla_hours: slaConfig[slaMapping[titleKey]],
                updated_at: new Date().toISOString(),
              } as any).eq('id', task.id);
            }
          }
        }
      }

      // If required_date changed, update due_date on linked tasks
      if (changes.required_date !== undefined) {
        await supabase.from('purchase_activities').update({
          due_date: changes.required_date,
          updated_at: new Date().toISOString(),
        } as any).eq('purchase_request_id', request.id).neq('status', 'completed');
      }

      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['purchase_activities'] });
      qc.invalidateQueries({ queryKey: ['purchase_approval_history'] });

      toast({ title: 'Purchase request updated', description: `${changeLog.length} field(s) modified.` });
      onOpenChange(false);
    } catch (e: any) {
      toast({ title: 'Update failed', description: e.message, variant: 'destructive' });
    }
  };

  const isFieldDisabled = (field: string) => !editableFields.has(field);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Edit PR-{request.request_number}
            {!canEdit && (
              <Badge variant="destructive" className="text-[10px]">Read-only</Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {!canEdit ? (
          <div className="flex items-center gap-2 p-4 bg-destructive/5 rounded-lg border border-destructive/20">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
            <p className="text-sm text-destructive">
              This purchase request cannot be edited in its current status ({request.status}).
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Item Name *</Label>
                <Input {...register('item_name', { required: true })} disabled={isFieldDisabled('item_name')} />
              </div>
              <div className="col-span-2">
                <Label>Description</Label>
                <Textarea {...register('item_description')} rows={2} disabled={isFieldDisabled('item_description')} />
              </div>
              <div>
                <Label>Quantity *</Label>
                <Input type="number" min={1} {...register('quantity', { valueAsNumber: true })} disabled={isFieldDisabled('quantity')} />
              </div>
              <div>
                <Label>Estimated Budget (₹)</Label>
                <Input type="number" min={0} {...register('estimated_budget', { valueAsNumber: true })} disabled={isFieldDisabled('estimated_budget')} />
              </div>
              <div>
                <Label>Department</Label>
                <Input {...register('department')} disabled={isFieldDisabled('department')} />
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={watch('priority')} onValueChange={v => setValue('priority', v)} disabled={isFieldDisabled('priority')}>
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
                <Input type="date" {...register('required_date')} disabled={isFieldDisabled('required_date')} />
              </div>
              <div className="col-span-2">
                <Label>Reason / Justification</Label>
                <Textarea {...register('reason')} rows={2} disabled={isFieldDisabled('reason')} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Changes'}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EditPurchaseRequestDialog;
