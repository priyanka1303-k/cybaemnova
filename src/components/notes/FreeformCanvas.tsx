import { useRef, useState, useCallback, useEffect } from 'react';
import { NoteBlock, useNoteBlocks } from '@/hooks/useNoteBlocks';
import { Button } from '@/components/ui/button';
import { Plus, Type, StickyNote, Image as ImageIcon, Trash2, GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  noteId: string;
  canEdit: boolean;
}

const STICKY_COLORS = ['#FEF3C7', '#DBEAFE', '#DCFCE7', '#FCE7F3', '#EDE9FE'];
const SNAP = 8;
const snap = (n: number) => Math.round(n / SNAP) * SNAP;

const FreeformCanvas = ({ noteId, canEdit }: Props) => {
  const { blocks, createBlock, updateBlock, deleteBlock } = useNoteBlocks(noteId);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const addBlock = (type: NoteBlock['block_type']) => {
    const maxZ = blocks.reduce((m, b) => Math.max(m, b.z_index), 0);
    const offset = blocks.length * 16;
    const defaults = {
      text: { width: 360, height: 160, content: { html: '<p>Type here…</p>' } },
      sticky: { width: 220, height: 200, content: { text: 'Idea' }, color: STICKY_COLORS[blocks.length % STICKY_COLORS.length] },
      image: { width: 280, height: 200, content: { url: '' } },
      embed: { width: 360, height: 220, content: { url: '' } },
    } as const;
    const d = defaults[type];
    createBlock.mutate({
      block_type: type,
      x: 80 + offset,
      y: 80 + offset,
      width: d.width,
      height: d.height,
      z_index: maxZ + 1,
      content: d.content,
      color: (d as any).color,
    });
  };

  const bringToFront = (b: NoteBlock) => {
    const maxZ = blocks.reduce((m, x) => Math.max(m, x.z_index), 0);
    if (b.z_index < maxZ) updateBlock.mutate({ id: b.id, patch: { z_index: maxZ + 1 } });
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[hsl(var(--muted))]/20">
      {/* Toolbar */}
      {canEdit && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-background border border-border rounded-full shadow-lg px-2 py-1.5">
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 rounded-full" onClick={() => addBlock('text')}>
            <Type className="h-3.5 w-3.5" /> Text
          </Button>
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 rounded-full" onClick={() => addBlock('sticky')}>
            <StickyNote className="h-3.5 w-3.5" /> Sticky
          </Button>
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 rounded-full" onClick={() => addBlock('image')}>
            <ImageIcon className="h-3.5 w-3.5" /> Image
          </Button>
        </div>
      )}

      {/* Canvas surface (dot grid) */}
      <div
        ref={canvasRef}
        className="absolute inset-0 overflow-auto"
        style={{
          backgroundImage: 'radial-gradient(circle, hsl(var(--border)) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
        onMouseDown={() => setActiveId(null)}
      >
        <div className="relative" style={{ width: 4000, height: 3000 }}>
          {blocks.map(block => (
            <CanvasBlock
              key={block.id}
              block={block}
              canEdit={canEdit}
              isActive={activeId === block.id}
              onActivate={() => { setActiveId(block.id); bringToFront(block); }}
              onUpdate={(patch) => updateBlock.mutate({ id: block.id, patch })}
              onDelete={() => deleteBlock.mutate(block.id)}
            />
          ))}

          {blocks.length === 0 && canEdit && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center pointer-events-auto">
                <div className="h-16 w-16 mx-auto rounded-2xl bg-background border border-border flex items-center justify-center mb-3 shadow-sm">
                  <Plus className="h-7 w-7 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">Empty canvas</p>
                <p className="text-xs text-muted-foreground mt-1">Drop text, sticky notes, and images anywhere.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface BlockProps {
  block: NoteBlock;
  canEdit: boolean;
  isActive: boolean;
  onActivate: () => void;
  onUpdate: (patch: Partial<NoteBlock>) => void;
  onDelete: () => void;
}

const CanvasBlock = ({ block, canEdit, isActive, onActivate, onUpdate, onDelete }: BlockProps) => {
  const [pos, setPos] = useState({ x: block.x, y: block.y, w: block.width, h: block.height });
  const dragRef = useRef<{ kind: 'move' | 'resize' | null; startX: number; startY: number; startPos: typeof pos } | null>(null);

  useEffect(() => { setPos({ x: block.x, y: block.y, w: block.width, h: block.height }); }, [block.x, block.y, block.width, block.height]);

  const startDrag = (e: React.MouseEvent, kind: 'move' | 'resize') => {
    if (!canEdit) return;
    e.stopPropagation();
    onActivate();
    dragRef.current = { kind, startX: e.clientX, startY: e.clientY, startPos: { ...pos } };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const onMove = useCallback((e: MouseEvent) => {
    const d = dragRef.current; if (!d) return;
    const dx = e.clientX - d.startX, dy = e.clientY - d.startY;
    if (d.kind === 'move') {
      setPos(p => ({ ...p, x: Math.max(0, d.startPos.x + dx), y: Math.max(0, d.startPos.y + dy) }));
    } else {
      setPos(p => ({ ...p, w: Math.max(120, d.startPos.w + dx), h: Math.max(80, d.startPos.h + dy) }));
    }
  }, []);

  const onUp = useCallback(() => {
    const d = dragRef.current; if (!d) return;
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
    setPos(p => {
      const snapped = { x: snap(p.x), y: snap(p.y), w: snap(p.w), h: snap(p.h) };
      onUpdate({ x: snapped.x, y: snapped.y, width: snapped.w, height: snapped.h });
      return snapped;
    });
    dragRef.current = null;
  }, [onMove, onUpdate]);

  const renderContent = () => {
    if (block.block_type === 'sticky') {
      return (
        <textarea
          defaultValue={block.content?.text || ''}
          disabled={!canEdit}
          onBlur={(e) => onUpdate({ content: { ...block.content, text: e.target.value } })}
          className="w-full h-full bg-transparent resize-none outline-none text-sm font-medium p-3 leading-relaxed"
        />
      );
    }
    if (block.block_type === 'image') {
      const url = block.content?.url;
      if (!url) {
        return (
          <div className="flex flex-col items-center justify-center h-full text-xs text-muted-foreground gap-2 p-3">
            <ImageIcon className="h-5 w-5" />
            <input
              placeholder="Paste image URL"
              defaultValue=""
              disabled={!canEdit}
              onBlur={(e) => e.target.value && onUpdate({ content: { url: e.target.value } })}
              className="w-full bg-background border border-border rounded px-2 py-1 text-xs"
            />
          </div>
        );
      }
      return <img src={url} alt="" className="w-full h-full object-cover" />;
    }
    // text
    return (
      <textarea
        defaultValue={block.content?.text || block.content?.html?.replace(/<[^>]+>/g, '') || ''}
        disabled={!canEdit}
        onBlur={(e) => onUpdate({ content: { text: e.target.value } })}
        className="w-full h-full bg-transparent resize-none outline-none text-sm p-3 leading-relaxed"
        placeholder="Type something…"
      />
    );
  };

  return (
    <div
      className={cn(
        'absolute group rounded-lg border shadow-sm overflow-hidden transition-shadow',
        isActive ? 'ring-2 ring-primary shadow-lg border-primary/40' : 'border-border hover:shadow-md',
      )}
      style={{
        left: pos.x,
        top: pos.y,
        width: pos.w,
        height: pos.h,
        zIndex: block.z_index,
        background: block.color || 'hsl(var(--card))',
      }}
      onMouseDown={(e) => { e.stopPropagation(); onActivate(); }}
    >
      {/* Drag handle */}
      <div
        onMouseDown={(e) => startDrag(e, 'move')}
        className={cn(
          'h-5 flex items-center justify-between px-2 cursor-grab active:cursor-grabbing',
          'bg-black/5 dark:bg-white/5',
          isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 transition-opacity',
        )}
      >
        <GripVertical className="h-3 w-3 text-muted-foreground" />
        {canEdit && (
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="absolute inset-0 top-5">{renderContent()}</div>

      {/* Resize handle */}
      {canEdit && (
        <div
          onMouseDown={(e) => startDrag(e, 'resize')}
          className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize opacity-0 group-hover:opacity-100"
          style={{ background: 'linear-gradient(135deg, transparent 50%, hsl(var(--muted-foreground)) 50%)' }}
        />
      )}
    </div>
  );
};

export default FreeformCanvas;
