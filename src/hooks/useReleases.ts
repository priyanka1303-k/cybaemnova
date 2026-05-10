import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export const useReleases = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['releases', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('releases' as any).select('*').order('scheduled_at', { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data || [];
    },
  });
};

export const useRelease = (id?: string) => {
  return useQuery({
    queryKey: ['release', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('releases' as any).select('*').eq('id', id!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
};

export const useReleaseChanges = (releaseId?: string) => {
  return useQuery({
    queryKey: ['release-changes', releaseId],
    enabled: !!releaseId,
    queryFn: async () => {
      const { data, error } = await supabase.from('change_requests' as any).select('*').eq('release_id', releaseId!).order('scheduled_start');
      if (error) throw error;
      return data || [];
    },
  });
};

export const useReleaseDeployments = (releaseId?: string) => {
  return useQuery({
    queryKey: ['release-deployments', releaseId],
    enabled: !!releaseId,
    queryFn: async () => {
      const { data, error } = await supabase.from('release_deployments' as any).select('*').eq('release_id', releaseId!).order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
};

export const useSaveRelease = () => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (r: any) => {
      const body = { ...r, tenant_id: tenantId, created_by: r.created_by ?? user?.id };
      if (r.id) {
        const { error } = await supabase.from('releases' as any).update(body).eq('id', r.id);
        if (error) throw error;
      } else {
        if (!body.release_number) body.release_number = `REL-${Date.now().toString(36).toUpperCase()}`;
        const { error } = await supabase.from('releases' as any).insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['releases'] }); toast({ title: 'Release saved' }); },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });
};

export const useLogDeployment = (releaseId: string) => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (dep: any) => {
      const { error } = await supabase.from('release_deployments' as any).insert({
        ...dep,
        tenant_id: tenantId,
        release_id: releaseId,
        deployer_id: user?.id,
        started_at: dep.started_at ?? new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['release-deployments', releaseId] }); toast({ title: 'Deployment logged' }); },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });
};
