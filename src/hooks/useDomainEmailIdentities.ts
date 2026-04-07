import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';


export interface DomainEmailIdentity {
  id: string;
  tenant_id: string;
  domain_name: string | null;
  display_name: string;
  email_address: string;
  identity_type: 'personal' | 'shared';
  owner_user_id: string | null;
  reply_to_email: string | null;
  signature_override: string | null;
  is_active: boolean;
  is_default: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface IdentityAccess {
  id: string;
  identity_id: string;
  user_id: string | null;
  team_name: string | null;
  granted_by: string | null;
  created_at: string;
}

export const useDomainEmailIdentities = () => {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const queryKey = ['domain-email-identities', user?.id, tenantId];

  const { data: identities = [], isLoading } = useQuery({
    queryKey,
    enabled: !!user && !!tenantId,
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('domain_email_identities') as any)
        .select('*')
        .eq('tenant_id', tenantId)
        .order('is_default', { ascending: false })
        .order('display_name');
      if (error) throw error;
      return data as DomainEmailIdentity[];
    },
  });

  const { data: accessGrants = [] } = useQuery({
    queryKey: ['domain-email-identity-access', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('domain_email_identity_access') as any)
        .select('*');
      if (error) throw error;
      return data as IdentityAccess[];
    },
  });

  // Filter: user sees personal (own) + shared (with access)
  const accessibleIdentities = identities.filter((id) => {
    if (id.identity_type === 'personal') {
      return id.owner_user_id === user?.id;
    }
    // Shared: visible if user has explicit access or is creator
    if (id.created_by === user?.id) return true;
    return accessGrants.some(
      (g) => g.identity_id === id.id && g.user_id === user?.id
    );
  });

  const createIdentity = useMutation({
    mutationFn: async (identity: Partial<DomainEmailIdentity> & { display_name: string; email_address: string }) => {
      const domain = identity.email_address.split('@')[1] || '';
      const { error } = await (supabase.from('domain_email_identities') as any)
        .insert({
          ...identity,
          domain_name: domain,
          tenant_id: tenantId,
          owner_user_id: identity.identity_type === 'personal' ? user!.id : null,
          created_by: user!.id,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: 'Email identity created' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to create identity', description: err.message, variant: 'destructive' });
    },
  });

  const updateIdentity = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<DomainEmailIdentity> & { id: string }) => {
      if (updates.email_address) {
        updates.domain_name = updates.email_address.split('@')[1] || '';
      }
      const { error } = await (supabase.from('domain_email_identities') as any)
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: 'Email identity updated' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to update identity', description: err.message, variant: 'destructive' });
    },
  });

  const deleteIdentity = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.from('domain_email_identities') as any)
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: 'Email identity removed' });
    },
  });

  const setDefault = useMutation({
    mutationFn: async (id: string) => {
      // Unset all defaults for tenant
      await (supabase.from('domain_email_identities') as any)
        .update({ is_default: false })
        .eq('tenant_id', tenantId);
      const { error } = await (supabase.from('domain_email_identities') as any)
        .update({ is_default: true })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: 'Default identity updated' });
    },
  });

  const grantAccess = useMutation({
    mutationFn: async (params: { identity_id: string; user_id?: string; team_name?: string }) => {
      const { error } = await (supabase.from('domain_email_identity_access') as any)
        .insert({
          identity_id: params.identity_id,
          user_id: params.user_id || null,
          team_name: params.team_name || null,
          granted_by: user!.id,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domain-email-identity-access'] });
      toast({ title: 'Access granted' });
    },
  });

  const revokeAccess = useMutation({
    mutationFn: async (accessId: string) => {
      const { error } = await (supabase.from('domain_email_identity_access') as any)
        .delete()
        .eq('id', accessId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domain-email-identity-access'] });
      toast({ title: 'Access revoked' });
    },
  });

  return {
    identities,
    accessibleIdentities,
    accessGrants,
    isLoading,
    createIdentity,
    updateIdentity,
    deleteIdentity,
    setDefault,
    grantAccess,
    revokeAccess,
  };
};
