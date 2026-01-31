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
  Brain
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import ModeSwitcher from './ModeSwitcher';

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { role, signOut, user } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  const salesLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/prospects', label: 'Prospect List', icon: ClipboardList },
    { path: '/calling', label: 'Calling Tracker', icon: PhoneCall },
    { path: '/leads', label: 'Leads', icon: Users },
    { path: '/closures', label: 'Closures', icon: Handshake },
    { path: '/clients', label: 'Clients', icon: UserCircle },
    { path: '/tasks', label: 'Tasks', icon: CheckSquare },
  ];

  const adminLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/ai-research', label: 'AI Research', icon: Brain },
    { path: '/ai-prospects', label: 'AI Prospects', icon: TrendingUp },
    { path: '/prospects', label: 'Prospect List', icon: ClipboardList },
    { path: '/calling', label: 'Calling Tracker', icon: PhoneCall },
    { path: '/leads', label: 'Leads', icon: Users },
    { path: '/closures', label: 'Closures', icon: Handshake },
    { path: '/clients', label: 'Clients', icon: UserCircle },
    { path: '/delivery', label: 'Delivery SLA', icon: Clock },
    { path: '/tasks', label: 'Tasks', icon: CheckSquare },
    { path: '/documents', label: 'Documents', icon: FolderOpen },
    { path: '/support', label: 'Support', icon: Headphones },
    { path: '/performance', label: 'Performance', icon: TrendingUp },
    { path: '/incentives', label: 'Incentives', icon: Award },
    { path: '/investor', label: 'Investor View', icon: BarChart3 },
    { path: '/branches', label: 'Branches', icon: Building2 },
    
    { path: '/templates', label: 'Templates', icon: MessageSquare },
    { path: '/integrations', label: 'Integrations', icon: Plug },
    { path: '/lead-integrations', label: 'Lead Integrations', icon: Link2 },
    { path: '/audit-logs', label: 'Audit Logs', icon: FileText },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  const branchManagerLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/prospects', label: 'Prospect List', icon: ClipboardList },
    { path: '/calling', label: 'Calling Tracker', icon: PhoneCall },
    { path: '/leads', label: 'Leads', icon: Users },
    { path: '/closures', label: 'Closures', icon: Handshake },
    { path: '/clients', label: 'Clients', icon: UserCircle },
    { path: '/delivery', label: 'Delivery SLA', icon: Clock },
    { path: '/performance', label: 'Performance', icon: TrendingUp },
    { path: '/incentives', label: 'Incentives', icon: Award },
  ];

  const deliveryLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/delivery', label: 'Delivery SLA', icon: Clock },
  ];

  const getLinks = () => {
    switch (role) {
      case 'admin':
        return adminLinks;
      case 'branch_manager':
        return branchManagerLinks;
      case 'delivery':
        return deliveryLinks;
      default:
        return salesLinks;
    }
  };

  const links = getLinks();

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar flex flex-col z-50">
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
        <div className="mb-3 px-3">
          <p className="text-xs text-sidebar-foreground/60 truncate">{user?.email}</p>
          <p className="text-xs text-sidebar-primary capitalize">{role?.replace('_', ' ')}</p>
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
