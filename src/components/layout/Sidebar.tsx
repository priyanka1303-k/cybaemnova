import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Handshake, Clock, TrendingUp, Award,
  LogOut, Globe, MessageSquare, Plug, BarChart3, Building2, FileText, RefreshCw,
  Settings, PhoneCall, Link2, ClipboardList, UserCircle, CheckSquare,
  FolderOpen, Headphones, Brain, Zap, CreditCard, FolderKanban, Timer,
  ChevronDown, Menu, X, Shield, Megaphone, UserPlus, Briefcase, ClipboardCheck, Contact,
  ShoppingCart, Package, Store, Workflow, Bell, PieChart, Server, Wifi, HardDrive, Activity, QrCode,
  type LucideIcon
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useAIAccessControl } from '@/hooks/useAIAccessControl';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { cn } from '@/lib/utils';
import ModeSwitcher from './ModeSwitcher';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';

interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  moduleKey?: string;
}

interface NavGroup {
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Sales',
    icon: TrendingUp,
    items: [
      { path: '/prospect-intelligence', label: 'Prospects Hub', icon: Brain, moduleKey: 'calling_tracker' },
      { path: '/calling', label: 'Calling Tracker', icon: PhoneCall, moduleKey: 'calling_tracker' },
      { path: '/leads', label: 'Leads', icon: Users, moduleKey: 'leads' },
      { path: '/closures', label: 'Deals', icon: Handshake, moduleKey: 'deals' },
      { path: '/clients', label: 'Clients', icon: UserCircle, moduleKey: 'clients' },
      { path: '/sales/tasks', label: 'Sales Tasks', icon: CheckSquare, moduleKey: 'leads' },
      { path: '/sales/quotation-workflow', label: 'Quotation Workflow', icon: FileText, moduleKey: 'leads' },
      { path: '/sales/forecasting', label: 'Sales Forecasting', icon: TrendingUp, moduleKey: 'targets' },
      { path: '/sales/proposal-builder', label: 'Proposal Builder', icon: FileText, moduleKey: 'leads' },
      { path: '/sales/drip-sequences', label: 'Drip Sequences', icon: MessageSquare, moduleKey: 'leads' },
      { path: '/performance', label: 'Leaderboard', icon: TrendingUp, moduleKey: 'targets' },
      { path: '/incentives', label: 'Incentives', icon: Award, moduleKey: 'incentives' },
    ],
  },
  {
    label: 'Marketing',
    icon: Megaphone,
    items: [
      { path: '/marketing', label: 'Marketing Dashboard', icon: BarChart3, moduleKey: 'marketing' },
      { path: '/marketing/campaigns', label: 'Campaigns', icon: FolderKanban, moduleKey: 'marketing' },
      { path: '/marketing/leads', label: 'Marketing Leads', icon: Users, moduleKey: 'marketing' },
      { path: '/marketing/lead-scoring', label: 'Lead Scoring', icon: Zap, moduleKey: 'marketing' },
      { path: '/marketing/lead-nurturing', label: 'Lead Nurturing', icon: Workflow, moduleKey: 'marketing' },
      { path: '/marketing/lead-sources', label: 'Lead Sources', icon: Globe, moduleKey: 'marketing' },
      { path: '/marketing/tasks', label: 'Marketing Tasks', icon: CheckSquare, moduleKey: 'marketing' },
      { path: '/marketing/time-tracking', label: 'Time Tracking', icon: Clock, moduleKey: 'marketing' },
      { path: '/marketing/analytics', label: 'Campaign Analytics', icon: PieChart, moduleKey: 'marketing' },
      { path: '/marketing/reports', label: 'Reports', icon: BarChart3, moduleKey: 'marketing' },
    ],
  },
  {
    label: 'Delivery',
    icon: FolderKanban,
    items: [
      { path: '/delivery-management', label: 'Delivery Hub', icon: Zap, moduleKey: 'delivery' },
      { path: '/projects', label: 'Projects', icon: FolderKanban, moduleKey: 'delivery' },
      { path: '/tasks', label: 'Tasks', icon: CheckSquare, moduleKey: 'delivery' },
      { path: '/delivery', label: 'Delivery SLA', icon: Clock, moduleKey: 'delivery' },
      { path: '/reports/utilization', label: 'Utilization', icon: BarChart3, moduleKey: 'delivery' },
      { path: '/documents', label: 'Documents', icon: FolderOpen, moduleKey: 'settings' },
    ],
  },
  {
    label: 'Purchase',
    icon: ShoppingCart,
    items: [
      { path: '/purchase', label: 'Dashboard', icon: BarChart3, moduleKey: 'purchase' },
      { path: '/purchase/requests', label: 'Requests', icon: FileText, moduleKey: 'purchase' },
      { path: '/purchase/orders', label: 'Purchase Orders', icon: Package, moduleKey: 'purchase' },
      { path: '/purchase/vendors', label: 'Vendors', icon: Store, moduleKey: 'purchase' },
      { path: '/purchase/tasks', label: 'Tasks', icon: CheckSquare, moduleKey: 'purchase' },
      { path: '/purchase/time-tracking', label: 'Time Tracking', icon: Clock, moduleKey: 'purchase' },
    ],
  },
  {
    label: 'IT & Assets',
    icon: Server,
    items: [
      { path: '/it-dashboard', label: 'IT Dashboard', icon: Activity, moduleKey: 'settings' },
      { path: '/assets', label: 'Assets', icon: Package, moduleKey: 'settings' },
      { path: '/amc', label: 'AMC Contracts', icon: FileText, moduleKey: 'settings' },
      { path: '/it-operations', label: 'Monitoring', icon: Server, moduleKey: 'settings' },
    ],
  },
  {
    label: 'My Tasks',
    icon: CheckSquare,
    items: [
      { path: '/my-tasks', label: 'My Tasks', icon: CheckSquare, moduleKey: 'dashboard' },
      { path: '/notifications', label: 'Notifications', icon: Bell, moduleKey: 'dashboard' },
    ],
  },
  {
    label: 'Time Tracker',
    icon: Timer,
    items: [
      { path: '/my-time-tracker', label: 'My Time Tracker', icon: Clock, moduleKey: 'dashboard' },
      { path: '/time-tracking', label: 'Master Time Tracker', icon: Timer, moduleKey: 'dashboard' },
    ],
  },
  {
    label: 'HR & People',
    icon: UserPlus,
    items: [
      { path: '/hr', label: 'HR Dashboard', icon: BarChart3, moduleKey: 'hr' },
      { path: '/hr/openings', label: 'Job Openings', icon: Briefcase, moduleKey: 'hr' },
      { path: '/hr/candidates', label: 'Candidates', icon: Users, moduleKey: 'hr' },
      { path: '/hr/interviews', label: 'Interviews', icon: Clock, moduleKey: 'hr' },
      { path: '/hr/offers', label: 'Offers', icon: FileText, moduleKey: 'hr' },
      { path: '/hr/onboarding', label: 'Onboarding', icon: ClipboardCheck, moduleKey: 'hr' },
      { path: '/hr/employees', label: 'Employees', icon: Contact, moduleKey: 'hr' },
      { path: '/hr/pipeline', label: 'Pipeline', icon: TrendingUp, moduleKey: 'hr' },
      { path: '/hr/activities', label: 'HR Tasks', icon: CheckSquare, moduleKey: 'hr' },
    ],
  },
  {
    label: 'Intelligence',
    icon: Brain,
    items: [
      { path: '/ai-research', label: 'AI Research', icon: Brain, moduleKey: 'ai_insights' },
      { path: '/ai-prospects', label: 'AI Prospects', icon: TrendingUp, moduleKey: 'ai_insights' },
      { path: '/reports', label: 'Reports & Analytics', icon: BarChart3, moduleKey: 'dashboard' },
      { path: '/investor', label: 'Investor View', icon: BarChart3, moduleKey: 'board_dashboard' },
    ],
  },
  {
    label: 'Administration',
    icon: Settings,
    items: [
      { path: '/team-directory', label: 'Team Directory', icon: Users, moduleKey: 'dashboard' },
      { path: '/branches', label: 'Branches', icon: Building2, moduleKey: 'settings' },
      { path: '/templates', label: 'Templates', icon: MessageSquare, moduleKey: 'settings' },
      { path: '/integration-center', label: 'Integration Center', icon: Plug, moduleKey: 'integrations' },
      { path: '/automations', label: 'Automations', icon: Zap, moduleKey: 'settings' },
      { path: '/access-governance', label: 'Access Governance', icon: Shield, moduleKey: 'settings' },
      { path: '/audit-logs', label: 'Audit Logs', icon: FileText, moduleKey: 'audit_logs' },
      { path: '/support', label: 'Support', icon: Headphones, moduleKey: 'settings' },
      { path: '/settings', label: 'Settings', icon: Settings, moduleKey: 'settings' },
      { path: '/billing', label: 'Billing', icon: CreditCard, moduleKey: 'settings' },
      { path: '/billing/addons', label: 'Manage Add-ons', icon: Package, moduleKey: 'settings' },
      { path: '/billing/recurring', label: 'Recurring Billing', icon: RefreshCw, moduleKey: 'settings' },
    ],
  },
];

const allNavItems: NavItem[] = navGroups.flatMap(g => g.items);

const defaultNavByRole: Record<string, string[]> = {
  admin: ['/dashboard', '/my-tasks', '/my-time-tracker', ...allNavItems.map(i => i.path), '/hr', '/hr/openings', '/hr/candidates', '/hr/interviews', '/hr/offers', '/hr/onboarding', '/hr/employees', '/hr/pipeline'],
  branch_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/prospect-intelligence', '/calling', '/leads', '/closures', '/delivery', '/projects', '/tasks', '/time-tracking', '/reports/utilization', '/performance', '/incentives', '/team-directory', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  delivery: ['/dashboard', '/my-tasks', '/my-time-tracker', '/delivery', '/delivery-management', '/projects', '/tasks', '/time-tracking', '/reports/utilization', '/team-directory', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  delivery_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/delivery', '/delivery-management', '/projects', '/tasks', '/time-tracking', '/reports/utilization', '/team-directory', '/documents', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  sales_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/prospect-intelligence', '/calling', '/leads', '/closures', '/sales/tasks', '/sales/quotation-workflow', '/sales/proposal-builder', '/tasks', '/time-tracking', '/team-directory', '/incentives', '/performance'],
  sales_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/prospect-intelligence', '/calling', '/leads', '/closures', '/sales/tasks', '/sales/quotation-workflow', '/sales/proposal-builder', '/sales/forecasting', '/tasks', '/time-tracking', '/reports/utilization', '/performance', '/incentives', '/team-directory', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  client: ['/dashboard'],
  lead_partner: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/calling'],
  project_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/reports/utilization', '/clients', '/team-directory', '/documents', '/support', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  technical_engineer: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/reports/utilization', '/team-directory', '/support', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  finance: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/reports', '/team-directory', '/billing'],
  finance_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/reports', '/team-directory', '/billing'],
  accounts_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/team-directory', '/billing'],
  digital_marketing: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/marketing', '/marketing/campaigns', '/marketing/leads', '/marketing/lead-scoring', '/marketing/lead-nurturing', '/marketing/lead-sources', '/marketing/tasks', '/marketing/time-tracking', '/marketing/analytics', '/marketing/reports', '/reports', '/team-directory', '/ai-prospects'],
  marketing_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/marketing', '/marketing/campaigns', '/marketing/leads', '/marketing/lead-scoring', '/marketing/lead-nurturing', '/marketing/lead-sources', '/marketing/tasks', '/marketing/time-tracking', '/marketing/analytics', '/marketing/reports', '/reports', '/team-directory', '/ai-prospects'],
  support_itsm: ['/dashboard', '/my-tasks', '/my-time-tracker', '/support', '/tasks', '/clients', '/delivery', '/delivery-management', '/projects', '/team-directory', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  hr_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/hr', '/hr/openings', '/hr/candidates', '/hr/interviews', '/hr/offers', '/hr/onboarding', '/hr/employees', '/hr/pipeline', '/hr/activities', '/time-tracking', '/team-directory'],
  purchase_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/purchase', '/purchase/requests', '/purchase/orders', '/purchase/vendors', '/purchase/tasks', '/purchase/time-tracking', '/time-tracking', '/team-directory'],
  purchase_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/purchase', '/purchase/requests', '/purchase/orders', '/purchase/vendors', '/purchase/tasks', '/purchase/time-tracking', '/time-tracking', '/team-directory'],
  operations_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/team-directory', '/it-dashboard', '/assets', '/amc', '/it-operations'],
  operations_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/tasks', '/time-tracking', '/delivery-management', '/team-directory', '/it-dashboard', '/assets', '/it-operations'],
};

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { role, roles: authRoles, signOut, user } = useAuth();
  const { roles, moduleAccess, hasModuleAccess, isLoading } = useAccessControl();
  const { hasAIProspectingAccess, hasAIResearchAccess, isLoading: aiAccessLoading } = useAIAccessControl();
  const { hasModuleAccess: hasPlanModuleAccess } = useFeatureAccess();
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path || (path !== '/hr' && location.pathname.startsWith(path + '/')) || (path.startsWith('/hr') && location.pathname === path);

  // Helper: check if any of the user's roles (primary + secondary) matches
  const hasAnyRole = (...checkRoles: string[]) => {
    const allUserRoles = authRoles.length > 0 ? authRoles : (role ? [role] : []);
    return checkRoles.some(r => allUserRoles.includes(r as any));
  };

  const isHRRole = hasAnyRole('admin', 'tenant_admin', 'founder', 'hr_executive');
  const isPurchaseRole = hasAnyRole('purchase_manager', 'purchase_executive', 'admin', 'tenant_admin', 'founder');
  const isMarketingRole = hasAnyRole('digital_marketing', 'marketing_manager', 'admin', 'tenant_admin', 'founder');

  const isItemVisible = (item: NavItem): boolean => {
    if (hasAnyRole('admin', 'tenant_admin', 'founder')) return true;
    // HR module access
    if (item.moduleKey === 'hr') return isHRRole;
    // Purchase module access
    if (item.moduleKey === 'purchase') return isPurchaseRole;
    // Marketing module access
    if (item.moduleKey === 'marketing') return isMarketingRole;
    if (hasAnyRole('lead_partner') && !hasAnyRole('admin', 'tenant_admin', 'founder')) return ['/leads', '/prospect-intelligence', '/calling'].includes(item.path);
    // Finance roles can see reports and financial modules
    if (item.path === '/reports' && hasAnyRole('finance', 'accounts', 'finance_manager', 'accounts_executive')) return true;
    if (item.path === '/reports' && !hasAnyRole('digital_marketing', 'marketing_manager')) return false;
    // Clients page visible to finance, support, project_manager
    if (item.path === '/clients' && !hasAnyRole('finance', 'finance_manager', 'accounts_executive', 'support_itsm', 'project_manager', 'digital_marketing', 'marketing_manager')) return false;
    if (item.path === '/ai-research') return !aiAccessLoading && hasAIResearchAccess();
    if (item.path === '/ai-prospects') return !aiAccessLoading && hasAIProspectingAccess();
    if (item.moduleKey && hasPlanModuleAccess(item.moduleKey)) return true;
    if (isLoading || !roles.length || !moduleAccess.length) {
      // Merge default paths from ALL user roles (primary + secondary)
      const allUserRoles = authRoles.length > 0 ? authRoles : (role ? [role] : ['sales_executive']);
      const mergedPaths = new Set<string>();
      allUserRoles.forEach(r => {
        const paths = defaultNavByRole[r] || [];
        paths.forEach(p => mergedPaths.add(p));
      });
      // Fallback to primary role if no merged paths found
      if (mergedPaths.size === 0) {
        (defaultNavByRole[role || 'sales_executive'] || defaultNavByRole.sales_executive).forEach(p => mergedPaths.add(p));
      }
      return mergedPaths.has(item.path);
    }
    if (item.moduleKey) return hasModuleAccess(item.moduleKey);
    return true;
  };

  const getGroupsWithActiveRoute = () => {
    const active = new Set<string>();
    navGroups.forEach(g => {
      if (g.items.some(i => isActive(i.path))) active.add(g.label);
    });
    return active;
  };

  const activeGroups = getGroupsWithActiveRoute();
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => {
    const initial = new Set(activeGroups);
    if (initial.size === 0) initial.add('Sales');
    return initial;
  });

  const toggleGroup = (label: string) => {
    setOpenGroups(prev => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  const handleNavClick = () => {
    if (isMobile) setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center">
            <Globe className="w-4 h-4 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-sidebar-foreground leading-tight">Cybaem Nova</h1>
            <p className="text-[10px] text-sidebar-foreground/50">AI-Powered Business Operating System</p>
          </div>
        </div>
        {role === 'admin' && <ModeSwitcher />}
      </div>

      {/* Dashboard link */}
      <div className="px-3 pt-3 pb-1">
        <Link
          to="/dashboard"
          onClick={handleNavClick}
          className={cn('sidebar-link', isActive('/dashboard') && 'sidebar-link-active')}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span className="text-sm font-medium">Dashboard</span>
        </Link>
      </div>

      {/* Navigation */}
        <nav className="flex-1 px-3 py-1 space-y-0.5 overflow-y-auto">
          {navGroups.map(group => {
            // Gate entire group by addon purchase status
            if (!isCoreGroup(group.label)) {
              const addon = getAddonForSidebarGroup(group.label);
              if (addon && !addonsLoading && !hasAddon(addon.key)) return null;
            }
            const visibleItems = group.items.filter(isItemVisible);
            if (visibleItems.length === 0) return null;
            const isOpen = openGroups.has(group.label);
            const hasActiveChild = visibleItems.some(i => isActive(i.path));

            return (
              <Collapsible key={group.label} open={isOpen} onOpenChange={() => toggleGroup(group.label)}>
                <CollapsibleTrigger className={cn(
                  'flex items-center justify-between w-full px-3 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors',
                  hasActiveChild ? 'text-sidebar-primary' : 'text-sidebar-foreground/50 hover:text-sidebar-foreground/80'
                )}>
                  <div className="flex items-center gap-2">
                    <group.icon className="w-3.5 h-3.5" />
                    <span>{group.label}</span>
                  </div>
                  <ChevronDown className={cn('w-3 h-3 transition-transform duration-200', isOpen && 'rotate-180')} />
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-0.5 pb-1">
                  {visibleItems.map(item => (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={handleNavClick}
                      className={cn('sidebar-link pl-8 py-1.5 text-sm', isActive(item.path) && 'sidebar-link-active')}
                    >
                      <item.icon className="w-4 h-4" />
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  ))}
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </nav>

      {/* Footer */}
      <div className="px-3 py-3 border-t border-sidebar-border">
        <Link to="/profile" onClick={handleNavClick} className={cn('sidebar-link mb-1', isActive('/profile') && 'sidebar-link-active')}>
          <UserCircle className="w-4 h-4" />
          <span className="text-sm font-medium">My Profile</span>
        </Link>
        <div className="px-3 mb-2">
          <p className="text-[11px] text-sidebar-foreground/50 truncate">{user?.email}</p>
          <p className="text-[11px] text-sidebar-primary capitalize">{role?.replace('_', ' ')}</p>
        </div>
        <button onClick={signOut} className="sidebar-link w-full text-sidebar-foreground/50 hover:text-destructive text-sm">
          <LogOut className="w-4 h-4" />
          <span className="font-medium">Sign Out</span>
        </button>
      </div>
    </div>
  );

  // Mobile: Sheet-based sidebar
  if (isMobile) {
    return (
      <>
        <Button
          variant="ghost"
          size="icon"
          className="fixed top-3 left-3 z-50 h-10 w-10 md:hidden bg-background/80 backdrop-blur-sm shadow-sm border border-border"
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </Button>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-[280px] p-0 bg-sidebar text-sidebar-foreground border-sidebar-border">
            {sidebarContent}
          </SheetContent>
        </Sheet>
      </>
    );
  }

  // Desktop: Fixed sidebar
  return (
    <aside className="sidebar-container fixed left-0 top-0 h-screen w-64 bg-sidebar flex flex-col z-50 transition-colors duration-200">
      {sidebarContent}
    </aside>
  );
};

export default Sidebar;
