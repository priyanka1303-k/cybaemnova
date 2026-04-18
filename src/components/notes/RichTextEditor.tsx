import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Button } from '@/components/ui/button';
import { Bold, Italic, List, ListOrdered, Link as LinkIcon, Heading2, Quote, Undo, Redo } from 'lucide-react';
import { useEffect } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  editable?: boolean;
  minHeight?: string;
}

const RichTextEditor = ({ value, onChange, placeholder = 'Start writing...', editable = true, minHeight = '300px' }: Props) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-primary underline' } }),
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    editable,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-sm max-w-none focus:outline-none px-4 py-3',
          'dark:prose-invert prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground',
        ),
        style: `min-height: ${minHeight}`,
      },
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [value, editor]);

  useEffect(() => {
    if (editor) editor.setEditable(editable);
  }, [editable, editor]);

  if (!editor) return null;

  const setLink = () => {
    const prev = editor.getAttributes('link').href;
    const url = window.prompt('URL', prev);
    if (url === null) return;
    if (url === '') return editor.chain().focus().unsetLink().run();
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-background">
      {editable && (
        <div className="flex flex-wrap gap-1 border-b border-border bg-muted/30 p-1.5">
          <Button type="button" size="sm" variant={editor.isActive('bold') ? 'secondary' : 'ghost'} className="h-7 w-7 p-0" onClick={() => editor.chain().focus().toggleBold().run()}>
            <Bold className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant={editor.isActive('italic') ? 'secondary' : 'ghost'} className="h-7 w-7 p-0" onClick={() => editor.chain().focus().toggleItalic().run()}>
            <Italic className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant={editor.isActive('heading', { level: 2 }) ? 'secondary' : 'ghost'} className="h-7 w-7 p-0" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
            <Heading2 className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant={editor.isActive('bulletList') ? 'secondary' : 'ghost'} className="h-7 w-7 p-0" onClick={() => editor.chain().focus().toggleBulletList().run()}>
            <List className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant={editor.isActive('orderedList') ? 'secondary' : 'ghost'} className="h-7 w-7 p-0" onClick={() => editor.chain().focus().toggleOrderedList().run()}>
            <ListOrdered className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant={editor.isActive('blockquote') ? 'secondary' : 'ghost'} className="h-7 w-7 p-0" onClick={() => editor.chain().focus().toggleBlockquote().run()}>
            <Quote className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant={editor.isActive('link') ? 'secondary' : 'ghost'} className="h-7 w-7 p-0" onClick={setLink}>
            <LinkIcon className="h-3.5 w-3.5" />
          </Button>
          <div className="ml-auto flex gap-1">
            <Button type="button" size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => editor.chain().focus().undo().run()}>
              <Undo className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => editor.chain().focus().redo().run()}>
              <Redo className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
};

export default RichTextEditor;
