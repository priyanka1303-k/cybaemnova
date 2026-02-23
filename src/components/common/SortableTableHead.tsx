import React from 'react';
import { TableHead } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SortConfig } from '@/hooks/useTableFilters';

interface SortableTableHeadProps {
  field: string;
  children: React.ReactNode;
  currentSort: SortConfig | null;
  onSort: (field: string) => void;
  className?: string;
  sortable?: boolean;
}

export const SortableTableHead: React.FC<SortableTableHeadProps> = ({
  field,
  children,
  currentSort,
  onSort,
  className,
  sortable = true,
}) => {
  const isActive = currentSort?.field === field;
  const direction = isActive ? currentSort.direction : null;

  if (!sortable) {
    return (
      <TableHead className={className}>
        {children}
      </TableHead>
    );
  }

  return (
    <TableHead className={cn('cursor-pointer select-none', className)}>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 -ml-2 px-1.5 text-[11px] font-semibold hover:bg-transparent gap-1"
        onClick={() => onSort(field)}
      >
        {children}
        {isActive ? (
          direction === 'asc' ? (
            <ArrowUp className="h-3 w-3" />
          ) : (
            <ArrowDown className="h-3 w-3" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-40" />
        )}
      </Button>
    </TableHead>
  );
};
