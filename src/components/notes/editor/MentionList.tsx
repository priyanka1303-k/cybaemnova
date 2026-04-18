import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { MentionableUser } from '@/hooks/useMentionableUsers';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export interface MentionListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

interface Props {
  items: MentionableUser[];
  command: (item: { id: string; label: string }) => void;
}

const MentionList = forwardRef<MentionListRef, Props>(({ items, command }, ref) => {
  const [selected, setSelected] = useState(0);

  useEffect(() => setSelected(0), [items]);

  const select = (idx: number) => {
    const item = items[idx];
    if (item) command({ id: item.id, label: item.full_name || item.email || 'user' });
  };

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === 'ArrowUp') { setSelected(s => (s + items.length - 1) % items.length); return true; }
      if (event.key === 'ArrowDown') { setSelected(s => (s + 1) % items.length); return true; }
      if (event.key === 'Enter') { select(selected); return true; }
      return false;
    },
  }));

  if (items.length === 0) {
    return <div className="bg-popover border border-border rounded-md shadow-lg px-3 py-2 text-xs text-muted-foreground">No matches</div>;
  }

  return (
    <div className="bg-popover border border-border rounded-md shadow-lg p-1 min-w-[220px] max-h-72 overflow-auto">
      {items.map((item, i) => (
        <button
          key={item.id}
          onClick={() => select(i)}
          onMouseEnter={() => setSelected(i)}
          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm text-left ${i === selected ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50'}`}
        >
          <Avatar className="h-6 w-6">
            <AvatarImage src={item.avatar_url || undefined} />
            <AvatarFallback className="text-[10px]">{(item.full_name || item.email || '?').slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="truncate font-medium">{item.full_name || item.email}</div>
            {item.full_name && item.email && <div className="truncate text-[11px] text-muted-foreground">{item.email}</div>}
          </div>
        </button>
      ))}
    </div>
  );
});

MentionList.displayName = 'MentionList';
export default MentionList;
