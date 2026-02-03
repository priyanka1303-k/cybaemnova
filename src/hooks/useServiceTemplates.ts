import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export interface ServiceTemplate {
  id: string;
  tenant_id: string | null;
  service_id: string | null;
  template_name: string;
  default_subject: string | null;
  scope_wording: string | null;
  default_line_items: any[];
  default_terms: string | null;
  default_validity_days: number;
  is_active: boolean;
  is_locked: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  service?: {
    id: string;
    service_name: string;
  };
}

export const useServiceTemplates = () => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['service-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotation_service_templates')
        .select(`
          *,
          service:services(id, name)
        `)
        .eq('is_active', true)
        .order('template_name');

      if (error) throw error;
      return (data || []).map(t => ({
        ...t,
        service: t.service ? { id: (t.service as any).id, service_name: (t.service as any).name } : undefined
      })) as ServiceTemplate[];
    },
    enabled: !!user,
  });

  const getTemplateForService = (serviceId: string | null) => {
    if (!serviceId) return null;
    return templates.find(t => t.service_id === serviceId) || null;
  };

  const createTemplate = useMutation({
    mutationFn: async (data: {
      service_id: string;
      template_name: string;
      default_subject?: string;
      scope_wording?: string;
      default_line_items?: any[];
      default_terms?: string;
      default_validity_days?: number;
    }) => {
      const { data: result, error } = await supabase
        .from('quotation_service_templates')
        .insert({
          ...data,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-templates'] });
      toast({ title: 'Template created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create template', description: error.message, variant: 'destructive' });
    },
  });

  const updateTemplate = useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & Partial<ServiceTemplate>) => {
      const { data: result, error } = await supabase
        .from('quotation_service_templates')
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-templates'] });
      toast({ title: 'Template updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update template', description: error.message, variant: 'destructive' });
    },
  });

  const deleteTemplate = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('quotation_service_templates')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-templates'] });
      toast({ title: 'Template deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete template', description: error.message, variant: 'destructive' });
    },
  });

  const canManageTemplates = role === 'admin';

  return {
    templates,
    isLoading,
    getTemplateForService,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    canManageTemplates,
  };
};
