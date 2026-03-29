import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from './useTenantFilter';
import { usePermissions } from './usePermissions';

export interface ActiveSession {
  id: string;
  user_id: string;
  device_info: Record<string, any>;
  ip_address: string | null;
  user_agent: string | null;
  location: string | null;
  started_at: string;
  last_active_at: string;
  is_active: boolean;
  terminated_by: string | null;
  terminated_at: string | null;
  termination_reason: string | null;
}

const parseUserAgent = (ua: string | null): { browser: string; os: string; device: string } => {
  if (!ua) return { browser: 'Unknown', os: 'Unknown', device: 'Unknown' };
  
  let browser = 'Unknown';
  if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Chrome';
  else if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
  else if (ua.includes('Edg')) browser = 'Edge';

  let os = 'Unknown';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  const device = ua.includes('Mobile') ? 'Mobile' : 'Desktop';
  return { browser, os, device };
};

export const useSessionManagement = (userId?: string) => {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const { isAdmin } = usePermissions();
  const queryClient = useQueryClient();

  const targetUserId = userId || user?.id;

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['active-sessions', tenantId, targetUserId, isAdmin],
    queryFn: async () => {
      if (!tenantId) return [];
      let query = supabase
        .from('active_sessions')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('last_active_at', { ascending: false });

      // Admins see all sessions, users see only their own
      if (!isAdmin && targetUserId) {
        query = query.eq('user_id', targetUserId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map(s => ({
        ...s,
        device_info: (s.device_info as Record<string, any>) || {},
        parsedUA: parseUserAgent(s.user_agent),
      }));
    },
    enabled: !!tenantId,
  });

  const activeSessions = sessions.filter(s => s.is_active);

  const terminateSession = useMutation({
    mutationFn: async ({ sessionId, reason }: { sessionId: string; reason?: string }) => {
      const { error } = await supabase
        .from('active_sessions')
        .update({
          is_active: false,
          terminated_by: user?.id,
          terminated_at: new Date().toISOString(),
          termination_reason: reason || 'Force logout by admin',
        } as any)
        .eq('id', sessionId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['active-sessions'] }),
  });

  const terminateAllUserSessions = useMutation({
    mutationFn: async (targetId: string) => {
      const { error } = await supabase
        .from('active_sessions')
        .update({
          is_active: false,
          terminated_by: user?.id,
          terminated_at: new Date().toISOString(),
          termination_reason: 'Force logout all sessions',
        } as any)
        .eq('user_id', targetId)
        .eq('is_active', true);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['active-sessions'] }),
  });

  const registerSession = useMutation({
    mutationFn: async () => {
      if (!tenantId || !user?.id) throw new Error('Missing context');
      const { error } = await supabase.from('active_sessions').insert({
        tenant_id: tenantId,
        user_id: user.id,
        session_token: crypto.randomUUID(),
        ip_address: null,
        user_agent: navigator.userAgent,
        device_info: parseUserAgent(navigator.userAgent),
        location: Intl.DateTimeFormat().resolvedOptions().timeZone,
      } as any);
      if (error) throw error;
    },
  });

  return {
    sessions,
    activeSessions,
    isLoading,
    terminateSession,
    terminateAllUserSessions,
    registerSession,
    parseUserAgent,
  };
};
