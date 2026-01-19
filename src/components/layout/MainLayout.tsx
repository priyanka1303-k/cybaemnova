import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from './Sidebar';
import { Loader2, AlertTriangle, Clock } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { AppRole } from '@/types/crm';
import { Badge } from '@/components/ui/badge';

interface MainLayoutProps {
  children: React.ReactNode;
  allowedRoles?: AppRole[];
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, allowedRoles }) => {
  const { user, role, isActive, lifecycleState, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Block deactivated users
  if (!isActive) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-destructive mb-2">Account Deactivated</h1>
          <p className="text-muted-foreground">Your account has been deactivated. Please contact your administrator.</p>
        </div>
      </div>
    );
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  // Lifecycle state warnings
  const getLifecycleWarning = () => {
    switch (lifecycleState) {
      case 'on_pip':
        return {
          message: 'You are currently on a Performance Improvement Plan. Some features may be restricted.',
          icon: AlertTriangle,
          variant: 'warning' as const
        };
      case 'notice_period':
        return {
          message: 'You are in your notice period. New ownership assignments are disabled.',
          icon: Clock,
          variant: 'secondary' as const
        };
      case 'onboarding':
        return {
          message: 'Welcome! Complete your profile setup for full access.',
          icon: null,
          variant: 'default' as const
        };
      default:
        return null;
    }
  };

  const lifecycleWarning = getLifecycleWarning();

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 min-h-screen">
        <div className="flex items-center justify-between p-4 border-b border-border">
          {lifecycleWarning && (
            <div className="flex items-center gap-2">
              {lifecycleWarning.icon && <lifecycleWarning.icon className="h-4 w-4 text-warning" />}
              <Badge variant={lifecycleWarning.variant === 'warning' ? 'destructive' : lifecycleWarning.variant}>
                {lifecycleWarning.message}
              </Badge>
            </div>
          )}
          {!lifecycleWarning && <div />}
          <NotificationBell />
        </div>
        <div className="p-6 lg:p-8 animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
};

export default MainLayout;
