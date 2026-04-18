import { useEffect, useRef, useState } from 'react';
import { Editor } from '@tiptap/react';
import { SlashCommand, SLASH_COMMANDS } from './slashCommands';

interface Props {
  editor: Editor | null;
}

interface MenuPos { top: number; left: number }

const SlashMenu = ({ editor }: Props) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<MenuPos>({ top: 0, left: 0 });
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editor) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (open) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => (s + 1) % filtered.length); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(s => (s - 1 + filtered.length) % filtered.length); return; }
        if (e.key === 'Enter') {
          e.preventDefault();
          const cmd = filtered[selected];
          if (cmd) cmd.command(editor);
          close();
          return;
        }
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, open, selected, query]);

  useEffect(() => {
    if (!editor) return;
    const handler = () => {
      const { from } = editor.state.selection;
      const $from = editor.state.doc.resolve(from);
      const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');
      const match = /(?:^|\s)\/([\w]*)$/.exec(textBefore);
      if (match) {
        setQuery(match[1]);
        setSelected(0);
        const coords = editor.view.coordsAtPos(from);
        const wrapper = (editor.view.dom as HTMLElement).getBoundingClientRect();
        setPos({ top: coords.bottom - wrapper.top + 6, left: coords.left - wrapper.left });
        setOpen(true);
      } else {
        setOpen(false);
      }
    };
    editor.on('selectionUpdate', handler);
    editor.on('update', handler);
    return () => {
      editor.off('selectionUpdate', handler);
      editor.off('update', handler);
    };
  }, [editor]);

  const close = () => { setOpen(false); setQuery(''); };

  const filtered: SlashCommand[] = SLASH_COMMANDS.filter(c =>
    !query || c.title.toLowerCase().includes(query.toLowerCase()) || c.keywords.some(k => k.includes(query.toLowerCase()))
  );

  if (!open || !editor || filtered.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="absolute z-50 bg-popover border border-border rounded-md shadow-lg p-1 w-64 max-h-72 overflow-auto"
      style={{ top: pos.top, left: pos.left }}
    >
      {filtered.map((cmd, i) => {
        const Icon = cmd.icon;
        return (
          <button
            key={cmd.title}
            onClick={() => { cmd.command(editor); close(); }}
            onMouseEnter={() => setSelected(i)}
            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left ${i === selected ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50'}`}
          >
            <div className="h-7 w-7 flex items-center justify-center rounded border border-border bg-background">
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{cmd.title}</div>
              <div className="text-[11px] text-muted-foreground truncate">{cmd.description}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default SlashMenu;
