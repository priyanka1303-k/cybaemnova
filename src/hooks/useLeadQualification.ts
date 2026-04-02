import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface QualificationRule {
  id: string;
  tenant_id: string;
  rule_name: string;
  rule_type: string;
  from_stage: string;
  to_stage: string;
  score_threshold: number | null;
  auto_assign_to: string | null;
  auto_assign_strategy: string;
  notify_on_trigger: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StageTransition {
  id: string;
  marketing_lead_id: string | null;
  sales_lead_id: string | null;
  from_stage: string | null;
  to_stage: string;
  transitioned_at: string;
  transitioned_by: string | null;
  trigger_type: string;
  metadata: Record<string, unknown>;
}

export const useLeadQualification = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const tenantId = tenant?.id;

  // Fetch qualification rules
  const { data: rules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ['qualification-rules', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await (supabase as any)
        .from('lead_qualification_rules')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as QualificationRule[];
    },
    enabled: !!tenantId,
  });

  // Fetch stage transitions for a specific lead
  const useStageHistory = (marketingLeadId?: string, salesLeadId?: string) => {
    return useQuery({
      queryKey: ['stage-transitions', marketingLeadId, salesLeadId],
      queryFn: async () => {
        let query = (supabase as any)
          .from('lead_stage_transitions')
          .select('*')
          .order('transitioned_at', { ascending: true });

        if (marketingLeadId) query = query.eq('marketing_lead_id', marketingLeadId);
        if (salesLeadId) query = query.eq('sales_lead_id', salesLeadId);

        const { data, error } = await query;
        if (error) throw error;
        return (data || []) as StageTransition[];
      },
      enabled: !!(marketingLeadId || salesLeadId),
    });
  };

  // Create a qualification rule
  const createRule = useMutation({
    mutationFn: async (rule: Partial<QualificationRule>) => {
      if (!tenantId) throw new Error('No tenant');
      const { error } = await (supabase as any)
        .from('lead_qualification_rules')
        .insert({ ...rule, tenant_id: tenantId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['qualification-rules'] });
      toast.success('Qualification rule created');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Update a rule
  const updateRule = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<QualificationRule> & { id: string }) => {
      const { error } = await (supabase as any)
        .from('lead_qualification_rules')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['qualification-rules'] });
      toast.success('Rule updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Delete a rule
  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('lead_qualification_rules')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['qualification-rules'] });
      toast.success('Rule deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  /**
   * Run auto-qualification check on a marketing lead.
   * If score exceeds threshold for an active rule, promote stage.
   */
  const runAutoQualification = useMutation({
    mutationFn: async (lead: { id: string; status: string; lead_score: number }) => {
      if (!tenantId) throw new Error('No tenant');
      
      const activeRules = rules.filter(r => r.is_active && r.from_stage === lead.status);
      
      for (const rule of activeRules) {
        if (rule.rule_type === 'score_threshold' && rule.score_threshold !== null) {
          if (lead.lead_score >= rule.score_threshold) {
            // Promote stage
            const updateData: Record<string, unknown> = { status: rule.to_stage };
            
            // Assign if strategy is specific_user
            if (rule.auto_assign_strategy === 'specific_user' && rule.auto_assign_to) {
              updateData.assigned_to = rule.auto_assign_to;
            }
            
            // Set app config for trigger type detection
            await (supabase as any).rpc('set_config', { 
              setting_name: 'app.trigger_type', 
              setting_value: 'auto' 
            }).catch(() => {/* ignore if rpc doesn't exist */});
            
            const { error } = await (supabase as any)
              .from('marketing_leads')
              .update(updateData)
              .eq('id', lead.id);
            
            if (error) throw error;
            
            return { promoted: true, from: lead.status, to: rule.to_stage, rule: rule.rule_name };
          }
        }
      }
      
      return { promoted: false };
    },
    onSuccess: (result) => {
      if (result.promoted) {
        queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
        queryClient.invalidateQueries({ queryKey: ['stage-transitions'] });
        toast.success(`Lead auto-promoted to ${result.to} by rule: ${result.rule}`);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return {
    rules,
    rulesLoading,
    createRule,
    updateRule,
    deleteRule,
    runAutoQualification,
    useStageHistory,
  };
};
