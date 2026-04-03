import React, { useState, useMemo, useCallback } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SortableTableHead } from '@/components/common/SortableTableHead';
import CandidateDetailSheet from '@/components/hr/CandidateDetailSheet';
import {
  useHRCandidates, useJobOpenings, HR_STATUSES, HR_STATUS_LABELS, HR_STATUS_COLORS,
  CANDIDATE_SOURCES, HRCandidate,
} from '@/hooks/useHRModule';
import { useTableFilters } from '@/hooks/useTableFilters';
import { Search, Star, X, ArrowRight, XCircle, ChevronDown, Download } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import CandidateExportDialog from '@/components/hr/CandidateExportDialog';

const CandidatesTable: React.FC = () => {
  const { data: candidates = [], isLoading, update } = useHRCandidates();
  const { data: openings = [] } = useJobOpenings();
  const [selectedCandidate, setSelectedCandidate] = useState<HRCandidate | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [exportOpen, setExportOpen] = useState(false);
  const { toast } = useToast();

  const tableFilters = useTableFilters({
    defaultSort: { field: 'created_at', direction: 'desc' },
    defaultPageSize: 20,
    searchableFields: ['full_name', 'email', 'present_company', 'present_role'],
  });

  const { state, toggleSort, setSearch, setPage } = tableFilters;

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [jobFilter, setJobFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');

  const processedData = useMemo(() => {
    let data = [...candidates];
    if (statusFilter !== 'all') data = data.filter(c => c.recruitment_status === statusFilter);
    if (jobFilter !== 'all') data = data.filter(c => c.job_opening_id === jobFilter);
    if (sourceFilter !== 'all') data = data.filter(c => c.source === sourceFilter);
    return tableFilters.filterData(data as unknown as Record<string, unknown>[]) as unknown as HRCandidate[];
  }, [candidates, statusFilter, jobFilter, sourceFilter, tableFilters.filterData]);

  const totalCount = processedData.length;
  const paginatedData = tableFilters.paginateData(processedData as unknown[]) as HRCandidate[];
  const totalPages = Math.ceil(totalCount / state.pageSize);

  // Selection
  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (selectedIds.size === paginatedData.length) {
      setSelectedIds(new Set<string>());
    } else {
      setSelectedIds(new Set(paginatedData.map(c => c.id)));
    }
  }, [paginatedData, selectedIds.size]);

  // Bulk actions
  const handleBulkStatusChange = useCallback((newStatus: string) => {
    const ids = Array.from(selectedIds);
    ids.forEach(id => update.mutate({ id, recruitment_status: newStatus }));
    toast({ title: `Updated ${ids.length} candidates to ${HR_STATUS_LABELS[newStatus as keyof typeof HR_STATUS_LABELS] || newStatus}` });
    setSelectedIds(new Set());
  }, [selectedIds, update, toast]);

  const handleBulkReject = useCallback(() => {
    handleBulkStatusChange('rejected');
  }, [handleBulkStatusChange]);

  // Inline status change
  const handleInlineStatusChange = useCallback((id: string, status: string) => {
    update.mutate({ id, recruitment_status: status });
  }, [update]);

  if (isLoading) return <div className="text-center py-12 text-muted-foreground text-sm">Loading candidates...</div>;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative min-w-[220px] max-w-sm flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search candidates..."
            value={state.search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {HR_STATUSES.map(s => <SelectItem key={s} value={s}>{HR_STATUS_LABELS[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={jobFilter} onValueChange={setJobFilter}>
          <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="All Jobs" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Jobs</SelectItem>
            {openings.map(o => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-36 h-8 text-xs"><SelectValue placeholder="All Sources" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            {CANDIDATE_SOURCES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" className="h-8" onClick={() => setExportOpen(true)}>
          <Download className="w-3.5 h-3.5 mr-1" />Export
        </Button>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 bg-primary/5 border border-primary/20 rounded-lg px-4 py-2.5">
          <span className="text-xs font-medium text-foreground">{selectedIds.size} selected</span>
          <div className="flex items-center gap-2 ml-auto">
            <Select onValueChange={handleBulkStatusChange}>
              <SelectTrigger className="h-7 text-xs w-40 bg-background">
                <ArrowRight className="w-3 h-3 mr-1" />
                <SelectValue placeholder="Move to stage..." />
              </SelectTrigger>
              <SelectContent>
                {HR_STATUSES.filter(s => s !== 'rejected').map(s => (
                  <SelectItem key={s} value={s}>{HR_STATUS_LABELS[s]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="destructive" size="sm" className="h-7 text-xs" onClick={handleBulkReject}>
              <XCircle className="w-3 h-3 mr-1" />Reject
            </Button>
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSelectedIds(new Set())}>
              <X className="w-3 h-3 mr-1" />Clear
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="border border-border/50 rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8 px-2">
                <Checkbox
                  checked={paginatedData.length > 0 && selectedIds.size === paginatedData.length}
                  onCheckedChange={toggleSelectAll}
                />
              </TableHead>
              <SortableTableHead field="full_name" currentSort={state.sort} onSort={toggleSort}>Name</SortableTableHead>
              <TableHead>Job</TableHead>
              <SortableTableHead field="recruitment_status" currentSort={state.sort} onSort={toggleSort}>Status</SortableTableHead>
              <SortableTableHead field="source" currentSort={state.sort} onSort={toggleSort}>Source</SortableTableHead>
              <SortableTableHead field="experience_years" currentSort={state.sort} onSort={toggleSort}>Experience</SortableTableHead>
              <SortableTableHead field="rating" currentSort={state.sort} onSort={toggleSort}>Rating</SortableTableHead>
              <SortableTableHead field="interview_date" currentSort={state.sort} onSort={toggleSort}>Interview</SortableTableHead>
              <SortableTableHead field="created_at" currentSort={state.sort} onSort={toggleSort}>Applied</SortableTableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                  No candidates found.
                </TableCell>
              </TableRow>
            ) : paginatedData.map(candidate => (
              <TableRow
                key={candidate.id}
                className="cursor-pointer"
                onClick={() => setSelectedCandidate(candidate)}
              >
                <TableCell className="w-8 px-2" onClick={e => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.has(candidate.id)}
                    onCheckedChange={() => toggleSelect(candidate.id)}
                  />
                </TableCell>
                <TableCell>
                  <div>
                    <span className="font-medium text-foreground">{candidate.full_name}</span>
                    {candidate.present_company && (
                      <span className="block text-[10px] text-muted-foreground">
                        {candidate.present_role && `${candidate.present_role} at `}{candidate.present_company}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-xs text-muted-foreground truncate max-w-[140px] block">
                    {candidate.job_opening?.title || '—'}
                  </span>
                </TableCell>
                <TableCell onClick={e => e.stopPropagation()}>
                  <Select
                    value={candidate.recruitment_status}
                    onValueChange={v => handleInlineStatusChange(candidate.id, v)}
                  >
                    <SelectTrigger className={cn('h-6 text-[10px] w-auto min-w-[100px] border-0 px-1.5', HR_STATUS_COLORS[candidate.recruitment_status])}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {HR_STATUSES.map(s => (
                        <SelectItem key={s} value={s} className="text-xs">{HR_STATUS_LABELS[s]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <span className="text-xs text-muted-foreground capitalize">{candidate.source?.replace('_', ' ') || '—'}</span>
                </TableCell>
                <TableCell>
                  <span className="text-xs text-muted-foreground">
                    {candidate.experience_years ? `${candidate.experience_years} yrs` : '—'}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map(i => (
                      <Star
                        key={i}
                        className={cn(
                          'w-3 h-3',
                          i <= (candidate.rating || 0)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-muted-foreground/20'
                        )}
                      />
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
                  {candidate.interview_date
                    ? format(parseISO(candidate.interview_date), 'dd MMM yyyy')
                    : '—'}
                </TableCell>
                <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
                  {format(parseISO(candidate.created_at), 'dd MMM yyyy')}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Showing {((state.page - 1) * state.pageSize) + 1}–{Math.min(state.page * state.pageSize, totalCount)} of {totalCount}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-7 text-xs" disabled={state.page === 1} onClick={() => setPage(state.page - 1)}>Prev</Button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const pageNum = state.page <= 3 ? i + 1 : state.page + i - 2;
              if (pageNum < 1 || pageNum > totalPages) return null;
              return (
                <Button key={pageNum} variant={pageNum === state.page ? 'default' : 'outline'} size="sm" className="h-7 w-7 text-xs p-0" onClick={() => setPage(pageNum)}>
                  {pageNum}
                </Button>
              );
            })}
            <Button variant="outline" size="sm" className="h-7 text-xs" disabled={state.page === totalPages} onClick={() => setPage(state.page + 1)}>Next</Button>
          </div>
        </div>
      )}

      {/* Candidate Detail Sheet */}
      {selectedCandidate && (
        <CandidateDetailSheet
          candidate={selectedCandidate}
          open={!!selectedCandidate}
          onClose={() => setSelectedCandidate(null)}
        />
      )}

      <CandidateExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
      />
    </div>
  );
};

export default CandidatesTable;
