import React, { useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AlertTriangle, Clock, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Import context directly to avoid the throw in useTenant on public routes
const TenantContext = React.createContext<any>(undefined);

const TrialBanner: React.FC = () => {
  const location = useLocation();
  
  // Don't render on public/auth routes at all
  const publicRoutes = ['/auth', '/', '/product', '/features', '/pricing', '/about', '/contact', '/blog', '/careers'];
  if (publicRoutes.some(r => location.pathname === r || location.pathname.startsWith('/blog/'))) {
    return null;
  }

  // Use lazy import to avoid throwing on public pages
  let tenantContext: any;
  try {
    const { useTenant } = require('@/contexts/TenantContext');
    tenantContext = useTenant();
  } catch {
    return null;
  }

  const { isTrial, trialDaysLeft, isReadOnly, isLocked, tenant } = tenantContext;
  const navigate = useNavigate();

  if (!tenant) return null;

  if (isLocked) {
    return (
      <div className="bg-destructive/10 border-b border-destructive/20 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-destructive">
          <Lock className="h-4 w-4" />
          <span className="font-medium">Account locked.</span>
          <span>Your subscription has expired. Upgrade to restore full access.</span>
        </div>
        <Button size="sm" variant="destructive" onClick={() => navigate('/billing')}>
          Upgrade Now
        </Button>
      </div>
    );
  }

  if (isReadOnly) {
    return (
      <div className="bg-warning/10 border-b border-warning/20 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-warning">
          <AlertTriangle className="h-4 w-4" />
          <span className="font-medium">Read-only mode.</span>
          <span>Trial expired. Subscribe to continue creating records.</span>
        </div>
        <Button size="sm" onClick={() => navigate('/billing')}>
          Subscribe – ₹1999/user/mo
        </Button>
      </div>
    );
  }

  if (isTrial && trialDaysLeft <= 7) {
    return (
      <div className="bg-primary/5 border-b border-primary/10 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <Clock className="h-4 w-4 text-primary" />
          <span>
            <strong>{trialDaysLeft} day{trialDaysLeft !== 1 ? 's' : ''}</strong> left in your free trial.
          </span>
        </div>
        <Button size="sm" variant="outline" onClick={() => navigate('/billing')}>
          View Plans
        </Button>
      </div>
    );
  }

  return null;
};

export default TrialBanner;
