import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export type QuestionType = 'text' | 'textarea' | 'select' | 'multiselect';

export interface HRRole {
  id: string;
  tenant_id: string;
  name: string;
  slug: string;
  description: string | null;
  status: 'active' | 'inactive';
  is_default: boolean;
  sort_order: number;
}

export interface HRQuestion {
  id: string;
  tenant_id: string;
  role_id: string;
  section: string | null;
  question_key: string;
  question_text: string;
  type: QuestionType;
  options: string[];
  placeholder: string | null;
  is_required: boolean;
  min_length: number | null;
  sort_order: number;
  enabled: boolean;
}

/* ---------- Roles (authenticated tenant view) ---------- */
export const useHRRoles = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['hr_roles', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_application_roles' as any)
        .select('*')
        .eq('tenant_id', tenant!.id)
        .order('sort_order');
      if (error) throw error;
      return (data || []) as unknown as HRRole[];
    },
    enabled: !!tenant?.id,
  });
};

/* ---------- Public branding (unauthenticated apply page) ---------- */
export interface PublicBranding {
  title: string | null;
  description: string | null;
  enabled: boolean;
  company_name: string | null;
  tagline: string | null;
  logo_url: string | null;
  banner_url: string | null;
  primary_color: string | null;
  accent_color: string | null;
  font_family: string | null;
}

export const usePublicBranding = (tenantId?: string) =>
  useQuery({
    queryKey: ['public_hr_branding', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_application_settings' as any)
        .select('title,description,enabled,company_name,tagline,logo_url,banner_url,primary_color,accent_color,font_family')
        .eq('tenant_id', tenantId!)
        .eq('form_slug', 'internship')
        .maybeSingle();
      if (error) throw error;
      return (data || null) as unknown as PublicBranding | null;
    },
    enabled: !!tenantId,
  });

/* ---------- Public roles (unauthenticated apply page) ---------- */
export const usePublicRoles = (tenantId?: string) =>
  useQuery({
    queryKey: ['public_hr_roles', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_application_roles' as any)
        .select('id, name, slug, description, sort_order')
        .eq('tenant_id', tenantId!)
        .eq('status', 'active')
        .order('sort_order');
      if (error) throw error;
      return (data || []) as unknown as HRRole[];
    },
    enabled: !!tenantId,
  });

export const useUpsertRole = () => {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (vals: Partial<HRRole> & { id?: string }) => {
      const payload: any = { ...vals, tenant_id: tenant?.id };
      if (!payload.slug && payload.name) {
        payload.slug = payload.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      }
      const { error } = await supabase.from('hr_application_roles' as any).upsert(payload, { onConflict: 'tenant_id,slug' });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_roles'] });
      toast({ title: 'Role saved' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

export const useDeleteRole = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hr_application_roles' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_roles'] });
      toast({ title: 'Role removed' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

/* ---------- Questions ---------- */
export const useHRQuestions = (roleId?: string) =>
  useQuery({
    queryKey: ['hr_questions', roleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_application_questions' as any)
        .select('*')
        .eq('role_id', roleId!)
        .order('sort_order');
      if (error) throw error;
      return (data || []) as unknown as HRQuestion[];
    },
    enabled: !!roleId,
  });

/** Public read of enabled questions for a role (anon-friendly) */
export const usePublicQuestions = (roleId?: string) =>
  useQuery({
    queryKey: ['public_hr_questions', roleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_application_questions' as any)
        .select('*')
        .eq('role_id', roleId!)
        .eq('enabled', true)
        .order('sort_order');
      if (error) throw error;
      return (data || []) as unknown as HRQuestion[];
    },
    enabled: !!roleId,
  });

export const useUpsertQuestion = () => {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (vals: Partial<HRQuestion> & { id?: string; role_id: string }) => {
      const payload: any = { ...vals, tenant_id: tenant?.id };
      if (!payload.question_key && payload.question_text) {
        payload.question_key = payload.question_text.trim().toLowerCase()
          .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || `q_${Date.now()}`;
      }
      const { error } = await supabase.from('hr_application_questions' as any).upsert(payload);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['hr_questions', v.role_id] });
      toast({ title: 'Question saved' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

export const useDeleteQuestion = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (vals: { id: string; role_id: string }) => {
      const { error } = await supabase.from('hr_application_questions' as any).delete().eq('id', vals.id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['hr_questions', v.role_id] });
      toast({ title: 'Question removed' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

export const useReorderQuestions = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vals: { role_id: string; ordered: { id: string; sort_order: number }[] }) => {
      await Promise.all(vals.ordered.map(o =>
        supabase.from('hr_application_questions' as any).update({ sort_order: o.sort_order } as any).eq('id', o.id)
      ));
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['hr_questions', v.role_id] }),
  });
};
