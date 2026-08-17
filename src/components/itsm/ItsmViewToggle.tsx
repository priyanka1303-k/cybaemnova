import React from 'react';
import { useItsmRole } from '@/hooks/useItsmRole';
import { Button } from '@/components/ui/button';
import { Shield, UserCheck } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export const ItsmViewToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { hasAdminCapability, viewMode, toggleViewMode } = useItsmRole();

  if (!hasAdminCapability) return null;

  return (
    <TooltipProvider>
      <div className={`inline-flex items-center gap-1 bg-muted/80 p-1 rounded-lg border border-border shadow-xs ${className}`}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={viewMode === 'admin' ? 'default' : 'ghost'}
              size="sm"
              className={`h-7 text-xs px-2.5 font-medium transition-all ${
                viewMode === 'admin' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => toggleViewMode('admin')}
            >
              <Shield className="h-3.5 w-3.5 mr-1 text-amber-400" />
              Admin View
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p className="text-xs">Switch to Admin Mode: View all tickets across the tenant</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={viewMode === 'agent' ? 'default' : 'ghost'}
              size="sm"
              className={`h-7 text-xs px-2.5 font-medium transition-all ${
                viewMode === 'agent' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => toggleViewMode('agent')}
            >
              <UserCheck className="h-3.5 w-3.5 mr-1 text-emerald-400" />
              Agent View
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p className="text-xs">Switch to Agent Mode: View my assigned & raised tickets only</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
};

export default ItsmViewToggle;
