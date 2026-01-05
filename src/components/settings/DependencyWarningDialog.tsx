import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { DependencyCheckResult } from '@/hooks/useSettingsDependencies';

interface DependencyWarningDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  checkResult: DependencyCheckResult | null;
  onConfirm: () => void;
  actionType: 'disable' | 'delete';
  entityName: string;
  allowOverride?: boolean;
}

const ENTITY_LABELS: Record<string, string> = {
  leads: 'Active Leads',
  closures: 'Open Deals',
  active_sla: 'Active Projects',
  assignment_rules: 'Assignment Rules',
  commission_rules: 'Commission Rules',
};

const ENTITY_ROUTES: Record<string, string> = {
  leads: '/leads',
  closures: '/closures',
  active_sla: '/delivery',
  assignment_rules: '/settings',
  commission_rules: '/settings',
};

export const DependencyWarningDialog: React.FC<DependencyWarningDialogProps> = ({
  open,
  onOpenChange,
  title,
  checkResult,
  onConfirm,
  actionType,
  entityName,
  allowOverride = false,
}) => {
  if (!checkResult) return null;

  const isBlocking = checkResult.hasDependencies && !allowOverride;
  const hasWarnings = checkResult.hasDependencies;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className={`h-5 w-5 ${isBlocking ? 'text-destructive' : 'text-yellow-500'}`} />
            {isBlocking ? 'Action Blocked' : title}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4">
              {isBlocking ? (
                <p className="text-destructive font-medium">
                  Cannot {actionType} "{entityName}" because it is used in active records.
                </p>
              ) : hasWarnings ? (
                <p className="text-yellow-600 dark:text-yellow-500">
                  Warning: "{entityName}" has dependencies that may be affected.
                </p>
              ) : null}

              {checkResult.dependencies.length > 0 && (
                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <p className="text-sm font-medium text-foreground">Impacted Records:</p>
                  <div className="space-y-2">
                    {checkResult.dependencies.map((dep) => (
                      <div key={dep.entity_type} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">
                            {dep.entity_count}
                          </Badge>
                          <span className="text-sm">
                            {ENTITY_LABELS[dep.entity_type] || dep.entity_type}
                          </span>
                        </div>
                        <a 
                          href={ENTITY_ROUTES[dep.entity_type] || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline flex items-center gap-1"
                        >
                          View <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Total: {checkResult.totalCount} record{checkResult.totalCount !== 1 ? 's' : ''} affected
                  </p>
                </div>
              )}

              {isBlocking && (
                <p className="text-sm text-muted-foreground">
                  Please reassign or archive the affected records before {actionType === 'disable' ? 'disabling' : 'deleting'} this item.
                </p>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {isBlocking ? 'Close' : 'Cancel'}
          </AlertDialogCancel>
          {!isBlocking && (
            <AlertDialogAction 
              onClick={onConfirm}
              className={hasWarnings ? 'bg-yellow-600 hover:bg-yellow-700' : ''}
            >
              {hasWarnings ? `${actionType === 'disable' ? 'Disable' : 'Delete'} Anyway` : 'Confirm'}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
