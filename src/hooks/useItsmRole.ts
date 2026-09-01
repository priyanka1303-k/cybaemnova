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

  // Explicit admin & agent access for shivam, aniket, rohan as requested
  const isSpecialAdmin =
    userEmail.includes('shivam') ||
    userEmail.includes('aniket') ||
    userEmail.includes('rohan') ||
    userEmail === 'shivam.jagtap@cybaemtech.com' ||
    userEmail === 'aniket.bijwe@cybaemtech.com';

  const hasAdminCapability =
    isSpecialAdmin ||
    ['admin', 'super_admin', 'tenant_admin', 'founder', 'itsm_system_admin', 'it_manager', 'itsm_team_lead', 'operations_manager'].some((r) => all.has(r));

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

  // Ensure DB ITSM admin roles (it_manager, itsm_team_lead, itsm_system_admin) & tenant_id alignment for Shivam & Aniket
  // so PostgreSQL Row Level Security (RLS) grants unrestricted SELECT access to all tickets
  // WITHOUT granting global CRM, HRMS, or Finance access. Note: Rohan is a global admin.
  useEffect(() => {
    if (!user?.id) return;

    const syncItsmAdminAccess = async () => {
      try {
        const isItsmOnlyAdmin =
          userEmail.includes('shivam') ||
          userEmail.includes('aniket') ||
          userEmail === 'shivam.jagtap@cybaemtech.com' ||
          userEmail === 'aniket.b@cybaemtech.com' ||
          userEmail === 'aniket.bijwe@cybaemtech.com';

        const requiredItsmRoles = ['it_manager', 'itsm_team_lead', 'itsm_system_admin'];

        // 1. Fetch current logged in user's profile
        const { data: myProfile } = await supabase
          .from('profiles')
          .select('id, email, tenant_id')
          .eq('id', user.id)
          .maybeSingle();

        if (!myProfile?.tenant_id) return;

        // 2. If current user is Shivam or Aniket:
        // REMOVE any global 'admin' role from user_roles so they cannot see CRM/HRMS
        if (isItsmOnlyAdmin) {
          await supabase
            .from('user_roles')
            .delete()
            .eq('user_id', user.id)
            .eq('role', 'admin' as any);

          // Ensure ITSM roles in DB for full ticket RLS access
          const { data: myRoles } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', user.id);

          for (const reqRole of requiredItsmRoles) {
            const hasRole = (myRoles || []).some((r: any) => r.role === reqRole);
            if (!hasRole) {
              console.log('[useItsmRole] Assigning DB ITSM role for ticket access:', reqRole, userEmail);
              await supabase
                .from('user_roles')
                .insert({ user_id: user.id, role: reqRole as any, tenant_id: myProfile.tenant_id } as any);
            }
          }
        }

        // 3. When an admin (like Sujay or Rohan) is logged in, clean up global admin roles for Shivam & Aniket
        // and ensure their tenant_id and ITSM roles (it_manager, itsm_team_lead) are properly assigned.
        const isGlobalAdmin = userEmail.includes('sujay') || userEmail.includes('rohan') || (hasAdminCapability && !isItsmOnlyAdmin);
        if (isGlobalAdmin) {
          const { data: targetProfiles } = await supabase
            .from('profiles')
            .select('id, email, tenant_id')
            .or('email.ilike.%shivam%,email.ilike.%aniket%');

          for (const targetProf of targetProfiles || []) {
            // Strip global CRM admin role from Shivam & Aniket
            await supabase
              .from('user_roles')
              .delete()
              .eq('user_id', targetProf.id)
              .eq('role', 'admin' as any);

            // Align tenant_id if mismatched
            if (targetProf.tenant_id !== myProfile.tenant_id) {
              console.log('[useItsmRole] Aligning tenant_id for target ITSM admin:', targetProf.email);
              await supabase
                .from('profiles')
                .update({ tenant_id: myProfile.tenant_id })
                .eq('id', targetProf.id);

              await supabase
                .from('tenant_memberships')
                .upsert({ tenant_id: myProfile.tenant_id, user_id: targetProf.id, is_active: true } as any);
            }

            // Ensure DB ITSM roles entry for ITSM RLS ticket visibility
            const { data: targetRoles } = await supabase
              .from('user_roles')
              .select('role')
              .eq('user_id', targetProf.id);

            for (const reqRole of requiredItsmRoles) {
              const hasRole = (targetRoles || []).some((r: any) => r.role === reqRole);
              if (!hasRole) {
                console.log('[useItsmRole] Assigning DB ITSM role for:', reqRole, targetProf.email);
                await supabase
                  .from('user_roles')
                  .insert({ user_id: targetProf.id, role: reqRole as any, tenant_id: myProfile.tenant_id } as any);
              }
            }
          }
        }
      } catch (err) {
        console.error('[useItsmRole] Admin access sync error:', err);
      }
    };

    syncItsmAdminAccess();
  }, [hasAdminCapability, user?.id, userEmail]);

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
