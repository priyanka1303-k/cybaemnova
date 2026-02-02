import React from 'react';
import { useUserStatus, UserStatusType } from '@/hooks/useUserStatus';
import { cn } from '@/lib/utils';
import { Circle, Phone, Clock, Moon, Wifi } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface UserStatusIndicatorProps {
  userId: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  showIcon?: boolean;
  className?: string;
}

const UserStatusIndicator: React.FC<UserStatusIndicatorProps> = ({
  userId,
  size = 'sm',
  showLabel = false,
  showIcon = false,
  className,
}) => {
  const { getStatusForUser, getStatusColor } = useUserStatus();
  const status = getStatusForUser(userId);

  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
  };

  const getStatusIcon = (status: UserStatusType) => {
    switch (status) {
      case 'available':
        return <Circle className={cn(sizeClasses[size], 'fill-green-500 text-green-500')} />;
      case 'busy':
        return <Circle className={cn(sizeClasses[size], 'fill-red-500 text-red-500')} />;
      case 'in_call':
        return <Phone className={cn(sizeClasses[size], 'text-yellow-500')} />;
      case 'away':
        return <Clock className={cn(sizeClasses[size], 'text-orange-500')} />;
      case 'offline':
        return <Moon className={cn(sizeClasses[size], 'text-gray-400')} />;
      default:
        return <Wifi className={cn(sizeClasses[size], 'text-gray-400')} />;
    }
  };

  const getStatusLabel = (status: UserStatusType) => {
    switch (status) {
      case 'available': return 'Available';
      case 'busy': return 'Busy';
      case 'in_call': return 'In Call';
      case 'away': return 'Away';
      case 'offline': return 'Offline';
      default: return 'Unknown';
    }
  };

  const indicator = (
    <div className={cn('flex items-center gap-1.5', className)}>
      {showIcon ? (
        getStatusIcon(status)
      ) : (
        <div className={cn(sizeClasses[size], 'rounded-full', getStatusColor(status))} />
      )}
      {showLabel && (
        <span className="text-xs text-muted-foreground capitalize">{getStatusLabel(status)}</span>
      )}
    </div>
  );

  if (!showLabel) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{indicator}</TooltipTrigger>
        <TooltipContent side="right" className="text-xs">
          {getStatusLabel(status)}
        </TooltipContent>
      </Tooltip>
    );
  }

  return indicator;
};

export default UserStatusIndicator;
