import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const sb: any = supabase;

export interface Division {
  id: string; tenant_id: string; name: string; code: string | null;
  description: string | null; head_employee_id: string | null;
  zoho_division_id: string | null; is_active: boolean;
}
export interface Designation {
  id: string; tenant_id: string; name: string; code: string | null;
  level: number | null; division_id: string | null;
  zoho_designation_id: string | null; is_active: boolean;
}
export interface ReportingLine {
  id: string; tenant_id: string; employee_id: string; manager_id: string;
  relationship_type: string; effective_from: string; effective_to: string | null;
  is_active: boolean;
}

const getTenantId = async () => {
  const { data: userData } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user?.id || '').single();
  if (!profile?.tenant_id) throw new Error('Tenant not found');
  return { tenant_id: profile.tenant_id, user_id: userData.user?.id };
};

export const useDivisions = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({
    queryKey: ['hr_divisions'],
    queryFn: async () => {
      const { data, error } = await sb.from('hr_divisions').select('*').order('name');
      if (error) throw error;
      return (data || []) as Division[];
    },
  });
  const upsert = useMutation({
    mutationFn: async (input: Partial<Division> & { name: string }) => {
      const { tenant_id } = await getTenantId();
      const payload = { ...input, tenant_id };
      const { error } = await sb.from('hr_divisions').upsert(payload);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_divisions'] }); toast({ title: 'Saved' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('hr_divisions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_divisions'] }); toast({ title: 'Deleted' }); },
  });
  return { ...query, upsert, remove };
};

export const useDesignations = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({
    queryKey: ['hr_designations'],
    queryFn: async () => {
      const { data, error } = await sb.from('hr_designations').select('*').order('level', { ascending: true });
      if (error) throw error;
      return (data || []) as Designation[];
    },
  });
  const upsert = useMutation({
    mutationFn: async (input: Partial<Designation> & { name: string }) => {
      const { tenant_id } = await getTenantId();
      const { error } = await sb.from('hr_designations').upsert({ ...input, tenant_id });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_designations'] }); toast({ title: 'Saved' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('hr_designations').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_designations'] }); toast({ title: 'Deleted' }); },
  });
  return { ...query, upsert, remove };
};

export const useReportingLines = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({
    queryKey: ['hr_reporting_lines'],
    queryFn: async () => {
      const { data, error } = await sb.from('hr_reporting_lines').select('*').eq('is_active', true);
      if (error) throw error;
      return (data || []) as ReportingLine[];
    },
  });
  const setManager = useMutation({
    mutationFn: async (args: { employee_id: string; manager_id: string }) => {
      const { tenant_id, user_id } = await getTenantId();
      // deactivate previous primary
      await sb.from('hr_reporting_lines').update({ is_active: false, effective_to: new Date().toISOString().slice(0, 10) })
        .eq('employee_id', args.employee_id).eq('relationship_type', 'primary').eq('is_active', true);
      const { error } = await sb.from('hr_reporting_lines').insert({
        tenant_id, employee_id: args.employee_id, manager_id: args.manager_id,
        relationship_type: 'primary', created_by: user_id,
      });
      if (error) throw error;
      // also mirror onto hr_employees.reporting_manager_id
      await sb.from('hr_employees').update({ reporting_manager_id: args.manager_id }).eq('id', args.employee_id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_reporting_lines'] });
      qc.invalidateQueries({ queryKey: ['hr_employees'] });
      toast({ title: 'Reporting line updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
  return { ...query, setManager };
};
