import { useEffect, useState } from 'react';
import { Note, useNotes } from '@/hooks/useNotes';
import { useNotesFolders } from '@/hooks/useNotesFolders';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import RichTextEditor from './RichTextEditor';
import { Pin, Star, Share2, Trash2, X, Save, Tag } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Props {
  note: Note;
  canEdit: boolean;
  onClose: () => void;
  onShare: () => void;
}

const NoteEditor = ({ note, canEdit, onClose, onShare }: Props) => {
  const { user } = useAuth();
  const { folders } = useNotesFolders();
  const { updateNote, deleteNote } = useNotes();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content || '');
  const [folderId, setFolderId] = useState<string>(note.folder_id || 'unfiled');
  const [tags, setTags] = useState<string[]>(note.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setTitle(note.title);
    setContent(note.content || '');
    setFolderId(note.folder_id || 'unfiled');
    setTags(note.tags || []);
    setDirty(false);
  }, [note.id]);

  useEffect(() => {
    if (note.title !== title || (note.content || '') !== content || (note.folder_id || 'unfiled') !== folderId || JSON.stringify(note.tags || []) !== JSON.stringify(tags)) {
      setDirty(true);
    }
  }, [title, content, folderId, tags, note]);

  const handleSave = () => {
    updateNote.mutate({
      id: note.id,
      patch: {
        title: title.trim() || 'Untitled note',
        content,
        folder_id: folderId === 'unfiled' ? null : folderId,
        tags,
      },
    }, { onSuccess: () => setDirty(false) });
  };

  const togglePin = () => updateNote.mutate({ id: note.id, patch: { is_pinned: !note.is_pinned } });
  const toggleFav = () => updateNote.mutate({ id: note.id, patch: { is_favorite: !note.is_favorite } });

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput('');
  };

  const isOwner = note.created_by === user?.id;

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="flex items-center gap-2 p-3 border-b border-border">
        <Input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Note title"
          disabled={!canEdit}
          className="text-lg font-semibold border-0 shadow-none focus-visible:ring-0 px-2"
        />
        <div className="flex items-center gap-1 shrink-0">
          {canEdit && dirty && (
            <Button size="sm" onClick={handleSave} disabled={updateNote.isPending}>
              <Save className="h-3.5 w-3.5 mr-1" />
              {updateNote.isPending ? 'Saving...' : 'Save'}
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={togglePin} disabled={!canEdit} title="Pin">
            <Pin className={note.is_pinned ? 'h-4 w-4 fill-primary text-primary' : 'h-4 w-4'} />
          </Button>
          <Button variant="ghost" size="icon" onClick={toggleFav} disabled={!canEdit} title="Favorite">
            <Star className={note.is_favorite ? 'h-4 w-4 fill-yellow-500 text-yellow-500' : 'h-4 w-4'} />
          </Button>
          {isOwner && (
            <Button variant="ghost" size="icon" onClick={onShare} title="Share">
              <Share2 className="h-4 w-4" />
            </Button>
          )}
          {isOwner && (
            <Button variant="ghost" size="icon" onClick={() => { if (confirm('Delete this note?')) { deleteNote.mutate(note.id); onClose(); } }} title="Delete">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-border bg-muted/20 text-xs text-muted-foreground">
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
          {note.last_edited_at ? `Edited ${formatDistanceToNow(new Date(note.last_edited_at), { addSuffix: true })}` : `Created ${formatDistanceToNow(new Date(note.created_at), { addSuffix: true })}`}
        </span>
      </div>

      <div className="flex-1 overflow-auto">
        <RichTextEditor value={content} onChange={setContent} editable={canEdit} minHeight="100%" />
      </div>
    </div>
  );
};

export default NoteEditor;
