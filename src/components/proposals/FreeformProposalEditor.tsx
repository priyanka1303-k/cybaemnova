import React, { useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  List, ListOrdered, Heading1, Heading2, Heading3,
  AlignLeft, AlignCenter, AlignRight, Undo2, Redo2, Quote, Minus,
  Table as TableIcon, SeparatorHorizontal, Braces, Type
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface FreeformProposalEditorProps {
  content: string;
  onChange: (html: string) => void;
  mergeFields?: Record<string, string>;
  className?: string;
}

const MERGE_FIELDS = [
  { key: '{{client_name}}', label: 'Client Name' },
  { key: '{{client_company}}', label: 'Company' },
  { key: '{{contact_email}}', label: 'Contact Email' },
  { key: '{{deal_amount}}', label: 'Deal Amount' },
  { key: '{{currency}}', label: 'Currency' },
  { key: '{{services}}', label: 'Services' },
  { key: '{{date}}', label: 'Current Date' },
  { key: '{{proposal_number}}', label: 'Proposal #' },
  { key: '{{valid_till}}', label: 'Valid Till' },
];

const ToolbarBtn: React.FC<{
  onClick: () => void;
  isActive?: boolean;
  children: React.ReactNode;
  title?: string;
}> = ({ onClick, isActive, children, title }) => (
  <Button
    type="button"
    variant="ghost"
    size="sm"
    className={cn('h-7 w-7 p-0 rounded', isActive && 'bg-primary/15 text-primary')}
    onClick={onClick}
    title={title}
  >
    {children}
  </Button>
);

const FreeformProposalEditor: React.FC<FreeformProposalEditorProps> = ({
  content,
  onChange,
  mergeFields: _mergeFields,
  className,
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: 'Start designing your proposal...\n\nUse headings, lists, tables, and merge fields to build a professional document. Content will automatically split into A4 pages in the preview and PDF.' }),
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
    ] as any,
    content,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none',
        style: 'min-height: 500px; padding: 24px; font-family: "Plus Jakarta Sans", "Inter", -apple-system, sans-serif; font-size: 13px; line-height: 1.7;',
      },
    },
  });

  const insertMergeField = useCallback((fieldKey: string) => {
    if (!editor) return;
    // Insert as styled inline span
    (editor.chain().focus() as any).insertContent(
      `<span data-merge-field="${fieldKey}" style="background:#DCEEFF;color:#0A66C2;padding:1px 6px;border-radius:4px;font-size:12px;font-weight:600;">${fieldKey}</span>&nbsp;`
    ).run();
  }, [editor]);

  const insertPageBreak = useCallback(() => {
    if (!editor) return;
    (editor.chain().focus() as any).insertContent(
      '<div data-page-break="true" style="border-top:2px dashed #0A66C2;margin:24px 0;padding:8px 0;text-align:center;color:#0A66C2;font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;">— Page Break —</div>'
    ).run();
  }, [editor]);

  if (!editor) return null;

  return (
    <div className={cn('border border-border rounded-lg overflow-hidden bg-background flex flex-col h-full', className)}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-border bg-muted/30 shrink-0">
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleBold().run()} isActive={editor.isActive('bold')} title="Bold">
          <Bold className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleItalic().run()} isActive={editor.isActive('italic')} title="Italic">
          <Italic className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleUnderline().run()} isActive={editor.isActive('underline')} title="Underline">
          <UnderlineIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleStrike().run()} isActive={editor.isActive('strike')} title="Strikethrough">
          <Strikethrough className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleHeading({ level: 1 }).run()} isActive={editor.isActive('heading', { level: 1 })} title="Heading 1">
          <Heading1 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleHeading({ level: 2 }).run()} isActive={editor.isActive('heading', { level: 2 })} title="Heading 2">
          <Heading2 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleHeading({ level: 3 }).run()} isActive={editor.isActive('heading', { level: 3 })} title="Heading 3">
          <Heading3 className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleBulletList().run()} isActive={editor.isActive('bulletList')} title="Bullet List">
          <List className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleOrderedList().run()} isActive={editor.isActive('orderedList')} title="Numbered List">
          <ListOrdered className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).toggleBlockquote().run()} isActive={editor.isActive('blockquote')} title="Blockquote">
          <Quote className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).setHorizontalRule().run()} title="Horizontal Rule">
          <Minus className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <ToolbarBtn onClick={() => (editor.chain().focus() as any).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insert Table">
          <TableIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <ToolbarBtn onClick={() => (editor.chain().focus() as any).setTextAlign('left').run()} isActive={editor.isActive({ textAlign: 'left' })} title="Align Left">
          <AlignLeft className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).setTextAlign('center').run()} isActive={editor.isActive({ textAlign: 'center' })} title="Align Center">
          <AlignCenter className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).setTextAlign('right').run()} isActive={editor.isActive({ textAlign: 'right' })} title="Align Right">
          <AlignRight className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <ToolbarBtn onClick={() => (editor.chain().focus() as any).undo().run()} title="Undo">
          <Undo2 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => (editor.chain().focus() as any).redo().run()} title="Redo">
          <Redo2 className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <Separator orientation="vertical" className="h-5 mx-1" />

        {/* Page Break */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 gap-1 px-2 text-xs"
          onClick={insertPageBreak}
          title="Insert Manual Page Break"
        >
          <SeparatorHorizontal className="h-3 w-3" />
          Page Break
        </Button>

        {/* Merge Fields */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-7 gap-1 px-2 text-xs">
              <Braces className="h-3 w-3" />
              Insert Field
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            {MERGE_FIELDS.map(f => (
              <DropdownMenuItem key={f.key} onClick={() => insertMergeField(f.key)}>
                <Type className="h-3 w-3 mr-2 text-muted-foreground" />
                <span className="text-xs">{f.label}</span>
                <Badge variant="outline" className="ml-auto text-[9px] font-mono">{f.key}</Badge>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-auto bg-white">
        <EditorContent
          editor={editor}
          className="h-full [&_.ProseMirror]:min-h-[500px] [&_.ProseMirror_table]:border-collapse [&_.ProseMirror_table]:w-full [&_.ProseMirror_table]:text-[11px] [&_.ProseMirror_table]:leading-tight [&_.ProseMirror_td]:border [&_.ProseMirror_td]:border-border [&_.ProseMirror_td]:px-2 [&_.ProseMirror_td]:py-1.5 [&_.ProseMirror_th]:border [&_.ProseMirror_th]:border-border [&_.ProseMirror_th]:px-2 [&_.ProseMirror_th]:py-1.5 [&_.ProseMirror_th]:bg-muted/50 [&_.ProseMirror_th]:font-semibold [&_.ProseMirror_th]:text-[10px] [&_.ProseMirror_th]:uppercase [&_.ProseMirror_th]:tracking-wide [&_.ProseMirror_h1]:text-2xl [&_.ProseMirror_h1]:font-extrabold [&_.ProseMirror_h1]:mb-3 [&_.ProseMirror_h2]:text-xl [&_.ProseMirror_h2]:font-bold [&_.ProseMirror_h2]:mb-2 [&_.ProseMirror_h3]:text-lg [&_.ProseMirror_h3]:font-semibold [&_.ProseMirror_h3]:mb-2 [&_.ProseMirror_blockquote]:border-l-4 [&_.ProseMirror_blockquote]:border-primary/30 [&_.ProseMirror_blockquote]:pl-4 [&_.ProseMirror_blockquote]:italic [&_.ProseMirror_blockquote]:text-muted-foreground"
        />
      </div>
    </div>
  );
};

export default FreeformProposalEditor;

/** Resolve merge fields in HTML content, replacing {{field}} with actual values */
export const resolveMergeFields = (html: string, fields: Record<string, string>): string => {
  let resolved = html;
  for (const [key, value] of Object.entries(fields)) {
    // Replace both raw {{key}} and the styled span versions
    resolved = resolved.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), value);
  }
  return resolved;
};
