import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Handshake, 
  Clock, 
  TrendingUp, 
  Award,
  LogOut,
  Globe,
  MessageSquare,
  Plug,
  BarChart3,
  Building2,
  FileText,
  Settings,
  PhoneCall,
  Link2,
  ClipboardList,
  UserCircle,
  CheckSquare,
  FolderOpen,
  Headphones,
  Brain,
  Zap,
  CreditCard,
  FolderKanban,
  Timer,
  type LucideIcon
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useAIAccessControl } from '@/hooks/useAIAccessControl';
import { cn } from '@/lib/utils';
import ModeSwitcher from './ModeSwitcher';

interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  moduleKey?: string; // Maps to role_module_access.module_key
}

// All navigation items with their module access keys
// Labels are dynamic based on role (handled in getVisibleLinks)
const allNavItems: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, moduleKey: 'dashboard' },
  { path: '/ai-research', label: 'AI Research', icon: Brain, moduleKey: 'ai_insights' },
  { path: '/ai-prospects', label: 'AI Prospects', icon: TrendingUp, moduleKey: 'ai_insights' },
  { path: '/prospects', label: 'Prospect List', icon: ClipboardList, moduleKey: 'calling_tracker' },
  { path: '/calling', label: 'Calling Tracker', icon: PhoneCall, moduleKey: 'calling_tracker' },
  { path: '/leads', label: 'Leads', icon: Users, moduleKey: 'leads' },
  { path: '/closures', label: 'Deals', icon: Handshake, moduleKey: 'deals' },
  { path: '/clients', label: 'Clients', icon: UserCircle, moduleKey: 'clients' },
  { path: '/delivery', label: 'Delivery SLA', icon: Clock, moduleKey: 'delivery' },
  { path: '/projects', label: 'Projects', icon: FolderKanban, moduleKey: 'leads' },
  { path: '/tasks', label: 'Tasks', icon: CheckSquare, moduleKey: 'leads' },
  { path: '/time-tracking', label: 'Time Tracking', icon: Timer, moduleKey: 'leads' },
  { path: '/documents', label: 'Documents', icon: FolderOpen, moduleKey: 'settings' },
  { path: '/support', label: 'Support', icon: Headphones, moduleKey: 'settings' },
  { path: '/team-directory', label: 'Team Directory', icon: Users, moduleKey: 'dashboard' },
  { path: '/performance', label: 'Leaderboard', icon: TrendingUp, moduleKey: 'targets' },
  { path: '/incentives', label: 'Incentives', icon: Award, moduleKey: 'incentives' },
  { path: '/investor', label: 'Investor View', icon: BarChart3, moduleKey: 'board_dashboard' },
  { path: '/branches', label: 'Branches', icon: Building2, moduleKey: 'settings' },
  { path: '/templates', label: 'Templates', icon: MessageSquare, moduleKey: 'settings' },
  { path: '/integrations', label: 'Integrations', icon: Plug, moduleKey: 'integrations' },
  { path: '/lead-integrations', label: 'Lead Integrations', icon: Link2, moduleKey: 'integrations' },
  { path: '/automations', label: 'Automations', icon: Zap, moduleKey: 'settings' },
  { path: '/audit-logs', label: 'Audit Logs', icon: FileText, moduleKey: 'audit_logs' },
  { path: '/settings', label: 'Settings', icon: Settings, moduleKey: 'settings' },
  { path: '/billing', label: 'Billing', icon: CreditCard, moduleKey: 'settings' },
];

// Role-based default nav items (fallback if access control not loaded)
// SECURITY FIX: Clients menu is HIDDEN from Sales and Branch Manager
// They can ONLY see client details via assigned leads, deals, or deliveries
const defaultNavByRole: Record<string, string[]> = {
  admin: allNavItems.map(i => i.path),
  // REMOVED: '/clients' from branch_manager - they should NOT see global client list
  branch_manager: ['/dashboard', '/prospects', '/calling', '/leads', '/closures', '/delivery', '/performance', '/incentives', '/team-directory'],
  delivery: ['/dashboard', '/delivery', '/team-directory'],
  // REMOVED: '/clients' from sales_executive - they should NOT see global client list
  sales_executive: ['/dashboard', '/prospects', '/calling', '/leads', '/closures', '/tasks', '/team-directory'],
  client: ['/dashboard'],
};

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { role, signOut, user } = useAuth();
  const { roles, moduleAccess, hasModuleAccess, isLoading } = useAccessControl();
  const { hasAIProspectingAccess, hasAIResearchAccess, isLoading: aiAccessLoading } = useAIAccessControl();

  const isActive = (path: string) => location.pathname === path;

  // Get visible navigation items based on access control
  const getVisibleLinks = (): NavItem[] => {
    // Admin always gets full access
    if (role === 'admin') {
      return allNavItems;
    }

    // If access control is still loading, use default role-based nav
    if (isLoading || !roles.length || !moduleAccess.length) {
      const defaultPaths = defaultNavByRole[role || 'sales_executive'] || defaultNavByRole.sales_executive;
      return allNavItems.filter(item => defaultPaths.includes(item.path));
    }

    // Filter based on module access and AI access control
    return allNavItems.filter(item => {
      // Always show dashboard
      if (item.path === '/dashboard') return true;
      
      // SECURITY FIX: Explicitly hide Clients from non-admin roles
      // Sales and Branch Manager can ONLY see clients via their assigned deals/leads
      if (item.path === '/clients') {
        // Only admin can see clients list
        return false; // Will be handled by admin check above
      }
      
      // Check AI-specific access control
      if (item.path === '/ai-research') {
        return !aiAccessLoading && hasAIResearchAccess();
      }
      if (item.path === '/ai-prospects') {
        return !aiAccessLoading && hasAIProspectingAccess();
      }
      
      // Check module access
      if (item.moduleKey) {
        return hasModuleAccess(item.moduleKey);
      }
      
      return true;
    });
  };

  const links = getVisibleLinks();

  return (
    <aside className="sidebar-container fixed left-0 top-0 h-screen w-64 bg-sidebar flex flex-col z-50 transition-colors duration-200">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-sidebar-primary flex items-center justify-center">
            <Globe className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-sidebar-foreground leading-tight">Cybaem Tech</h1>
            <p className="text-xs text-sidebar-foreground/60">CRM</p>
          </div>
        </div>
        {role === 'admin' && <ModeSwitcher />}
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            className={cn(
              'sidebar-link',
              isActive(link.path) && 'sidebar-link-active'
            )}
          >
            <link.icon className="w-5 h-5" />
            <span className="font-medium">{link.label}</span>
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <div className="mb-3">
          <Link
            to="/profile"
            className={cn(
              'sidebar-link mb-2',
              isActive('/profile') && 'sidebar-link-active'
            )}
          >
            <UserCircle className="w-5 h-5" />
            <span className="font-medium">My Profile</span>
          </Link>
          <div className="px-3">
            <p className="text-xs text-sidebar-foreground/60 truncate">{user?.email}</p>
            <p className="text-xs text-sidebar-primary capitalize">{role?.replace('_', ' ')}</p>
          </div>
        </div>
        <button
          onClick={signOut}
          className="sidebar-link w-full text-sidebar-foreground/60 hover:text-destructive"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
