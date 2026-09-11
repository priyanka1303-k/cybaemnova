import { useState, useCallback, useMemo } from 'react';

export type FilterOperator = 
  | 'contains' 
  | 'starts_with' 
  | 'exact' 
  | 'equals' 
  | 'range' 
  | 'gt' 
  | 'lt' 
  | 'gte' 
  | 'lte'
  | 'in'
  | 'today'
  | 'last_7_days'
  | 'last_30_days'
  | 'date_range';

export type FilterType = 'text' | 'number' | 'date' | 'select' | 'multiselect' | 'boolean';

export interface FilterConfig {
  field: string;
  label: string;
  type: FilterType;
  options?: { value: string; label: string }[];
  defaultOperator?: FilterOperator;
}

export interface ActiveFilter {
  field: string;
  operator: FilterOperator;
  value: string | number | boolean | string[] | [Date | null, Date | null];
}

export interface SortConfig {
  field: string;
  direction: 'asc' | 'desc';
}

export interface TableFiltersState {
  filters: ActiveFilter[];
  sort: SortConfig | null;
  search: string;
  page: number;
  pageSize: number;
}

interface UseTableFiltersOptions {
  defaultSort?: SortConfig;
  defaultPageSize?: number;
  searchableFields?: string[];
}

export const useTableFilters = (options: UseTableFiltersOptions = {}) => {
  const { defaultSort = null, defaultPageSize = 25, searchableFields = [] } = options;

  const [state, setState] = useState<TableFiltersState>({
    filters: [],
    sort: defaultSort,
    search: '',
    page: 1,
    pageSize: defaultPageSize,
  });

  // Add filter
  const addFilter = useCallback((filter: ActiveFilter) => {
    setState(prev => ({
      ...prev,
      filters: [...prev.filters.filter(f => f.field !== filter.field), filter],
      page: 1, // Reset to first page on filter change
    }));
  }, []);

  // Remove filter
  const removeFilter = useCallback((field: string) => {
    setState(prev => ({
      ...prev,
      filters: prev.filters.filter(f => f.field !== field),
      page: 1,
    }));
  }, []);

  // Clear all filters
  const clearFilters = useCallback(() => {
    setState(prev => ({
      ...prev,
      filters: [],
      search: '',
      page: 1,
    }));
  }, []);

  // Update filter value
  const updateFilter = useCallback((field: string, value: ActiveFilter['value']) => {
    setState(prev => ({
      ...prev,
      filters: prev.filters.map(f => 
        f.field === field ? { ...f, value } : f
      ),
      page: 1,
    }));
  }, []);

  // Set sort
  const setSort = useCallback((sort: SortConfig | null) => {
    setState(prev => ({ ...prev, sort }));
  }, []);

  // Toggle sort direction
  const toggleSort = useCallback((field: string) => {
    setState(prev => {
      if (prev.sort?.field === field) {
        if (prev.sort.direction === 'asc') {
          return { ...prev, sort: { field, direction: 'desc' } };
        }
        return { ...prev, sort: null }; // Remove sort on third click
      }
      return { ...prev, sort: { field, direction: 'asc' } };
    });
  }, []);

  // Set search
  const setSearch = useCallback((search: string) => {
    setState(prev => ({ ...prev, search, page: 1 }));
  }, []);

  // Set page
  const setPage = useCallback((page: number) => {
    setState(prev => ({ ...prev, page }));
  }, []);

  // Set page size
  const setPageSize = useCallback((pageSize: number) => {
    setState(prev => ({ ...prev, pageSize, page: 1 }));
  }, []);

  // Check if filters are active
  const hasActiveFilters = useMemo(() => 
    state.filters.length > 0 || state.search.length > 0,
    [state.filters, state.search]
  );

  // Get active filter count
  const activeFilterCount = useMemo(() => 
    state.filters.length + (state.search ? 1 : 0),
    [state.filters, state.search]
  );

  // Build Supabase query params
  const buildSupabaseQuery = useCallback(<T extends Record<string, unknown>>(query: T): T => {
    let q = query as any;

    // Apply filters
    state.filters.forEach(filter => {
      const value = filter.value;
      
      switch (filter.operator) {
        case 'contains':
          q = q.ilike(filter.field, `%${value}%`);
          break;
        case 'starts_with':
          q = q.ilike(filter.field, `${value}%`);
          break;
        case 'exact':
        case 'equals':
          q = q.eq(filter.field, value);
          break;
        case 'gt':
          q = q.gt(filter.field, value);
          break;
        case 'lt':
          q = q.lt(filter.field, value);
          break;
        case 'gte':
          q = q.gte(filter.field, value);
          break;
        case 'lte':
          q = q.lte(filter.field, value);
          break;
        case 'in':
          if (Array.isArray(value) && value.length > 0) {
            q = q.in(filter.field, value);
          }
          break;
        case 'today':
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);
          q = q.gte(filter.field, today.toISOString()).lt(filter.field, tomorrow.toISOString());
          break;
        case 'last_7_days':
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          q = q.gte(filter.field, weekAgo.toISOString());
          break;
        case 'last_30_days':
          const monthAgo = new Date();
          monthAgo.setDate(monthAgo.getDate() - 30);
          q = q.gte(filter.field, monthAgo.toISOString());
          break;
        case 'date_range':
          if (Array.isArray(value)) {
            const [from, to] = value;
            if (from) q = q.gte(filter.field, from);
            if (to) q = q.lte(filter.field, to);
          }
          break;
      }
    });

    // Apply sort
    if (state.sort) {
      q = q.order(state.sort.field, { ascending: state.sort.direction === 'asc' });
    }

    // Apply pagination
    const from = (state.page - 1) * state.pageSize;
    const to = from + state.pageSize - 1;
    q = q.range(from, to);

    return q as T;
  }, [state]);

  // Client-side filtering for already-fetched data
  const filterData = useCallback(<T extends Record<string, unknown>>(data: T[]): T[] => {
    let filtered = [...data];

    // Apply search
    if (state.search && searchableFields.length > 0) {
      const searchLower = state.search.toLowerCase().trim();
      filtered = filtered.filter(item =>
        searchableFields.some(field => {
          const value = item[field];
          if (typeof value === 'string' && value) {
            return value.toLowerCase().includes(searchLower);
          }
          if (typeof value === 'number' && value !== null && value !== undefined) {
            return value.toString().includes(searchLower);
          }
          return false;
        })
      );
    }

    // Apply filters (skip virtual fields prefixed with '_' — handled by caller)
    filtered = filtered.filter(item => {
      return state.filters.every(filter => {
        if (filter.field.startsWith('_')) return true;
        const itemValue = item[filter.field];
        const filterValue = filter.value;

        switch (filter.operator) {
          case 'contains':
            return String(itemValue ?? '').toLowerCase().includes(String(filterValue ?? '').toLowerCase());
          case 'starts_with':
            return String(itemValue ?? '').toLowerCase().startsWith(String(filterValue ?? '').toLowerCase());
          case 'exact':
          case 'equals':
            return itemValue === filterValue;
          case 'gt':
            return Number(itemValue) > Number(filterValue);
          case 'lt':
            return Number(itemValue) < Number(filterValue);
          case 'gte':
            return Number(itemValue) >= Number(filterValue);
          case 'lte':
            return Number(itemValue) <= Number(filterValue);
          case 'in':
            return Array.isArray(filterValue) && (filterValue as string[]).includes(String(itemValue));
          case 'today':
            const todayStr = new Date().toDateString();
            return new Date(String(itemValue)).toDateString() === todayStr;
          case 'last_7_days':
            const weekAgoDate = new Date();
            weekAgoDate.setDate(weekAgoDate.getDate() - 7);
            return new Date(String(itemValue)) >= weekAgoDate;
          case 'last_30_days':
            const monthAgoDate = new Date();
            monthAgoDate.setDate(monthAgoDate.getDate() - 30);
            return new Date(String(itemValue)) >= monthAgoDate;
          default:
            return true;
        }
      });
    });

    // Apply sort
    if (state.sort) {
      filtered.sort((a, b) => {
        const aVal = a[state.sort!.field];
        const bVal = b[state.sort!.field];
        
        let comparison = 0;
        if (aVal === null || aVal === undefined) comparison = 1;
        else if (bVal === null || bVal === undefined) comparison = -1;
        else if (state.sort!.field.includes('date') || state.sort!.field.includes('created_at') || state.sort!.field.includes('updated_at')) {
          const tA = new Date(String(aVal)).getTime();
          const tB = new Date(String(bVal)).getTime();
          if (!isNaN(tA) && !isNaN(tB)) {
            comparison = tA - tB;
          } else {
            comparison = String(aVal).localeCompare(String(bVal));
          }
        } else if (typeof aVal === 'string' && typeof bVal === 'string') {
          comparison = aVal.localeCompare(bVal);
        } else if (typeof aVal === 'number' && typeof bVal === 'number') {
          comparison = aVal - bVal;
        } else if (aVal instanceof Date && bVal instanceof Date) {
          comparison = aVal.getTime() - bVal.getTime();
        } else {
          comparison = String(aVal).localeCompare(String(bVal));
        }
        
        return state.sort!.direction === 'asc' ? comparison : -comparison;
      });
    }

    return filtered;
  }, [state, searchableFields]);

  // Paginate data (client-side)
  const paginateData = useCallback(<T>(data: T[]): T[] => {
    const from = (state.page - 1) * state.pageSize;
    const to = from + state.pageSize;
    return data.slice(from, to);
  }, [state.page, state.pageSize]);

  return {
    state,
    addFilter,
    removeFilter,
    clearFilters,
    updateFilter,
    setSort,
    toggleSort,
    setSearch,
    setPage,
    setPageSize,
    hasActiveFilters,
    activeFilterCount,
    buildSupabaseQuery,
    filterData,
    paginateData,
  };
};

export type UseTableFiltersReturn = ReturnType<typeof useTableFilters>;
