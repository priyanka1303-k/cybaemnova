import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ZohoEmployeeMapping {
  id: string;
  tenant_id: string;
  connection_id: string | null;
  zoho_employee_id: string;
  zoho_employee_code: string | null;
  zoho_full_name: string | null;
  zoho_email: string | null;
  zoho_phone: string | null;
  zoho_record: any;
  nova_employee_id: string | null;
  suggested_employee_id: string | null;
  match_method: string | null;
  confidence: number | null;
  status: 'pending' | 'approved' | 'rejected' | 'created';
  mapped_at: string | null;
  created_at: string;
}

export const useZohoMappings = (statusFilter: 'pending' | 'approved' | 'rejected' | 'all' = 'pending') => {
  const qc = useQueryClient();
  const { toast } = useToast();

  const mappingsQ = useQuery({
    queryKey: ['zoho_employee_mappings', statusFilter],
    queryFn: async () => {
      let q = supabase.from('zoho_employee_mappings' as any).select('*')
        .order('created_at', { ascending: false }).limit(500);
      if (statusFilter !== 'all') q = q.eq('status', statusFilter);
      const { data, error } = await q;
      if (error) throw error;
      return ((data || []) as unknown) as ZohoEmployeeMapping[];
    },
  });

  const counts = useQuery({
    queryKey: ['zoho_employee_mapping_counts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('zoho_employee_mappings' as any).select('status');
      if (error) throw error;
      const arr = ((data || []) as unknown) as Array<{ status: string }>;
      return {
        pending: arr.filter(r => r.status === 'pending').length,
        approved: arr.filter(r => r.status === 'approved').length,
        rejected: arr.filter(r => r.status === 'rejected').length,
        total: arr.length,
      };
    },
  });

  const linkMapping = useMutation({
    mutationFn: async (args: { mappingId: string; novaEmployeeId: string }) => {
      const mapping = mappingsQ.data?.find(m => m.id === args.mappingId);
      if (!mapping) throw new Error('Mapping not found');

      const { data: userData } = await supabase.auth.getUser();

      // Link: set zoho_employee_id on the Nova employee row, then mark mapping approved
      const { error: empErr } = await supabase.from('hr_employees')
        .update({ zoho_employee_id: mapping.zoho_employee_id })
        .eq('id', args.novaEmployeeId);
      if (empErr) throw empErr;

      const { error: mErr } = await supabase.from('zoho_employee_mappings' as any).update({
        nova_employee_id: args.novaEmployeeId,
        status: 'approved',
        match_method: mapping.match_method || 'manual',
        mapped_by: userData.user?.id,
        mapped_at: new Date().toISOString(),
      } as any).eq('id', args.mappingId);
      if (mErr) throw mErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['zoho_employee_mappings'] });
      qc.invalidateQueries({ queryKey: ['zoho_employee_mapping_counts'] });
      qc.invalidateQueries({ queryKey: ['hr_employees'] });
      toast({ title: 'Employee linked' });
    },
    onError: (e: Error) => toast({ title: 'Link failed', description: e.message, variant: 'destructive' }),
  });

  const createFromMapping = useMutation({
    mutationFn: async (mappingId: string) => {
      const mapping = mappingsQ.data?.find(m => m.id === mappingId);
      if (!mapping) throw new Error('Mapping not found');
      const { data: userData } = await supabase.auth.getUser();
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user?.id || '').single();
      if (!profile?.tenant_id) throw new Error('Tenant not found');

      const rec = mapping.zoho_record || {};
      const { data: emp, error: empErr } = await supabase.from('hr_employees').insert({
        tenant_id: profile.tenant_id,
        zoho_employee_id: mapping.zoho_employee_id,
        employee_code: mapping.zoho_employee_code,
        full_name: mapping.zoho_full_name || mapping.zoho_employee_code || 'Employee',
        email: mapping.zoho_email,
        phone: mapping.zoho_phone,
        department: rec.Department || null,
        designation: rec.Designation || null,
        employment_status: 'active',
        source: 'zoho',
      } as any).select('id').single();
      if (empErr) throw empErr;

      const { error: mErr } = await supabase.from('zoho_employee_mappings' as any).update({
        nova_employee_id: (emp as any).id,
        status: 'created',
        match_method: 'created_new',
        mapped_by: userData.user?.id,
        mapped_at: new Date().toISOString(),
      } as any).eq('id', mappingId);
      if (mErr) throw mErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['zoho_employee_mappings'] });
      qc.invalidateQueries({ queryKey: ['zoho_employee_mapping_counts'] });
      qc.invalidateQueries({ queryKey: ['hr_employees'] });
      toast({ title: 'Employee created in Nova' });
    },
    onError: (e: Error) => toast({ title: 'Create failed', description: e.message, variant: 'destructive' }),
  });

  const rejectMapping = useMutation({
    mutationFn: async (mappingId: string) => {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await supabase.from('zoho_employee_mappings' as any).update({
        status: 'rejected', mapped_by: userData.user?.id, mapped_at: new Date().toISOString(),
      } as any).eq('id', mappingId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['zoho_employee_mappings'] });
      qc.invalidateQueries({ queryKey: ['zoho_employee_mapping_counts'] });
      toast({ title: 'Mapping rejected' });
    },
  });

  return {
    mappings: mappingsQ.data ?? [],
    isLoading: mappingsQ.isLoading,
    counts: counts.data ?? { pending: 0, approved: 0, rejected: 0, total: 0 },
    linkMapping,
    createFromMapping,
    rejectMapping,
  };
};
