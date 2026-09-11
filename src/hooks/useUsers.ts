import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type AppRole = 'admin' | 'sales_executive' | 'sales_manager' | 'delivery' | 'delivery_manager' | 'branch_manager' | 'client' | 'super_admin' | 'founder' | 'accounts' | 'lead_partner' | 'tenant_admin' | 'lead_generator' | 'project_manager' | 'technical_engineer' | 'finance' | 'digital_marketing' | 'support_itsm' | 'hr_executive' | 'purchase_manager' | 'purchase_executive' | 'finance_manager' | 'accounts_executive' | 'operations_manager' | 'operations_executive' | 'marketing_manager' | 'digital_marketing_manager';

export interface UserWithRole {
  id: string;
  full_name: string;
  email: string;
  mobile: string | null;
  city: string | null;
  branch_id: string | null;
  is_active: boolean;
  created_at: string;
  role: AppRole;
  branch_name?: string;
  lifecycle_state?: string | null;
}

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'Admin',
  sales_executive: 'Sales Executive',
  sales_manager: 'Sales Manager',
  delivery: 'Delivery Team',
  delivery_manager: 'Delivery Manager',
  branch_manager: 'Branch Manager',
  client: 'Client',
  super_admin: 'Super Admin',
  founder: 'Founder',
  accounts: 'Accounts',
  lead_partner: 'Lead Partner',
  tenant_admin: 'Tenant Admin',
  lead_generator: 'Lead Generator',
  project_manager: 'Project Manager',
  technical_engineer: 'Technical Engineer',
  finance: 'Finance',
  digital_marketing: 'Digital Marketing',
  support_itsm: 'Support / ITSM',
  hr_executive: 'HR Executive',
  purchase_manager: 'Purchase Manager',
  purchase_executive: 'Purchase Executive',
  finance_manager: 'Finance Manager',
  accounts_executive: 'Accounts Executive',
  operations_manager: 'Operations Manager',
  operations_executive: 'Operations Executive',
  marketing_manager: 'Marketing Manager',
  digital_marketing_manager: 'Digital Marketing Manager',
};

/** Tenant-visible roles (excludes super_admin) */
export const TENANT_ROLE_OPTIONS: Partial<Record<AppRole, string>> = {
  admin: 'Admin',
  sales_executive: 'Sales Executive',
  sales_manager: 'Sales Manager',
  delivery: 'Delivery Team',
  branch_manager: 'Branch Manager',
  client: 'Client',
  founder: 'Founder',
  accounts: 'Accounts',
  lead_partner: 'Lead Partner',
  tenant_admin: 'Tenant Admin',
  hr_executive: 'HR Executive',
  purchase_manager: 'Purchase Manager',
  purchase_executive: 'Purchase Executive',
  finance_manager: 'Finance Manager',
  accounts_executive: 'Accounts Executive',
  operations_manager: 'Operations Manager',
  operations_executive: 'Operations Executive',
  marketing_manager: 'Marketing Manager',
  digital_marketing: 'Digital Marketing',
  digital_marketing_manager: 'Digital Marketing Manager',
};

export const useUsers = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      // Fetch profiles with their roles - include lifecycle_state for filtering
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*, branches(name)')
        .or('is_deleted.is.null,is_deleted.eq.false')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch all roles
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Combine profiles with roles
      const usersWithRoles: UserWithRole[] = profiles.map((profile: any) => {
        const userRole = roles.find((r: any) => r.user_id === profile.id);
        return {
          id: profile.id,
          full_name: profile.full_name,
          email: profile.email,
          mobile: profile.mobile,
          city: profile.city,
          branch_id: profile.branch_id,
          is_active: profile.is_active ?? true,
          created_at: profile.created_at,
          role: (userRole?.role as AppRole) || 'sales_executive',
          branch_name: profile.branches?.name,
          lifecycle_state: profile.lifecycle_state,
        };
      });

      return usersWithRoles;
    },
  });

  // Get only active users for assignment dropdowns (excludes disabled/deleted/exited)
  const activeUsers = users.filter(u => 
    u.is_active && 
    u.lifecycle_state !== 'exited' && 
    u.lifecycle_state !== 'disabled' &&
    !u.full_name?.toLowerCase().includes('[deleted') &&
    !u.full_name?.toLowerCase().includes('deleted user') &&
    !u.email?.toLowerCase().startsWith('deleted_') &&
    !u.email?.toLowerCase().includes('@removed.local')
  );

  // Get users by role for specific dropdowns
  const getUsersByRole = (role: AppRole) => activeUsers.filter(u => u.role === role);

  // Get sales users for lead/deal assignment
  const salesUsers = activeUsers.filter(u => u.role === 'sales_executive' || u.role === 'admin');

  // Get delivery users for delivery assignment
  const deliveryUsers = activeUsers.filter(u => u.role === 'delivery');

  const updateUser = useMutation({
    mutationFn: async ({
      id,
      full_name,
      mobile,
      city,
      branch_id,
      is_active,
      role,
    }: {
      id: string;
      full_name?: string;
      mobile?: string;
      city?: string;
      branch_id?: string | null;
      is_active?: boolean;
      role?: AppRole;
    }) => {
      // Update profile
      const profileUpdate: Record<string, any> = {};
      if (full_name !== undefined) profileUpdate.full_name = full_name;
      if (mobile !== undefined) profileUpdate.mobile = mobile;
      if (city !== undefined) profileUpdate.city = city;
      if (branch_id !== undefined) profileUpdate.branch_id = branch_id;
      if (is_active !== undefined) profileUpdate.is_active = is_active;

      if (Object.keys(profileUpdate).length > 0) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update(profileUpdate)
          .eq('id', id);
        if (profileError) throw profileError;
      }

      // Update role if provided
      if (role) {
        const { error: roleError } = await supabase
          .from('user_roles')
          .update({ role: role as any })
          .eq('user_id', id);
        if (roleError) throw roleError;
      }

      return { id };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update user', description: error.message, variant: 'destructive' });
    },
  });

  const toggleUserStatus = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active })
        .eq('id', id);
      if (error) throw error;
      return { id, is_active };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: data.is_active ? 'User activated' : 'User deactivated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update user status', description: error.message, variant: 'destructive' });
    },
  });

  return { 
    users, 
    activeUsers,
    salesUsers,
    deliveryUsers,
    getUsersByRole,
    isLoading, 
    error, 
    updateUser, 
    toggleUserStatus 
  };
};
