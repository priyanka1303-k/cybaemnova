import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ProjectCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  display_order: number;
  tenant_id: string | null;
  created_at: string;
  updated_at: string;
}

export const useProjectCategories = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['project_categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('project_categories')
        .select('*')
        .order('display_order', { ascending: true });
      if (error) throw error;
      return data as ProjectCategory[];
    },
  });

  const activeCategories = categories.filter(c => c.is_active);

  const createCategory = useMutation({
    mutationFn: async (cat: Partial<ProjectCategory>) => {
      const slug = (cat.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const { data, error } = await supabase
        .from('project_categories')
        .insert([{ name: cat.name!, slug, description: cat.description || null, display_order: cat.display_order || 0 }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_categories'] });
      toast({ title: 'Category created' });
    },
    onError: (e: Error) => toast({ title: 'Failed to create category', description: e.message, variant: 'destructive' }),
  });

  const updateCategory = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ProjectCategory> & { id: string }) => {
      const { data, error } = await supabase
        .from('project_categories')
        .update(updates as any)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_categories'] });
      toast({ title: 'Category updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed to update category', description: e.message, variant: 'destructive' }),
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('project_categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_categories'] });
      toast({ title: 'Category deleted' });
    },
    onError: (e: Error) => toast({ title: 'Failed to delete category', description: e.message, variant: 'destructive' }),
  });

  return { categories, activeCategories, isLoading, createCategory, updateCategory, deleteCategory };
};
