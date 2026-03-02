import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export type ProjectAccessLevel = 'view' | 'edit' | 'manage';

export interface ProjectAccessEntry {
  id: string;
  tenant_id: string;
  project_id: string;
  user_id: string;
  access_level: ProjectAccessLevel;
  granted_by: string | null;
  granted_at: string;
  profile?: { full_name: string; email: string };
}

export interface DeliveryAccessLog {
  id: string;
  tenant_id: string;
  project_id: string | null;
  action_type: string;
  target_user_id: string | null;
  performed_by: string;
  old_values: any;
  new_values: any;
  details: string | null;
  created_at: string;
  performer_profile?: { full_name: string };
  target_profile?: { full_name: string };
}

export const useProjectAccessControl = (projectId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, tenantId } = useAuth();

  const { data: accessEntries = [], isLoading } = useQuery({
    queryKey: ['project_access_control', projectId],
    queryFn: async () => {
      if (!projectId) return [];
      const { data, error } = await supabase
        .from('project_access_control')
        .select('*')
        .eq('project_id', projectId)
        .order('granted_at', { ascending: true });
      if (error) throw error;

      const userIds = (data || []).map(a => a.user_id);
      if (userIds.length === 0) return [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      return (data || []).map(a => ({
        ...a,
        profile: profileMap.get(a.user_id) || { full_name: 'Unknown', email: '' },
      })) as ProjectAccessEntry[];
    },
    enabled: !!projectId && !!user,
  });

  const grantAccess = useMutation({
    mutationFn: async ({ projectId, userId, accessLevel }: { projectId: string; userId: string; accessLevel: ProjectAccessLevel }) => {
      if (!tenantId || !user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('project_access_control')
        .upsert({
          tenant_id: tenantId,
          project_id: projectId,
          user_id: userId,
          access_level: accessLevel,
          granted_by: user.id,
        }, { onConflict: 'project_id,user_id' });
      if (error) throw error;

      // Audit log
      await supabase.from('delivery_access_logs').insert({
        tenant_id: tenantId,
        project_id: projectId,
        action_type: 'access_granted',
        target_user_id: userId,
        performed_by: user.id,
        new_values: { access_level: accessLevel },
        details: `Access level '${accessLevel}' granted`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_access_control'] });
      toast({ title: 'Access granted' });
    },
    onError: (e: Error) => {
      toast({ title: 'Failed to grant access', description: e.message, variant: 'destructive' });
    },
  });

  const revokeAccess = useMutation({
    mutationFn: async ({ projectId, userId }: { projectId: string; userId: string }) => {
      if (!tenantId || !user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('project_access_control')
        .delete()
        .eq('project_id', projectId)
        .eq('user_id', userId);
      if (error) throw error;

      await supabase.from('delivery_access_logs').insert({
        tenant_id: tenantId,
        project_id: projectId,
        action_type: 'access_revoked',
        target_user_id: userId,
        performed_by: user.id,
        details: 'Access revoked',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_access_control'] });
      toast({ title: 'Access revoked' });
    },
    onError: (e: Error) => {
      toast({ title: 'Failed to revoke access', description: e.message, variant: 'destructive' });
    },
  });

  const updateAccessLevel = useMutation({
    mutationFn: async ({ id, accessLevel, projectId, userId }: { id: string; accessLevel: ProjectAccessLevel; projectId: string; userId: string }) => {
      if (!tenantId || !user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('project_access_control')
        .update({ access_level: accessLevel })
        .eq('id', id);
      if (error) throw error;

      await supabase.from('delivery_access_logs').insert({
        tenant_id: tenantId,
        project_id: projectId,
        action_type: 'access_level_changed',
        target_user_id: userId,
        performed_by: user.id,
        new_values: { access_level: accessLevel },
        details: `Access level changed to '${accessLevel}'`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_access_control'] });
      toast({ title: 'Access level updated' });
    },
    onError: (e: Error) => {
      toast({ title: 'Failed to update access', description: e.message, variant: 'destructive' });
    },
  });

  return { accessEntries, isLoading, grantAccess, revokeAccess, updateAccessLevel };
};

export const useDeliveryAccessLogs = (projectId?: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['delivery_access_logs', projectId],
    queryFn: async () => {
      let query = supabase
        .from('delivery_access_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (projectId) {
        query = query.eq('project_id', projectId);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch profiles for performer and target
      const allUserIds = new Set<string>();
      (data || []).forEach(log => {
        allUserIds.add(log.performed_by);
        if (log.target_user_id) allUserIds.add(log.target_user_id);
      });

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', [...allUserIds]);

      const profileMap = new Map((profiles || []).map(p => [p.id, { full_name: p.full_name }]));

      return (data || []).map(log => ({
        ...log,
        performer_profile: profileMap.get(log.performed_by),
        target_profile: log.target_user_id ? profileMap.get(log.target_user_id) : undefined,
      })) as DeliveryAccessLog[];
    },
    enabled: !!user,
  });
};
