import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, ArrowRight, Clock } from 'lucide-react';
import { useProposalVersions, ProposalVersion } from '@/hooks/useProposals';
import { formatDate } from '@/lib/formatters';

interface ProposalVersionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proposalId: string;
}

const ProposalVersionsDialog: React.FC<ProposalVersionsDialogProps> = ({
  open,
  onOpenChange,
  proposalId,
}) => {
  const { versions, isLoading } = useProposalVersions(proposalId);

  const getChangeHighlight = (version: ProposalVersion) => {
    const snapshot = version.content_snapshot as Record<string, unknown>;
    const changes: string[] = [];
    
    if (snapshot.total_amount) changes.push('Amount');
    if (snapshot.executive_summary) changes.push('Summary');
    if (snapshot.scope_of_services) changes.push('Scope');
    
    return changes;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Version History
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[400px]">
          <div className="space-y-4">
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading versions...</p>
            ) : versions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <History className="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>No version history yet</p>
                <p className="text-sm">Changes will be tracked here</p>
              </div>
            ) : (
              versions.map((version, index) => (
                <div
                  key={version.id}
                  className="p-4 border rounded-lg relative"
                >
                  {index < versions.length - 1 && (
                    <div className="absolute left-6 top-full w-0.5 h-4 bg-border" />
                  )}

                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="font-semibold text-primary">v{version.version_number}</span>
                      </div>
                      <div>
                        <p className="font-medium">{version.change_summary || `Version ${version.version_number}`}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {formatDate(version.created_at)}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-1">
                      {getChangeHighlight(version).map((change) => (
                        <Badge key={change} variant="outline" className="text-xs">
                          {change}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Show snapshot details */}
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    {(version.content_snapshot as Record<string, unknown>).total_amount && (
                      <div className="p-2 bg-muted rounded">
                        <span className="text-muted-foreground">Amount:</span>{' '}
                        <span className="font-medium">
                          {String((version.content_snapshot as Record<string, unknown>).total_amount)}
                        </span>
                      </div>
                    )}
                  </div>

                  {index > 0 && (
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                      <ArrowRight className="w-3 h-3" />
                      Changed from v{versions[index - 1]?.version_number || index}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default ProposalVersionsDialog;
