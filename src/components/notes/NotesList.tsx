import { Note } from '@/hooks/useNotes';
import { cn } from '@/lib/utils';
import { Pin, Star, Users, FileText } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Props {
  notes: Note[];
  selectedId: string | null;
  onSelect: (note: Note) => void;
}

const stripHtml = (html: string) => html.replace(/<[^>]+>/g, '').trim();

const NotesList = ({ notes, selectedId, onSelect }: Props) => {
  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <FileText className="h-10 w-10 mb-2 opacity-30" />
        <p className="text-sm">No notes here yet</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {notes.map(note => {
        const preview = stripHtml(note.content || '').slice(0, 100);
        return (
          <button
            key={note.id}
            onClick={() => onSelect(note)}
            className={cn(
              'w-full text-left px-4 py-3 hover:bg-muted/40 transition-colors',
              selectedId === note.id && 'bg-primary/5 border-l-2 border-l-primary',
            )}
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <h4 className="font-medium text-sm text-foreground truncate flex-1">{note.title}</h4>
              <div className="flex items-center gap-1 shrink-0 text-muted-foreground">
                {note.is_pinned && <Pin className="h-3 w-3 fill-primary text-primary" />}
                {note.is_favorite && <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />}
                {note.is_shared && <Users className="h-3 w-3" />}
              </div>
            </div>
            {preview && <p className="text-xs text-muted-foreground line-clamp-2 mb-1">{preview}</p>}
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{formatDistanceToNow(new Date(note.updated_at), { addSuffix: true })}</span>
              {note.tags?.length > 0 && (
                <span className="truncate ml-2">{note.tags.slice(0, 2).map(t => `#${t}`).join(' ')}</span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default NotesList;
