import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { differenceInDays, addYears } from 'date-fns';
import type { AMCContract } from './useAMC';

export interface AMCRenewal {
  id: string;
  tenant_id: string;
  original_contract_id: string;
  new_contract_id: string | null;
  client_id: string | null;
  status: string;
  renewal_type: string;
  proposed_value: number;
  proposed_start_date: string | null;
  proposed_end_date: string | null;
  assigned_to: string | null;
  notes: string | null;
  renewed_at: string | null;
  created_at: string;
  updated_at: string;
  contract_title?: string;
  client_name?: string;
  assigned_name?: string;
}

export const useAMCRenewals = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['amc-renewals', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('amc_renewals')
        .select('*, amc_contracts!amc_renewals_original_contract_id_fkey(title, client_id, clients(business_name)), profiles:assigned_to(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => ({
        ...r,
        contract_title: r.amc_contracts?.title || null,
        client_name: r.amc_contracts?.clients?.business_name || null,
        assigned_name: r.profiles?.full_name || null,
      })) as AMCRenewal[];
    },
    enabled: !!tenant?.id,
  });
};

export const useCreateRenewal = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenant } = useTenant();
  return useMutation({
    mutationFn: async (contract: AMCContract) => {
      // Check for existing pending renewal
      const { data: existing } = await supabase
        .from('amc_renewals')
        .select('id')
        .eq('original_contract_id', contract.id)
        .eq('status', 'pending')
        .maybeSingle();
      if (existing) throw new Error('A pending renewal already exists for this contract');

      const proposedStart = contract.end_date;
      const proposedEnd = addYears(new Date(contract.end_date), 1).toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('amc_renewals')
        .insert({
          tenant_id: tenant!.id,
          original_contract_id: contract.id,
          client_id: contract.client_id,
          status: 'pending',
          renewal_type: 'standard',
          proposed_value: contract.contract_value,
          proposed_start_date: proposedStart,
          proposed_end_date: proposedEnd,
          assigned_to: contract.created_by,
        } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['amc-renewals'] });
      toast({ title: 'Renewal Created', description: 'AMC renewal opportunity has been created.' });
    },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useProcessRenewal = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenant } = useTenant();
  return useMutation({
    mutationFn: async ({ renewal, action }: { renewal: AMCRenewal; action: 'approve' | 'reject' }) => {
      if (action === 'reject') {
        const { error } = await supabase
          .from('amc_renewals')
          .update({ status: 'rejected', updated_at: new Date().toISOString() } as any)
          .eq('id', renewal.id);
        if (error) throw error;
        return;
      }

      // Create new contract from original
      const { data: original, error: fetchErr } = await supabase
        .from('amc_contracts')
        .select('*')
        .eq('id', renewal.original_contract_id)
        .single();
      if (fetchErr) throw fetchErr;

      const contractNum = `${original.contract_number}-R${Date.now().toString(36).slice(-4).toUpperCase()}`;
      const { data: newContract, error: createErr } = await supabase
        .from('amc_contracts')
        .insert({
          tenant_id: tenant!.id,
          contract_number: contractNum,
          title: `${original.title} (Renewed)`,
          description: original.description,
          client_id: original.client_id,
          status: 'active',
          start_date: renewal.proposed_start_date,
          end_date: renewal.proposed_end_date,
          contract_value: renewal.proposed_value,
          billing_frequency: original.billing_frequency,
          sla_response_hours: original.sla_response_hours,
          sla_resolution_hours: original.sla_resolution_hours,
          auto_renew: original.auto_renew,
          support_type: original.support_type,
          visit_frequency: original.visit_frequency,
          contract_type: original.contract_type,
          created_by: original.created_by,
        } as any)
        .select()
        .single();
      if (createErr) throw createErr;

      // Mark old contract as expired
      await supabase.from('amc_contracts').update({ status: 'expired' } as any).eq('id', renewal.original_contract_id);

      // Update renewal record
      const { error: updateErr } = await supabase
        .from('amc_renewals')
        .update({
          status: 'completed',
          new_contract_id: newContract.id,
          renewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', renewal.id);
      if (updateErr) throw updateErr;
    },
    onSuccess: (_, { action }) => {
      qc.invalidateQueries({ queryKey: ['amc-renewals'] });
      qc.invalidateQueries({ queryKey: ['amc-contracts'] });
      toast({ title: action === 'approve' ? 'Contract Renewed' : 'Renewal Rejected' });
    },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

// Helper to get contracts needing renewal alerts
export const useExpiringContracts = () => {
  const { data: contracts } = useQuery({
    queryKey: ['amc-contracts-expiry'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('amc_contracts')
        .select('*, clients(business_name)')
        .eq('status', 'active')
        .is('deleted_at', null)
        .order('end_date', { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const now = new Date();
  const categorized = {
    critical: (contracts || []).filter((c: any) => {
      const d = differenceInDays(new Date(c.end_date), now);
      return d >= 0 && d <= 7;
    }),
    urgent: (contracts || []).filter((c: any) => {
      const d = differenceInDays(new Date(c.end_date), now);
      return d > 7 && d <= 15;
    }),
    warning: (contracts || []).filter((c: any) => {
      const d = differenceInDays(new Date(c.end_date), now);
      return d > 15 && d <= 30;
    }),
    upcoming: (contracts || []).filter((c: any) => {
      const d = differenceInDays(new Date(c.end_date), now);
      return d > 30 && d <= 60;
    }),
    expired: (contracts || []).filter((c: any) => differenceInDays(new Date(c.end_date), now) < 0),
  };

  return categorized;
};
