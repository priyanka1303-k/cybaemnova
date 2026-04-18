import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNoteVersions } from '@/hooks/useNoteVersions';
import { History, RotateCcw } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useState } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  noteId: string | null;
}

const VersionHistoryDialog = ({ open, onClose, noteId }: Props) => {
  const { versions, isLoading, restoreVersion } = useNoteVersions(noteId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = versions.find(v => v.id === selectedId) || versions[0];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl h-[80vh] p-0 flex flex-col overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Version history
          </DialogTitle>
        </DialogHeader>
        <div className="flex-1 flex overflow-hidden">
          <div className="w-72 border-r border-border bg-muted/20">
            <ScrollArea className="h-full">
              {isLoading && <div className="p-4 text-sm text-muted-foreground">Loading...</div>}
              {!isLoading && versions.length === 0 && (
                <div className="p-6 text-sm text-muted-foreground text-center">No previous versions yet.</div>
              )}
              {versions.map(v => (
                <button
                  key={v.id}
                  onClick={() => setSelectedId(v.id)}
                  className={`w-full text-left px-4 py-3 border-b border-border hover:bg-accent/40 transition-colors ${selected?.id === v.id ? 'bg-accent' : ''}`}
                >
                  <div className="text-sm font-medium">v{v.version_number} · {v.title || 'Untitled'}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {formatDistanceToNow(new Date(v.created_at), { addSuffix: true })}
                  </div>
                  {v.editor && (
                    <div className="text-[11px] text-muted-foreground mt-0.5">by {v.editor.full_name || v.editor.email}</div>
                  )}
                </button>
              ))}
            </ScrollArea>
          </div>
          <div className="flex-1 flex flex-col bg-background overflow-hidden">
            {selected ? (
              <>
                <div className="flex items-center justify-between px-6 py-3 border-b border-border">
                  <div>
                    <div className="text-sm font-semibold">{selected.title || 'Untitled'}</div>
                    <div className="text-xs text-muted-foreground">
                      Saved on {format(new Date(selected.created_at), 'PPp')}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => restoreVersion.mutate(selected, { onSuccess: onClose })}
                    disabled={restoreVersion.isPending}
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1" />
                    {restoreVersion.isPending ? 'Restoring...' : 'Restore this version'}
                  </Button>
                </div>
                <ScrollArea className="flex-1">
                  <div className="prose prose-sm max-w-none px-6 py-4 dark:prose-invert" dangerouslySetInnerHTML={{ __html: selected.content || '<p class="text-muted-foreground">(empty)</p>' }} />
                </ScrollArea>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
                Select a version to preview
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default VersionHistoryDialog;
