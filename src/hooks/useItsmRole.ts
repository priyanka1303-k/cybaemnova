import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

/**
 * ITSM-specific role helpers.
 * - Super Admin (tenant): admin / super_admin / tenant_admin / founder / itsm_system_admin
 * - IT Manager / Team Lead: it_manager / itsm_team_lead / operations_manager
 * - Support Engineer: support_engineer / support_itsm
 * - Field Engineer: field_engineer / technical_engineer
 * - Client User: client
 */
export const useItsmRole = () => {
  const { roles = [], role, user } = useAuth();
  const all = new Set<string>([...(roles || []), ...(role ? [role] : [])]);
  const userEmail = user?.email?.toLowerCase() || '';

  // Explicit admin & agent access for shivam, aniket, rohan, sujay
  const isSpecialAdmin =
    userEmail.includes('shivam') ||
    userEmail.includes('aniket') ||
    userEmail.includes('rohan') ||
    userEmail.includes('sujay') ||
    userEmail === 'shivam.jagtap@cybaemtech.com' ||
    userEmail === 'aniket.bijwe@cybaemtech.com' ||
    userEmail === 'sujay.palande@cybaemtech.com';

  const hasAdminCapability =
    isSpecialAdmin ||
    ['admin', 'super_admin', 'tenant_admin', 'founder', 'itsm_system_admin', 'it_manager', 'itsm_team_lead', 'operations_manager'].some((r) => all.has(r));

  // Self-heal: Ensure user_roles table in database contains 'admin' for ITSM admins
  // so PostgreSQL Row Level Security (RLS) permits full access to all 99 tenant tickets.
  useEffect(() => {
    if (user?.id && hasAdminCapability) {
      supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin' as any)
        .maybeSingle()
        .then(({ data, error }) => {
          if (!data && !error) {
            console.log('[useItsmRole] Self-healing missing admin role for ITSM admin:', user.email);
            supabase
              .from('user_roles')
              .insert({ user_id: user.id, role: 'admin' as any })
              .then(({ error: insertErr }) => {
                if (insertErr) {
                  console.error('[useItsmRole] Admin role insert error:', insertErr);
                } else {
                  console.log('[useItsmRole] Granted admin role to:', user.email);
                }
              });
          }
        });
    }
  }, [user?.id, user?.email, hasAdminCapability]);

  const isSuperAdmin = hasAdminCapability;
  const isTeamLead = hasAdminCapability || all.has('itsm_team_lead') || all.has('it_manager');
  const isItManager = hasAdminCapability || all.has('operations_manager');
  const isSystemAdmin = hasAdminCapability;
  const isSupportEngineer = true; // Admin/agent dual capability
  const isFieldEngineer = all.has('field_engineer') || all.has('technical_engineer');
  const isClientUser = all.has('client');

  // View Mode toggle state ('admin' | 'agent')
  const [viewMode, setViewModeState] = useState<'admin' | 'agent'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('itsm_view_mode');
      if (saved === 'agent' || saved === 'admin') return saved;
    }
    return 'admin';
  });

  useEffect(() => {
    const handleModeChange = () => {
      const saved = localStorage.getItem('itsm_view_mode');
      if (saved === 'agent' || saved === 'admin') {
        setViewModeState(saved);
      }
    };
    window.addEventListener('itsm_view_mode_changed', handleModeChange);
    return () => window.removeEventListener('itsm_view_mode_changed', handleModeChange);
  }, []);

  const toggleViewMode = (targetMode?: 'admin' | 'agent') => {
    const nextMode = targetMode || (viewMode === 'admin' ? 'agent' : 'admin');
    setViewModeState(nextMode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('itsm_view_mode', nextMode);
      window.dispatchEvent(new Event('itsm_view_mode_changed'));
    }
  };

  // Visibility scope for tickets/visits queries:
  // 'all' -> Admin mode: view all tickets across tenant
  // 'mine' -> Agent mode: view assigned or raised tickets only
  let scope: 'all' | 'mine' = 'mine';
  if (hasAdminCapability && viewMode === 'admin') {
    scope = 'all';
  } else {
    scope = 'mine';
  }

  const hasItsmAccess =
    isSuperAdmin || isItManager || isTeamLead || isSystemAdmin ||
    isSupportEngineer || isFieldEngineer || isClientUser;

  return {
    isSuperAdmin,
    isItManager,
    isTeamLead,
    isSystemAdmin,
    isSupportEngineer,
    isFieldEngineer,
    isClientUser,
    hasItsmAccess,
    hasAdminCapability,
    viewMode,
    toggleViewMode,
    setViewMode: toggleViewMode,
    scope,
  };
};
