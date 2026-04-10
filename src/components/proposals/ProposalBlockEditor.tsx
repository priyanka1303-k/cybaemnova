import React, { useState, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  GripVertical, Trash2, Copy, Plus, Heading1, Heading2, Heading3,
  Type, List, Table as TableIcon, Image, Minus, Space, ChevronDown
} from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface ProposalBlock {
  id: string;
  type: 'heading' | 'text' | 'list' | 'table' | 'image' | 'divider' | 'spacer';
  content: any;
  order: number;
}

interface ProposalBlockEditorProps {
  blocks: ProposalBlock[];
  onChange: (blocks: ProposalBlock[]) => void;
  mergeFields?: Record<string, string>;
}

const createId = () => `blk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const BLOCK_TYPES = [
  { type: 'heading', label: 'Heading', icon: Heading1, defaultContent: { level: 1, text: '' } },
  { type: 'text', label: 'Paragraph', icon: Type, defaultContent: { text: '' } },
  { type: 'list', label: 'Bullet List', icon: List, defaultContent: { items: [''], ordered: false } },
  { type: 'table', label: 'Table', icon: TableIcon, defaultContent: { headers: ['Item', 'Qty', 'Rate', 'Total'], rows: [['', '1', '0', '0']] } },
  { type: 'image', label: 'Image', icon: Image, defaultContent: { url: '', alt: '', width: '100%' } },
  { type: 'divider', label: 'Divider', icon: Minus, defaultContent: {} },
  { type: 'spacer', label: 'Spacer', icon: Space, defaultContent: { height: 24 } },
] as const;

const ProposalBlockEditor: React.FC<ProposalBlockEditorProps> = ({ blocks, onChange }) => {
  const updateBlock = useCallback((id: string, content: any) => {
    onChange(blocks.map(b => b.id === id ? { ...b, content } : b));
  }, [blocks, onChange]);

  const addBlock = useCallback((type: string, afterId?: string) => {
    const def = BLOCK_TYPES.find(bt => bt.type === type);
    if (!def) return;
    const newBlock: ProposalBlock = {
      id: createId(),
      type: type as ProposalBlock['type'],
      content: JSON.parse(JSON.stringify(def.defaultContent)),
      order: 0,
    };
    const newBlocks = [...blocks];
    const idx = afterId ? newBlocks.findIndex(b => b.id === afterId) + 1 : newBlocks.length;
    newBlocks.splice(idx, 0, newBlock);
    onChange(newBlocks.map((b, i) => ({ ...b, order: i })));
  }, [blocks, onChange]);

  const deleteBlock = useCallback((id: string) => {
    onChange(blocks.filter(b => b.id !== id).map((b, i) => ({ ...b, order: i })));
  }, [blocks, onChange]);

  const duplicateBlock = useCallback((id: string) => {
    const src = blocks.find(b => b.id === id);
    if (!src) return;
    const dup: ProposalBlock = { ...src, id: createId(), content: JSON.parse(JSON.stringify(src.content)) };
    const newBlocks = [...blocks];
    const idx = newBlocks.findIndex(b => b.id === id) + 1;
    newBlocks.splice(idx, 0, dup);
    onChange(newBlocks.map((b, i) => ({ ...b, order: i })));
  }, [blocks, onChange]);

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(blocks);
    const [moved] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, moved);
    onChange(items.map((b, i) => ({ ...b, order: i })));
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-3 py-2 border-b bg-muted/30 shrink-0 flex-wrap">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mr-2">Add Block:</span>
        {BLOCK_TYPES.map(bt => (
          <Button
            key={bt.type}
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            onClick={() => addBlock(bt.type)}
          >
            <bt.icon className="h-3 w-3" />
            {bt.label}
          </Button>
        ))}
      </div>

      {/* Blocks */}
      <div className="flex-1 overflow-auto p-4">
        {blocks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Plus className="h-8 w-8 mb-3 opacity-30" />
            <p className="text-sm font-medium">No blocks yet</p>
            <p className="text-xs mt-1">Click "Add Block" above to start building your proposal</p>
          </div>
        )}
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="proposal-blocks">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2">
                {blocks.map((block, index) => (
                  <Draggable key={block.id} draggableId={block.id} index={index}>
                    {(prov, snap) => (
                      <div
                        ref={prov.innerRef}
                        {...prov.draggableProps}
                        className={cn(
                          'group relative border rounded-lg bg-background transition-shadow',
                          snap.isDragging && 'shadow-lg ring-2 ring-primary/20'
                        )}
                      >
                        {/* Block header */}
                        <div className="flex items-center gap-1.5 px-2 py-1.5 border-b bg-muted/20 rounded-t-lg">
                          <div {...prov.dragHandleProps} className="cursor-grab active:cursor-grabbing text-muted-foreground">
                            <GripVertical className="h-3.5 w-3.5" />
                          </div>
                          <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4 uppercase tracking-wider">
                            {block.type}
                          </Badge>
                          <div className="flex-1" />
                          <Button variant="ghost" size="sm" className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100" onClick={() => duplicateBlock(block.id)}>
                            <Copy className="h-3 w-3" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100 text-destructive" onClick={() => deleteBlock(block.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100">
                                <Plus className="h-3 w-3" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              {BLOCK_TYPES.map(bt => (
                                <DropdownMenuItem key={bt.type} onClick={() => addBlock(bt.type, block.id)}>
                                  <bt.icon className="h-3 w-3 mr-2" />
                                  <span className="text-xs">{bt.label}</span>
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        {/* Block content editor */}
                        <div className="p-3">
                          <BlockContentEditor block={block} onChange={(content) => updateBlock(block.id, content)} />
                        </div>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>
    </div>
  );
};

const BlockContentEditor: React.FC<{ block: ProposalBlock; onChange: (content: any) => void }> = ({ block, onChange }) => {
  switch (block.type) {
    case 'heading':
      return (
        <div className="space-y-2">
          <div className="flex gap-1">
            {[1, 2, 3].map(level => (
              <Button
                key={level}
                type="button"
                variant={block.content.level === level ? 'default' : 'outline'}
                size="sm"
                className="h-6 px-2 text-[10px]"
                onClick={() => onChange({ ...block.content, level })}
              >
                H{level}
              </Button>
            ))}
          </div>
          <Input
            value={block.content.text || ''}
            onChange={e => onChange({ ...block.content, text: e.target.value })}
            placeholder="Enter heading text..."
            className={cn(
              'border-0 border-b rounded-none px-0 focus-visible:ring-0',
              block.content.level === 1 && 'text-2xl font-extrabold',
              block.content.level === 2 && 'text-xl font-bold',
              block.content.level === 3 && 'text-lg font-semibold'
            )}
          />
        </div>
      );

    case 'text':
      return (
        <Textarea
          value={block.content.text || ''}
          onChange={e => onChange({ ...block.content, text: e.target.value })}
          placeholder="Enter paragraph text... (supports {{merge_fields}})"
          className="min-h-[80px] text-sm resize-y"
        />
      );

    case 'list':
      return (
        <div className="space-y-1.5">
          <div className="flex gap-1 mb-2">
            <Button
              type="button"
              variant={!block.content.ordered ? 'default' : 'outline'}
              size="sm"
              className="h-6 px-2 text-[10px]"
              onClick={() => onChange({ ...block.content, ordered: false })}
            >
              Bullets
            </Button>
            <Button
              type="button"
              variant={block.content.ordered ? 'default' : 'outline'}
              size="sm"
              className="h-6 px-2 text-[10px]"
              onClick={() => onChange({ ...block.content, ordered: true })}
            >
              Numbered
            </Button>
          </div>
          {(block.content.items || ['']).map((item: string, i: number) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-4 text-right">
                {block.content.ordered ? `${i + 1}.` : '•'}
              </span>
              <Input
                value={item}
                onChange={e => {
                  const items = [...(block.content.items || [''])];
                  items[i] = e.target.value;
                  onChange({ ...block.content, items });
                }}
                placeholder="List item..."
                className="h-7 text-sm flex-1"
              />
              <Button
                variant="ghost"
                size="sm"
                className="h-5 w-5 p-0 text-destructive"
                onClick={() => {
                  const items = [...(block.content.items || [''])];
                  items.splice(i, 1);
                  if (items.length === 0) items.push('');
                  onChange({ ...block.content, items });
                }}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 text-xs gap-1"
            onClick={() => onChange({ ...block.content, items: [...(block.content.items || ['']), ''] })}
          >
            <Plus className="h-3 w-3" /> Add Item
          </Button>
        </div>
      );

    case 'table':
      return (
        <div className="space-y-2 overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                {(block.content.headers || []).map((h: string, i: number) => (
                  <th key={i} className="border p-1.5 bg-muted/50">
                    <Input
                      value={h}
                      onChange={e => {
                        const headers = [...block.content.headers];
                        headers[i] = e.target.value;
                        onChange({ ...block.content, headers });
                      }}
                      className="h-6 text-xs font-semibold border-0 bg-transparent p-0"
                    />
                  </th>
                ))}
                <th className="w-8 border p-1 bg-muted/50" />
              </tr>
            </thead>
            <tbody>
              {(block.content.rows || []).map((row: string[], ri: number) => (
                <tr key={ri}>
                  {row.map((cell: string, ci: number) => (
                    <td key={ci} className="border p-1">
                      <Input
                        value={cell}
                        onChange={e => {
                          const rows = block.content.rows.map((r: string[]) => [...r]);
                          rows[ri][ci] = e.target.value;
                          onChange({ ...block.content, rows });
                        }}
                        className="h-6 text-xs border-0 bg-transparent p-0"
                      />
                    </td>
                  ))}
                  <td className="border p-1 w-8">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-5 w-5 p-0 text-destructive"
                      onClick={() => {
                        const rows = [...block.content.rows];
                        rows.splice(ri, 1);
                        onChange({ ...block.content, rows });
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-6 text-[10px]"
              onClick={() => {
                const newRow = (block.content.headers || []).map(() => '');
                onChange({ ...block.content, rows: [...(block.content.rows || []), newRow] });
              }}
            >
              <Plus className="h-3 w-3 mr-1" /> Row
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-6 text-[10px]"
              onClick={() => {
                const headers = [...(block.content.headers || []), 'Column'];
                const rows = (block.content.rows || []).map((r: string[]) => [...r, '']);
                onChange({ ...block.content, headers, rows });
              }}
            >
              <Plus className="h-3 w-3 mr-1" /> Column
            </Button>
          </div>
        </div>
      );

    case 'image':
      return (
        <div className="space-y-2">
          <Input
            value={block.content.url || ''}
            onChange={e => onChange({ ...block.content, url: e.target.value })}
            placeholder="Image URL..."
            className="h-7 text-xs"
          />
          <Input
            value={block.content.alt || ''}
            onChange={e => onChange({ ...block.content, alt: e.target.value })}
            placeholder="Alt text..."
            className="h-7 text-xs"
          />
          {block.content.url && (
            <img src={block.content.url} alt={block.content.alt} className="max-h-32 rounded border object-contain" />
          )}
        </div>
      );

    case 'divider':
      return <hr className="border-t-2 border-dashed border-muted-foreground/20 my-1" />;

    case 'spacer':
      return (
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Height:</span>
          <Input
            type="number"
            value={block.content.height || 24}
            onChange={e => onChange({ ...block.content, height: parseInt(e.target.value) || 8 })}
            className="h-7 text-xs w-20"
            min={8}
            max={200}
          />
          <span className="text-xs text-muted-foreground">px</span>
        </div>
      );

    default:
      return <p className="text-xs text-muted-foreground">Unknown block type</p>;
  }
};

export default ProposalBlockEditor;

/** Convert blocks to HTML for preview and PDF */
export const blocksToHtml = (blocks: ProposalBlock[], mergeFields?: Record<string, string>): string => {
  let html = blocks.map(block => {
    switch (block.type) {
      case 'heading': {
        const tag = `h${block.content.level || 1}`;
        return `<${tag}>${block.content.text || ''}</${tag}>`;
      }
      case 'text':
        return `<p>${(block.content.text || '').replace(/\n/g, '<br/>')}</p>`;
      case 'list': {
        const tag = block.content.ordered ? 'ol' : 'ul';
        const items = (block.content.items || []).filter((i: string) => i.trim()).map((i: string) => `<li>${i}</li>`).join('');
        return `<${tag}>${items}</${tag}>`;
      }
      case 'table': {
        const headers = (block.content.headers || []).map((h: string) => `<th>${h}</th>`).join('');
        const rows = (block.content.rows || []).map((r: string[]) =>
          `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`
        ).join('');
        return `<table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>`;
      }
      case 'image':
        return block.content.url
          ? `<div style="text-align:center;margin:12px 0;"><img src="${block.content.url}" alt="${block.content.alt || ''}" style="max-width:${block.content.width || '100%'};page-break-inside:avoid;" /></div>`
          : '';
      case 'divider':
        return '<hr />';
      case 'spacer':
        return `<div style="height:${block.content.height || 24}px;"></div>`;
      default:
        return '';
    }
  }).join('\n');

  // Resolve merge fields
  if (mergeFields) {
    for (const [key, value] of Object.entries(mergeFields)) {
      html = html.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), value);
    }
  }
  return html;
};
