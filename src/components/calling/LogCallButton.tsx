import React from 'react';
import { Button } from '@/components/ui/button';
import { Phone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AddCallDialog, CallPrefillData } from './AddCallDialog';

interface LogCallButtonProps {
  context: CallPrefillData;
  size?: 'sm' | 'default' | 'lg' | 'icon';
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
  showLabel?: boolean;
}

export const LogCallButton: React.FC<LogCallButtonProps> = ({
  context,
  size = 'sm',
  variant = 'ghost',
  className,
  showLabel = false,
}) => {
  return (
    <AddCallDialog
      prefillData={context}
      trigger={
        <Button
          size={size}
          variant={variant}
          className={cn('gap-1', className)}
          title="Log Call"
          onClick={(e) => e.stopPropagation()}
        >
          <Phone className="w-4 h-4" />
          {showLabel && 'Log Call'}
        </Button>
      }
    />
  );
};
