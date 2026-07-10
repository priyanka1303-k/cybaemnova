import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import FounderSidebar from './FounderSidebar';
import { Loader2 } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { Button } from '@/components/ui/button';

interface FounderLayoutProps {
  children: React.ReactNode;
}

const FounderLayout: React.FC<FounderLayoutProps> = ({ children }) => {
  const { user, role, isActive, loading, signOut } = useAuth();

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
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center p-8 bg-card rounded-2xl border border-border shadow-lg max-w-md">
          <h1 className="text-2xl font-bold text-destructive mb-2">Account Deactivated</h1>
          <p className="text-muted-foreground mb-6">Your account has been deactivated. Please contact your administrator.</p>
          <Button variant="outline" onClick={() => signOut()}>
            Log Out
          </Button>
        </div>
      </div>
    );
  }

  // Only admin can access founder mode
  if (role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <FounderSidebar />
      <main className="ml-64 min-h-screen">
        <div className="flex justify-end p-4 border-b border-border">
          <NotificationBell />
        </div>
        <div className="p-6 lg:p-8 animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
};

export default FounderLayout;
