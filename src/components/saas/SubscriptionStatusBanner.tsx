import React from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { useSubscriptionEnforcement, SubscriptionStatus } from '@/hooks/useSubscriptionEnforcement';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Clock, Ban, CreditCard, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SubscriptionStatusBanner: React.FC = () => {
  const { tenant, isTrial, trialDaysLeft, isGracePeriod, graceDaysLeft } = useTenant();
  const { getSubscriptionStatus } = useSubscriptionEnforcement();
  const navigate = useNavigate();

  if (!tenant) return null;

  const status = getSubscriptionStatus();

  const configs: Record<SubscriptionStatus, { icon: React.ElementType; message: string; variant: string; showUpgrade: boolean } | null> = {
    active: null,
    trial: trialDaysLeft <= 3 ? {
      icon: Clock,
      message: `Trial expires in ${trialDaysLeft} day${trialDaysLeft !== 1 ? 's' : ''}. Upgrade to keep your data.`,
      variant: 'bg-warning/10 border-warning text-warning-foreground',
      showUpgrade: true,
    } : null,
    past_due: {
      icon: AlertTriangle,
      message: 'Your trial has expired. Some features are restricted. Upgrade to restore full access.',
      variant: 'bg-destructive/10 border-destructive text-destructive',
      showUpgrade: true,
    },
    suspended: {
      icon: Ban,
      message: 'Your subscription is suspended. Only read-only access is available.',
      variant: 'bg-destructive/10 border-destructive text-destructive',
      showUpgrade: true,
    },
    cancelled: {
      icon: Ban,
      message: 'Your subscription has been cancelled. Contact support to restore access.',
      variant: 'bg-destructive/10 border-destructive text-destructive',
      showUpgrade: false,
    },
    locked: {
      icon: Ban,
      message: 'Your account is locked. Contact support.',
      variant: 'bg-destructive/10 border-destructive text-destructive',
      showUpgrade: false,
    },
    grace_period: {
      icon: CreditCard,
      message: `Grace period: ${graceDaysLeft} day${graceDaysLeft !== 1 ? 's' : ''} remaining. Subscribe now to avoid account suspension.`,
      variant: 'bg-warning/10 border-warning text-warning-foreground',
      showUpgrade: true,
    },
  };

  const config = configs[status];
  if (!config) return null;

  const Icon = config.icon;

  return (
    <div className={`flex items-center gap-3 px-4 py-2 border rounded-lg mx-4 mt-2 ${config.variant}`}>
      <Icon className="h-4 w-4 shrink-0" />
      <span className="text-sm flex-1">{config.message}</span>
      {config.showUpgrade && (
        <Button size="sm" variant="outline" onClick={() => navigate('/billing')}>
          Upgrade Now
        </Button>
      )}
    </div>
  );
};

export default SubscriptionStatusBanner;
