import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole } from '@/lib/roleHelpers';

interface Props {
  table: 'leads' | 'closures';
  recordId: string;
  tag?: string | null;
  score?: number | null;
  /** When true, an admin/manager can clear the tag inline. */
  allowManagerEdit?: boolean;
  /** Compact = just the badge with no remove button. */
  compact?: boolean;
}

/**
 * Read-only badge shown anywhere we list leads/deals.
 * Admin/manager users may click the X to clear the tag.
 */
export const DuplicateTagBadge: React.FC<Props> = ({
  table, recordId, tag, score, allowManagerEdit = true, compact = false,
}) => {
  const { role } = useAuth();
  const qc = useQueryClient();
  const canEdit = allowManagerEdit && isManagerRole(role);

  if (!tag) return null;

  const label = tag || 'Duplicate';

  const handleClear = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const { error } = await (supabase as any)
      .from(table)
      .update({
        is_duplicate: false,
        duplicate_tag: null,
        duplicate_score: null,
        duplicate_ref_id: null,
      })
      .eq('id', recordId);
    if (error) {
      toast.error('Failed to clear tag: ' + error.message);
      return;
    }
    toast.success('Duplicate tag cleared');
    qc.invalidateQueries({ queryKey: [table] });
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant="destructive" className="gap-1 text-[10px] font-medium">
            <AlertTriangle className="h-3 w-3" />
            {label}{score ? ` · ${Math.round(score)}%` : ''}
            {canEdit && !compact && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="h-4 w-4 p-0 ml-1 hover:bg-background/20"
                aria-label="Clear duplicate tag"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">{label}{score ? ` (match score ${Math.round(score)}%)` : ''}</p>
          {canEdit && <p className="text-[10px] text-muted-foreground mt-1">Click × to clear (admin only)</p>}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default DuplicateTagBadge;
