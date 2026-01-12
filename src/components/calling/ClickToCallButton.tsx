import React from 'react';
import { Button } from '@/components/ui/button';
import { Phone, Loader2 } from 'lucide-react';
import { useCallingAutomation } from '@/hooks/useCallingAutomation';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface ClickToCallButtonProps {
  mobile: string;
  callLogId?: string;
  onCallStarted?: () => void;
  onFallbackToManual?: () => void;
  size?: 'sm' | 'default' | 'lg' | 'icon';
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
  showLabel?: boolean;
}

export const ClickToCallButton: React.FC<ClickToCallButtonProps> = ({
  mobile,
  callLogId,
  onCallStarted,
  onFallbackToManual,
  size = 'sm',
  variant = 'outline',
  className,
  showLabel = true,
}) => {
  const { user } = useAuth();
  const { telephonyConfig, initiateCall } = useCallingAutomation();

  const handleClick = async () => {
    if (!user?.id) return;

    if (!telephonyConfig.enabled) {
      // Fallback to tel: link
      window.location.href = `tel:${mobile}`;
      onFallbackToManual?.();
      return;
    }

    const result = await initiateCall.mutateAsync({
      callLogId,
      mobile,
      salesExecutiveId: user.id,
    });

    if (result.success) {
      onCallStarted?.();
    } else if (result.fallbackToManual) {
      // Fallback to tel: link
      window.location.href = `tel:${mobile}`;
      onFallbackToManual?.();
    }
  };

  return (
    <Button
      size={size}
      variant={variant}
      onClick={handleClick}
      disabled={initiateCall.isPending}
      className={cn('gap-1', className)}
    >
      {initiateCall.isPending ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Phone className="w-4 h-4" />
      )}
      {showLabel && (telephonyConfig.enabled ? 'Call' : 'Dial')}
    </Button>
  );
};