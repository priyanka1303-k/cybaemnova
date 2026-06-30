import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole, isFinanceRole } from '@/types/crm';

/**
 * Hook to determine ownership-based access controls
 * Implements: Data is Private, Performance is Public
 */
export const useOwnershipAccess = () => {
  const { user, role } = useAuth();

  // Check if user can view ALL data (not just assigned)
  const canViewAllData = isManagerRole(role);
  
  // Check if user is a founder (same access as admin for viewing)
  const isFounder = role === 'admin' || role === 'founder';
  
  // Check if user is branch manager
  const isBranchManager = role === 'branch_manager';
  
  // Check if user is sales executive
  const isSalesExecutive = role === 'sales_executive';
  
  // Check if user is delivery
  const isDelivery = role === 'delivery';
  
  // Check if user is lead partner
  const isLeadPartner = role === 'lead_partner';
  
  // Check if user is sales manager
  const isSalesManager = role === 'sales_manager';
  
  // Check if user can export data
  const canExportData = role === 'admin' || role === 'tenant_admin';
  
  // Check if user can see revenue/financial amounts (Admin, Tenant Admin, Founder, Accounts only)
  const canSeeRevenue = isFinanceRole(role);
  
  // Check if user can see global performance (leaderboard)
  const canSeeLeaderboard = true; // Everyone can see leaderboard
  
  // Check if user can see detailed client information
  const canSeeAllClients = isManagerRole(role);
  
  // Get page title based on role
  const getLeadsPageTitle = () => {
    if (canViewAllData) return 'All Prospects';
    return 'My Prospects';
  };
  
  const getClosuresPageTitle = () => {
    if (canViewAllData) return 'All Deals';
    return 'My Deals';
  };
  
  const getClientsPageTitle = () => {
    if (canViewAllData) return 'All Clients';
    return 'My Clients';
  };

  return {
    canViewAllData,
    isFounder,
    isBranchManager,
    isSalesExecutive,
    isDelivery,
    isLeadPartner,
    isSalesManager,
    canExportData,
    canSeeRevenue,
    canSeeLeaderboard,
    canSeeAllClients,
    getLeadsPageTitle,
    getClosuresPageTitle,
    getClientsPageTitle,
    userId: user?.id,
  };
};
