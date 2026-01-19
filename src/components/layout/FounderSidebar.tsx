import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Target,
  Calendar,
  TrendingUp,
  AlertTriangle,
  PieChart,
  ArrowRightLeft,
  LogOut,
  Briefcase
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import ModeSwitcher from './ModeSwitcher';

const FounderSidebar: React.FC = () => {
  const location = useLocation();
  const { signOut, user } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  const founderLinks = [
    { path: '/founder', label: 'Founder Dashboard', icon: LayoutDashboard },
    { path: '/founder/team', label: 'Team Management', icon: Users },
    { path: '/founder/targets', label: 'Targets', icon: Target },
    { path: '/founder/weekly-review', label: 'Weekly Review', icon: Calendar },
    { path: '/founder/performance', label: 'Performance', icon: TrendingUp },
    { path: '/founder/warnings', label: 'Warnings & PIP', icon: AlertTriangle },
    { path: '/founder/board', label: 'Board Review', icon: PieChart },
    { path: '/founder/services', label: 'Service Analysis', icon: Briefcase },
    { path: '/founder/pipeline', label: 'Pipeline', icon: ArrowRightLeft },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar flex flex-col z-50">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Target className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-sidebar-foreground leading-tight">Founder Control</h1>
            <p className="text-xs text-sidebar-foreground/60">Decision Center</p>
          </div>
        </div>
        <ModeSwitcher />
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {founderLinks.map((link) => (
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
          <p className="text-xs text-primary font-semibold">Founder / Admin</p>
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

export default FounderSidebar;
