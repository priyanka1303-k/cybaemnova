import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor,
  useDraggable, useDroppable, useSensor, useSensors, closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext, useSortable, arrayMove, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';

import PageHeader from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { cn } from '@/lib/utils';
import {
  Type, Heading1, Image as ImageIcon, MousePointerClick, Minus, MoveVertical,
  Code2, GripVertical, Trash2, Bold, Italic, Underline as UnderlineIcon,
  AlignLeft, AlignCenter, AlignRight, Link as LinkIcon, Undo2, Redo2,
  Save, Send, Eye, ArrowLeft, Copy, Braces, History, AlertTriangle, CheckCircle2,
} from 'lucide-react';

import { MERGE_TAGS, applyMergeTags, defaultSampleData, unknownTags } from '@/lib/comms/mergeTags';
import { sanitizeEmailHtml, lintEmailHtml } from '@/lib/comms/sanitizeHtml';
import TestSendDialog from './dialogs/TestSendDialog';
import ScheduleSendDialog from './dialogs/ScheduleSendDialog';
import VersionHistoryDialog, { CampaignSnapshot } from './dialogs/VersionHistoryDialog';

/* ==================================================================
   Email Campaign Builder — drag & drop blocks + rich text + HTML
================================================================== */

type BlockType = 'heading' | 'text' | 'image' | 'button' | 'divider' | 'spacer' | 'html';

interface Block {
  id: string;
  type: BlockType;
  content: string;
  props: {
    align?: 'left' | 'center' | 'right';
    color?: string;
    bg?: string;
    fontSize?: number;
    height?: number;
    url?: string;
    alt?: string;
    href?: string;
    padding?: number;
  };
}

const PALETTE: { type: BlockType; label: string; icon: any; hint: string }[] = [
  { type: 'heading', label: 'Heading', icon: Heading1, hint: 'Section title' },
  { type: 'text', label: 'Rich Text', icon: Type, hint: 'Paragraph with formatting' },
  { type: 'image', label: 'Image', icon: ImageIcon, hint: 'Banner or inline image' },
  { type: 'button', label: 'Button', icon: MousePointerClick, hint: 'Call to action' },
  { type: 'divider', label: 'Divider', icon: Minus, hint: 'Horizontal line' },
  { type: 'spacer', label: 'Spacer', icon: MoveVertical, hint: 'Vertical spacing' },
  { type: 'html', label: 'Raw HTML', icon: Code2, hint: 'Custom HTML snippet' },
];

const uid = () => Math.random().toString(36).slice(2, 10);

const makeBlock = (type: BlockType): Block => {
  const base: Block = { id: uid(), type, content: '', props: {} };
  switch (type) {
    case 'heading':
      return { ...base, content: 'Your headline goes here', props: { align: 'left', fontSize: 28, color: '#111827' } };
    case 'text':
      return { ...base, content: '<p>Write your message here. Use the toolbar to format text, add links and lists.</p>', props: { align: 'left', color: '#374151', fontSize: 15 } };
    case 'image':
      return { ...base, content: '', props: { url: 'https://placehold.co/600x240/e5e7eb/6b7280?text=Your+Image', alt: 'Image', align: 'center' } };
    case 'button':
      return { ...base, content: 'Get started', props: { href: 'https://example.com', align: 'center', bg: '#2383E2', color: '#ffffff', padding: 12 } };
    case 'divider':
      return { ...base, content: '', props: { color: '#e5e7eb' } };
    case 'spacer':
      return { ...base, content: '', props: { height: 24 } };
    case 'html':
      return { ...base, content: '<!-- Paste your custom HTML here -->\n<div style="padding:16px;background:#f8fafc;border-radius:8px;">Custom HTML block</div>', props: {} };
  }
};

/* ------------------ Palette (draggable source) ------------------ */
function PaletteItem({ type, label, icon: Icon, hint }: { type: BlockType; label: string; icon: any; hint: string }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { source: 'palette', type },
  });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        'group flex items-start gap-2 p-2 rounded-md border border-border/60 bg-card cursor-grab active:cursor-grabbing hover:border-primary/50 hover:bg-primary/5 transition-colors',
        isDragging && 'opacity-40'
      )}
    >
      <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center text-foreground shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="text-[13px] font-medium leading-tight">{label}</div>
        <div className="text-[11px] text-muted-foreground truncate">{hint}</div>
      </div>
    </div>
  );
}

/* ------------------ Canvas drop zone ------------------ */
function CanvasDropZone({ empty }: { empty: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'canvas-empty' });
  if (!empty) return null;
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'h-64 rounded-lg border-2 border-dashed flex items-center justify-center text-sm text-muted-foreground transition-colors',
        isOver ? 'border-primary bg-primary/5 text-primary' : 'border-border'
      )}
    >
      Drag blocks here to start building your email
    </div>
  );
}

/* ------------------ Sortable block row ------------------ */
function SortableBlock({
  block, selected, onSelect, onDelete, onDuplicate,
}: {
  block: Block;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    data: { source: 'canvas' },
  });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };
  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={cn(
        'group relative rounded-md border transition-all',
        selected ? 'border-primary ring-2 ring-primary/20' : 'border-transparent hover:border-border'
      )}
    >
      <div className="absolute -left-8 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          {...attributes} {...listeners}
          className="h-6 w-6 rounded bg-card border border-border flex items-center justify-center cursor-grab active:cursor-grabbing"
          onClick={(e) => e.stopPropagation()}
          aria-label="Drag"
        >
          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>
      <div className="absolute -right-8 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          className="h-6 w-6 rounded bg-card border border-border flex items-center justify-center hover:bg-muted"
          onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
          aria-label="Duplicate"
        >
          <Copy className="h-3 w-3 text-muted-foreground" />
        </button>
        <button
          className="h-6 w-6 rounded bg-card border border-border flex items-center justify-center hover:bg-destructive/10 hover:text-destructive"
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          aria-label="Delete"
        >
          <Trash2 className="h-3 w-3 text-muted-foreground" />
        </button>
      </div>
      <BlockRenderer block={block} />
    </div>
  );
}

/* ------------------ Block visual renderers ------------------ */
function BlockRenderer({ block }: { block: Block }) {
  const p = block.props;
  switch (block.type) {
    case 'heading':
      return (
        <h2 style={{ textAlign: p.align, color: p.color, fontSize: p.fontSize, fontWeight: 700, margin: 0, padding: '12px 16px' }}>
          {block.content}
        </h2>
      );
    case 'text':
      return (
        <div
          style={{ textAlign: p.align, color: p.color, fontSize: p.fontSize, padding: '8px 16px', lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(block.content) }}
        />
      );
    case 'image':
      return (
        <div style={{ textAlign: p.align, padding: '8px 16px' }}>
          <img src={p.url} alt={p.alt || ''} style={{ maxWidth: '100%', display: 'inline-block', borderRadius: 4 }} />
        </div>
      );
    case 'button':
      return (
        <div style={{ textAlign: p.align, padding: '12px 16px' }}>
          <span
            style={{
              display: 'inline-block',
              background: p.bg,
              color: p.color,
              padding: `${p.padding}px ${(p.padding || 12) * 2}px`,
              borderRadius: 6,
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            {block.content}
          </span>
        </div>
      );
    case 'divider':
      return <div style={{ padding: '8px 16px' }}><hr style={{ border: 0, borderTop: `1px solid ${p.color}`, margin: 0 }} /></div>;
    case 'spacer':
      return <div style={{ height: p.height }} />;
    case 'html':
      return (
        <div className="px-4 py-2">
          <div dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(block.content) }} />
        </div>
      );
  }
}

/* ------------------ Rich Text (Tiptap) ------------------ */
function RichTextEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-primary underline' } }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
    ],
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: { class: 'prose prose-sm max-w-none min-h-[120px] focus:outline-none p-3' },
    },
  });

  if (!editor) return null;

  const btn = (active: boolean) =>
    cn('h-7 w-7 rounded flex items-center justify-center hover:bg-muted', active && 'bg-primary/10 text-primary');

  return (
    <div className="rounded-md border border-border overflow-hidden bg-background">
      <div className="flex items-center gap-0.5 p-1 border-b border-border bg-muted/30 flex-wrap">
        <button className={btn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="h-3.5 w-3.5" /></button>
        <button className={btn(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-3.5 w-3.5" /></button>
        <button className={btn(editor.isActive('underline'))} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="h-3.5 w-3.5" /></button>
        <Separator orientation="vertical" className="h-4 mx-1" />
        <button className={btn(editor.isActive({ textAlign: 'left' }))} onClick={() => editor.chain().focus().setTextAlign('left').run()}><AlignLeft className="h-3.5 w-3.5" /></button>
        <button className={btn(editor.isActive({ textAlign: 'center' }))} onClick={() => editor.chain().focus().setTextAlign('center').run()}><AlignCenter className="h-3.5 w-3.5" /></button>
        <button className={btn(editor.isActive({ textAlign: 'right' }))} onClick={() => editor.chain().focus().setTextAlign('right').run()}><AlignRight className="h-3.5 w-3.5" /></button>
        <Separator orientation="vertical" className="h-4 mx-1" />
        <button
          className={btn(editor.isActive('link'))}
          onClick={() => {
            const url = window.prompt('URL');
            if (url) editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
            else editor.chain().focus().unsetLink().run();
          }}
        >
          <LinkIcon className="h-3.5 w-3.5" />
        </button>
        <Popover>
          <PopoverTrigger asChild>
            <button className={btn(false)} title="Insert merge tag"><Braces className="h-3.5 w-3.5" /></button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-1" align="start">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 py-1">Merge tags</div>
            {MERGE_TAGS.map((t) => (
              <button
                key={t.key}
                className="w-full text-left px-2 py-1.5 rounded text-xs hover:bg-muted flex items-center justify-between"
                onClick={() => editor.chain().focus().insertContent(`{{${t.key}}}`).run()}
              >
                <span>{t.label}</span>
                <code className="text-[10px] text-muted-foreground">{`{{${t.key}}}`}</code>
              </button>
            ))}
          </PopoverContent>
        </Popover>
        <div className="ml-auto flex items-center gap-0.5">
          <button className={btn(false)} onClick={() => editor.chain().focus().undo().run()}><Undo2 className="h-3.5 w-3.5" /></button>
          <button className={btn(false)} onClick={() => editor.chain().focus().redo().run()}><Redo2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

/* ------------------ Properties panel ------------------ */
function PropertiesPanel({
  block, onChange,
}: {
  block: Block | null;
  onChange: (b: Block) => void;
}) {
  if (!block) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Select a block on the canvas to edit its properties.
      </div>
    );
  }
  const update = (patch: Partial<Block>) => onChange({ ...block, ...patch });
  const updateProps = (patch: Partial<Block['props']>) => onChange({ ...block, props: { ...block.props, ...patch } });

  return (
    <div className="p-4 space-y-4">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {block.type} block
      </div>

      {(block.type === 'heading') && (
        <>
          <Field label="Text">
            <Input value={block.content} onChange={(e) => update({ content: e.target.value })} />
          </Field>
          <AlignField value={block.props.align} onChange={(v) => updateProps({ align: v })} />
          <Field label="Font size (px)">
            <Input type="number" value={block.props.fontSize || 28} onChange={(e) => updateProps({ fontSize: +e.target.value })} />
          </Field>
          <ColorField label="Color" value={block.props.color || '#111827'} onChange={(v) => updateProps({ color: v })} />
        </>
      )}

      {block.type === 'text' && (
        <>
          <Field label="Content">
            <RichTextEditor value={block.content} onChange={(v) => update({ content: v })} />
          </Field>
          <AlignField value={block.props.align} onChange={(v) => updateProps({ align: v })} />
          <ColorField label="Color" value={block.props.color || '#374151'} onChange={(v) => updateProps({ color: v })} />
        </>
      )}

      {block.type === 'image' && (
        <>
          <Field label="Image URL">
            <Input value={block.props.url || ''} onChange={(e) => updateProps({ url: e.target.value })} />
          </Field>
          <Field label="Alt text">
            <Input value={block.props.alt || ''} onChange={(e) => updateProps({ alt: e.target.value })} />
          </Field>
          <AlignField value={block.props.align} onChange={(v) => updateProps({ align: v })} />
        </>
      )}

      {block.type === 'button' && (
        <>
          <Field label="Label">
            <Input value={block.content} onChange={(e) => update({ content: e.target.value })} />
          </Field>
          <Field label="Link URL">
            <Input value={block.props.href || ''} onChange={(e) => updateProps({ href: e.target.value })} />
          </Field>
          <AlignField value={block.props.align} onChange={(v) => updateProps({ align: v })} />
          <ColorField label="Background" value={block.props.bg || '#2383E2'} onChange={(v) => updateProps({ bg: v })} />
          <ColorField label="Text color" value={block.props.color || '#ffffff'} onChange={(v) => updateProps({ color: v })} />
        </>
      )}

      {block.type === 'divider' && (
        <ColorField label="Line color" value={block.props.color || '#e5e7eb'} onChange={(v) => updateProps({ color: v })} />
      )}

      {block.type === 'spacer' && (
        <Field label="Height (px)">
          <Input type="number" value={block.props.height || 24} onChange={(e) => updateProps({ height: +e.target.value })} />
        </Field>
      )}

      {block.type === 'html' && (
        <Field label="HTML source">
          <Textarea rows={10} className="font-mono text-xs" value={block.content} onChange={(e) => update({ content: e.target.value })} />
        </Field>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[11px] font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function AlignField({ value, onChange }: { value?: 'left' | 'center' | 'right'; onChange: (v: 'left' | 'center' | 'right') => void }) {
  return (
    <Field label="Alignment">
      <div className="flex gap-1">
        {(['left', 'center', 'right'] as const).map((a) => {
          const Icon = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight;
          return (
            <button
              key={a}
              onClick={() => onChange(a)}
              className={cn(
                'flex-1 h-8 rounded border flex items-center justify-center',
                value === a ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>
    </Field>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 rounded border border-border bg-transparent cursor-pointer" />
        <Input value={value} onChange={(e) => onChange(e.target.value)} className="flex-1 font-mono text-xs" />
      </div>
    </Field>
  );
}

/* ------------------ HTML export ------------------ */
function blockToHtml(b: Block): string {
  const p = b.props;
  switch (b.type) {
    case 'heading':
      return `<h2 style="text-align:${p.align};color:${p.color};font-size:${p.fontSize}px;font-weight:700;margin:0;padding:12px 16px;">${escapeHtml(b.content)}</h2>`;
    case 'text':
      return `<div style="text-align:${p.align};color:${p.color};font-size:${p.fontSize}px;padding:8px 16px;line-height:1.6;">${sanitizeEmailHtml(b.content)}</div>`;
    case 'image':
      return `<div style="text-align:${p.align};padding:8px 16px;"><img src="${p.url}" alt="${escapeHtml(p.alt || '')}" style="max-width:100%;display:inline-block;border-radius:4px;" /></div>`;
    case 'button':
      return `<div style="text-align:${p.align};padding:12px 16px;"><a href="${p.href}" style="display:inline-block;background:${p.bg};color:${p.color};padding:${p.padding}px ${(p.padding || 12) * 2}px;border-radius:6px;font-weight:600;font-size:14px;text-decoration:none;">${escapeHtml(b.content)}</a></div>`;
    case 'divider':
      return `<div style="padding:8px 16px;"><hr style="border:0;border-top:1px solid ${p.color};margin:0;" /></div>`;
    case 'spacer':
      return `<div style="height:${p.height}px;"></div>`;
    case 'html':
      return sanitizeEmailHtml(b.content);
  }
}
function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
function buildFullHtml(blocks: Block[], subject: string) {
  return `<!doctype html>
<html><head><meta charset="utf-8" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px;background:#f7f6f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;">
<tr><td>
${blocks.map(blockToHtml).join('\n')}
</td></tr>
</table>
</body></html>`;
}

/* ================================================================ */
export default function EmailCampaignBuilder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { tenant } = useTenant();

  const [name, setName] = useState('Untitled Campaign');
  const [subject, setSubject] = useState('Your subject line');
  const [preheader, setPreheader] = useState('');
  const [fromName, setFromName] = useState('');
  const [blocks, setBlocks] = useState<Block[]>([
    makeBlock('heading'),
    makeBlock('text'),
    makeBlock('button'),
  ]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [activePaletteType, setActivePaletteType] = useState<BlockType | null>(null);
  const [mode, setMode] = useState<'design' | 'html' | 'preview'>('design');
  const [htmlSource, setHtmlSource] = useState('');
  const [saving, setSaving] = useState(false);

  // New: campaign id (once saved), dialogs, merge-tag sample data, preview toggle
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [testOpen, setTestOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sampleData, setSampleData] = useState<Record<string, string>>(defaultSampleData());
  const [previewMerged, setPreviewMerged] = useState(true);

  const selected = useMemo(() => blocks.find((b) => b.id === selectedId) || null, [blocks, selectedId]);
  const fullHtml = useMemo(() => buildFullHtml(blocks, subject), [blocks, subject]);
  const activeHtml = mode === 'html' ? htmlSource : fullHtml;
  const mergedHtml = useMemo(() => applyMergeTags(sanitizeEmailHtml(activeHtml), sampleData), [activeHtml, sampleData]);
  const mergedSubject = useMemo(() => applyMergeTags(subject, sampleData), [subject, sampleData]);
  const htmlReport = useMemo(() => (mode === 'html' ? lintEmailHtml(htmlSource) : null), [mode, htmlSource]);
  const missingTags = useMemo(() => {
    const combined = [subject, preheader, fullHtml].join(' ');
    return unknownTags(combined);
  }, [subject, preheader, fullHtml]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const onDragStart = (e: DragStartEvent) => {
    const data = e.active.data.current as any;
    if (data?.source === 'palette') setActivePaletteType(data.type);
    else setActiveDragId(String(e.active.id));
  };

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    setActiveDragId(null);
    setActivePaletteType(null);
    if (!over) return;

    const data = active.data.current as any;

    // Palette → canvas
    if (data?.source === 'palette') {
      const newBlock = makeBlock(data.type as BlockType);
      if (over.id === 'canvas-empty') {
        setBlocks([newBlock]);
      } else {
        const overIndex = blocks.findIndex((b) => b.id === over.id);
        const insertAt = overIndex === -1 ? blocks.length : overIndex + 1;
        const next = [...blocks];
        next.splice(insertAt, 0, newBlock);
        setBlocks(next);
      }
      setSelectedId(newBlock.id);
      return;
    }

    // Canvas → canvas reorder
    if (active.id !== over.id) {
      const from = blocks.findIndex((b) => b.id === active.id);
      const to = blocks.findIndex((b) => b.id === over.id);
      if (from !== -1 && to !== -1) setBlocks(arrayMove(blocks, from, to));
    }
  };

  const updateBlock = (b: Block) => setBlocks((prev) => prev.map((x) => (x.id === b.id ? b : x)));
  const deleteBlock = (id: string) => {
    setBlocks((p) => p.filter((b) => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };
  const duplicateBlock = (id: string) => {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const copy = { ...blocks[idx], id: uid() };
    const next = [...blocks];
    next.splice(idx + 1, 0, copy);
    setBlocks(next);
  };

  const enterHtmlMode = () => {
    setHtmlSource(fullHtml);
    setMode('html');
  };
  const returnFromHtml = () => {
    // Store raw HTML as a single html block if user edited it
    setBlocks([{ id: uid(), type: 'html', content: htmlSource, props: {} }]);
    setMode('design');
  };

  const save = async (opts?: { stayOnPage?: boolean }) => {
    if (!tenant?.id) return toast.error('No active tenant');
    // Lint HTML before writing to DB
    const html = mode === 'html' ? htmlSource : fullHtml;
    const report = lintEmailHtml(html);
    if (!report.ok) {
      toast.error(report.errors.join(' '));
      return null;
    }
    setSaving(true);
    try {
      const payload: any = {
        tenant_id: tenant.id,
        campaign_name: name,
        channel: 'email',
        status: 'draft',
        config: { subject, preheader, from_name: fromName, blocks, html: report.sanitized },
      };
      let id = campaignId;
      if (id) {
        const { error } = await supabase.from('marketing_campaigns').update(payload).eq('id', id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('marketing_campaigns').insert(payload).select('id').single();
        if (error) throw error;
        id = (data as any).id;
        setCampaignId(id);
      }
      toast.success('Campaign saved as draft');
      if (!opts?.stayOnPage) navigate('/comms/email-marketing');
      return id;
    } catch (e: any) {
      toast.error(e.message || 'Failed to save campaign');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const restoreSnapshot = (snap: CampaignSnapshot) => {
    setName(snap.name);
    setSubject(snap.subject);
    setPreheader(snap.preheader);
    setFromName(snap.from_name);
    setBlocks(Array.isArray(snap.blocks) && snap.blocks.length > 0 ? snap.blocks : [makeBlock('text')]);
    if (snap.html) setHtmlSource(snap.html);
    setMode('design');
  };

  const currentSnapshot: CampaignSnapshot = {
    name, subject, preheader, from_name: fromName, blocks, html: activeHtml,
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Email Campaign Builder"
        subtitle="Drag blocks, edit rich text, or switch to raw HTML"
        actions={
          <>
            <Button size="sm" variant="ghost" onClick={() => navigate('/comms/email-marketing')}>
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />Back
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setHistoryOpen(true)}>
              <History className="h-3.5 w-3.5 mr-1.5" />History
            </Button>
            <Button size="sm" variant="outline" onClick={() => save()} disabled={saving}>
              <Save className="h-3.5 w-3.5 mr-1.5" />{saving ? 'Saving…' : 'Save draft'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setTestOpen(true)}>
              <Send className="h-3.5 w-3.5 mr-1.5" />Send test
            </Button>
            <Button size="sm" onClick={() => setScheduleOpen(true)}>
              <Send className="h-3.5 w-3.5 mr-1.5" />Send / Schedule
            </Button>
          </>
        }
      />

      {/* Meta */}
      <Card className="rounded-lg">
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <Label className="text-[11px] text-muted-foreground">Campaign name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label className="text-[11px] text-muted-foreground">Subject</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div>
            <Label className="text-[11px] text-muted-foreground">Preheader</Label>
            <Input value={preheader} onChange={(e) => setPreheader(e.target.value)} placeholder="Preview text shown next to subject" />
          </div>
          <div>
            <Label className="text-[11px] text-muted-foreground">From name</Label>
            <Input value={fromName} onChange={(e) => setFromName(e.target.value)} placeholder="Nova at Futura-IT" />
          </div>
        </CardContent>
      </Card>

      {/* Mode tabs */}
      <Tabs value={mode} onValueChange={(v) => {
        if (v === 'html' && mode !== 'html') return enterHtmlMode();
        if (v !== 'html' && mode === 'html') returnFromHtml();
        setMode(v as any);
      }}>
        <TabsList>
          <TabsTrigger value="design"><Type className="h-3.5 w-3.5 mr-1.5" />Design</TabsTrigger>
          <TabsTrigger value="html"><Code2 className="h-3.5 w-3.5 mr-1.5" />HTML</TabsTrigger>
          <TabsTrigger value="preview"><Eye className="h-3.5 w-3.5 mr-1.5" />Preview</TabsTrigger>
        </TabsList>

        {/* Design (drag & drop) */}
        <TabsContent value="design" className="mt-4">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd}>
            <div className="grid grid-cols-12 gap-4">
              {/* Palette */}
              <div className="col-span-12 md:col-span-2">
                <Card className="rounded-lg">
                  <CardHeader className="pb-2"><CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Blocks</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5 p-3">
                    {PALETTE.map((p) => <PaletteItem key={p.type} {...p} />)}
                  </CardContent>
                </Card>
              </div>

              {/* Canvas */}
              <div className="col-span-12 md:col-span-7">
                <div className="rounded-lg border border-border bg-[#f7f6f3] p-6 min-h-[600px]">
                  <div className="max-w-[600px] mx-auto bg-white rounded-lg shadow-sm overflow-hidden">
                    {blocks.length === 0 ? (
                      <div className="p-6"><CanvasDropZone empty /></div>
                    ) : (
                      <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                        <div className="py-2 px-8 space-y-1">
                          {blocks.map((b) => (
                            <SortableBlock
                              key={b.id}
                              block={b}
                              selected={selectedId === b.id}
                              onSelect={() => setSelectedId(b.id)}
                              onDelete={() => deleteBlock(b.id)}
                              onDuplicate={() => duplicateBlock(b.id)}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    )}
                  </div>
                </div>
              </div>

              {/* Properties */}
              <div className="col-span-12 md:col-span-3">
                <Card className="rounded-lg">
                  <CardHeader className="pb-2"><CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Properties</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    <PropertiesPanel block={selected} onChange={updateBlock} />
                  </CardContent>
                </Card>
              </div>
            </div>

            <DragOverlay>
              {activePaletteType && (
                <div className="px-3 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium shadow-lg">
                  + {PALETTE.find((p) => p.type === activePaletteType)?.label}
                </div>
              )}
              {activeDragId && (
                <div className="px-3 py-2 rounded-md bg-card border border-border text-xs shadow-lg">
                  Moving block…
                </div>
              )}
            </DragOverlay>
          </DndContext>
        </TabsContent>

        {/* HTML source */}
        <TabsContent value="html" className="mt-4">
          <Card className="rounded-lg">
            <CardContent className="p-3 space-y-2">
              {htmlReport && (
                <>
                  {htmlReport.errors.length > 0 && (
                    <Alert variant="destructive" className="py-2">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        {htmlReport.errors.join(' ')}
                      </AlertDescription>
                    </Alert>
                  )}
                  {htmlReport.errors.length === 0 && htmlReport.warnings.length > 0 && (
                    <Alert className="py-2">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        {htmlReport.warnings.join(' ')} Unsafe content will be stripped on save.
                      </AlertDescription>
                    </Alert>
                  )}
                  {htmlReport.ok && htmlReport.warnings.length === 0 && (
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" /> HTML is valid and sanitized.
                    </div>
                  )}
                </>
              )}
              <Textarea
                value={htmlSource}
                onChange={(e) => setHtmlSource(e.target.value)}
                rows={26}
                className="font-mono text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Switching back to Design will replace your blocks with the edited HTML as a single Raw HTML block. Scripts, iframes, and event handlers are stripped automatically.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preview */}
        <TabsContent value="preview" className="mt-4 space-y-3">
          <Card className="rounded-lg">
            <CardContent className="p-3 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <Switch checked={previewMerged} onCheckedChange={setPreviewMerged} id="merge-toggle" />
                <Label htmlFor="merge-toggle" className="text-xs">Substitute merge tags with sample audience data</Label>
              </div>
              {missingTags.length > 0 && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-600">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Unknown merge tags: {missingTags.map((t) => (
                    <code key={t} className="mx-0.5 px-1 rounded bg-amber-500/10">{`{{${t}}}`}</code>
                  ))}
                </div>
              )}
              <div className="text-[11px] text-muted-foreground truncate max-w-full">
                <span className="font-medium">Subject:</span> {previewMerged ? mergedSubject : subject}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-lg">
            <CardContent className="p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Sample audience data</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {MERGE_TAGS.slice(0, 8).map((t) => (
                  <div key={t.key}>
                    <Label className="text-[10px] text-muted-foreground">{t.label}</Label>
                    <Input
                      className="h-7 text-xs"
                      value={sampleData[t.key] ?? ''}
                      onChange={(e) => setSampleData((s) => ({ ...s, [t.key]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="rounded-lg border border-border bg-[#f7f6f3] p-6">
            <iframe
              title="Email preview"
              srcDoc={previewMerged ? mergedHtml : sanitizeEmailHtml(activeHtml)}
              sandbox=""
              className="w-full max-w-[640px] mx-auto block bg-white rounded-lg shadow-sm"
              style={{ height: 720, border: 0 }}
            />
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <TestSendDialog
        open={testOpen}
        onOpenChange={setTestOpen}
        subject={subject}
        fromName={fromName}
        html={activeHtml}
        sampleData={sampleData}
      />
      <ScheduleSendDialog
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        subject={subject}
        fromName={fromName}
        html={activeHtml}
        campaignId={campaignId}
      />
      <VersionHistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        campaignId={campaignId}
        current={currentSnapshot}
        onRestore={restoreSnapshot}
      />
    </div>
  );
}
