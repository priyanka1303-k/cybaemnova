import React from 'react';
import { Lock, Archive, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';

interface EntityLockBadgeProps {
  isLocked?: boolean;
  isArchived?: boolean;
  lockedReason?: string;
  syncStatus?: string;
}

export const EntityLockBadge: React.FC<EntityLockBadgeProps> = ({
  isLocked,
  isArchived,
  lockedReason,
  syncStatus
}) => {
  if (syncStatus === 'sync_failed') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="destructive" className="gap-1">
              <AlertCircle className="h-3 w-3" />
              Sync Failed
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>Payment sync failed. Admin intervention required.</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  if (isArchived) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="secondary" className="gap-1">
              <Archive className="h-3 w-3" />
              Archived
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>This record has been archived and is read-only.</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  if (isLocked) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className="gap-1 border-amber-500 text-amber-600">
              <Lock className="h-3 w-3" />
              Locked
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>{lockedReason || 'This record is locked and cannot be edited.'}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return null;
};
