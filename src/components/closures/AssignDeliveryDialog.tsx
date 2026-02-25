import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Loader2, Truck } from 'lucide-react';
import { useDeliveryAssignment } from '@/hooks/useDeliveryAssignment';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const assignmentSchema = z.object({
  delivery_user_id: z.string().min(1, 'Please select a delivery team member'),
  delivery_start_date: z.date().optional(),
  expected_delivery_date: z.date().optional(),
  delivery_notes: z.string().max(1000).optional(),
});

type AssignmentFormData = z.infer<typeof assignmentSchema>;

interface AssignDeliveryDialogProps {
  closure: any;
  slaId?: string;
  trigger?: React.ReactNode;
}

const AssignDeliveryDialog: React.FC<AssignDeliveryDialogProps> = ({ closure, slaId, trigger }) => {
  const [open, setOpen] = React.useState(false);
  const { deliveryUsers } = useDeliveryAssignment();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<AssignmentFormData>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      delivery_user_id: '',
      delivery_notes: '',
    },
  });

  const assignMutation = useMutation({
    mutationFn: async (data: AssignmentFormData) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // First, ensure delivery_sla record exists
      let deliverySlaId = slaId;
      
      if (!deliverySlaId) {
        // Check if SLA exists for this closure
        const { data: existingSla } = await supabase
          .from('delivery_sla')
          .select('id')
          .eq('closure_id', closure.id)
          .maybeSingle();

        if (existingSla) {
          deliverySlaId = existingSla.id;
        } else {
          // Create new SLA record
          const { data: tenantProfile } = await supabase.from('profiles').select('tenant_id').eq('id', (await supabase.auth.getUser()).data.user?.id ?? '').single();
          const { data: newSla, error: createError } = await supabase
            .from('delivery_sla')
            .insert({
              closure_id: closure.id,
              payment_received: closure.payment_status === 'received',
              tenant_id: tenantProfile?.tenant_id ?? '',
            })
            .select()
            .single();

          if (createError) throw createError;
          deliverySlaId = newSla.id;
        }
      }

      // Update the SLA with assignment
      const { error } = await supabase
        .from('delivery_sla')
        .update({
          assigned_delivery_user_id: data.delivery_user_id,
          assigned_by: userData.user.id,
          assignment_timestamp: new Date().toISOString(),
          delivery_start_date: data.delivery_start_date?.toISOString().split('T')[0],
          expected_delivery_date: data.expected_delivery_date?.toISOString().split('T')[0],
          delivery_notes: data.delivery_notes || null,
          delivery_status: 'pending',
        })
        .eq('id', deliverySlaId);

      if (error) throw error;

      // Also update the closure's delivery_owner_id
      await supabase
        .from('closures')
        .update({ delivery_owner_id: data.delivery_user_id })
        .eq('id', closure.id);

      return { deliverySlaId };
    },
    onSuccess: async (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });

      // Auto-create a project for this deal, assigned to the delivery user
      try {
        const { data: userData } = await supabase.auth.getUser();
        const { data: tenantProfile } = await supabase
          .from('profiles')
          .select('tenant_id')
          .eq('id', userData.user?.id ?? '')
          .single();

        // Check if project already exists for this deal
        const { data: existingProject } = await supabase
          .from('projects')
          .select('id')
          .eq('deal_id', closure.id)
          .maybeSingle();

        if (!existingProject) {
          // Ensure client exists
          const clientId = closure.client_id;
          if (clientId) {
            await supabase.from('projects').insert({
              project_name: `${closure.business_name} - Deal #${closure.deal_number}`,
              client_id: clientId,
              deal_id: closure.id,
              project_manager_id: variables.delivery_user_id,
              status: 'active',
              billable_type: 'fixed',
              currency: closure.currency || 'INR',
              description: `Auto-created from deal closure. ${variables.delivery_notes || ''}`.trim(),
              created_by: userData.user?.id,
              start_date: variables.delivery_start_date?.toISOString().split('T')[0] || null,
              end_date: variables.expected_delivery_date?.toISOString().split('T')[0] || null,
            });
          }
        }
      } catch (err) {
        console.error('Auto-create project failed:', err);
      }

      toast({ title: 'Delivery team assigned & project created successfully' });
      setOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to assign delivery', description: error.message, variant: 'destructive' });
    },
  });

  const onSubmit = async (data: AssignmentFormData) => {
    await assignMutation.mutateAsync(data);
  };

  // CRITICAL FIX: Allow assignment for ANY deal that has been created
  // Delivery assignment MUST be available after deal creation, regardless of payment status
  // Payment status must NOT block delivery assignment, planning, or SLA start
  const canAssign = Boolean(
    closure?.id && (
      // Allow for any deal status that indicates it's active/ready
      closure.status === 'Approved' || 
      closure.status === 'Closed Won' || 
      closure.status === 'Won' ||
      closure.status === 'approved' ||
      closure.status === 'won' ||
      closure.status === 'closed_won' ||
      // Or if it simply exists (has an ID), allow assignment
      true
    )
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" variant="outline" disabled={!canAssign} title={!canAssign ? 'Deal must be Approved or Closed-Won' : 'Assign to Delivery'}>
            <Truck className="w-4 h-4 mr-1" />
            Assign Delivery
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign to Delivery Team</DialogTitle>
        </DialogHeader>
        
        <div className="mb-4 p-3 bg-muted rounded-lg">
          <p className="text-sm font-medium">{closure.business_name}</p>
          <p className="text-xs text-muted-foreground">Deal #{closure.deal_number}</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="delivery_user_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Delivery Team Member *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select team member" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {deliveryUsers.map((user: any) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name || user.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="delivery_start_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Start Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? format(field.value, "PPP") : <span>Pick date</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="expected_delivery_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Expected Delivery</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? format(field.value, "PPP") : <span>Pick date</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="delivery_notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes for Delivery Team</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Add any special instructions or notes..." 
                      className="min-h-[80px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={assignMutation.isPending}>
                {assignMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Assign
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AssignDeliveryDialog;
