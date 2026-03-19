import React from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, X, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProposalBulkActionsProps {
  count: number;
  onClear: () => void;
  onDelete: () => void;
  onUpdateStatus: (status: string) => void;
  isDeleting?: boolean;
  isUpdating?: boolean;
}

const ProposalBulkActions: React.FC<ProposalBulkActionsProps> = ({
  count,
  onClear,
  onDelete,
  onUpdateStatus,
  isDeleting,
  isUpdating,
}) => {
  if (count === 0) return null;

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 bg-primary/5 border border-primary/20 rounded-lg animate-in slide-in-from-bottom-2">
      <span className="text-sm font-medium">{count} selected</span>

      <Select onValueChange={onUpdateStatus}>
        <SelectTrigger className="w-[160px] h-8 text-xs">
          <RefreshCw className="h-3 w-3 mr-1" />
          Update Status
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="draft">Draft</SelectItem>
          <SelectItem value="sent">Sent</SelectItem>
          <SelectItem value="accepted">Accepted</SelectItem>
          <SelectItem value="rejected">Rejected</SelectItem>
        </SelectContent>
      </Select>

      <Button variant="destructive" size="sm" onClick={onDelete} disabled={isDeleting} className="h-8 text-xs">
        <Trash2 className="h-3 w-3 mr-1" />
        Delete
      </Button>

      <Button variant="ghost" size="sm" onClick={onClear} className="h-8 text-xs ml-auto">
        <X className="h-3 w-3 mr-1" />
        Clear
      </Button>
    </div>
  );
};

export default ProposalBulkActions;
