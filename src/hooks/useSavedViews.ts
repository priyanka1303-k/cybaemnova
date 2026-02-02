import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Json } from '@/integrations/supabase/types';

export interface SavedView {
  id: string;
  user_id: string;
  view_name: string;
  module: string;
  filters: Record<string, any>;
  sort_config: Record<string, any>;
  is_default: boolean;
  is_global: boolean;
  created_at: string;
  updated_at: string;
}

export const useSavedViews = (module: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch saved views for module
  const { data: savedViews, isLoading } = useQuery({
    queryKey: ['saved-views', module, user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('saved_views')
        .select('*')
        .eq('module', module)
        .or(`user_id.eq.${user.id},is_global.eq.true`)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as SavedView[];
    },
    enabled: !!user?.id,
  });

  // Create new view
  const createView = useMutation({
    mutationFn: async ({
      viewName,
      filters,
      sortConfig,
      isDefault = false,
      isGlobal = false,
    }: {
      viewName: string;
      filters: Record<string, any>;
      sortConfig?: Record<string, any>;
      isDefault?: boolean;
      isGlobal?: boolean;
    }) => {
      if (!user?.id) throw new Error('Not authenticated');

      // If setting as default, unset other defaults first
      if (isDefault) {
        await supabase
          .from('saved_views')
          .update({ is_default: false })
          .eq('module', module)
          .eq('user_id', user.id);
      }

      const insertData: {
        user_id: string;
        view_name: string;
        module: string;
        filters: Json;
        sort_config: Json;
        is_default: boolean;
        is_global: boolean;
      } = {
        user_id: user.id,
        view_name: viewName,
        module,
        filters: filters as Json,
        sort_config: (sortConfig || {}) as Json,
        is_default: isDefault,
        is_global: isGlobal,
      };

      const { data, error } = await supabase
        .from('saved_views')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-views', module] });
      toast({ title: 'View saved successfully' });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to save view',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Update view
  const updateView = useMutation({
    mutationFn: async ({
      viewId,
      updates,
    }: {
      viewId: string;
      updates: Partial<Pick<SavedView, 'view_name' | 'filters' | 'sort_config' | 'is_default'>>;
    }) => {
      if (!user?.id) throw new Error('Not authenticated');

      // If setting as default, unset other defaults first
      if (updates.is_default) {
        await supabase
          .from('saved_views')
          .update({ is_default: false })
          .eq('module', module)
          .eq('user_id', user.id);
      }

      const { error } = await supabase
        .from('saved_views')
        .update({
          ...updates,
          filters: updates.filters as Json,
          sort_config: updates.sort_config as Json,
          updated_at: new Date().toISOString(),
        })
        .eq('id', viewId)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-views', module] });
      toast({ title: 'View updated' });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to update view',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Delete view
  const deleteView = useMutation({
    mutationFn: async (viewId: string) => {
      if (!user?.id) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('saved_views')
        .delete()
        .eq('id', viewId)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-views', module] });
      toast({ title: 'View deleted' });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to delete view',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Set view as default
  const setDefaultView = async (viewId: string | null) => {
    if (!user?.id) return;

    // Unset all defaults first
    await supabase
      .from('saved_views')
      .update({ is_default: false })
      .eq('module', module)
      .eq('user_id', user.id);

    // Set new default if provided
    if (viewId) {
      await supabase
        .from('saved_views')
        .update({ is_default: true })
        .eq('id', viewId)
        .eq('user_id', user.id);
    }

    queryClient.invalidateQueries({ queryKey: ['saved-views', module] });
  };

  // Get default view
  const defaultView = savedViews?.find(v => v.is_default && v.user_id === user?.id);

  return {
    savedViews: savedViews || [],
    defaultView,
    isLoading,
    createView: createView.mutate,
    updateView: updateView.mutate,
    deleteView: deleteView.mutate,
    setDefaultView,
    isCreating: createView.isPending,
  };
};
