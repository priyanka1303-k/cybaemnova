import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export type ItilSeverity = 'sev_1' | 'sev_2' | 'sev_3' | 'sev_4';
export type RcaCategory = 'process' | 'technology' | 'people' | 'external';

export interface EscalationRule {
  id: string;
  tenant_id?: string;
  severity: ItilSeverity;
  escalation_level: number;
  escalate_after_minutes: number;
  escalate_to_role: string;
  notify_via_email: boolean;
  notify_via_chat: boolean;
  is_active: boolean;
}

export interface SeveritySlaConfig {
  id: string;
  tenant_id?: string;
  severity: ItilSeverity;
  sla_hours: number;
  description?: string;
  is_active: boolean;
}

export interface WorkItemRca {
  id: string;
  work_item_id: string;
  root_cause_category: RcaCategory;
  root_cause_description: string;
  corrective_action: string;
  preventive_action?: string;
  rca_owner_id?: string;
  target_completion_date?: string;
  completed_at?: string;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface WorkItemSatisfaction {
  id: string;
  work_item_id: string;
  client_id?: string;
  csat_score?: number;
  nps_score?: number;
  feedback_comment?: string;
  survey_token?: string;
  sent_at?: string;
  submitted_at?: string;
}

export interface RenewalBlock {
  id: string;
  client_id: string;
  service_id?: string;
  block_reason: 'sla_breach' | 'low_csat' | 'repeated_critical_issues' | 'manual';
  block_details?: Record<string, unknown>;
  is_active: boolean;
  requires_approval_from: string;
  approved_by?: string;
  approved_at?: string;
  approval_notes?: string;
  client?: { business_name: string };
}

export const SEVERITY_LABELS: Record<ItilSeverity, { label: string; description: string; color: string }> = {
  sev_1: { label: 'Severity 1 - Critical', description: 'Business down, security breach', color: 'destructive' },
  sev_2: { label: 'Severity 2 - High', description: 'Major functionality impacted', color: 'destructive' },
  sev_3: { label: 'Severity 3 - Medium', description: 'Partial impact with workaround', color: 'default' },
  sev_4: { label: 'Severity 4 - Low', description: 'Minor issue or request', color: 'secondary' },
};

export const RCA_CATEGORY_LABELS: Record<RcaCategory, string> = {
  process: 'Process',
  technology: 'Technology',
  people: 'People',
  external: 'External',
};

export const useItilGovernance = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch escalation matrix
  const { data: escalationMatrix = [], isLoading: loadingEscalation } = useQuery({
    queryKey: ['itil-escalation-matrix'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('itil_escalation_matrix')
        .select('*')
        .order('severity')
        .order('escalation_level');
      if (error) throw error;
      return data as EscalationRule[];
    },
    enabled: !!user,
  });

  // Fetch severity SLA config
  const { data: severitySlaConfig = [], isLoading: loadingSla } = useQuery({
    queryKey: ['severity-sla-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('severity_sla_config')
        .select('*')
        .order('severity');
      if (error) throw error;
      return data as SeveritySlaConfig[];
    },
    enabled: !!user,
  });

  // Fetch renewal blocks
  const { data: renewalBlocks = [], isLoading: loadingBlocks } = useQuery({
    queryKey: ['renewal-blocks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('renewal_blocks')
        .select('*, client:clients(business_name)')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as RenewalBlock[];
    },
    enabled: !!user,
  });

  // Update escalation rule
  const updateEscalationRule = useMutation({
    mutationFn: async (rule: Partial<EscalationRule> & { id: string }) => {
      const { data, error } = await supabase
        .from('itil_escalation_matrix')
        .update({
          escalate_after_minutes: rule.escalate_after_minutes,
          escalate_to_role: rule.escalate_to_role,
          notify_via_email: rule.notify_via_email,
          notify_via_chat: rule.notify_via_chat,
          is_active: rule.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('id', rule.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['itil-escalation-matrix'] });
      toast({ title: 'Escalation rule updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update rule', description: error.message, variant: 'destructive' });
    },
  });

  // Update severity SLA config
  const updateSeveritySla = useMutation({
    mutationFn: async (config: Partial<SeveritySlaConfig> & { id: string }) => {
      const { data, error } = await supabase
        .from('severity_sla_config')
        .update({
          sla_hours: config.sla_hours,
          description: config.description,
          is_active: config.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('id', config.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['severity-sla-config'] });
      toast({ title: 'SLA configuration updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update SLA', description: error.message, variant: 'destructive' });
    },
  });

  // Approve renewal block
  const approveRenewalBlock = useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes?: string }) => {
      const { data, error } = await supabase
        .from('renewal_blocks')
        .update({
          is_active: false,
          approved_by: user?.id,
          approved_at: new Date().toISOString(),
          approval_notes: notes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['renewal-blocks'] });
      toast({ title: 'Renewal approved' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to approve', description: error.message, variant: 'destructive' });
    },
  });

  // Get SLA hours for severity
  const getSlaForSeverity = (severity: ItilSeverity): number => {
    const config = severitySlaConfig.find(c => c.severity === severity && c.is_active);
    return config?.sla_hours || 24;
  };

  return {
    escalationMatrix,
    severitySlaConfig,
    renewalBlocks,
    isLoading: loadingEscalation || loadingSla || loadingBlocks,
    updateEscalationRule,
    updateSeveritySla,
    approveRenewalBlock,
    getSlaForSeverity,
  };
};

// Hook for RCA management
export const useWorkItemRca = (workItemId: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: rca, isLoading } = useQuery({
    queryKey: ['work-item-rca', workItemId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('work_item_rca')
        .select('*')
        .eq('work_item_id', workItemId)
        .maybeSingle();
      if (error) throw error;
      return data as WorkItemRca | null;
    },
    enabled: !!workItemId,
  });

  const createRca = useMutation({
    mutationFn: async (rcaData: Omit<WorkItemRca, 'id' | 'work_item_id'>) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user?.id)
        .single();

      const { data, error } = await supabase
        .from('work_item_rca')
        .insert({
          tenant_id: profile?.tenant_id,
          work_item_id: workItemId,
          ...rcaData,
          created_by: user?.id,
        })
        .select()
        .single();
      if (error) throw error;

      // Mark RCA as completed on work item
      if (rcaData.status === 'completed') {
        await supabase
          .from('service_work_items')
          .update({ rca_completed: true, updated_at: new Date().toISOString() })
          .eq('id', workItemId);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-item-rca', workItemId] });
      queryClient.invalidateQueries({ queryKey: ['service-work-items'] });
      toast({ title: 'RCA created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create RCA', description: error.message, variant: 'destructive' });
    },
  });

  const updateRca = useMutation({
    mutationFn: async (rcaData: Partial<WorkItemRca> & { id: string }) => {
      const { data, error } = await supabase
        .from('work_item_rca')
        .update({
          ...rcaData,
          updated_at: new Date().toISOString(),
        })
        .eq('id', rcaData.id)
        .select()
        .single();
      if (error) throw error;

      // Mark RCA as completed on work item if status changed
      if (rcaData.status === 'completed') {
        await supabase
          .from('service_work_items')
          .update({ rca_completed: true, updated_at: new Date().toISOString() })
          .eq('id', workItemId);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-item-rca', workItemId] });
      queryClient.invalidateQueries({ queryKey: ['service-work-items'] });
      toast({ title: 'RCA updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update RCA', description: error.message, variant: 'destructive' });
    },
  });

  return { rca, isLoading, createRca, updateRca };
};

// Hook for satisfaction surveys
export const useWorkItemSatisfaction = (workItemId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: satisfaction, isLoading } = useQuery({
    queryKey: ['work-item-satisfaction', workItemId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('work_item_satisfaction')
        .select('*')
        .eq('work_item_id', workItemId)
        .maybeSingle();
      if (error) throw error;
      return data as WorkItemSatisfaction | null;
    },
    enabled: !!workItemId,
  });

  // Fetch all satisfaction records for analytics
  const { data: allSatisfaction = [] } = useQuery({
    queryKey: ['all-work-item-satisfaction'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('work_item_satisfaction')
        .select('*')
        .not('csat_score', 'is', null)
        .order('submitted_at', { ascending: false });
      if (error) throw error;
      return data as WorkItemSatisfaction[];
    },
  });

  const submitSurvey = useMutation({
    mutationFn: async ({ id, csatScore, npsScore, comment }: {
      id: string;
      csatScore: number;
      npsScore?: number;
      comment?: string;
    }) => {
      const { data, error } = await supabase
        .from('work_item_satisfaction')
        .update({
          csat_score: csatScore,
          nps_score: npsScore,
          feedback_comment: comment,
          submitted_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-item-satisfaction'] });
      queryClient.invalidateQueries({ queryKey: ['all-work-item-satisfaction'] });
      toast({ title: 'Feedback submitted, thank you!' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to submit', description: error.message, variant: 'destructive' });
    },
  });

  // Calculate analytics
  const analytics = {
    totalResponses: allSatisfaction.length,
    avgCsat: allSatisfaction.length > 0
      ? allSatisfaction.reduce((sum, s) => sum + (s.csat_score || 0), 0) / allSatisfaction.length
      : 0,
    avgNps: allSatisfaction.filter(s => s.nps_score !== null).length > 0
      ? allSatisfaction.filter(s => s.nps_score !== null)
          .reduce((sum, s) => sum + (s.nps_score || 0), 0) / 
        allSatisfaction.filter(s => s.nps_score !== null).length
      : 0,
    promoters: allSatisfaction.filter(s => (s.nps_score || 0) >= 9).length,
    detractors: allSatisfaction.filter(s => s.nps_score !== null && s.nps_score <= 6).length,
    lowCsatCount: allSatisfaction.filter(s => (s.csat_score || 5) <= 2).length,
  };

  const npsScore = analytics.totalResponses > 0
    ? Math.round(((analytics.promoters - analytics.detractors) / analytics.totalResponses) * 100)
    : 0;

  return {
    satisfaction,
    isLoading,
    submitSurvey,
    allSatisfaction,
    analytics: { ...analytics, npsScore },
  };
};

// Hook for escalation history
export const useWorkItemEscalations = (workItemId: string) => {
  const { data: escalations = [], isLoading } = useQuery({
    queryKey: ['work-item-escalations', workItemId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('work_item_escalations')
        .select('*')
        .eq('work_item_id', workItemId)
        .order('escalated_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!workItemId,
  });

  return { escalations, isLoading };
};
