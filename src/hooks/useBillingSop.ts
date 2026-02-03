import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface BillingSopChecklist {
  id: string;
  tenant_id: string | null;
  closure_id: string;
  quotation_approved: boolean;
  quotation_approved_at: string | null;
  quotation_approved_by: string | null;
  proforma_issued: boolean;
  proforma_issued_at: string | null;
  proforma_issued_by: string | null;
  invoice_generated: boolean;
  invoice_generated_at: string | null;
  invoice_system: string | null;
  invoice_status_updated: boolean;
  invoice_status_updated_at: string | null;
  invoice_status_updated_by: string | null;
  payment_collected: boolean;
  payment_collected_at: string | null;
  payment_amount: number | null;
  deal_financially_closed: boolean;
  deal_financially_closed_at: string | null;
  deal_financially_closed_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SopStage {
  key: keyof BillingSopChecklist;
  label: string;
  description: string;
  role: 'sales' | 'billing' | 'admin';
  order: number;
}

export const SOP_STAGES: SopStage[] = [
  {
    key: 'quotation_approved',
    label: '1. Quotation Approved',
    description: 'Quotation reviewed and approved by manager',
    role: 'sales',
    order: 1,
  },
  {
    key: 'proforma_issued',
    label: '2. Proforma Issued',
    description: 'Proforma invoice generated and shared with client',
    role: 'billing',
    order: 2,
  },
  {
    key: 'invoice_generated',
    label: '3. Invoice Generated',
    description: 'Tax invoice created in external accounting system',
    role: 'billing',
    order: 3,
  },
  {
    key: 'invoice_status_updated',
    label: '4. Invoice Status Updated',
    description: 'CRM invoice status synced with external system',
    role: 'billing',
    order: 4,
  },
  {
    key: 'payment_collected',
    label: '5. Payment Collected',
    description: 'Full payment received from client',
    role: 'billing',
    order: 5,
  },
  {
    key: 'deal_financially_closed',
    label: '6. Deal Financially Closed',
    description: 'All financial obligations complete',
    role: 'admin',
    order: 6,
  },
];

export const useBillingSop = (closureId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: checklist, isLoading } = useQuery({
    queryKey: ['billing-sop', closureId],
    queryFn: async () => {
      if (!closureId) return null;
      const { data, error } = await supabase
        .from('billing_sop_checklist')
        .select('*')
        .eq('closure_id', closureId)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return data as BillingSopChecklist | null;
    },
    enabled: !!closureId,
  });

  const updateStage = useMutation({
    mutationFn: async ({
      stageKey,
      completed,
      amount,
      system,
      notes,
    }: {
      stageKey: keyof BillingSopChecklist;
      completed: boolean;
      amount?: number;
      system?: string;
      notes?: string;
    }) => {
      if (!closureId) throw new Error('No closure ID');
      
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const updateData: Record<string, any> = {
        [stageKey]: completed,
        updated_at: new Date().toISOString(),
      };

      // Add timestamp and user for the stage
      const timestampKey = `${stageKey}_at` as keyof BillingSopChecklist;
      const userKey = `${stageKey}_by` as keyof BillingSopChecklist;
      
      if (SOP_STAGES.some(s => s.key === stageKey)) {
        updateData[timestampKey] = completed ? new Date().toISOString() : null;
        if (stageKey !== 'invoice_generated') {
          updateData[userKey] = completed ? userData.user.id : null;
        }
      }

      // Special handling for specific stages
      if (stageKey === 'payment_collected' && amount !== undefined) {
        updateData.payment_amount = amount;
      }
      if (stageKey === 'invoice_generated' && system) {
        updateData.invoice_system = system;
      }
      if (notes) {
        updateData.notes = notes;
      }

      const { data, error } = await supabase
        .from('billing_sop_checklist')
        .update(updateData)
        .eq('closure_id', closureId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing-sop', closureId] });
      toast({ title: 'Billing SOP updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    },
  });

  // Calculate completion progress
  const getCompletionProgress = () => {
    if (!checklist) return { completed: 0, total: SOP_STAGES.length, percentage: 0 };
    
    const completed = SOP_STAGES.filter(stage => checklist[stage.key] === true).length;
    return {
      completed,
      total: SOP_STAGES.length,
      percentage: Math.round((completed / SOP_STAGES.length) * 100),
    };
  };

  const getCurrentStage = () => {
    if (!checklist) return SOP_STAGES[0];
    
    for (const stage of SOP_STAGES) {
      if (!checklist[stage.key]) {
        return stage;
      }
    }
    return null; // All complete
  };

  return {
    checklist,
    isLoading,
    updateStage,
    getCompletionProgress,
    getCurrentStage,
    stages: SOP_STAGES,
  };
};
