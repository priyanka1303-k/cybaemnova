import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export interface EnhancedUser {
  id: string;
  email: string;
  full_name: string;
  mobile: string | null;
  city: string | null;
  branch_id: string | null;
  is_active: boolean;
  pod: string | null;
  reports_to: string | null;
  user_status: string | null;
  start_date: string | null;
  end_date: string | null;
  is_deleted: boolean;
  primary_team_id: string | null;
  lifecycle_state: string | null;
  pip_start_date: string | null;
  notice_period_start: string | null;
  notice_period_end: string | null;
  created_at: string;
  updated_at: string;
  role?: string;
  reports_to_name?: string;
  team_name?: string;
  branch_name?: string;
}

export interface UserSecondaryRole {
  id: string;
  user_id: string;
  role_id: string;
  role_name?: string;
}

export const useEnhancedUsers = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Fetch all users with enhanced fields - synced with useUsers query key
  // Include deleted users so we can show them in the "Deleted" tab for restore/permanent delete
  const { data: users = [], isLoading, refetch } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      // Fetch profiles with lifecycle fields — include deleted users
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select(`
          *,
          branches(name)
        `)
        .order('full_name');
      
      if (error) throw error;

      // Get user roles
      const { data: userRoles } = await supabase
        .from('user_roles')
        .select('user_id, role');

      const roleMap = new Map(userRoles?.map(r => [r.user_id, r.role]) || []);

      // Get teams
      const { data: teams } = await supabase
        .from('sales_teams')
        .select('id, name');
      const teamMap = new Map(teams?.map(t => [t.id, t.name]) || []);

      // Get reports_to names
      const profileMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      return (profiles || []).map(p => ({
        id: p.id,
        email: p.email,
        full_name: p.full_name,
        mobile: p.mobile,
        city: p.city,
        branch_id: p.branch_id,
        is_active: p.is_active ?? true,
        pod: p.pod,
        reports_to: p.reports_to,
        user_status: p.user_status || (p.is_active === false ? 'disabled' : 'active'),
        start_date: p.start_date,
        end_date: p.end_date,
        is_deleted: p.is_deleted ?? false,
        primary_team_id: p.primary_team_id,
        lifecycle_state: (p as any).lifecycle_state || 'active',
        pip_start_date: (p as any).pip_start_date,
        notice_period_start: (p as any).notice_period_start,
        notice_period_end: (p as any).notice_period_end,
        created_at: p.created_at,
        updated_at: p.updated_at,
        role: roleMap.get(p.id),
        reports_to_name: p.reports_to ? profileMap.get(p.reports_to) : null,
        team_name: p.primary_team_id ? teamMap.get(p.primary_team_id) : null,
        branch_name: (p as any).branches?.name,
      })) as EnhancedUser[];
    },
  });

  // Fetch secondary roles for a user
  const getUserSecondaryRoles = async (userId: string): Promise<UserSecondaryRole[]> => {
    const { data, error } = await supabase
      .from('user_secondary_roles')
      .select(`
        *,
        custom_roles(role_name)
      `)
      .eq('user_id', userId);
    
    if (error) throw error;
    return (data || []).map(r => ({
      ...r,
      role_name: (r as any).custom_roles?.role_name,
    }));
  };

  // Create user
  const createUser = useMutation({
    mutationFn: async (userData: {
      email: string;
      password: string;
      full_name: string;
      mobile?: string;
      role: string;
      pod?: string;
      reports_to?: string;
      primary_team_id?: string;
      start_date?: string;
    }) => {
      // Call edge function to create user
      const { data, error } = await supabase.functions.invoke('create-user', {
        body: userData,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create user', description: error.message, variant: 'destructive' });
    },
  });

  // Update user
  const updateUser = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<EnhancedUser> & { id: string }) => {
      const statusVal = updates.user_status;
      const isActiveVal = statusVal ? statusVal === 'active' : undefined;

      const profilePayload: Record<string, any> = {
        full_name: updates.full_name,
        mobile: updates.mobile,
        pod: updates.pod as any,
        reports_to: updates.reports_to,
        user_status: updates.user_status as any,
        start_date: updates.start_date,
        end_date: updates.end_date,
        primary_team_id: updates.primary_team_id,
        updated_at: new Date().toISOString(),
      };

      if (isActiveVal !== undefined) {
        profilePayload.is_active = isActiveVal;
        profilePayload.lifecycle_state = isActiveVal ? 'active' : (statusVal || 'disabled');
      }

      const { error } = await supabase
        .from('profiles')
        .update(profilePayload)
        .eq('id', id);
      if (error) throw error;

      // Update role if provided — delete non-super_admin roles and insert new one
      if (updates.role) {
        // Use the CALLER's tenant_id so the new row passes the
        // tenant_isolation_clamp RLS check. Falling back to the target user's
        // tenant only if the caller has none (e.g. super admin).
        const { data: authData } = await supabase.auth.getUser();
        const callerId = authData?.user?.id;
        let tenantId: string | null = null;
        if (callerId) {
          const { data: callerProfile } = await supabase
            .from('profiles')
            .select('tenant_id')
            .eq('id', callerId)
            .maybeSingle();
          tenantId = (callerProfile as any)?.tenant_id ?? null;
        }
        if (!tenantId) {
          const { data: targetProfile } = await supabase
            .from('profiles')
            .select('tenant_id')
            .eq('id', id)
            .maybeSingle();
          tenantId = (targetProfile as any)?.tenant_id ?? null;
        }

        // Remove existing roles (but preserve super_admin if present)
        await supabase.from('user_roles').delete().eq('user_id', id).neq('role', 'super_admin' as any);
        const { error: roleError } = await supabase
          .from('user_roles')
          .insert({ user_id: id, role: updates.role as any, tenant_id: tenantId } as any);
        if (roleError) throw roleError;
      }

    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update user', description: error.message, variant: 'destructive' });
    },
  });

  // Disable user
  const disableUser = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          user_status: 'disabled', 
          is_active: false, 
          lifecycle_state: 'disabled',
          updated_at: new Date().toISOString() 
        })
        .eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User disabled' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to disable user', description: error.message, variant: 'destructive' });
    },
  });

  // Reactivate user
  const reactivateUser = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          user_status: 'active', 
          is_active: true, 
          lifecycle_state: 'active',
          end_date: null, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User reactivated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to reactivate user', description: error.message, variant: 'destructive' });
    },
  });

  // Soft delete user
  const softDeleteUser = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          is_deleted: true, 
          is_active: false,
          user_status: 'exit',
          lifecycle_state: 'exited',
          deleted_at: new Date().toISOString(),
          deleted_by: user?.id,
          end_date: new Date().toISOString().split('T')[0],
        })
        .eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User removed' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to remove user', description: error.message, variant: 'destructive' });
    },
  });

  // Add secondary role
  const addSecondaryRole = useMutation({
    mutationFn: async ({ userId, roleId }: { userId: string; roleId: string }) => {
      // Stamp the row with the target user's tenant so it passes the
      // tenant_isolation_clamp RLS check on user_secondary_roles.
      const { data: targetProfile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userId)
        .maybeSingle();
      const targetTenantId = (targetProfile as any)?.tenant_id ?? null;

      const { error } = await supabase
        .from('user_secondary_roles')
        .insert({ user_id: userId, role_id: roleId, created_by: user?.id, tenant_id: targetTenantId } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'Secondary role added' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add role', description: error.message, variant: 'destructive' });
    },
  });


  // Remove secondary role
  const removeSecondaryRole = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('user_secondary_roles')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'Secondary role removed' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to remove role', description: error.message, variant: 'destructive' });
    },
  });

  // Restore soft-deleted user
  const restoreDeletedUser = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          is_deleted: false, 
          user_status: 'active',
          deleted_at: null,
          deleted_by: null,
          end_date: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User restored successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to restore user', description: error.message, variant: 'destructive' });
    },
  });

  // Permanent delete user (via edge function for auth user deletion)
  const permanentDeleteUser = useMutation({
    mutationFn: async (userId: string) => {
      // Delete from profiles (cascade will handle user_roles etc.)
      const { error } = await supabase
        .from('profiles')
        .update({ 
          is_deleted: true,
          user_status: 'permanently_deleted',
          full_name: '[Deleted User]',
          email: `deleted_${userId}@removed.local`,
          mobile: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User permanently deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to permanently delete user', description: error.message, variant: 'destructive' });
    },
  });

  // Separate active and deleted users
  const activeUsersList = users.filter(u => 
    !u.is_deleted && 
    u.is_active &&
    u.user_status !== 'permanently_deleted' &&
    u.user_status !== 'disabled' &&
    u.user_status !== 'exit' &&
    u.user_status !== 'exited' &&
    u.user_status !== 'deleted' &&
    u.lifecycle_state !== 'exited' &&
    u.lifecycle_state !== 'disabled' &&
    !u.full_name?.toLowerCase().includes('[deleted') &&
    !u.email?.toLowerCase().startsWith('deleted_') &&
    !u.email?.toLowerCase().endsWith('@removed.local')
  );
  const deletedUsersList = users.filter(u => u.is_deleted || u.user_status === 'exit' || u.user_status === 'exited' || u.user_status === 'disabled' || u.lifecycle_state === 'exited');

  return {
    users: activeUsersList,
    deletedUsers: deletedUsersList,
    allUsers: users,
    isLoading,
    refetch,
    createUser,
    updateUser,
    disableUser,
    reactivateUser,
    softDeleteUser,
    restoreDeletedUser,
    permanentDeleteUser,
    addSecondaryRole,
    removeSecondaryRole,
    getUserSecondaryRoles,
  };
};
