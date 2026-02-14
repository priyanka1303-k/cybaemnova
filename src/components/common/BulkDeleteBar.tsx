import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Trash2, AlertTriangle, RotateCcw, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface DependencyInfo {
  entity: string;
  count: number;
  label: string;
}

interface BulkDeleteBarProps {
  selectedCount: number;
  entityLabel: string;
  onDelete: () => void;
  onClear: () => void;
  isDeleting?: boolean;
  canDelete?: boolean;
  dependencies?: DependencyInfo[];
  blockers?: string[];
  onCheckDependencies?: () => Promise<void>;
  requireConfirmPhrase?: boolean;
}

export const BulkDeleteBar: React.FC<BulkDeleteBarProps> = ({
  selectedCount,
  entityLabel,
  onDelete,
  onClear,
  isDeleting = false,
  canDelete = true,
  dependencies = [],
  blockers = [],
  onCheckDependencies,
  requireConfirmPhrase = false,
}) => {
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [checked, setChecked] = useState(false);

  if (selectedCount === 0) return null;

  const handleDeleteClick = async () => {
    if (onCheckDependencies) {
      await onCheckDependencies();
    }
    setShowConfirm(true);
  };

  const handleConfirmDelete = () => {
    onDelete();
    setShowConfirm(false);
    setConfirmPhrase('');
    setChecked(false);
  };

  const canConfirm = requireConfirmPhrase
    ? confirmPhrase === 'DELETE PERMANENTLY'
    : true;

  return (
    <>
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-card border shadow-lg rounded-lg px-4 py-3 flex items-center gap-4 animate-in slide-in-from-bottom-4">
        <Badge variant="secondary" className="text-sm">
          {selectedCount} selected
        </Badge>
        <span className="text-sm text-muted-foreground">
          {selectedCount} {entityLabel} selected
        </span>
        {canDelete && (
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDeleteClick}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4 mr-1" />
            )}
            Delete
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              Confirm Deletion
            </DialogTitle>
            <DialogDescription>
              You are about to delete {selectedCount} {entityLabel.toLowerCase()}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {blockers.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Cannot Delete</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4 mt-1 space-y-1">
                    {blockers.map((b, i) => (
                      <li key={i} className="text-sm">{b}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {dependencies.length > 0 && blockers.length === 0 && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Linked Records Found</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4 mt-1 space-y-1">
                    {dependencies.map((d, i) => (
                      <li key={i} className="text-sm">
                        {d.count} {d.label} linked
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm">Records will be soft-deleted and can be restored within 30 days.</p>
                </AlertDescription>
              </Alert>
            )}

            {blockers.length === 0 && (
              <>
                {requireConfirmPhrase && (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Type <span className="font-mono font-bold text-destructive">DELETE PERMANENTLY</span> to confirm
                    </p>
                    <Input
                      value={confirmPhrase}
                      onChange={(e) => setConfirmPhrase(e.target.value)}
                      placeholder="Type confirmation..."
                      className="font-mono"
                    />
                  </div>
                )}

                {!requireConfirmPhrase && (
                  <p className="text-sm text-muted-foreground">
                    Records will be soft-deleted and can be restored within 30 days.
                  </p>
                )}
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>
              Cancel
            </Button>
            {blockers.length === 0 && (
              <Button
                variant="destructive"
                onClick={handleConfirmDelete}
                disabled={!canConfirm || isDeleting}
              >
                {isDeleting ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-1" />
                )}
                Delete {selectedCount} {entityLabel}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
