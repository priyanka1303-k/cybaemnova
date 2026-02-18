import React from 'react';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { DataTableFilters } from '@/components/common/DataTableFilters';
import { SavedViewsManager } from '@/components/search/SavedViewsManager';
import type { FilterConfig, UseTableFiltersReturn } from '@/hooks/useTableFilters';
import { cn } from '@/lib/utils';

interface UnifiedListToolbarProps {
  filters: UseTableFiltersReturn;
  filterConfigs: FilterConfig[];
  searchPlaceholder?: string;
  className?: string;
  // Saved views
  module?: string;
  showSavedViews?: boolean;
  // Export
  onExport?: () => void;
  isExporting?: boolean;
  // Extra actions (right side)
  actions?: React.ReactNode;
}

export const UnifiedListToolbar: React.FC<UnifiedListToolbarProps> = ({
  filters,
  filterConfigs,
  searchPlaceholder = 'Search...',
  className,
  module,
  showSavedViews = true,
  onExport,
  isExporting,
  actions,
}) => {
  // Build filters record for saved views
  const currentFiltersRecord = React.useMemo(() => {
    const record: Record<string, any> = {};
    if (filters.state.search) record._search = filters.state.search;
    filters.state.filters.forEach(f => {
      record[f.field] = { operator: f.operator, value: f.value };
    });
    return record;
  }, [filters.state]);

  const currentSortRecord = React.useMemo(() => {
    if (!filters.state.sort) return undefined;
    return { field: filters.state.sort.field, direction: filters.state.sort.direction };
  }, [filters.state.sort]);

  const handleApplyView = React.useCallback((viewFilters: Record<string, any>, sortConfig?: Record<string, any>) => {
    // Clear existing
    filters.clearFilters();

    // Apply search if saved
    if (viewFilters._search) {
      filters.setSearch(viewFilters._search);
    }

    // Apply filters
    Object.entries(viewFilters).forEach(([key, val]) => {
      if (key === '_search') return;
      if (val && typeof val === 'object' && 'operator' in val) {
        filters.addFilter({ field: key, operator: val.operator, value: val.value });
      }
    });

    // Apply sort
    if (sortConfig && sortConfig.field) {
      filters.setSort({ field: sortConfig.field, direction: sortConfig.direction || 'asc' });
    }
  }, [filters]);

  return (
    <div className={cn('space-y-0', className)}>
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <DataTableFilters
            filters={filters}
            filterConfigs={filterConfigs}
            searchPlaceholder={searchPlaceholder}
          />
        </div>
        <div className="flex items-center gap-2 pt-0.5">
          {module && showSavedViews && (
            <SavedViewsManager
              module={module}
              currentFilters={currentFiltersRecord}
              currentSort={currentSortRecord}
              onApplyView={handleApplyView}
            />
          )}
          {onExport && (
            <Button
              variant="outline"
              size="sm"
              onClick={onExport}
              disabled={isExporting}
              className="h-9 gap-2"
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
          )}
          {actions}
        </div>
      </div>
    </div>
  );
};
