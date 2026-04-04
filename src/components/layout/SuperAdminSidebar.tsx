import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Building2, CreditCard, Settings2, Activity, AlertTriangle, Rocket, Shield, LogOut, BarChart3, Mail, Tag, ShieldCheck, FileText, LayoutGrid, Menu, Globe, Receipt, TrendingUp, Wallet, Link2, ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';

const SuperAdminSidebar: React.FC = () => {
  const location = useLocation();
  const { signOut, user } = useAuth();
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const links = [
    { path: '/super-admin', label: 'Tenants & Overview', icon: Building2 },
    { path: '/super-admin/super-admins', label: 'Super Admin Users', icon: ShieldAlert },
    { path: '/super-admin/tenant-admins', label: 'Admin Users', icon: Shield },
    { path: '/super-admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
    { path: '/super-admin/plans', label: 'Plans & Features', icon: LayoutGrid },
    { path: '/super-admin/modules', label: 'Module Manager', icon: LayoutGrid },
    { path: '/super-admin/addons', label: 'Addon Manager', icon: LayoutGrid },
    { path: '/super-admin/pricing', label: 'Pricing Config', icon: BarChart3 },
    { path: '/super-admin/country-pricing', label: 'Country Pricing', icon: Globe },
    { path: '/super-admin/tax-rules', label: 'Tax Rules', icon: Receipt },
    { path: '/super-admin/payment-methods', label: 'Payment Methods', icon: Wallet },
    { path: '/super-admin/invoices', label: 'Invoices', icon: FileText },
    { path: '/super-admin/revenue', label: 'Revenue Analytics', icon: TrendingUp },
    { path: '/super-admin/affiliates', label: 'Affiliates', icon: Link2 },
    { path: '/super-admin/overrides', label: 'Tenant Overrides', icon: Tag },
    { path: '/super-admin/system-health', label: 'System Health', icon: Activity },
    { path: '/super-admin/error-logs', label: 'Error Logs', icon: AlertTriangle },
    { path: '/super-admin/email', label: 'Email Platform', icon: Mail },
    { path: '/super-admin/go-live', label: 'Go-Live Checklist', icon: Rocket },
    { path: '/super-admin/audit', label: 'System Audit', icon: ShieldCheck },
    { path: '/super-admin/audit-logs', label: 'Audit Logs', icon: FileText },
    { path: '/super-admin/settings', label: 'Platform Settings', icon: Settings2 },
  ];

  const handleNavClick = () => { if (isMobile) setMobileOpen(false); };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center">
            <Shield className="w-4.5 h-4.5 text-destructive" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-sidebar-foreground leading-tight">Super Admin</h1>
            <p className="text-[10px] text-sidebar-foreground/60">Platform Control</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {links.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            onClick={handleNavClick}
            className={cn('sidebar-link', isActive(link.path) && 'sidebar-link-active')}
          >
            <link.icon className="w-4 h-4" />
            <span className="text-sm font-medium">{link.label}</span>
          </Link>
        ))}
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        <div className="mb-2 px-3">
          <p className="text-[11px] text-sidebar-foreground/50 truncate">{user?.email}</p>
          <p className="text-[11px] text-destructive font-semibold">Super Admin</p>
        </div>
        <button onClick={signOut} className="sidebar-link w-full text-sidebar-foreground/50 hover:text-destructive text-sm">
          <LogOut className="w-4 h-4" />
          <span className="font-medium">Sign Out</span>
        </button>
      </div>
    </div>
  );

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

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar flex flex-col z-50">
      {sidebarContent}
    </aside>
  );
};

export default SuperAdminSidebar;
