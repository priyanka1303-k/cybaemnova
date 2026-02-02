import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Search,
  Filter,
  X,
  ChevronDown,
  ChevronUp,
  Calendar as CalendarIcon,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import type { FilterConfig, ActiveFilter, UseTableFiltersReturn } from '@/hooks/useTableFilters';

interface DataTableFiltersProps {
  filters: UseTableFiltersReturn;
  filterConfigs: FilterConfig[];
  searchPlaceholder?: string;
  className?: string;
  showSearch?: boolean;
  collapsible?: boolean;
}

export const DataTableFilters: React.FC<DataTableFiltersProps> = ({
  filters,
  filterConfigs,
  searchPlaceholder = 'Search...',
  className,
  showSearch = true,
  collapsible = true,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState(filters.state.search);

  // Debounced search
  React.useEffect(() => {
    const timer = setTimeout(() => {
      filters.setSearch(searchDebounce);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchDebounce]);

  const handleFilterChange = (config: FilterConfig, value: string | string[]) => {
    if (!value || (Array.isArray(value) && value.length === 0) || value === 'all') {
      filters.removeFilter(config.field);
      return;
    }

    const operator = config.type === 'multiselect' || config.type === 'select' 
      ? 'in' 
      : config.defaultOperator || 'contains';

    filters.addFilter({
      field: config.field,
      operator,
      value: Array.isArray(value) ? value : [value],
    });
  };

  const getActiveFilterValue = (field: string): string[] => {
    const activeFilter = filters.state.filters.find(f => f.field === field);
    if (!activeFilter) return [];
    if (Array.isArray(activeFilter.value)) return activeFilter.value as string[];
    return [String(activeFilter.value)];
  };

  const renderFilter = (config: FilterConfig) => {
    switch (config.type) {
      case 'select':
      case 'multiselect':
        return (
          <div key={config.field} className="min-w-[150px]">
            <Label className="text-xs text-muted-foreground mb-1 block">{config.label}</Label>
            <Select
              value={getActiveFilterValue(config.field)[0] || 'all'}
              onValueChange={(value) => handleFilterChange(config, value)}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder={`All ${config.label}`} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All {config.label}</SelectItem>
                {config.options?.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );

      case 'date':
        return (
          <div key={config.field} className="min-w-[150px]">
            <Label className="text-xs text-muted-foreground mb-1 block">{config.label}</Label>
            <Select
              value={
                filters.state.filters.find(f => f.field === config.field)?.operator as string || 'all'
              }
              onValueChange={(value) => {
                if (value === 'all') {
                  filters.removeFilter(config.field);
                } else {
                  filters.addFilter({
                    field: config.field,
                    operator: value as any,
                    value: '',
                  });
                }
              }}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="All time" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="last_7_days">Last 7 days</SelectItem>
                <SelectItem value="last_30_days">Last 30 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );

      case 'number':
        return (
          <div key={config.field} className="min-w-[150px]">
            <Label className="text-xs text-muted-foreground mb-1 block">{config.label}</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="Min"
                className="h-9 w-20"
                onChange={(e) => {
                  if (e.target.value) {
                    filters.addFilter({
                      field: config.field,
                      operator: 'gte',
                      value: Number(e.target.value),
                    });
                  } else {
                    filters.removeFilter(config.field);
                  }
                }}
              />
              <Input
                type="number"
                placeholder="Max"
                className="h-9 w-20"
                onChange={(e) => {
                  if (e.target.value) {
                    filters.addFilter({
                      field: `${config.field}_max`,
                      operator: 'lte',
                      value: Number(e.target.value),
                    });
                  } else {
                    filters.removeFilter(`${config.field}_max`);
                  }
                }}
              />
            </div>
          </div>
        );

      case 'boolean':
        return (
          <div key={config.field} className="min-w-[120px]">
            <Label className="text-xs text-muted-foreground mb-1 block">{config.label}</Label>
            <Select
              value={getActiveFilterValue(config.field)[0] || 'all'}
              onValueChange={(value) => {
                if (value === 'all') {
                  filters.removeFilter(config.field);
                } else {
                  filters.addFilter({
                    field: config.field,
                    operator: 'equals',
                    value: value === 'true',
                  });
                }
              }}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="true">Yes</SelectItem>
                <SelectItem value="false">No</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );

      default:
        return null;
    }
  };

  const filterContent = (
    <div className="flex flex-wrap gap-3 items-end">
      {filterConfigs.map(renderFilter)}
    </div>
  );

  return (
    <div className={cn('space-y-3', className)}>
      {/* Search and filter toggle row */}
      <div className="flex flex-wrap gap-3 items-center">
        {showSearch && (
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              value={searchDebounce}
              onChange={(e) => setSearchDebounce(e.target.value)}
              className="pl-9 h-9"
            />
            {searchDebounce && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
                onClick={() => {
                  setSearchDebounce('');
                  filters.setSearch('');
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        )}

        {collapsible && filterConfigs.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-9 gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
            {filters.activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                {filters.activeFilterCount}
              </Badge>
            )}
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        )}

        {filters.hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={filters.clearFilters}
            className="h-9 gap-2 text-muted-foreground"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        )}
      </div>

      {/* Active filter badges */}
      {filters.state.filters.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.state.filters.map(filter => {
            const config = filterConfigs.find(c => c.field === filter.field);
            if (!config) return null;

            let displayValue = String(filter.value);
            if (Array.isArray(filter.value)) {
              displayValue = filter.value
                .map(v => config.options?.find(o => o.value === v)?.label || v)
                .join(', ');
            } else if (filter.operator === 'today') {
              displayValue = 'Today';
            } else if (filter.operator === 'last_7_days') {
              displayValue = 'Last 7 days';
            } else if (filter.operator === 'last_30_days') {
              displayValue = 'Last 30 days';
            }

            return (
              <Badge key={filter.field} variant="secondary" className="gap-1 pr-1">
                {config.label}: {displayValue}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  onClick={() => filters.removeFilter(filter.field)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            );
          })}
        </div>
      )}

      {/* Collapsible filters */}
      {collapsible ? (
        <Collapsible open={isExpanded}>
          <CollapsibleContent className="pt-2">
            {filterContent}
          </CollapsibleContent>
        </Collapsible>
      ) : (
        filterContent
      )}
    </div>
  );
};
