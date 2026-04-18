import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import MainLayout from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useNotes, Note, NotesScope } from '@/hooks/useNotes';
import { NotesFolder } from '@/hooks/useNotesFolders';
import NotesFolderTree from '@/components/notes/NotesFolderTree';
import NotesList from '@/components/notes/NotesList';
import NoteEditor from '@/components/notes/NoteEditor';
import ShareDialog from '@/components/notes/ShareNoteDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, FileText, NotebookPen, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

const SCOPE_LABEL: Record<NotesScope, string> = {
  all: 'All Notes',
  mine: 'My Notes',
  shared_with_me: 'Shared with Me',
  shared_by_me: 'Shared by Me',
};

const TABS: { value: NotesScope; label: string }[] = [
  { value: 'mine', label: 'Mine' },
  { value: 'shared_with_me', label: 'Shared' },
  { value: 'shared_by_me', label: 'By Me' },
];

const NotesPage = () => {
  const { tab } = useParams<{ tab?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();

  const validTabs: NotesScope[] = ['mine', 'shared_with_me', 'shared_by_me'];
  const scope: NotesScope = (validTabs.includes((tab as any))) ? (tab as NotesScope) : 'mine';

  const [selectedFolder, setSelectedFolder] = useState<string | null | 'unfiled' | 'favorites'>(null);
  const [search, setSearch] = useState('');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [shareTarget, setShareTarget] = useState<{ type: 'note' | 'folder'; id: string; name: string } | null>(null);

  // Realtime sync
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel('notes-list-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notes' }, () => {
        qc.invalidateQueries({ queryKey: ['notes'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, qc]);

  const folderFilter =
    selectedFolder === 'unfiled' ? null
    : selectedFolder === 'favorites' ? undefined
    : (selectedFolder as string | undefined);

  const { notes, isLoading, createNote } = useNotes({
    scope,
    folderId: selectedFolder === null || selectedFolder === 'favorites' ? undefined : folderFilter,
    search,
  });

  const sortedNotes = useMemo(() => {
    let list = [...notes];
    if (selectedFolder === 'favorites') list = list.filter(n => n.is_favorite);
    return list.sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  }, [notes, selectedFolder]);

  const handleCreate = () => {
    const isRealFolderId =
      typeof selectedFolder === 'string' &&
      selectedFolder !== 'unfiled' &&
      selectedFolder !== 'favorites';
    createNote.mutate(
      { title: 'Untitled note', content: '', folder_id: isRealFolderId ? (selectedFolder as string) : null },
      { onSuccess: (n) => setSelectedNote(n) },
    );
  };

  const canEditSelected = selectedNote ? selectedNote.created_by === user?.id : false;

  if (!user) return <Navigate to="/auth" replace />;

  const folderTitle =
    selectedFolder === null ? 'All Notes' :
    selectedFolder === 'favorites' ? 'Favorites' :
    selectedFolder === 'unfiled' ? 'Unfiled' :
    'Folder';

  return (
    <MainLayout>
      <div className="flex h-[calc(100vh-4rem)] -m-4 lg:-m-6 bg-[hsl(var(--muted))]/30">
        {/* LEFT: Folder sidebar */}
        <aside className="w-64 border-r border-border bg-background/60 backdrop-blur-sm flex flex-col">
          <div className="px-4 pt-5 pb-3 border-b border-border/60">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-sm">
                <NotebookPen className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-sm font-semibold leading-tight">Notes</h1>
                <p className="text-[11px] text-muted-foreground leading-tight">Workspace</p>
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-2 py-3">
            <NotesFolderTree
              selectedFolderId={selectedFolder}
              onSelectFolder={setSelectedFolder}
              onShareFolder={(f: NotesFolder) => setShareTarget({ type: 'folder', id: f.id, name: f.folder_name })}
            />
          </div>
        </aside>

        {/* MIDDLE: Notes list */}
        <div className="w-[340px] border-r border-border flex flex-col bg-background">
          <div className="px-4 pt-4 pb-3 border-b border-border/60 space-y-3 sticky top-0 bg-background z-10">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="text-base font-semibold truncate">{folderTitle}</h2>
                <p className="text-[11px] text-muted-foreground">
                  {sortedNotes.length} {sortedNotes.length === 1 ? 'note' : 'notes'}
                </p>
              </div>
              <Button
                size="sm"
                className="h-8 px-3 gap-1.5 shadow-sm"
                onClick={handleCreate}
                disabled={createNote.isPending}
              >
                <Plus className="h-3.5 w-3.5" /> New
              </Button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="h-9 pl-8 text-sm bg-muted/40 border-transparent focus-visible:bg-background focus-visible:border-border"
              />
            </div>

            {/* Segmented tabs */}
            <div className="flex p-0.5 rounded-lg bg-muted/60 border border-border/40">
              {TABS.map(t => (
                <button
                  key={t.value}
                  onClick={() => navigate(`/notes/${t.value}`)}
                  className={cn(
                    'flex-1 text-xs font-medium py-1.5 rounded-md transition-all',
                    scope === t.value
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-3 space-y-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="rounded-lg p-3 space-y-2 animate-pulse">
                    <div className="h-3 bg-muted rounded w-3/4" />
                    <div className="h-2 bg-muted rounded w-full" />
                    <div className="h-2 bg-muted rounded w-1/3" />
                  </div>
                ))}
              </div>
            ) : sortedNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full px-6 text-center">
                <div className="h-14 w-14 rounded-2xl bg-muted/60 flex items-center justify-center mb-3">
                  <FileText className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">No notes yet</p>
                <p className="text-xs text-muted-foreground mt-1 mb-4">
                  Create your first note to get started.
                </p>
                <Button size="sm" onClick={handleCreate} disabled={createNote.isPending} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" /> New note
                </Button>
              </div>
            ) : (
              <NotesList notes={sortedNotes} selectedId={selectedNote?.id ?? null} onSelect={setSelectedNote} />
            )}
          </div>
        </div>

        {/* RIGHT: Editor */}
        <div className="flex-1 overflow-hidden bg-background">
          {selectedNote ? (
            <NoteEditor
              key={selectedNote.id}
              note={selectedNote}
              canEdit={canEditSelected}
              onClose={() => setSelectedNote(null)}
              onShare={() => setShareTarget({ type: 'note', id: selectedNote.id, name: selectedNote.title })}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full px-8 text-center">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
                <div className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 border border-primary/20 flex items-center justify-center">
                  <Sparkles className="h-9 w-9 text-primary" />
                </div>
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-1.5">Your ideas, organized</h2>
              <p className="text-sm text-muted-foreground max-w-sm mb-6">
                Pick a note from the list to start writing, or create a new one.
              </p>
              <Button onClick={handleCreate} disabled={createNote.isPending} className="gap-2 shadow-md">
                <Plus className="h-4 w-4" /> Create new note
              </Button>
            </div>
          )}
        </div>
      </div>

      <ShareDialog
        open={!!shareTarget}
        onClose={() => setShareTarget(null)}
        targetType={shareTarget?.type || 'note'}
        targetId={shareTarget?.id || null}
        targetName={shareTarget?.name}
      />
    </MainLayout>
  );
};

export default NotesPage;
