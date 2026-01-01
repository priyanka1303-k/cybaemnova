import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface AIOverrideLog {
  entity_type: string;
  entity_id: string;
  ai_recommendation: Record<string, any>;
  user_action: string;
  override_reason?: string;
}

export const useGovernance = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Log AI override
  const logAIOverride = useMutation({
    mutationFn: async (overrideData: AIOverrideLog) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('ai_override_logs')
        .insert({
          user_id: userData.user.id,
          ...overrideData,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-override-logs'] });
    },
    onError: (error: Error) => {
      console.error('Failed to log AI override:', error);
    },
  });

  // Archive entity (soft delete)
  const archiveEntity = useMutation({
    mutationFn: async ({ entityType, entityId }: { entityType: string; entityId: string }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('archive_entity', {
        p_entity_type: entityType,
        p_entity_id: entityId,
        p_user_id: userData.user.id,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [variables.entityType === 'lead' ? 'leads' : 'closures'] });
      toast({ title: 'Record archived successfully' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to archive record', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Check if entity can be edited
  const checkCanEdit = async (entityType: string, entityId: string): Promise<boolean> => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return false;

      const { data, error } = await supabase.rpc('can_edit_entity', {
        p_entity_type: entityType,
        p_entity_id: entityId,
        p_user_id: userData.user.id,
      });

      if (error) {
        console.error('Error checking edit permissions:', error);
        return false;
      }

      return data;
    } catch (error) {
      console.error('Error checking edit permissions:', error);
      return false;
    }
  };

  // Check rate limit
  const checkRateLimit = async (actionType: string, maxRequests: number = 10, windowSeconds: number = 60): Promise<boolean> => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return false;

      const { data, error } = await supabase.rpc('check_rate_limit', {
        p_user_id: userData.user.id,
        p_action_type: actionType,
        p_max_requests: maxRequests,
        p_window_seconds: windowSeconds,
      });

      if (error) {
        console.error('Error checking rate limit:', error);
        return true; // Allow on error
      }

      return data;
    } catch (error) {
      console.error('Error checking rate limit:', error);
      return true;
    }
  };

  return {
    logAIOverride,
    archiveEntity,
    checkCanEdit,
    checkRateLimit,
  };
};
