import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface BulkEditPayload {
  ids: string[];
  field: string;
  value: any;
}

export const useBulkEdit = (tableName: string, queryKeys: string[] = []) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const bulkUpdate = useMutation({
    mutationFn: async ({ ids, field, value }: BulkEditPayload) => {
      if (!user?.id) throw new Error('Not authenticated');

      const { error } = await supabase
        .from(tableName as any)
        .update({ [field]: value } as any)
        .in('id', ids);

      if (error) throw error;

      // Audit
      await supabase.from('bulk_edit_audit').insert({
        user_id: user.id,
        entity_type: tableName,
        entity_ids: ids,
        field_changed: field,
        new_value: String(value),
        record_count: ids.length,
      });

      return ids.length;
    },
    onSuccess: (count, { field }) => {
      queryKeys.forEach(key => queryClient.invalidateQueries({ queryKey: [key] }));
      toast({ title: `Updated ${field} for ${count} records` });
    },
    onError: (e: Error) => {
      toast({ title: 'Bulk update failed', description: e.message, variant: 'destructive' });
    },
  });

  return { bulkUpdate };
};
