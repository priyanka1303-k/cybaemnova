import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import {
  X, Tag, UserPlus, ArrowRight, Calendar, Trash2, Download, Loader2, AlertTriangle,
} from 'lucide-react';
import { TagSelector } from '@/components/tags/TagSelector';
import { useTags, useEntityTags } from '@/hooks/useTags';
import { useUsers } from '@/hooks/useUsers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

interface BulkAction {
  key: string;
  label: string;
  icon: React.ElementType;
  field?: string;
  options?: { value: string; label: string }[];
  type?: 'select' | 'date' | 'user' | 'tag';
  destructive?: boolean;
}

interface BulkActionBarProps {
  selectedIds: Set<string>;
  entityType: string;
  tableName: string;
  onClear: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
  canDelete?: boolean;
  actions?: BulkAction[];
  queryKeyToInvalidate?: string[];
}

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  selectedIds,
  entityType,
  tableName,
  onClear,
  onDelete,
  isDeleting,
  canDelete = true,
  actions = [],
  queryKeyToInvalidate = [],
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { users } = useUsers();
  const { tags, createTag } = useTags();
  const { bulkAddTag, bulkRemoveTag } = useEntityTags(entityType);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ action: BulkAction; value: string } | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  const count = selectedIds.size;
  if (count === 0) return null;

  const handleBulkUpdate = async (field: string, value: string, actionLabel: string) => {
    if (!user?.id) return;
    setIsApplying(true);
    try {
      const ids = Array.from(selectedIds);
      const { error } = await supabase
        .from(tableName as any)
        .update({ [field]: value } as any)
        .in('id', ids);

      if (error) throw error;

      // Audit log
      await supabase.from('bulk_edit_audit').insert({
        user_id: user.id,
        entity_type: entityType,
        entity_ids: ids,
        field_changed: field,
        new_value: value,
        record_count: ids.length,
      });

      queryKeyToInvalidate.forEach(key => {
        queryClient.invalidateQueries({ queryKey: [key] });
      });

      toast({ title: `${actionLabel} updated for ${ids.length} records` });
      onClear();
    } catch (e: any) {
      toast({ title: 'Bulk update failed', description: e.message, variant: 'destructive' });
    } finally {
      setIsApplying(false);
    }
  };

  const confirmAndApply = (action: BulkAction, value: string) => {
    if (action.destructive) {
      setPendingAction({ action, value });
      setShowConfirm(true);
    } else {
      handleBulkUpdate(action.field!, value, action.label);
    }
  };

  const handleAddTag = async (tagId: string) => {
    await bulkAddTag.mutateAsync({ entityIds: Array.from(selectedIds), tagId });
  };

  const handleRemoveTag = async (tagId: string) => {
    await bulkRemoveTag.mutateAsync({ entityIds: Array.from(selectedIds), tagId });
  };

  return (
    <>
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-card border shadow-lg rounded-xl px-4 py-3 flex items-center gap-3 animate-in slide-in-from-bottom-4 max-w-[90vw] overflow-x-auto">
        <Badge variant="secondary" className="shrink-0">{count} selected</Badge>

        {/* Dynamic actions */}
        {actions.map(action => (
          <React.Fragment key={action.key}>
            {action.type === 'select' && action.options && (
              <Select onValueChange={v => confirmAndApply(action, v)} disabled={isApplying}>
                <SelectTrigger className="h-8 w-auto min-w-[130px] text-xs gap-1">
                  <action.icon className="h-3 w-3" />
                  <SelectValue placeholder={action.label} />
                </SelectTrigger>
                <SelectContent>
                  {action.options.map(o => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {action.type === 'user' && (
              <Select onValueChange={v => confirmAndApply(action, v)} disabled={isApplying}>
                <SelectTrigger className="h-8 w-auto min-w-[130px] text-xs gap-1">
                  <UserPlus className="h-3 w-3" />
                  <SelectValue placeholder={action.label} />
                </SelectTrigger>
                <SelectContent>
                  {users.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </React.Fragment>
        ))}

        {/* Tag action */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1">
              <Tag className="h-3 w-3" /> Tag
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-2" align="start">
            <p className="text-xs font-medium mb-2">Add tag to {count} records</p>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {tags.map(tag => (
                <button
                  key={tag.id}
                  onClick={() => handleAddTag(tag.id)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs hover:bg-muted/50"
                >
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color }} />
                  {tag.name}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Delete */}
        {canDelete && onDelete && (
          <Button variant="destructive" size="sm" className="h-8 text-xs gap-1" onClick={onDelete} disabled={isDeleting}>
            {isDeleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
            Delete
          </Button>
        )}

        <Button variant="ghost" size="sm" className="h-8" onClick={onClear}>
          <X className="h-3 w-3" />
        </Button>
      </div>

      {/* Confirmation dialog for destructive actions */}
      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Confirm Bulk Update
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will update <strong>{count}</strong> records. This action may not be easily reversible.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (pendingAction) {
                  handleBulkUpdate(pendingAction.action.field!, pendingAction.value, pendingAction.action.label);
                }
                setShowConfirm(false);
              }}
            >
              Confirm Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
