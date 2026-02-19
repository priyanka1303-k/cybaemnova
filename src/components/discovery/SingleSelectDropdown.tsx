import React, { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Search, ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Option {
  id: string;
  label: string;
  sublabel?: string;
  prefix?: string;
}

interface SingleSelectDropdownProps {
  options: Option[];
  value: string | null;
  onChange: (id: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const SingleSelectDropdown: React.FC<SingleSelectDropdownProps> = ({
  options, value, onChange, placeholder = 'Select...', disabled = false, className,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selected = options.find(o => o.id === value);
  const filtered = options.filter(o =>
    o.label.toLowerCase().includes(search.toLowerCase()) ||
    (o.sublabel?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div ref={ref} className={cn('relative', className)}>
      <div
        className={cn(
          'h-10 flex items-center gap-2 px-3 rounded-md border bg-background cursor-pointer transition-colors',
          open ? 'border-ring ring-2 ring-ring/20' : 'border-input',
          disabled && 'opacity-50 pointer-events-none',
        )}
        onClick={() => !disabled && setOpen(v => !v)}
      >
        {selected ? (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {selected.prefix && <span>{selected.prefix}</span>}
            <span className="text-sm font-medium truncate">{selected.label}</span>
            {selected.sublabel && <span className="text-xs text-muted-foreground truncate">{selected.sublabel}</span>}
          </div>
        ) : (
          <span className="text-sm text-muted-foreground flex-1">{placeholder}</span>
        )}
        <ChevronDown className={cn('h-4 w-4 text-muted-foreground shrink-0 transition-transform', open && 'rotate-180')} />
      </div>

      {open && (
        <div className="absolute z-50 w-full mt-1 rounded-md border bg-popover shadow-lg">
          <div className="p-2 border-b">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                className="pl-8 h-8 text-sm"
                placeholder="Search..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onClick={e => e.stopPropagation()}
                autoFocus
              />
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {filtered.map(o => {
              const isSelected = o.id === value;
              return (
                <div
                  key={o.id}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-accent',
                    isSelected && 'bg-accent/50',
                  )}
                  onClick={() => { onChange(o.id); setOpen(false); setSearch(''); }}
                >
                  <div className={cn('h-4 w-4 rounded-full border flex items-center justify-center shrink-0', isSelected ? 'bg-primary border-primary' : 'border-muted-foreground')}>
                    {isSelected && <Check className="h-2.5 w-2.5 text-primary-foreground" />}
                  </div>
                  {o.prefix && <span className="text-base">{o.prefix}</span>}
                  <div className="flex-1 min-w-0">
                    <span className="font-medium">{o.label}</span>
                    {o.sublabel && <span className="text-muted-foreground ml-1.5 text-xs">{o.sublabel}</span>}
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="text-center py-6 text-sm text-muted-foreground">No results</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
