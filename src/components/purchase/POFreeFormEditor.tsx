import React from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { Button } from '@/components/ui/button';
import { Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, AlignLeft, AlignCenter, AlignRight, Table, Heading1, Heading2, Minus } from 'lucide-react';
import { Toggle } from '@/components/ui/toggle';
import { Separator } from '@/components/ui/separator';
import { Table as TableExtension } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';

interface Props {
  content: string;
  onChange: (html: string) => void;
}

const POFreeFormEditor: React.FC<Props> = ({ content, onChange }) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: 'Start typing your custom purchase order content...\n\nYou can add headings, tables, lists, and formatted text.' }),
      TableExtension.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
    ] as any,
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  if (!editor) return null;

  const insertVariable = (variable: string) => {
    (editor.chain().focus() as any).insertContent(`{{${variable}}}`).run();
  };

  return (
    <div className="border rounded-md overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 p-1.5 border-b bg-muted/30">
        <Toggle
          size="sm"
          pressed={editor.isActive('bold')}
          onPressedChange={() => (editor.chain().focus() as any).toggleBold().run()}
          aria-label="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive('italic')}
          onPressedChange={() => (editor.chain().focus() as any).toggleItalic().run()}
          aria-label="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive('underline')}
          onPressedChange={() => (editor.chain().focus() as any).toggleUnderline().run()}
          aria-label="Underline"
        >
          <UnderlineIcon className="w-3.5 h-3.5" />
        </Toggle>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <Toggle
          size="sm"
          pressed={editor.isActive('heading', { level: 1 })}
          onPressedChange={() => (editor.chain().focus() as any).toggleHeading({ level: 1 }).run()}
          aria-label="Heading 1"
        >
          <Heading1 className="w-3.5 h-3.5" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive('heading', { level: 2 })}
          onPressedChange={() => (editor.chain().focus() as any).toggleHeading({ level: 2 }).run()}
          aria-label="Heading 2"
        >
          <Heading2 className="w-3.5 h-3.5" />
        </Toggle>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <Toggle
          size="sm"
          pressed={editor.isActive('bulletList')}
          onPressedChange={() => (editor.chain().focus() as any).toggleBulletList().run()}
          aria-label="Bullet list"
        >
          <List className="w-3.5 h-3.5" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive('orderedList')}
          onPressedChange={() => (editor.chain().focus() as any).toggleOrderedList().run()}
          aria-label="Ordered list"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </Toggle>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <Toggle
          size="sm"
          pressed={editor.isActive({ textAlign: 'left' })}
          onPressedChange={() => (editor.chain().focus() as any).setTextAlign('left').run()}
          aria-label="Align left"
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive({ textAlign: 'center' })}
          onPressedChange={() => (editor.chain().focus() as any).setTextAlign('center').run()}
          aria-label="Align center"
        >
          <AlignCenter className="w-3.5 h-3.5" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive({ textAlign: 'right' })}
          onPressedChange={() => (editor.chain().focus() as any).setTextAlign('right').run()}
          aria-label="Align right"
        >
          <AlignRight className="w-3.5 h-3.5" />
        </Toggle>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => (editor.chain().focus() as any).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        >
          <Table className="w-3.5 h-3.5 mr-1" />Table
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => (editor.chain().focus() as any).setHorizontalRule().run()}
        >
          <Minus className="w-3.5 h-3.5 mr-1" />Line
        </Button>

        <Separator orientation="vertical" className="h-5 mx-1" />

        {/* Variable insertion */}
        <div className="flex gap-1">
          {[
            { key: 'vendor_name', label: 'Vendor' },
            { key: 'po_number', label: 'PO#' },
            { key: 'date', label: 'Date' },
            { key: 'total_amount', label: 'Total' },
          ].map(v => (
            <Button
              key={v.key}
              type="button"
              variant="outline"
              size="sm"
              className="h-6 px-1.5 text-[10px]"
              onClick={() => insertVariable(v.key)}
            >
              {`{${v.label}}`}
            </Button>
          ))}
        </div>
      </div>

      {/* Editor */}
      <EditorContent
        editor={editor}
        className="prose prose-sm max-w-none p-4 min-h-[300px] focus:outline-none [&_.ProseMirror]:min-h-[280px] [&_.ProseMirror]:outline-none [&_.ProseMirror_table]:border-collapse [&_.ProseMirror_td]:border [&_.ProseMirror_td]:border-border [&_.ProseMirror_td]:p-2 [&_.ProseMirror_th]:border [&_.ProseMirror_th]:border-border [&_.ProseMirror_th]:p-2 [&_.ProseMirror_th]:bg-muted/50 [&_.ProseMirror_th]:font-semibold"
      />
    </div>
  );
};

export default POFreeFormEditor;
