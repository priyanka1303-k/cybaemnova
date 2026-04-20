import { Editor } from '@tiptap/react';
import { Heading1, Heading2, Heading3, List, ListOrdered, CheckSquare, Quote, Code, Minus, Table as TableIcon, Image as ImageIcon } from 'lucide-react';

export interface SlashCommand {
  title: string;
  description: string;
  icon: any;
  keywords: string[];
  command: (editor: Editor) => void;
}

const clearSlash = (e: Editor): any =>
  (e.chain().focus() as any).deleteRange({ from: e.state.selection.from - 1, to: e.state.selection.from });

export const SLASH_COMMANDS: SlashCommand[] = [
  { title: 'Heading 1', description: 'Big section heading', icon: Heading1, keywords: ['h1','heading','title'], command: (e) => clearSlash(e).toggleHeading({ level: 1 }).run() },
  { title: 'Heading 2', description: 'Medium section heading', icon: Heading2, keywords: ['h2','heading'], command: (e) => clearSlash(e).toggleHeading({ level: 2 }).run() },
  { title: 'Heading 3', description: 'Small section heading', icon: Heading3, keywords: ['h3','heading'], command: (e) => clearSlash(e).toggleHeading({ level: 3 }).run() },
  { title: 'Bullet list', description: 'Unordered list', icon: List, keywords: ['bullet','ul','list'], command: (e) => clearSlash(e).toggleBulletList().run() },
  { title: 'Numbered list', description: 'Ordered list', icon: ListOrdered, keywords: ['number','ol','list'], command: (e) => clearSlash(e).toggleOrderedList().run() },
  { title: 'To-do list', description: 'Task checklist', icon: CheckSquare, keywords: ['todo','task','check'], command: (e) => clearSlash(e).toggleTaskList().run() },
  { title: 'Quote', description: 'Blockquote', icon: Quote, keywords: ['quote','blockquote'], command: (e) => clearSlash(e).toggleBlockquote().run() },
  { title: 'Code block', description: 'Code with syntax highlighting', icon: Code, keywords: ['code','pre'], command: (e) => clearSlash(e).toggleCodeBlock().run() },
  { title: 'Table', description: 'Insert a 3x3 table', icon: TableIcon, keywords: ['table','grid'], command: (e) => clearSlash(e).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  {
    title: 'Image',
    description: 'Insert an image from URL',
    icon: ImageIcon,
    keywords: ['image','img','picture'],
    command: (e) => {
      const url = window.prompt('Image URL');
      if (!url) return;
      clearSlash(e).setImage({ src: url }).run();
    },
  },
  { title: 'Divider', description: 'Horizontal rule', icon: Minus, keywords: ['divider','hr','line'], command: (e) => clearSlash(e).setHorizontalRule().run() },
];
