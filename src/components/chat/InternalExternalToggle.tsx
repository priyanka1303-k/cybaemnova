import React from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Lock, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InternalExternalToggleProps {
  isInternal: boolean;
  onToggle: (isInternal: boolean) => void;
  disabled?: boolean;
  compact?: boolean;
}

const InternalExternalToggle: React.FC<InternalExternalToggleProps> = ({
  isInternal,
  onToggle,
  disabled = false,
  compact = false,
}) => {
  if (compact) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className={cn(
              'h-7 w-7 transition-colors',
              isInternal ? 'text-amber-500 hover:text-amber-600' : 'text-green-500 hover:text-green-600'
            )}
            onClick={() => onToggle(!isInternal)}
            disabled={disabled}
          >
            {isInternal ? (
              <Lock className="w-4 h-4" />
            ) : (
              <Globe className="w-4 h-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {isInternal ? 'Internal Only (Team)' : 'Client Visible'}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div className="flex items-center gap-1 rounded-lg border p-0.5 bg-muted/50">
      <Button
        size="sm"
        variant={isInternal ? 'secondary' : 'ghost'}
        className={cn(
          'h-6 px-2 text-xs gap-1',
          isInternal && 'bg-amber-500/20 text-amber-600 hover:bg-amber-500/30'
        )}
        onClick={() => onToggle(true)}
        disabled={disabled}
      >
        <Lock className="w-3 h-3" />
        Internal
      </Button>
      <Button
        size="sm"
        variant={!isInternal ? 'secondary' : 'ghost'}
        className={cn(
          'h-6 px-2 text-xs gap-1',
          !isInternal && 'bg-green-500/20 text-green-600 hover:bg-green-500/30'
        )}
        onClick={() => onToggle(false)}
        disabled={disabled}
      >
        <Globe className="w-3 h-3" />
        Client
      </Button>
    </div>
  );
};

export const MessageVisibilityBadge: React.FC<{ isInternal: boolean; className?: string }> = ({
  isInternal,
  className,
}) => {
  if (isInternal) {
    return (
      <Badge variant="outline" className={cn('text-[9px] h-4 px-1 gap-0.5 bg-amber-500/10 text-amber-600 border-amber-500/20', className)}>
        <Lock className="w-2 h-2" />
        Internal
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={cn('text-[9px] h-4 px-1 gap-0.5 bg-green-500/10 text-green-600 border-green-500/20', className)}>
      <Globe className="w-2 h-2" />
      Client
    </Badge>
  );
};

export default InternalExternalToggle;
