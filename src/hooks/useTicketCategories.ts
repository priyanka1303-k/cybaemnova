import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface TicketCategory {
  id: string;
  tenant_id: string;
  name: string;
  parent_id: string | null;
  code: string | null;
  description: string | null;
  color: string | null;
  icon: string | null;
  display_order: number;
  default_priority: 'low' | 'medium' | 'high' | 'critical';
  default_sla_hours: number;
  default_response_hours: number;
  department_id: string | null;
  team_id: string | null;
  severity: string | null;
  workflow_key: string | null;
  requires_approval: boolean;
  dynamic_fields: any[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useTicketCategories = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenantId } = useTenantFilter();

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['ticket-categories', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ticket_categories')
        .select('*')
        .order('display_order', { ascending: true })
        .order('name', { ascending: true });
      if (error) throw error;
      return (data || []) as unknown as TicketCategory[];
    },
    enabled: !!tenantId,
  });

  const parents = categories.filter((c) => !c.parent_id);
  const childrenOf = (parentId: string) => categories.filter((c) => c.parent_id === parentId);

  const upsert = useMutation({
    mutationFn: async (payload: Partial<TicketCategory> & { id?: string }) => {
      if (payload.id) {
        const { id, ...rest } = payload;
        const { data, error } = await supabase
          .from('ticket_categories')
          .update(rest as any)
          .eq('id', id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase
        .from('ticket_categories')
        .insert(payload as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ticket-categories'] });
      toast({ title: 'Category saved' });
    },
    onError: (e: Error) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('ticket_categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ticket-categories'] });
      toast({ title: 'Category deleted' });
    },
    onError: (e: Error) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });

  return { categories, parents, childrenOf, isLoading, upsert, remove };
};
