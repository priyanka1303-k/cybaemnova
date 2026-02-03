import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Clock, AlertTriangle, XCircle, CheckCircle } from 'lucide-react';
import { SlaStatus, getSlaStatusColor, getSlaStatusLabel, calculateSlaStatus } from '@/hooks/useQuotationSla';

interface QuotationSlaBadgeProps {
  slaStatus?: SlaStatus;
  slaDeadline?: string | null;
  currentStageEnteredAt?: string | null;
  showTimeRemaining?: boolean;
}

const QuotationSlaBadge: React.FC<QuotationSlaBadgeProps> = ({
  slaStatus,
  slaDeadline,
  currentStageEnteredAt,
  showTimeRemaining = true,
}) => {
  // Calculate status dynamically if deadline is provided
  const calculatedStatus = slaDeadline
    ? calculateSlaStatus(currentStageEnteredAt || null, slaDeadline)
    : null;

  const status = slaStatus || calculatedStatus?.status || 'on_track';
  const timeRemaining = calculatedStatus?.timeRemaining;
  const isOverdue = calculatedStatus?.isOverdue || false;

  const getIcon = () => {
    switch (status) {
      case 'on_track':
        return <CheckCircle className="w-3 h-3" />;
      case 'at_risk':
        return <Clock className="w-3 h-3" />;
      case 'breached':
        return <XCircle className="w-3 h-3" />;
      default:
        return <Clock className="w-3 h-3" />;
    }
  };

  const getTimeRemainingText = () => {
    if (!timeRemaining) return null;
    
    const { hours, minutes } = timeRemaining;
    if (isOverdue) {
      return `${hours}h ${minutes}m overdue`;
    }
    return `${hours}h ${minutes}m remaining`;
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge className={`${getSlaStatusColor(status)} flex items-center gap-1`}>
            {getIcon()}
            <span>{getSlaStatusLabel(status)}</span>
            {showTimeRemaining && timeRemaining && (
              <span className="text-xs opacity-75 ml-1">
                ({timeRemaining.hours}h)
              </span>
            )}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-medium">SLA: {getSlaStatusLabel(status)}</p>
          {timeRemaining && (
            <p className="text-sm text-muted-foreground">{getTimeRemainingText()}</p>
          )}
          {slaDeadline && (
            <p className="text-xs text-muted-foreground">
              Deadline: {new Date(slaDeadline).toLocaleString()}
            </p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default QuotationSlaBadge;
