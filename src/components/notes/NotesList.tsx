import { Note } from '@/hooks/useNotes';
import { cn } from '@/lib/utils';
import { Pin, Star, Users } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Props {
  notes: Note[];
  selectedId: string | null;
  onSelect: (note: Note) => void;
}

const stripHtml = (html: string) => html.replace(/<[^>]+>/g, '').trim();

const NotesList = ({ notes, selectedId, onSelect }: Props) => {
  return (
    <div className="p-2 space-y-1">
      {notes.map(note => {
        const preview = stripHtml(note.content || '').slice(0, 120);
        const isSelected = selectedId === note.id;
        return (
          <button
            key={note.id}
            onClick={() => onSelect(note)}
            className={cn(
              'group w-full text-left px-3 py-2.5 rounded-lg transition-all duration-150',
              'border border-transparent',
              isSelected
                ? 'bg-primary/5 border-primary/30 shadow-sm'
                : 'hover:bg-muted/50 hover:border-border/60'
            )}
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <h4 className={cn(
                'font-medium text-sm truncate flex-1 leading-snug',
                isSelected ? 'text-primary' : 'text-foreground'
              )}>
                {note.title || 'Untitled'}
              </h4>
              <div className="flex items-center gap-1 shrink-0 mt-0.5">
                {note.is_pinned && <Pin className="h-3 w-3 fill-primary text-primary" />}
                {note.is_favorite && <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />}
                {note.is_shared && <Users className="h-3 w-3 text-muted-foreground" />}
              </div>
            </div>
            {preview && (
              <p className="text-xs text-muted-foreground line-clamp-2 mb-1.5 leading-relaxed">
                {preview}
              </p>
            )}
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{formatDistanceToNow(new Date(note.updated_at), { addSuffix: true })}</span>
              {note.tags?.length > 0 && (
                <div className="flex items-center gap-1 truncate ml-2">
                  {note.tags.slice(0, 2).map(t => (
                    <span key={t} className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-medium">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default NotesList;
