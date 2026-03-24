import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import SuperAdminSidebar from './SuperAdminSidebar';
import { Loader2 } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

interface SuperAdminLayoutProps {
  children: React.ReactNode;
}

const SuperAdminLayout: React.FC<SuperAdminLayoutProps> = ({ children }) => {
  const { user, role, loading } = useAuth();
  const isMobile = useIsMobile();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/platform-admin" replace />;
  }

  if (role !== 'super_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <SuperAdminSidebar />
      <main className={`min-h-screen transition-all duration-200 ${isMobile ? 'ml-0' : 'ml-64'}`}>
        <div className={`animate-fade-in ${isMobile ? 'p-3 pt-14' : 'p-6 lg:p-8'}`}>
          {children}
        </div>
      </main>
    </div>
  );
};

export default SuperAdminLayout;
