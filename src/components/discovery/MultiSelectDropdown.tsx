import React, { useState, useRef, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, X, ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Option {
  id: string;
  label: string;
  sublabel?: string;
  group?: string;
  prefix?: string;
}

interface MultiSelectDropdownProps {
  options: Option[];
  selected: string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
  maxSelect?: number;
  disabled?: boolean;
  groupByField?: boolean;
  className?: string;
  showCount?: boolean;
}

export const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  options, selected, onChange, placeholder = 'Select...', maxSelect = 999,
  disabled = false, groupByField = false, className, showCount = true,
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

  const filtered = options.filter(o =>
    o.label.toLowerCase().includes(search.toLowerCase()) ||
    (o.sublabel?.toLowerCase().includes(search.toLowerCase()))
  );

  const grouped = groupByField
    ? filtered.reduce<Record<string, Option[]>>((acc, o) => {
        const g = o.group || 'Other';
        if (!acc[g]) acc[g] = [];
        acc[g].push(o);
        return acc;
      }, {})
    : { '': filtered };

  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter(s => s !== id));
    } else {
      if (selected.length >= maxSelect) return;
      onChange([...selected, id]);
    }
  };

  const selectedOptions = options.filter(o => selected.includes(o.id));

  return (
    <div ref={ref} className={cn('relative', className)}>
      <div
        className={cn(
          'min-h-10 flex flex-wrap gap-1.5 items-center px-3 py-2 rounded-md border bg-background cursor-pointer transition-colors',
          open ? 'border-ring ring-2 ring-ring/20' : 'border-input',
          disabled && 'opacity-50 pointer-events-none',
        )}
        onClick={() => !disabled && setOpen(v => !v)}
      >
        {selectedOptions.length === 0 ? (
          <span className="text-sm text-muted-foreground">{placeholder}</span>
        ) : (
          <>
            {selectedOptions.slice(0, 3).map(o => (
              <Badge key={o.id} variant="secondary" className="text-xs gap-1 pr-1">
                {o.prefix && <span>{o.prefix}</span>}
                {o.label}
                <button
                  onClick={e => { e.stopPropagation(); toggle(o.id); }}
                  className="ml-0.5 hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
            {selectedOptions.length > 3 && (
              <Badge variant="outline" className="text-xs">+{selectedOptions.length - 3} more</Badge>
            )}
          </>
        )}
        <ChevronDown className={cn('ml-auto h-4 w-4 text-muted-foreground shrink-0 transition-transform', open && 'rotate-180')} />
      </div>

      {showCount && selected.length > 0 && maxSelect < 999 && (
        <p className="text-xs text-muted-foreground mt-1">{selected.length}/{maxSelect} selected</p>
      )}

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
            {Object.entries(grouped).map(([group, opts]) => (
              <div key={group}>
                {group && <div className="px-3 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide bg-muted/50">{group}</div>}
                {opts.map(o => {
                  const isSelected = selected.includes(o.id);
                  const isDisabled = !isSelected && selected.length >= maxSelect;
                  return (
                    <div
                      key={o.id}
                      className={cn(
                        'flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-accent',
                        isSelected && 'bg-accent/50',
                        isDisabled && 'opacity-40 pointer-events-none',
                      )}
                      onClick={() => toggle(o.id)}
                    >
                      <div className={cn('h-4 w-4 rounded border flex items-center justify-center shrink-0', isSelected ? 'bg-primary border-primary' : 'border-muted-foreground')}>
                        {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                      </div>
                      {o.prefix && <span className="text-base">{o.prefix}</span>}
                      <div className="flex-1 min-w-0">
                        <span className="font-medium">{o.label}</span>
                        {o.sublabel && <span className="text-muted-foreground ml-1 text-xs">{o.sublabel}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-6 text-sm text-muted-foreground">No results</div>
            )}
          </div>
          {selected.length > 0 && (
            <div className="border-t p-2">
              <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground" onClick={() => onChange([])}>
                Clear all
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
