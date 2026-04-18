import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import MainLayout from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useNotes, Note, NotesScope } from '@/hooks/useNotes';
import { useNotesFolders, NotesFolder } from '@/hooks/useNotesFolders';
import NotesFolderTree from '@/components/notes/NotesFolderTree';
import NotesList from '@/components/notes/NotesList';
import NoteEditor from '@/components/notes/NoteEditor';
import ShareDialog from '@/components/notes/ShareNoteDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Search, FileText, NotebookPen } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const SCOPE_LABEL: Record<NotesScope, string> = {
  all: 'All Notes',
  mine: 'My Notes',
  shared_with_me: 'Shared with Me',
  shared_by_me: 'Shared by Me',
};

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

  // Realtime: invalidate notes list when any note changes for this user's tenant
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
    // Only pass a real UUID folder_id; system folders ('unfiled', 'favorites', null) -> null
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
  // Note: full edit-permission detection should call note_access_level RPC; for owner/admin this works,
  // and shared-edit users will be allowed by RLS at save time.

  if (!user) return <Navigate to="/auth" replace />;

  return (
    <MainLayout>
      <div className="flex h-[calc(100vh-4rem)] -m-4 lg:-m-6">
        {/* Folder sidebar */}
        <aside className="w-60 border-r border-border bg-muted/20 flex flex-col">
          <div className="p-4 border-b border-border">
            <h1 className="text-lg font-bold flex items-center gap-2">
              <NotebookPen className="h-5 w-5 text-primary" />
              Notes
            </h1>
          </div>
          <div className="flex-1 overflow-auto p-2">
            <NotesFolderTree
              selectedFolderId={selectedFolder}
              onSelectFolder={setSelectedFolder}
              onShareFolder={(f: NotesFolder) => setShareTarget({ type: 'folder', id: f.id, name: f.folder_name })}
            />
          </div>
        </aside>

        {/* Notes list panel */}
        <div className="w-80 border-r border-border flex flex-col bg-background">
          <div className="p-3 border-b border-border space-y-3">
            <Tabs value={scope} onValueChange={(v) => navigate(`/notes/${v}`)}>
              <TabsList className="grid grid-cols-3 h-8">
                <TabsTrigger value="mine" className="text-xs">Mine</TabsTrigger>
                <TabsTrigger value="shared_with_me" className="text-xs">Shared</TabsTrigger>
                <TabsTrigger value="shared_by_me" className="text-xs">By Me</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="h-8 pl-8 text-sm"
              />
            </div>
            <Button size="sm" className="w-full h-8" onClick={handleCreate} disabled={createNote.isPending}>
              <Plus className="h-3.5 w-3.5 mr-1" /> New note
            </Button>
          </div>
          <div className="flex-1 overflow-auto">
            {isLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground">Loading notes...</div>
            ) : (
              <NotesList notes={sortedNotes} selectedId={selectedNote?.id ?? null} onSelect={setSelectedNote} />
            )}
          </div>
          <div className="p-2 border-t border-border text-[11px] text-muted-foreground text-center">
            {SCOPE_LABEL[scope]} · {sortedNotes.length}
          </div>
        </div>

        {/* Editor */}
        <div className="flex-1 overflow-hidden">
          {selectedNote ? (
            <NoteEditor
              key={selectedNote.id}
              note={selectedNote}
              canEdit={canEditSelected}
              onClose={() => setSelectedNote(null)}
              onShare={() => setShareTarget({ type: 'note', id: selectedNote.id, name: selectedNote.title })}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8">
              <FileText className="h-16 w-16 opacity-20 mb-4" />
              <h2 className="text-lg font-medium text-foreground">Select a note</h2>
              <p className="text-sm">Pick a note from the list, or create a new one.</p>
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
