import { useAuth } from '@/contexts/AuthContext';

/**
 * ITSM-specific role helpers.
 * - Super Admin: admin / super_admin / tenant_admin / founder
 * - IT Manager: it_manager / operations_manager
 * - Support Engineer: support_engineer / support_itsm
 * - Field Engineer: field_engineer / technical_engineer
 * - Client User: client
 */
export const useItsmRole = () => {
  const { roles = [], role } = useAuth();
  const all = new Set<string>([...(roles || []), ...(role ? [role] : [])]);

  const isSuperAdmin = ['admin', 'super_admin', 'tenant_admin', 'founder'].some((r) => all.has(r));
  const isItManager = isSuperAdmin || all.has('it_manager') || all.has('operations_manager');
  const isSupportEngineer = all.has('support_engineer') || all.has('support_itsm');
  const isFieldEngineer = all.has('field_engineer') || all.has('technical_engineer');
  const isClientUser = all.has('client');

  // Visibility scope for tickets/visits queries
  // 'all' -> tenant-wide, 'team' -> manager scope, 'mine' -> assigned only, 'company' -> client own
  let scope: 'all' | 'team' | 'mine' | 'company' = 'mine';
  if (isItManager) scope = 'all';
  else if (isClientUser) scope = 'company';
  else if (isSupportEngineer || isFieldEngineer) scope = 'mine';

  const hasItsmAccess = isSuperAdmin || isItManager || isSupportEngineer || isFieldEngineer || isClientUser;

  return {
    isSuperAdmin,
    isItManager,
    isSupportEngineer,
    isFieldEngineer,
    isClientUser,
    hasItsmAccess,
    scope,
  };
};
