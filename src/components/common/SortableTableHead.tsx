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
        className="h-8 -ml-3 font-medium hover:bg-transparent"
        onClick={() => onSort(field)}
      >
        {children}
        {isActive ? (
          direction === 'asc' ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : (
            <ArrowDown className="ml-2 h-4 w-4" />
          )
        ) : (
          <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
        )}
      </Button>
    </TableHead>
  );
};
