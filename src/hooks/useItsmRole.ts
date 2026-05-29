import { useAuth } from '@/contexts/AuthContext';

/**
 * ITSM-specific role helpers.
 * - Super Admin (tenant): admin / super_admin / tenant_admin / founder / itsm_system_admin
 * - IT Manager / Team Lead: it_manager / itsm_team_lead / operations_manager
 * - Support Engineer: support_engineer / support_itsm
 * - Field Engineer: field_engineer / technical_engineer
 * - Client User: client
 */
export const useItsmRole = () => {
  const { roles = [], role } = useAuth();
  const all = new Set<string>([...(roles || []), ...(role ? [role] : [])]);

  const isSuperAdmin = ['admin', 'super_admin', 'tenant_admin', 'founder', 'itsm_system_admin'].some((r) => all.has(r));
  const isTeamLead = all.has('itsm_team_lead') || all.has('it_manager');
  const isItManager = isSuperAdmin || isTeamLead || all.has('operations_manager');
  const isSystemAdmin = all.has('itsm_system_admin') || ['admin', 'super_admin', 'tenant_admin', 'founder'].some((r) => all.has(r));
  const isSupportEngineer = all.has('support_engineer') || all.has('support_itsm');
  const isFieldEngineer = all.has('field_engineer') || all.has('technical_engineer');
  const isClientUser = all.has('client');

  // Visibility scope for tickets/visits queries
  // 'all' -> tenant-wide, 'team' -> manager/lead scope, 'mine' -> assigned only, 'company' -> client own
  let scope: 'all' | 'team' | 'mine' | 'company' = 'mine';
  if (isSuperAdmin) scope = 'all';
  else if (isTeamLead) scope = 'team';
  else if (isClientUser) scope = 'company';
  else if (isSupportEngineer || isFieldEngineer) scope = 'mine';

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
    scope,
  };
};
