import { createSignedUrl } from '@/lib/storage/signedUrl';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Mention from '@tiptap/extension-mention';
import { Image } from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import { Button } from '@/components/ui/button';
import { Bold, Italic, List, ListOrdered, Link as LinkIcon, Heading1, Heading2, Heading3, Quote, Undo, Redo, Underline as UnderlineIcon, Code, CheckSquare, Minus, Table as TableIcon, Image as ImageIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useMentionableUsers } from '@/hooks/useMentionableUsers';
import { buildMentionSuggestion } from './editor/mentionSuggestion';
import SlashMenu from './editor/SlashMenu';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const lowlight = createLowlight(common);

interface Props {
  value: string;
  onChange: (value: string, mentionedIds: string[]) => void;
  placeholder?: string;
  editable?: boolean;
  minHeight?: string;
}

const RichTextEditor = ({ value, onChange, placeholder = "Type '/' for commands or just start writing...", editable = true, minHeight = '300px' }: Props) => {
  const { data: users = [] } = useMentionableUsers();
  const usersRef = useRef(users);
  const { toast } = useToast();
  useEffect(() => { usersRef.current = users; }, [users]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
      }),
      Underline,
      Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-primary underline' } }),
      Placeholder.configure({ placeholder }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Image.configure({ HTMLAttributes: { class: 'rounded-lg my-3 max-w-full' } }),
      Table.configure({ resizable: true, HTMLAttributes: { class: 'note-table' } }),
      TableRow,
      TableHeader,
      TableCell,
      CodeBlockLowlight.configure({ lowlight, HTMLAttributes: { class: 'rounded-md bg-muted/60 p-3 text-xs font-mono overflow-auto' } }),
      Mention.configure({
        HTMLAttributes: { class: 'mention bg-primary/10 text-primary rounded px-1 py-0.5 font-medium' },
        renderText({ node }) { return `@${node.attrs.label ?? node.attrs.id}`; },
        suggestion: buildMentionSuggestion(() => usersRef.current),
      }),
    ] as any,
    content: value,
    editable,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      const ids: string[] = [];
      editor.state.doc.descendants((node) => {
        if (node.type.name === 'mention' && node.attrs?.id) ids.push(node.attrs.id);
      });
      onChange(html, Array.from(new Set(ids)));
    },
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-sm max-w-none focus:outline-none px-6 py-4',
          'dark:prose-invert prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground',
          'prose-h1:text-3xl prose-h1:font-bold prose-h1:mt-6 prose-h1:mb-3',
          'prose-h2:text-2xl prose-h2:font-semibold prose-h2:mt-5 prose-h2:mb-2',
          'prose-h3:text-xl prose-h3:font-semibold prose-h3:mt-4 prose-h3:mb-2',
          'prose-p:leading-relaxed',
          'prose-ul:my-2 prose-ol:my-2',
          '[&_table]:border-collapse [&_table]:my-3 [&_table]:w-full',
          '[&_th]:border [&_th]:border-border [&_th]:bg-muted/50 [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:font-semibold',
          '[&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1',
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
    if (url === '') return (editor.chain().focus() as any).unsetLink().run();
    (editor.chain().focus() as any).extendMarkRange('link').setLink({ href: url }).run();
  };

  const insertTable = () => (editor.chain().focus() as any).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();

  const uploadImage = async (file: File) => {
    try {
      const ext = file.name.split('.').pop() || 'png';
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const path = `${userData.user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('note-attachments').upload(path, file, { upsert: false });
      if (error) throw error;
      // note-attachments is a private bucket — use a long-lived signed URL
      const signedUrl = await createSignedUrl('note-attachments', path);
      if (!signedUrl) throw new Error('Could not generate a link for the uploaded image');
      (editor.chain().focus() as any).setImage({ src: signedUrl }).run();
    } catch (e: any) {
      toast({ title: 'Upload failed', description: e.message, variant: 'destructive' });
    }
  };

  const pickImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => { const f = input.files?.[0]; if (f) uploadImage(f); };
    input.click();
  };

  const TBtn = ({ active, onClick, children, title }: any) => (
    <Button type="button" size="sm" variant={active ? 'secondary' : 'ghost'} className="h-7 w-7 p-0" onClick={onClick} title={title}>
      {children}
    </Button>
  );

  return (
    <div className="relative flex flex-col h-full bg-background">
      {editable && (
        <div className="sticky top-0 z-10 flex flex-wrap gap-0.5 border-b border-border bg-background/95 backdrop-blur px-3 py-1.5">
          <TBtn active={editor.isActive('heading', { level: 1 })} onClick={() => (editor.chain().focus() as any).toggleHeading({ level: 1 }).run()} title="Heading 1"><Heading1 className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('heading', { level: 2 })} onClick={() => (editor.chain().focus() as any).toggleHeading({ level: 2 }).run()} title="Heading 2"><Heading2 className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('heading', { level: 3 })} onClick={() => (editor.chain().focus() as any).toggleHeading({ level: 3 }).run()} title="Heading 3"><Heading3 className="h-3.5 w-3.5" /></TBtn>
          <div className="w-px bg-border mx-1" />
          <TBtn active={editor.isActive('bold')} onClick={() => (editor.chain().focus() as any).toggleBold().run()} title="Bold"><Bold className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('italic')} onClick={() => (editor.chain().focus() as any).toggleItalic().run()} title="Italic"><Italic className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('underline')} onClick={() => (editor.chain().focus() as any).toggleUnderline().run()} title="Underline"><UnderlineIcon className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('code')} onClick={() => (editor.chain().focus() as any).toggleCode().run()} title="Inline code"><Code className="h-3.5 w-3.5" /></TBtn>
          <div className="w-px bg-border mx-1" />
          <TBtn active={editor.isActive('bulletList')} onClick={() => (editor.chain().focus() as any).toggleBulletList().run()} title="Bullet list"><List className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('orderedList')} onClick={() => (editor.chain().focus() as any).toggleOrderedList().run()} title="Numbered list"><ListOrdered className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('taskList')} onClick={() => (editor.chain().focus() as any).toggleTaskList().run()} title="To-do list"><CheckSquare className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('blockquote')} onClick={() => (editor.chain().focus() as any).toggleBlockquote().run()} title="Quote"><Quote className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('codeBlock')} onClick={() => (editor.chain().focus() as any).toggleCodeBlock().run()} title="Code block"><Code className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('table')} onClick={insertTable} title="Insert table"><TableIcon className="h-3.5 w-3.5" /></TBtn>
          <TBtn onClick={pickImage} title="Upload image"><ImageIcon className="h-3.5 w-3.5" /></TBtn>
          <TBtn onClick={() => (editor.chain().focus() as any).setHorizontalRule().run()} title="Divider"><Minus className="h-3.5 w-3.5" /></TBtn>
          <TBtn active={editor.isActive('link')} onClick={setLink} title="Link"><LinkIcon className="h-3.5 w-3.5" /></TBtn>
          <div className="ml-auto flex gap-0.5">
            <TBtn onClick={() => (editor.chain().focus() as any).undo().run()} title="Undo"><Undo className="h-3.5 w-3.5" /></TBtn>
            <TBtn onClick={() => (editor.chain().focus() as any).redo().run()} title="Redo"><Redo className="h-3.5 w-3.5" /></TBtn>
          </div>
        </div>
      )}
      <div className="relative flex-1 overflow-auto">
        <EditorContent editor={editor} />
        <SlashMenu editor={editor} />
      </div>
    </div>
  );
};

export default RichTextEditor;
