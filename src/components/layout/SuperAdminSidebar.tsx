import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Building2,
  CreditCard,
  Settings2,
  Activity,
  AlertTriangle,
  Rocket,
  Shield,
  LogOut,
  BarChart3,
  Mail,
  Tag,
  ShieldCheck,
  FileText,
  LayoutGrid,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const SuperAdminSidebar: React.FC = () => {
  const location = useLocation();
  const { signOut, user } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  const links = [
    { path: '/super-admin', label: 'Tenants & Overview', icon: Building2 },
    { path: '/super-admin/tenant-admins', label: 'Admin Users', icon: Shield },
    { path: '/super-admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
    { path: '/super-admin/plans', label: 'Plans & Features', icon: LayoutGrid },
    { path: '/super-admin/pricing', label: 'Pricing Config', icon: BarChart3 },
    { path: '/super-admin/overrides', label: 'Tenant Overrides', icon: Tag },
    { path: '/super-admin/system-health', label: 'System Health', icon: Activity },
    { path: '/super-admin/error-logs', label: 'Error Logs', icon: AlertTriangle },
    { path: '/super-admin/email', label: 'Email Platform', icon: Mail },
    { path: '/super-admin/go-live', label: 'Go-Live Checklist', icon: Rocket },
    { path: '/super-admin/audit', label: 'System Audit', icon: ShieldCheck },
    { path: '/super-admin/audit-logs', label: 'Audit Logs', icon: FileText },
    { path: '/super-admin/settings', label: 'Platform Settings', icon: Settings2 },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar flex flex-col z-50">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-destructive" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-sidebar-foreground leading-tight">Super Admin</h1>
            <p className="text-xs text-sidebar-foreground/60">Platform Control</p>
          </div>
        </div>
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
          <p className="text-xs text-destructive font-semibold">Super Admin</p>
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

export default SuperAdminSidebar;
