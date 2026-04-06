import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Flame, Thermometer, Snowflake } from 'lucide-react';
import { useLeadBehaviorScoring } from '@/hooks/useLeadBehaviorScoring';

interface LeadScoreBadgeProps {
  leadId: string;
  compact?: boolean;
}

const LeadScoreBadge: React.FC<LeadScoreBadgeProps> = ({ leadId, compact = false }) => {
  const { score } = useLeadBehaviorScoring(leadId);

  if (!score) return null;

  const tempConfig = {
    hot: {
      icon: <Flame className="w-3 h-3" />,
      label: 'Hot',
      className: 'bg-destructive/10 text-destructive border-destructive/30',
    },
    warm: {
      icon: <Thermometer className="w-3 h-3" />,
      label: 'Warm',
      className: 'bg-warning/10 text-warning border-warning/30',
    },
    cold: {
      icon: <Snowflake className="w-3 h-3" />,
      label: 'Cold',
      className: 'bg-muted text-muted-foreground border-border',
    },
  };

  const config = tempConfig[score.temperature];

  const badge = (
    <Badge variant="outline" className={`text-[10px] gap-1 ${config.className}`}>
      {config.icon}
      {!compact && config.label}
      <span className="font-bold">{score.total_score}</span>
    </Badge>
  );

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{badge}</TooltipTrigger>
          <TooltipContent>
            <div className="text-xs space-y-1">
              <p className="font-medium">Engagement Score: {score.total_score}/100</p>
              <p>Temperature: {score.temperature.toUpperCase()}</p>
              <p>Opens: {score.email_opens} | Clicks: {score.link_clicks} | Replies: {score.replies_received}</p>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return badge;
};

export default LeadScoreBadge;
