import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { QuotationStatus } from '@/hooks/useQuotations';
import { Json } from '@/integrations/supabase/types';

// Maps quotation status transitions to auto-generated task titles
const STAGE_TASKS: Record<string, { title: string; description: string; priority: string }> = {
  draft: { title: 'Prepare Quotation', description: 'Draft and finalize quotation content, pricing, and terms', priority: 'high' },
  in_review: { title: 'Internal Review', description: 'Review quotation for accuracy, pricing compliance, and completeness', priority: 'high' },
  pending_approval: { title: 'Approve Quotation', description: 'Management approval required before sending to client', priority: 'urgent' },
  sent_to_client: { title: 'Follow-up on Quotation', description: 'Follow up with client after quotation delivery', priority: 'medium' },
  sent: { title: 'Follow-up on Quotation', description: 'Follow up with client after quotation delivery', priority: 'medium' },
  revised: { title: 'Negotiate Pricing', description: 'Handle client negotiations and revise quotation if needed', priority: 'high' },
  approved: { title: 'Finalize Deal from Quotation', description: 'Quotation approved by client - proceed to deal conversion', priority: 'high' },
};

export const useQuotationWorkflow = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const advanceWorkflow = useMutation({
    mutationFn: async ({
      quotationId,
      newStatus,
      ownerId,
      leadId,
    }: {
      quotationId: string;
      newStatus: QuotationStatus;
      ownerId?: string;
      leadId?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Update quotation status
      const updatePayload: Record<string, any> = {
        status: newStatus,
        current_stage_entered_at: new Date().toISOString(),
      };

      if (newStatus === 'sent_to_client' || newStatus === 'sent') {
        updatePayload.share_with_client = true;
        updatePayload.shared_at = new Date().toISOString();
      }

      const { data: quotation, error } = await supabase
        .from('quotations')
        .update(updatePayload)
        .eq('id', quotationId)
        .select('*, quotation_owner:profiles!quotations_quotation_owner_id_fkey(id, full_name)')
        .single();

      if (error) throw error;

      // Log audit
      await supabase.from('quotation_audit_log').insert({
        quotation_id: quotationId,
        action_type: 'workflow_advanced',
        action_by: userData.user.id,
        new_values: { status: newStatus } as unknown as Json,
        notes: `Workflow advanced to ${newStatus}`,
      });

      // Auto-create sales task for the new stage
      const taskConfig = STAGE_TASKS[newStatus];
      if (taskConfig) {
        const taskOwnerId = ownerId || quotation.quotation_owner_id || userData.user.id;
        const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();

        await supabase.from('tasks').insert([{
          title: `${taskConfig.title} - ${quotation.formatted_number || `#${quotation.quotation_number}`}`,
          description: taskConfig.description,
          linked_entity_type: 'quotation',
          linked_entity_id: quotationId,
          priority: taskConfig.priority as any,
          status: 'open' as any,
          owner_id: taskOwnerId,
          assigned_by: userData.user.id,
          tenant_id: profile?.tenant_id || '',
          due_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          is_auto_created: true,
          auto_trigger_type: `quotation_${newStatus}`,
        }]);

        // Create notification for task owner
        try {
          await supabase.from('notifications').insert([{
            user_id: taskOwnerId,
            notification_type: 'task_assigned' as any,
            title: `Quotation Task: ${taskConfig.title}`,
            message: `New task created for quotation ${quotation.formatted_number || quotation.quotation_number}: ${taskConfig.title}`,
            module_source: 'sales',
            related_entity_type: 'quotation',
            related_entity_id: quotationId,
            priority: taskConfig.priority === 'urgent' ? 'high' : taskConfig.priority,
            tenant_id: profile?.tenant_id || '',
          }]);
        } catch {
          // Notification is best-effort
        }
      }

      return quotation;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['sales_tasks'] });
      toast({
        title: 'Workflow Updated',
        description: `Quotation moved to ${variables.newStatus.replace(/_/g, ' ')}`,
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update workflow', description: error.message, variant: 'destructive' });
    },
  });

  return { advanceWorkflow };
};
