import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Search, X, CalendarIcon, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { ProposalFilters as Filters } from '@/hooks/useProposalManagement';

interface ProposalFiltersBarProps {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  resultCount: number;
  totalCount: number;
}

const ProposalFiltersBar: React.FC<ProposalFiltersBarProps> = ({
  filters,
  onFiltersChange,
  resultCount,
  totalCount,
}) => {
  const [localSearch, setLocalSearch] = useState(filters.search);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== filters.search) {
        onFiltersChange({ ...filters, search: localSearch });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  useEffect(() => setLocalSearch(filters.search), [filters.search]);

  const hasFilters = filters.status !== 'all' || filters.dateFrom || filters.dateTo || filters.search;

  const clearAll = () => {
    setLocalSearch('');
    onFiltersChange({ search: '', status: 'all', dateFrom: null, dateTo: null });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search proposals, clients..."
            value={localSearch}
            onChange={e => setLocalSearch(e.target.value)}
            className="pl-10"
          />
          {localSearch && (
            <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7" onClick={() => { setLocalSearch(''); onFiltersChange({ ...filters, search: '' }); }}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Status */}
        <Select value={filters.status} onValueChange={v => onFiltersChange({ ...filters, status: v })}>
          <SelectTrigger className="w-[160px]">
            <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>

        {/* Date From */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("w-[150px] justify-start text-left font-normal", !filters.dateFrom && "text-muted-foreground")}>
              <CalendarIcon className="h-4 w-4 mr-2" />
              {filters.dateFrom ? format(filters.dateFrom, 'dd MMM yy') : 'From'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={filters.dateFrom || undefined} onSelect={d => onFiltersChange({ ...filters, dateFrom: d || null })} className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>

        {/* Date To */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("w-[150px] justify-start text-left font-normal", !filters.dateTo && "text-muted-foreground")}>
              <CalendarIcon className="h-4 w-4 mr-2" />
              {filters.dateTo ? format(filters.dateTo, 'dd MMM yy') : 'To'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={filters.dateTo || undefined} onSelect={d => onFiltersChange({ ...filters, dateTo: d || null })} className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearAll} className="text-muted-foreground">
            <X className="h-4 w-4 mr-1" /> Clear
          </Button>
        )}
      </div>

      {hasFilters && (
        <p className="text-xs text-muted-foreground">
          Showing {resultCount} of {totalCount} proposals
        </p>
      )}
    </div>
  );
};

export default ProposalFiltersBar;
