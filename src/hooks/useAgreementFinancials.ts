import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';
import type {
  PaymentType,
  InvoiceGeneration,
  InstallmentStatus,
  ScheduleRow,
} from '@/lib/agreements/paymentSchedule';

export interface AgreementPayment {
  id: string;
  tenant_id: string;
  agreement_id: string;
  payment_type: PaymentType;
  total_amount: number;
  currency: string;
  start_date: string | null;
  end_date: string | null;
  invoice_generation: InvoiceGeneration;
  invoice_day: number | null;
  grace_period_days: number;
  late_fee_percent: number | null;
  notes: string | null;
  auto_generate_invoices: boolean;
  notify_before_days: number;
}

export interface AgreementInstallment {
  id: string;
  agreement_id: string;
  installment_no: number;
  period_label: string | null;
  amount: number;
  due_date: string;
  status: InstallmentStatus;
  paid_amount: number;
  paid_at: string | null;
  invoice_number: string | null;
  notes: string | null;
}

export interface EscalationContact {
  id: string;
  agreement_id: string;
  level: number;
  contact_type: 'internal' | 'external';
  user_id: string | null;
  contact_name: string;
  role_title: string | null;
  email: string | null;
  phone: string | null;
  trigger_sla_breach: boolean;
  trigger_payment_delay: boolean;
  trigger_issue_unresolved: boolean;
  escalate_after_hours: number;
  notify_email: boolean;
  notify_whatsapp: boolean;
  notes: string | null;
}

const sb: any = supabase;

export const useAgreementFinancials = (agreementId: string | undefined) => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();

  const paymentQuery = useQuery({
    queryKey: ['agreement-payment', agreementId],
    queryFn: async (): Promise<AgreementPayment | null> => {
      if (!agreementId) return null;
      const { data, error } = await sb
        .from('agreement_payments')
        .select('*')
        .eq('agreement_id', agreementId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!agreementId,
  });

  const scheduleQuery = useQuery({
    queryKey: ['agreement-schedule', agreementId],
    queryFn: async (): Promise<AgreementInstallment[]> => {
      if (!agreementId) return [];
      const { data, error } = await sb
        .from('agreement_payment_schedule')
        .select('*')
        .eq('agreement_id', agreementId)
        .order('installment_no', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!agreementId,
  });

  const escalationQuery = useQuery({
    queryKey: ['agreement-escalation', agreementId],
    queryFn: async (): Promise<EscalationContact[]> => {
      if (!agreementId) return [];
      const { data, error } = await sb
        .from('agreement_escalation_matrix')
        .select('*')
        .eq('agreement_id', agreementId)
        .order('level', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!agreementId,
  });

  // Upsert payment terms
  const upsertPayment = useMutation({
    mutationFn: async (input: Partial<AgreementPayment>) => {
      if (!agreementId || !tenantId) throw new Error('Missing context');
      const existing = paymentQuery.data;
      if (existing) {
        const { data, error } = await sb
          .from('agreement_payments')
          .update(input)
          .eq('id', existing.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await sb
        .from('agreement_payments')
        .insert({
          tenant_id: tenantId,
          agreement_id: agreementId,
          created_by: user?.id ?? null,
          ...input,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['agreement-payment', agreementId] });
      toast({ title: 'Payment terms saved' });
    },
    onError: (e: any) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });

  // Replace full schedule
  const replaceSchedule = useMutation({
    mutationFn: async (rows: ScheduleRow[]) => {
      if (!agreementId || !tenantId) throw new Error('Missing context');
      // Delete existing pending/non-paid rows; preserve paid ones
      const { data: existing } = await sb
        .from('agreement_payment_schedule')
        .select('id, status')
        .eq('agreement_id', agreementId);
      const toDelete = (existing || []).filter((r: any) => r.status !== 'paid').map((r: any) => r.id);
      if (toDelete.length > 0) {
        await sb.from('agreement_payment_schedule').delete().in('id', toDelete);
      }
      const paidCount = (existing || []).filter((r: any) => r.status === 'paid').length;
      const insertRows = rows.map((r, i) => ({
        tenant_id: tenantId,
        agreement_id: agreementId,
        installment_no: paidCount + i + 1,
        period_label: r.period_label,
        amount: r.amount,
        due_date: r.due_date,
        status: 'pending' as InstallmentStatus,
      }));
      if (insertRows.length === 0) return;
      const { error } = await sb.from('agreement_payment_schedule').insert(insertRows);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['agreement-schedule', agreementId] });
      toast({ title: 'Schedule generated' });
    },
    onError: (e: any) => toast({ title: 'Generate failed', description: e.message, variant: 'destructive' }),
  });

  const updateInstallment = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<AgreementInstallment> }) => {
      const { error } = await sb.from('agreement_payment_schedule').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agreement-schedule', agreementId] }),
    onError: (e: any) => toast({ title: 'Update failed', description: e.message, variant: 'destructive' }),
  });

  const deleteInstallment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('agreement_payment_schedule').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agreement-schedule', agreementId] }),
  });

  const addInstallment = useMutation({
    mutationFn: async (row: Omit<AgreementInstallment, 'id' | 'agreement_id' | 'paid_amount' | 'paid_at' | 'invoice_number'>) => {
      if (!agreementId || !tenantId) throw new Error('Missing context');
      const { error } = await sb.from('agreement_payment_schedule').insert({
        tenant_id: tenantId,
        agreement_id: agreementId,
        ...row,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agreement-schedule', agreementId] }),
  });

  // Escalation
  const upsertEscalation = useMutation({
    mutationFn: async (input: Partial<EscalationContact> & { id?: string }) => {
      if (!agreementId || !tenantId) throw new Error('Missing context');
      if (input.id) {
        const { id, ...patch } = input;
        const { error } = await sb.from('agreement_escalation_matrix').update(patch).eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await sb.from('agreement_escalation_matrix').insert({
          tenant_id: tenantId,
          agreement_id: agreementId,
          ...input,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['agreement-escalation', agreementId] });
      toast({ title: 'Escalation saved' });
    },
    onError: (e: any) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });

  const deleteEscalation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('agreement_escalation_matrix').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agreement-escalation', agreementId] }),
  });

  return {
    payment: paymentQuery.data,
    schedule: scheduleQuery.data ?? [],
    escalation: escalationQuery.data ?? [],
    isLoading: paymentQuery.isLoading || scheduleQuery.isLoading || escalationQuery.isLoading,
    upsertPayment,
    replaceSchedule,
    updateInstallment,
    deleteInstallment,
    addInstallment,
    upsertEscalation,
    deleteEscalation,
  };
};

// List of tenant users for the escalation user picker
export const useTenantUsers = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['tenant-users-basic', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await sb
        .from('profiles')
        .select('id, full_name, email, phone, designation')
        .eq('tenant_id', tenantId)
        .order('full_name', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });
};
