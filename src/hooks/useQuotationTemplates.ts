import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export interface TCTemplate {
  id: string;
  tenant_id: string;
  template_name: string;
  template_content: string;
  is_default: boolean;
  is_active: boolean;
  version: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const useQuotationTemplates = () => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();

  // Fetch all active templates
  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['tc-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotation_tc_templates')
        .select('*')
        .eq('is_active', true)
        .order('is_default', { ascending: false })
        .order('template_name');

      if (error) throw error;
      return data as TCTemplate[];
    },
    enabled: !!user,
  });

  // Get default template
  const defaultTemplate = templates.find(t => t.is_default) || templates[0] || null;

  // Create new template
  const createTemplate = useMutation({
    mutationFn: async (data: { template_name: string; template_content: string; is_default?: boolean }) => {
      // If setting as default, unset other defaults first
      if (data.is_default) {
        await supabase
          .from('quotation_tc_templates')
          .update({ is_default: false })
          .eq('is_default', true);
      }

      const { data: result, error } = await supabase
        .from('quotation_tc_templates')
        .insert({
          template_name: data.template_name,
          template_content: data.template_content,
          is_default: data.is_default || false,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tc-templates'] });
      toast({ title: 'Template created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create template', description: error.message, variant: 'destructive' });
    },
  });

  // Update template
  const updateTemplate = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; template_name?: string; template_content?: string; is_default?: boolean }) => {
      // If setting as default, unset other defaults first
      if (data.is_default) {
        await supabase
          .from('quotation_tc_templates')
          .update({ is_default: false })
          .eq('is_default', true)
          .neq('id', id);
      }

      const { data: result, error } = await supabase
        .from('quotation_tc_templates')
        .update({
          ...data,
          version: data.template_content ? (await getCurrentVersion(id)) + 1 : undefined,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tc-templates'] });
      toast({ title: 'Template updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update template', description: error.message, variant: 'destructive' });
    },
  });

  // Set as default
  const setAsDefault = useMutation({
    mutationFn: async (templateId: string) => {
      // Unset all defaults first
      await supabase
        .from('quotation_tc_templates')
        .update({ is_default: false })
        .eq('is_default', true);

      // Set new default
      const { error } = await supabase
        .from('quotation_tc_templates')
        .update({ is_default: true })
        .eq('id', templateId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tc-templates'] });
      toast({ title: 'Default template updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to set default', description: error.message, variant: 'destructive' });
    },
  });

  // Delete template (soft delete)
  const deleteTemplate = useMutation({
    mutationFn: async (templateId: string) => {
      const { error } = await supabase
        .from('quotation_tc_templates')
        .update({ is_active: false })
        .eq('id', templateId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tc-templates'] });
      toast({ title: 'Template deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete template', description: error.message, variant: 'destructive' });
    },
  });

  const getCurrentVersion = async (templateId: string): Promise<number> => {
    const { data } = await supabase
      .from('quotation_tc_templates')
      .select('version')
      .eq('id', templateId)
      .single();
    return data?.version || 1;
  };

  const canManageTemplates = role === 'admin';

  return {
    templates,
    isLoading,
    defaultTemplate,
    createTemplate,
    updateTemplate,
    setAsDefault,
    deleteTemplate,
    canManageTemplates,
  };
};
