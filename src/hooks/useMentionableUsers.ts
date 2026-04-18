import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface MentionableUser {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
}

export const useMentionableUsers = () => {
  const { user, tenantId } = useAuth();

  return useQuery({
    queryKey: ['mentionable_users', tenantId],
    enabled: !!user && !!tenantId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('profiles')
        .select('id, full_name, email, avatar_url')
        .eq('tenant_id', tenantId)
        .neq('id', user!.id)
        .order('full_name', { ascending: true })
        .limit(100);
      if (error) throw error;
      return (data || []) as MentionableUser[];
    },
  });
};
