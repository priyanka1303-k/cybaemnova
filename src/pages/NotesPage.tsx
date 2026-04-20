import { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import MainLayout from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useNotes, Note, NotesScope } from '@/hooks/useNotes';
import { NotesFolder } from '@/hooks/useNotesFolders';
import NotesFolderTree from '@/components/notes/NotesFolderTree';
import NotesCollapsedRail from '@/components/notes/NotesCollapsedRail';
import NotesList from '@/components/notes/NotesList';
import NoteEditor from '@/components/notes/NoteEditor';
import ShareDialog from '@/components/notes/ShareNoteDialog';
import WorkspacesRail from '@/components/notes/WorkspacesRail';
import { useNoteWorkspaces } from '@/hooks/useNoteWorkspaces';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Plus, Search, FileText, NotebookPen, Sparkles, PanelLeftClose, PanelLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';

const SIDEBAR_STATE_KEY = 'notes:sidebar-collapsed';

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

  const { workspaces } = useNoteWorkspaces();
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string | null | 'unfiled' | 'favorites'>(null);
  const [search, setSearch] = useState('');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [shareTarget, setShareTarget] = useState<{ type: 'note' | 'folder'; id: string; name: string } | null>(null);

  // Default to first workspace once loaded
  useEffect(() => {
    if (!selectedWorkspaceId && workspaces.length > 0) setSelectedWorkspaceId(workspaces[0].id);
  }, [workspaces, selectedWorkspaceId]);

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(SIDEBAR_STATE_KEY) === '1';
  });
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [openCreateFolderSignal, setOpenCreateFolderSignal] = useState(0);
  const hoverTimer = useRef<number | null>(null);

  const toggleSidebar = () => {
    setCollapsed(prev => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_STATE_KEY, next ? '1' : '0');
      return next;
    });
  };

  const showExpandedSidebar = !collapsed || hoverExpanded;

  const handleHoverEnter = () => {
    if (!collapsed) return;
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setHoverExpanded(true), 120);
  };
  const handleHoverLeave = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    setHoverExpanded(false);
  };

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

  // Keyboard shortcuts: ESC closes overlay, Cmd/Ctrl+B toggles sidebar, Cmd/Ctrl+Shift+N creates note
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || (target as any)?.isContentEditable;
      const mod = e.metaKey || e.ctrlKey;

      if (e.key === 'Escape' && selectedNote) {
        setSelectedNote(null);
        return;
      }
      if (mod && e.key.toLowerCase() === 'b' && !typing) {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleCreate();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNote, collapsed]);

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

  // Resolve effective edit permission: owner OR shared with edit/full (note share or inherited folder share)
  const [selectedPerm, setSelectedPerm] = useState<'view' | 'edit' | 'full' | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!selectedNote || !user) { setSelectedPerm(null); return; }
    if (selectedNote.created_by === user.id) { setSelectedPerm('full'); return; }
    (async () => {
      const { data } = await (supabase as any).rpc('note_access_level', { _note_id: selectedNote.id, _user_id: user.id });
      if (!cancelled) setSelectedPerm((data as any) ?? 'view');
    })();
    return () => { cancelled = true; };
  }, [selectedNote?.id, user?.id]);

  const canEditSelected = selectedPerm === 'edit' || selectedPerm === 'full';

  if (!user) return <Navigate to="/auth" replace />;

  const folderTitle =
    selectedFolder === null ? 'All Notes' :
    selectedFolder === 'favorites' ? 'Favorites' :
    selectedFolder === 'unfiled' ? 'Unfiled' :
    'Folder';

  return (
    <TooltipProvider>
      <MainLayout>
        <div className="flex h-[calc(100vh-4rem)] -m-4 lg:-m-6 bg-[hsl(var(--muted))]/30">
          {/* Workspaces rail */}
          <WorkspacesRail selectedWorkspaceId={selectedWorkspaceId} onSelect={(id) => { setSelectedWorkspaceId(id); setSelectedFolder(null); }} />
          <aside
            onMouseEnter={handleHoverEnter}
            onMouseLeave={handleHoverLeave}
            className={cn(
              'relative border-r border-border bg-background/80 backdrop-blur-sm flex flex-col transition-[width] duration-200 ease-out',
              showExpandedSidebar ? 'w-60' : 'w-[60px]',
              hoverExpanded && collapsed && 'shadow-xl z-20'
            )}
          >
            {/* Header */}
            <div className={cn(
              'border-b border-border/60 flex items-center',
              showExpandedSidebar ? 'px-3 py-3 justify-between' : 'px-2 py-3 justify-center'
            )}>
              {showExpandedSidebar ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-sm shrink-0">
                      <NotebookPen className="h-4 w-4 text-primary-foreground" />
                    </div>
                    <div className="min-w-0">
                      <h1 className="text-sm font-semibold leading-tight truncate">Notes</h1>
                      <p className="text-[10px] text-muted-foreground leading-tight">Workspace</p>
                    </div>
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                        onClick={toggleSidebar}
                        aria-label="Collapse sidebar"
                      >
                        <PanelLeftClose className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right" className="text-xs">Collapse sidebar</TooltipContent>
                  </Tooltip>
                </>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={toggleSidebar}
                      aria-label="Expand sidebar"
                    >
                      <PanelLeft className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="text-xs">Expand sidebar</TooltipContent>
                </Tooltip>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden">
              {showExpandedSidebar ? (
                <div className="px-2 py-3">
                  <NotesFolderTree
                    workspaceId={selectedWorkspaceId}
                    selectedFolderId={selectedFolder}
                    onSelectFolder={setSelectedFolder}
                    onShareFolder={(f: NotesFolder) => setShareTarget({ type: 'folder', id: f.id, name: f.folder_name })}
                    openCreateSignal={openCreateFolderSignal}
                  />
                </div>
              ) : (
                <NotesCollapsedRail
                  selectedFolderId={selectedFolder}
                  onSelectFolder={setSelectedFolder}
                  onCreateFolder={() => {
                    // expand then trigger create
                    setCollapsed(false);
                    localStorage.setItem(SIDEBAR_STATE_KEY, '0');
                    setOpenCreateFolderSignal(s => s + 1);
                  }}
                />
              )}
            </div>
          </aside>

          {/* MIDDLE: Notes list */}
          <div className="w-[320px] border-r border-border flex flex-col bg-background shrink-0">
            <div className="px-3 pt-3 pb-2 border-b border-border/60 space-y-2.5 sticky top-0 bg-background z-10">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold truncate">{folderTitle}</h2>
                  <p className="text-[10px] text-muted-foreground">
                    {sortedNotes.length} {sortedNotes.length === 1 ? 'note' : 'notes'}
                  </p>
                </div>
                <Button
                  size="sm"
                  className="h-7 px-2.5 gap-1 shadow-sm text-xs"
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
                  className="h-8 pl-8 text-xs bg-muted/40 border-transparent focus-visible:bg-background focus-visible:border-border"
                />
              </div>

              {/* Segmented tabs */}
              <div className="flex p-0.5 rounded-md bg-muted/60 border border-border/40">
                {TABS.map(t => (
                  <button
                    key={t.value}
                    onClick={() => navigate(`/notes/${t.value}`)}
                    className={cn(
                      'flex-1 text-[11px] font-medium py-1 rounded transition-all',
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

          {/* RIGHT: Welcome / empty workspace (note opens in fullscreen overlay) */}
          <div className="flex-1 min-w-0 overflow-hidden bg-background">
            <div className="flex flex-col items-center justify-center h-full px-8 text-center">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
                <div className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 border border-primary/20 flex items-center justify-center">
                  <Sparkles className="h-9 w-9 text-primary" />
                </div>
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-1.5">Your ideas, organized</h2>
              <p className="text-sm text-muted-foreground max-w-sm mb-6">
                Pick a note from the list to open it in fullscreen, or create a new one.
              </p>
              <Button onClick={handleCreate} disabled={createNote.isPending} className="gap-2 shadow-md">
                <Plus className="h-4 w-4" /> Create new note
              </Button>
              <p className="text-[11px] text-muted-foreground mt-6">
                <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono">Esc</kbd> close ·
                <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono mx-1">⌘/Ctrl + B</kbd> toggle sidebar ·
                <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono">⌘/Ctrl + ⇧ + N</kbd> new
              </p>
            </div>
          </div>
        </div>

        {/* Fullscreen note overlay */}
        <Dialog open={!!selectedNote} onOpenChange={(o) => { if (!o) setSelectedNote(null); }}>
          <DialogContent
            className={cn(
              "p-0 gap-0 border-0 bg-transparent shadow-none",
              "sm:max-w-none sm:w-screen sm:h-screen sm:max-h-screen sm:rounded-none sm:inset-0 sm:translate-x-0 sm:translate-y-0 sm:left-0 sm:top-0",
              "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
            )}
          >
            <VisuallyHidden.Root>
              <DialogTitle>Note editor</DialogTitle>
              <DialogDescription>Edit your note in fullscreen mode</DialogDescription>
            </VisuallyHidden.Root>
            <div className="absolute inset-0 bg-background/60 backdrop-blur-md" aria-hidden />
            <div className="relative h-full w-full flex items-stretch justify-center p-0 sm:p-4 md:p-6 lg:p-8">
              <div className="w-full max-w-[1100px] h-full bg-background rounded-none sm:rounded-2xl shadow-2xl border border-border/50 overflow-hidden flex flex-col">
                {selectedNote && (
                  <NoteEditor
                    key={selectedNote.id}
                    note={selectedNote}
                    canEdit={canEditSelected}
                    onClose={() => setSelectedNote(null)}
                    onShare={() => setShareTarget({ type: 'note', id: selectedNote.id, name: selectedNote.title })}
                  />
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <ShareDialog
          open={!!shareTarget}
          onClose={() => setShareTarget(null)}
          targetType={shareTarget?.type || 'note'}
          targetId={shareTarget?.id || null}
          targetName={shareTarget?.name}
        />
      </MainLayout>
    </TooltipProvider>
  );
};

export default NotesPage;
