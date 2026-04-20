import { useEffect, useRef, useState } from 'react';
import { Note, useNotes } from '@/hooks/useNotes';
import { useNotesFolders } from '@/hooks/useNotesFolders';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import RichTextEditor from './RichTextEditor';
import CommentsPanel from './CommentsPanel';
import VersionHistoryDialog from './VersionHistoryDialog';
import FreeformCanvas from './FreeformCanvas';
import { Pin, Star, Share2, Trash2, X, Tag, MessageSquare, History, Check, Loader2, FileText, LayoutGrid } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

interface Props {
  note: Note;
  canEdit: boolean;
  onClose: () => void;
  onShare: () => void;
}

type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved';

const AUTO_SAVE_DELAY = 1500;

const NoteEditor = ({ note, canEdit, onClose, onShare }: Props) => {
  const { user } = useAuth();
  const { folders } = useNotesFolders();
  const { updateNote, deleteNote } = useNotes();
  const qc = useQueryClient();

  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content || '');
  const [folderId, setFolderId] = useState<string>(note.folder_id || 'unfiled');
  const [tags, setTags] = useState<string[]>(note.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [showComments, setShowComments] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'document' | 'canvas'>(((note as any).layout_mode as 'document' | 'canvas') || 'document');

  const lastSavedRef = useRef({ title: note.title, content: note.content || '', folderId: note.folder_id || 'unfiled', tags: note.tags || [] });
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const noteIdRef = useRef(note.id);

  // Reset state when switching notes
  useEffect(() => {
    setTitle(note.title);
    setContent(note.content || '');
    setFolderId(note.folder_id || 'unfiled');
    setTags(note.tags || []);
    setLayoutMode(((note as any).layout_mode as 'document' | 'canvas') || 'document');
    setSaveStatus('idle');
    lastSavedRef.current = { title: note.title, content: note.content || '', folderId: note.folder_id || 'unfiled', tags: note.tags || [] };
    noteIdRef.current = note.id;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
  }, [note.id]);

  // Auto-save (debounced)
  useEffect(() => {
    if (!canEdit) return;
    const last = lastSavedRef.current;
    const dirty =
      title !== last.title ||
      content !== last.content ||
      folderId !== last.folderId ||
      JSON.stringify(tags) !== JSON.stringify(last.tags);
    if (!dirty) return;

    setSaveStatus('dirty');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => doSave(), AUTO_SAVE_DELAY);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, folderId, tags, canEdit]);

  const doSave = () => {
    setSaveStatus('saving');
    updateNote.mutate(
      {
        id: noteIdRef.current,
        patch: {
          title: title.trim() || 'Untitled note',
          content,
          folder_id: folderId === 'unfiled' ? null : folderId,
          tags,
        },
      },
      {
        onSuccess: () => {
          lastSavedRef.current = { title, content, folderId, tags };
          setSaveStatus('saved');
          setTimeout(() => setSaveStatus(s => (s === 'saved' ? 'idle' : s)), 2000);
        },
        onError: () => setSaveStatus('dirty'),
      },
    );
  };

  // Realtime sync: when another user updates this note, refresh
  useEffect(() => {
    const ch = supabase
      .channel(`note:${note.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'notes', filter: `id=eq.${note.id}` }, (payload: any) => {
        const updated = payload.new;
        if (updated.last_edited_by && updated.last_edited_by !== user?.id) {
          // Apply remote changes if we don't have unsaved local changes
          if (saveStatus === 'idle' || saveStatus === 'saved') {
            setTitle(updated.title);
            setContent(updated.content || '');
            setTags(updated.tags || []);
            lastSavedRef.current = { title: updated.title, content: updated.content || '', folderId: updated.folder_id || 'unfiled', tags: updated.tags || [] };
          }
          qc.invalidateQueries({ queryKey: ['notes'] });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [note.id, user?.id, qc, saveStatus]);

  const togglePin = () => updateNote.mutate({ id: note.id, patch: { is_pinned: !note.is_pinned } });
  const toggleFav = () => updateNote.mutate({ id: note.id, patch: { is_favorite: !note.is_favorite } });

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput('');
  };

  const isOwner = note.created_by === user?.id;

  const SaveIndicator = () => {
    if (saveStatus === 'saving') return <span className="flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" />Saving…</span>;
    if (saveStatus === 'saved') return <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400"><Check className="h-3 w-3" />Saved</span>;
    if (saveStatus === 'dirty') return <span className="text-xs text-muted-foreground">Unsaved changes…</span>;
    return null;
  };

  return (
    <div className="flex h-full bg-background">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border">
          <Input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Untitled note"
            disabled={!canEdit}
            className="text-xl font-semibold border-0 shadow-none focus-visible:ring-0 px-0 h-9"
          />
          <SaveIndicator />
          {/* Layout toggle: document <-> canvas */}
          {canEdit && (
            <div className="hidden sm:flex items-center gap-0.5 mr-1 p-0.5 rounded-md bg-muted/60 border border-border/40">
              <button
                onClick={() => { setLayoutMode('document'); updateNote.mutate({ id: note.id, patch: { layout_mode: 'document' } as any }); }}
                className={`h-6 px-2 text-[11px] rounded font-medium flex items-center gap-1 transition-colors ${
                  layoutMode === 'document' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Document mode"
              >
                <FileText className="h-3 w-3" /> Doc
              </button>
              <button
                onClick={() => { setLayoutMode('canvas'); updateNote.mutate({ id: note.id, patch: { layout_mode: 'canvas' } as any }); }}
                className={`h-6 px-2 text-[11px] rounded font-medium flex items-center gap-1 transition-colors ${
                  layoutMode === 'canvas' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Freeform canvas"
              >
                <LayoutGrid className="h-3 w-3" /> Canvas
              </button>
            </div>
          )}
          <div className="flex items-center gap-0.5 shrink-0">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowComments(s => !s)} title="Comments">
              <MessageSquare className={showComments ? 'h-4 w-4 text-primary' : 'h-4 w-4'} />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowHistory(true)} title="Version history">
              <History className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={togglePin} disabled={!canEdit} title="Pin">
              <Pin className={note.is_pinned ? 'h-4 w-4 fill-primary text-primary' : 'h-4 w-4'} />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleFav} disabled={!canEdit} title="Favorite">
              <Star className={note.is_favorite ? 'h-4 w-4 fill-yellow-500 text-yellow-500' : 'h-4 w-4'} />
            </Button>
            {isOwner && (
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onShare} title="Share">
                <Share2 className="h-4 w-4" />
              </Button>
            )}
            {isOwner && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => { if (confirm('Delete this note?')) { deleteNote.mutate(note.id); onClose(); } }}
                title="Delete"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Meta bar */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-1.5 border-b border-border bg-muted/20 text-xs text-muted-foreground">
          <Select value={folderId} onValueChange={setFolderId} disabled={!canEdit}>
            <SelectTrigger className="h-7 w-44 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="unfiled">Unfiled</SelectItem>
              {folders.map(f => <SelectItem key={f.id} value={f.id}>{f.folder_name}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1 flex-wrap">
            <Tag className="h-3 w-3" />
            {tags.map(t => (
              <Badge key={t} variant="secondary" className="text-xs gap-1">
                {t}
                {canEdit && <button onClick={() => setTags(tags.filter(x => x !== t))}><X className="h-2.5 w-2.5" /></button>}
              </Badge>
            ))}
            {canEdit && (
              <Input
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                placeholder="Add tag"
                className="h-6 w-24 text-xs px-2"
              />
            )}
          </div>
          <span className="ml-auto">
            {note.last_edited_at
              ? `Edited ${formatDistanceToNow(new Date(note.last_edited_at), { addSuffix: true })}`
              : `Created ${formatDistanceToNow(new Date(note.created_at), { addSuffix: true })}`}
          </span>
        </div>

        {/* Editor surface — document or freeform canvas */}
        <div className="flex-1 overflow-hidden">
          {layoutMode === 'canvas' ? (
            <FreeformCanvas noteId={note.id} canEdit={canEdit} />
          ) : (
            <RichTextEditor
              value={content}
              onChange={(html) => setContent(html)}
              editable={canEdit}
              minHeight="100%"
            />
          )}
        </div>
      </div>

      {showComments && (
        <CommentsPanel noteId={note.id} onClose={() => setShowComments(false)} />
      )}

      <VersionHistoryDialog open={showHistory} onClose={() => setShowHistory(false)} noteId={note.id} />
    </div>
  );
};

export default NoteEditor;
