import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole, isAdminRole } from '@/types/crm';

/** Roles that have engineer-level access (restricted view) */
const ENGINEER_ROLES = ['delivery', 'technical_engineer', 'support_itsm'];

export const useDeliveryRBAC = () => {
  const { user, role } = useAuth();

  const isEngineer = ENGINEER_ROLES.includes(role || '');
  const isManager = isManagerRole(role);
  const isAdmin = isAdminRole(role);

  /** Whether financial fields (cost, pricing, revenue) should be hidden */
  const hideFinancials = isEngineer;

  /** Whether the user can manage teams, SLA rules, etc. */
  const canManage = isManager || isAdmin;

  /** Whether the user can create work orders */
  const canCreateWorkOrders = isManager || isAdmin;

  /** Whether the user should only see their own assigned records */
  const isRestrictedView = isEngineer;

  /** Current user ID for filtering */
  const currentUserId = user?.id;

  return {
    isEngineer,
    isManager,
    isAdmin,
    hideFinancials,
    canManage,
    canCreateWorkOrders,
    isRestrictedView,
    currentUserId,
    role,
  };
};
