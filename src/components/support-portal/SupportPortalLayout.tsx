import React from 'react';
import { Outlet, NavLink, useNavigate, Navigate } from 'react-router-dom';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Button } from '@/components/ui/button';
import { Loader2, LayoutDashboard, Ticket, Package, FileText, BookOpen, LogOut, Building2, Calendar, UserCircle } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';

const SupportPortalLayout: React.FC = () => {
  const { tenant, user, membership, slug, loading, logout } = usePortal();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center p-8">
        <div className="space-y-2">
          <Building2 className="h-12 w-12 mx-auto text-muted-foreground" />
          <h1 className="text-xl font-bold">Company not found</h1>
          <p className="text-sm text-muted-foreground">The support portal you tried to reach does not exist.</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to={`/support/${slug}/login`} replace />;

  const handleLogout = async () => { await logout(); navigate(`/support/${slug}/login`); };

  const navItems = [
    { to: `/support/${slug}/dashboard`, label: 'Dashboard', icon: LayoutDashboard },
    { to: `/support/${slug}/tickets`, label: 'My Tickets', icon: Ticket },
    { to: `/support/${slug}/visits`, label: 'Visits', icon: Calendar },
    { to: `/support/${slug}/assets`, label: 'Assets', icon: Package },
    { to: `/support/${slug}/amc`, label: 'AMC Contracts', icon: FileText },
    { to: `/support/${slug}/knowledge`, label: 'Knowledge Base', icon: BookOpen },
    { to: `/support/${slug}/profile`, label: 'My Profile', icon: UserCircle },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {tenant.logo_url
              ? <img src={tenant.logo_url} alt={tenant.name} className="h-9 w-auto max-w-[160px] object-contain" />
              : <Logo variant="full" className="h-9" />}
            <div className="h-8 w-px bg-border hidden sm:block" />
            <div className="min-w-0 hidden sm:block">
              <div className="font-semibold truncate text-sm">{tenant.name} · Support</div>
              <div className="text-[11px] text-muted-foreground truncate">{user.full_name} · {user.email}</div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout}><LogOut className="h-4 w-4 mr-1" />Sign out</Button>
        </div>
        <nav className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto border-t">
          {navItems.map(it => (
            <NavLink
              key={it.to}
              to={it.to}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 px-3 py-2 text-sm border-b-2 whitespace-nowrap ${isActive ? 'border-primary text-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              <it.icon className="h-4 w-4" />{it.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {membership && membership.status === 'pending' && (
          <div className="mb-4 rounded border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-start gap-3">
            <Building2 className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium">Company membership pending approval</div>
              <div className="text-xs mt-0.5">
                {membership.company?.name ? `${membership.company.name} — ` : ''}
                You can browse the portal but ticket creation unlocks once the Service Desk admin approves your registration.
              </div>
            </div>
          </div>
        )}
        {membership && membership.status === 'rejected' && (
          <div className="mb-4 rounded border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            Your company registration was rejected. Please contact support.
          </div>
        )}
        <Outlet />
      </main>


      <footer className="text-center text-xs text-muted-foreground py-4 flex items-center justify-center gap-2">
        <Logo variant="icon" iconSize="w-4 h-4" />
        <span>Powered by {tenant.name} Support Portal</span>
      </footer>
    </div>
  );
};

export default SupportPortalLayout;
