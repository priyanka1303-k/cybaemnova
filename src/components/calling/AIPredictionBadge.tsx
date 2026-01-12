import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Brain, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { CallPrediction } from '@/hooks/useCallingAutomation';

interface AIPredictionBadgeProps {
  prediction: CallPrediction | null;
  isLoading?: boolean;
  className?: string;
}

export const AIPredictionBadge: React.FC<AIPredictionBadgeProps> = ({
  prediction,
  isLoading,
  className,
}) => {
  if (isLoading) {
    return (
      <Badge variant="outline" className={cn('gap-1 animate-pulse', className)}>
        <Brain className="w-3 h-3" />
        Predicting...
      </Badge>
    );
  }

  if (!prediction || !prediction.enabled) {
    return null;
  }

  const getVariant = () => {
    switch (prediction.prediction) {
      case 'interested':
        return 'default';
      case 'not_interested':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const getIcon = () => {
    switch (prediction.prediction) {
      case 'interested':
        return <TrendingUp className="w-3 h-3" />;
      case 'not_interested':
        return <TrendingDown className="w-3 h-3" />;
      default:
        return <Minus className="w-3 h-3" />;
    }
  };

  const getLabel = () => {
    switch (prediction.prediction) {
      case 'interested':
        return 'Likely Interested';
      case 'not_interested':
        return 'Likely Not Interested';
      default:
        return 'Neutral';
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant={getVariant()} className={cn('gap-1 cursor-help', className)}>
            <Brain className="w-3 h-3" />
            {getIcon()}
            {getLabel()}
            <span className="ml-1 text-xs opacity-75">({prediction.confidence}%)</span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <div className="space-y-1">
            <p className="font-semibold">AI Prediction</p>
            <p className="text-sm text-muted-foreground">
              Confidence: {prediction.confidence}%
            </p>
            {prediction.reasoning && (
              <p className="text-sm">{prediction.reasoning}</p>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              This is an AI-generated prediction. Your judgment takes priority.
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};