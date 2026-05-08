import { ReactNode, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Search, SlidersHorizontal, Download, X, Inbox } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import FinanceCard from './FinanceCard';

export interface SmartColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
  sortable?: boolean;
  accessor?: (row: T) => string | number;
}

interface Props<T> {
  rows: T[];
  columns: SmartColumn<T>[];
  loading?: boolean;
  searchKeys?: (keyof T)[];
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyHint?: string;
  toolbarLeft?: ReactNode;
  toolbarRight?: ReactNode;
  rowKey: (row: T) => string;
  filterChips?: { label: string; value: string; count?: number }[];
  activeChip?: string;
  onChipChange?: (value: string) => void;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
}

export default function SmartTable<T>({
  rows, columns, loading, searchKeys = [], onRowClick,
  emptyTitle = 'Nothing here yet', emptyHint = 'Create your first record to get started.',
  toolbarLeft, toolbarRight, rowKey, filterChips, activeChip, onChipChange,
  selectable, selectedIds, onSelectionChange,
}: Props<T>) {
  const [q, setQ] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filtered = useMemo(() => {
    let r = rows;
    if (q && searchKeys.length) {
      const needle = q.toLowerCase();
      r = r.filter(row =>
        searchKeys.some(k => String((row as any)[k] ?? '').toLowerCase().includes(needle))
      );
    }
    if (sortKey) {
      const col = columns.find(c => c.key === sortKey);
      if (col?.accessor) {
        r = [...r].sort((a, b) => {
          const va = col.accessor!(a); const vb = col.accessor!(b);
          if (va < vb) return sortDir === 'asc' ? -1 : 1;
          if (va > vb) return sortDir === 'asc' ? 1 : -1;
          return 0;
        });
      }
    }
    return r;
  }, [rows, q, searchKeys, sortKey, sortDir, columns]);

  return (
    <FinanceCard className="overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 p-4 border-b border-border/60">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Search…"
            className="pl-9 h-9 bg-background/60 border-border/60"
          />
          {q && (
            <button
              onClick={() => setQ('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-muted"
            >
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          )}
        </div>
        {toolbarLeft}
        <div className="ml-auto flex items-center gap-2">
          {toolbarRight}
          <Button variant="outline" size="sm" className="h-9 gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </Button>
          <Button variant="outline" size="sm" className="h-9 gap-1.5">
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
        </div>
      </div>

      {/* Filter chips */}
      {filterChips && (
        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2 border-b border-border/60 bg-muted/20">
          {filterChips.map(c => {
            const active = (activeChip ?? 'all') === c.value;
            return (
              <button
                key={c.value}
                onClick={() => onChipChange?.(c.value)}
                className={cn(
                  'h-7 px-3 rounded-full text-xs font-medium border transition-all',
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                    : 'bg-background/60 text-muted-foreground border-border/60 hover:text-foreground hover:border-border'
                )}
              >
                {c.label}
                {c.count !== undefined && (
                  <span className={cn('ml-1.5 tabular-nums', active ? 'opacity-90' : 'opacity-60')}>
                    {c.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/30 border-b border-border/60">
              {selectable && (
                <th className="w-10 px-3 py-2.5">
                  <Checkbox
                    checked={filtered.length > 0 && filtered.every(r => selectedIds?.includes(rowKey(r)))}
                    onCheckedChange={(v) => {
                      if (!onSelectionChange) return;
                      if (v) onSelectionChange(Array.from(new Set([...(selectedIds ?? []), ...filtered.map(rowKey)])));
                      else onSelectionChange((selectedIds ?? []).filter(id => !filtered.some(r => rowKey(r) === id)));
                    }}
                    aria-label="Select all"
                  />
                </th>
              )}
              {columns.map(c => (
                <th
                  key={c.key}
                  onClick={() => {
                    if (!c.sortable) return;
                    if (sortKey === c.key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
                    else { setSortKey(c.key); setSortDir('asc'); }
                  }}
                  className={cn(
                    'px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground',
                    c.align === 'right' && 'text-right',
                    c.align === 'center' && 'text-center',
                    c.sortable && 'cursor-pointer select-none hover:text-foreground',
                    c.className
                  )}
                >
                  {c.header}
                  {sortKey === c.key && (
                    <span className="ml-1 opacity-70">{sortDir === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 6 }).map((_, i) => (
              <tr key={`sk-${i}`} className="border-b border-border/40">
                {selectable && <td className="px-3 py-3.5"><Skeleton className="h-4 w-4" /></td>}
                {columns.map((c, ci) => (
                  <td key={ci} className={cn('px-4 py-3.5', c.align === 'right' && 'text-right')}>
                    <Skeleton className={cn('h-4', ci === 0 ? 'w-32' : 'w-20', c.align === 'right' && 'ml-auto')} />
                  </td>
                ))}
              </tr>
            ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0)} className="text-center py-16 px-4">
                  <div className="mx-auto h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                    <Inbox className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="text-sm font-semibold text-foreground">{emptyTitle}</div>
                  <div className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">{emptyHint}</div>
                </td>
              </tr>
            )}
            {!loading && filtered.map(row => {
              const id = rowKey(row);
              const checked = selectedIds?.includes(id);
              return (
                <tr
                  key={id}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    'border-b border-border/40 transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-muted/40',
                    checked && 'bg-primary/5'
                  )}
                >
                  {selectable && (
                    <td className="px-3 py-3 align-middle" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) => {
                          if (!onSelectionChange) return;
                          if (v) onSelectionChange([...(selectedIds ?? []), id]);
                          else onSelectionChange((selectedIds ?? []).filter(x => x !== id));
                        }}
                        aria-label="Select row"
                      />
                    </td>
                  )}
                  {columns.map(c => (
                    <td
                      key={c.key}
                      className={cn(
                        'px-4 py-3 align-middle',
                        c.align === 'right' && 'text-right',
                        c.align === 'center' && 'text-center',
                        c.className
                      )}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </FinanceCard>
  );
}
