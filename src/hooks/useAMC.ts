import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface AMCContract {
  id: string;
  tenant_id: string;
  contract_number: string;
  client_id: string | null;
  title: string;
  description: string | null;
  status: string;
  start_date: string;
  end_date: string;
  contract_value: number;
  billing_frequency: string;
  sla_response_hours: number;
  sla_resolution_hours: number;
  covered_assets: string[];
  terms: string | null;
  auto_renew: boolean;
  renewal_reminder_days: number;
  support_type: string;
  visit_frequency: string;
  contract_type: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  client_name?: string;
}

export interface ServiceVisit {
  id: string;
  tenant_id: string;
  contract_id: string;
  asset_id: string | null;
  visit_date: string;
  status: string;
  engineer_id: string | null;
  visit_type: string;
  summary: string | null;
  issues_found: string | null;
  actions_taken: string | null;
  parts_replaced: string | null;
  cost: number;
  client_feedback: string | null;
  next_visit_date: string | null;
  created_at: string;
  updated_at: string;
  engineer_name?: string;
  contract_title?: string;
}

export const useAMCContracts = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['amc-contracts', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('amc_contracts')
        .select('*, clients(business_name)')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((c: any) => ({
        ...c,
        client_name: c.clients?.business_name || null,
      })) as AMCContract[];
    },
    enabled: !!tenant?.id,
  });
};

export const useServiceVisits = (contractId?: string) => {
  return useQuery({
    queryKey: ['service-visits', contractId],
    queryFn: async () => {
      let query = supabase
        .from('amc_service_visits')
        .select('*, profiles:engineer_id(full_name), amc_contracts:contract_id(title)')
        .order('visit_date', { ascending: false });
      if (contractId) query = query.eq('contract_id', contractId);
      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map((v: any) => ({
        ...v,
        engineer_name: v.profiles?.full_name || null,
        contract_title: v.amc_contracts?.title || null,
      })) as ServiceVisit[];
    },
  });
};

export const useCreateAMC = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenant } = useTenant();
  return useMutation({
    mutationFn: async (contract: Partial<AMCContract>) => {
      const { data, error } = await supabase.from('amc_contracts').insert({ ...contract, tenant_id: tenant!.id } as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['amc-contracts'] }); toast({ title: 'AMC Contract Created' }); },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useUpdateAMC = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AMCContract> & { id: string }) => {
      const { error } = await supabase.from('amc_contracts').update(updates as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['amc-contracts'] }); toast({ title: 'AMC Contract Updated' }); },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useCreateServiceVisit = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenant } = useTenant();
  return useMutation({
    mutationFn: async (visit: Partial<ServiceVisit>) => {
      const { data, error } = await supabase.from('amc_service_visits').insert({ ...visit, tenant_id: tenant!.id } as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['service-visits'] }); toast({ title: 'Service Visit Created' }); },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useUpdateServiceVisit = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ServiceVisit> & { id: string }) => {
      const { error } = await supabase.from('amc_service_visits').update(updates as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['service-visits'] }); toast({ title: 'Service Visit Updated' }); },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useGenerateVisits = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenant } = useTenant();
  return useMutation({
    mutationFn: async (contract: AMCContract) => {
      const freqMap: Record<string, number> = { weekly: 7, biweekly: 14, monthly: 30, quarterly: 90, yearly: 365 };
      const interval = freqMap[contract.visit_frequency] || 30;
      const start = new Date(contract.start_date);
      const end = new Date(contract.end_date);
      const visits: any[] = [];
      let current = new Date(start);
      while (current <= end) {
        visits.push({
          tenant_id: tenant!.id,
          contract_id: contract.id,
          visit_date: current.toISOString().split('T')[0],
          status: 'scheduled',
          visit_type: contract.support_type === 'onsite' ? 'onsite' : 'remote',
          summary: `Scheduled ${contract.visit_frequency} visit`,
        });
        current.setDate(current.getDate() + interval);
      }
      if (visits.length > 0) {
        const { error } = await supabase.from('amc_service_visits').insert(visits);
        if (error) throw error;
      }
      return visits.length;
    },
    onSuccess: (count) => {
      qc.invalidateQueries({ queryKey: ['service-visits'] });
      toast({ title: `${count} visits scheduled` });
    },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};
