import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface SlaPolicy {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  priority: string;
  category_id: string | null;
  response_hours: number;
  resolution_hours: number;
  business_hours_only: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EscalationRule {
  id: string;
  tenant_id: string;
  name: string;
  priority: string | null;
  trigger_type: string;
  threshold_percent: number;
  escalation_level: number;
  notify_user_ids: string[];
  notify_role: string | null;
  bump_priority: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useSlaPolicies = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['sla-policies', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sla_policies' as any)
        .select('*')
        .order('priority', { ascending: true })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as SlaPolicy[];
    },
  });
};

export const useEscalationRules = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['escalation-rules', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('escalation_rules' as any)
        .select('*')
        .order('escalation_level', { ascending: true });
      if (error) throw error;
      return (data || []) as unknown as EscalationRule[];
    },
  });
};

export const useSavePolicy = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (payload: Partial<SlaPolicy> & { id?: string }) => {
      const body: any = { ...payload, tenant_id: tenantId };
      if (payload.id) {
        const { error } = await supabase.from('sla_policies' as any).update(body).eq('id', payload.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('sla_policies' as any).insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sla-policies'] });
      toast({ title: 'SLA policy saved' });
    },
    onError: (e: any) => toast({ title: 'Failed to save', description: e.message, variant: 'destructive' }),
  });
};

export const useDeletePolicy = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('sla_policies' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sla-policies'] });
      toast({ title: 'Policy deleted' });
    },
  });
};

export const useSaveRule = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (payload: Partial<EscalationRule> & { id?: string }) => {
      const body: any = { ...payload, tenant_id: tenantId };
      if (payload.id) {
        const { error } = await supabase.from('escalation_rules' as any).update(body).eq('id', payload.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('escalation_rules' as any).insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['escalation-rules'] });
      toast({ title: 'Escalation rule saved' });
    },
    onError: (e: any) => toast({ title: 'Failed to save', description: e.message, variant: 'destructive' }),
  });
};

export const useDeleteRule = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('escalation_rules' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['escalation-rules'] });
      toast({ title: 'Rule deleted' });
    },
  });
};

export const useScanBreaches = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('scan_ticket_sla_breaches' as any);
      if (error) throw error;
      return data as any;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['itsm-tickets'] });
      toast({
        title: 'SLA scan complete',
        description: `${data?.breached ?? 0} breached, ${data?.escalated ?? 0} escalated`,
      });
    },
    onError: (e: any) => toast({ title: 'Scan failed', description: e.message, variant: 'destructive' }),
  });
};
