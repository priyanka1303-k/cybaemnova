import { Note, useNotes } from '@/hooks/useNotes';
import { cn } from '@/lib/utils';
import { Pin, Star, Users, GripVertical } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';

interface Props {
  notes: Note[];
  selectedId: string | null;
  onSelect: (note: Note) => void;
  reorderable?: boolean;
}

const stripHtml = (html: string) => html.replace(/<[^>]+>/g, '').trim();

const SortableRow = ({ note, isSelected, onSelect, draggable }: { note: Note; isSelected: boolean; onSelect: (n: Note) => void; draggable: boolean }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: note.id, disabled: !draggable });
  const preview = stripHtml(note.content || '').slice(0, 120);
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div ref={setNodeRef} style={style} className="relative group">
      {draggable && (
        <button
          {...attributes}
          {...listeners}
          className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 p-1 opacity-0 group-hover:opacity-60 hover:opacity-100 cursor-grab active:cursor-grabbing"
          aria-label="Drag to reorder"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      )}
      <button
        onClick={() => onSelect(note)}
        className={cn(
          'w-full text-left px-3 py-2.5 rounded-lg transition-all duration-150 border border-transparent',
          isSelected ? 'bg-primary/5 border-primary/30 shadow-sm' : 'hover:bg-muted/50 hover:border-border/60',
          draggable && 'pl-5',
        )}
      >
        <div className="flex items-start justify-between gap-2 mb-1">
          <h4 className={cn('font-medium text-sm truncate flex-1 leading-snug', isSelected ? 'text-primary' : 'text-foreground')}>
            {note.title || 'Untitled'}
          </h4>
          <div className="flex items-center gap-1 shrink-0 mt-0.5">
            {note.is_pinned && <Pin className="h-3 w-3 fill-primary text-primary" />}
            {note.is_favorite && <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />}
            {note.is_shared && <Users className="h-3 w-3 text-muted-foreground" />}
          </div>
        </div>
        {preview && <p className="text-xs text-muted-foreground line-clamp-2 mb-1.5 leading-relaxed">{preview}</p>}
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{formatDistanceToNow(new Date(note.updated_at), { addSuffix: true })}</span>
          {note.tags?.length > 0 && (
            <div className="flex items-center gap-1 truncate ml-2">
              {note.tags.slice(0, 2).map(t => (
                <span key={t} className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-medium">{t}</span>
              ))}
            </div>
          )}
        </div>
      </button>
    </div>
  );
};

const NotesList = ({ notes, selectedId, onSelect, reorderable = false }: Props) => {
  const qc = useQueryClient();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const [items, setItems] = useState(notes);

  useEffect(() => { setItems(notes); }, [notes]);

  const handleDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex(n => n.id === active.id);
    const newIndex = items.findIndex(n => n.id === over.id);
    const reordered = arrayMove(items, oldIndex, newIndex);
    setItems(reordered);
    // Persist new positions
    const updates = reordered.map((n, i) => ({ id: n.id, position: i }));
    await Promise.all(
      updates.map(u => (supabase as any).from('notes').update({ position: u.position }).eq('id', u.id))
    );
    qc.invalidateQueries({ queryKey: ['notes'] });
  };

  return (
    <div className="p-2 space-y-1">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map(n => n.id)} strategy={verticalListSortingStrategy}>
          {items.map(note => (
            <SortableRow
              key={note.id}
              note={note}
              isSelected={selectedId === note.id}
              onSelect={onSelect}
              draggable={reorderable}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  );
};

export default NotesList;
