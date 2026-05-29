import React, { useState, useMemo, useCallback } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { SortableTableHead } from '@/components/common/SortableTableHead';
import { JobOpeningAssignedUsers } from '@/components/hr/JobOpeningAssignedUsers';
import { useJobOpenings, useHRCandidates, JobOpening } from '@/hooks/useHRModule';
import { useTableFilters } from '@/hooks/useTableFilters';
import { Search, MoreHorizontal, ChevronDown, ChevronRight, Eye, Pencil, UserPlus, XCircle, Plus, MapPin, Building2, Calendar, Briefcase, Upload, Download } from 'lucide-react';
import JobOpeningImportDialog from '@/components/hr/JobOpeningImportDialog';
import JobOpeningExportDialog from '@/components/hr/JobOpeningExportDialog';

import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const statusColors: Record<string, string> = {
  open: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  on_hold: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  closed: 'bg-muted text-muted-foreground',
};

interface JobOpeningsTableProps {
  onView: (opening: JobOpening) => void;
  onEdit: (opening: JobOpening) => void;
  onCreateNew: () => void;
  mode?: 'active' | 'archive';
}

const JobOpeningsTable: React.FC<JobOpeningsTableProps> = ({ onView, onEdit, onCreateNew, mode = 'active' }) => {
  const { data: allOpenings = [], isLoading, update } = useJobOpenings();
  const openings = useMemo(
    () => mode === 'archive'
      ? allOpenings.filter(o => o.status === 'closed')
      : allOpenings.filter(o => o.status !== 'closed'),
    [allOpenings, mode]
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [assignJobId, setAssignJobId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const tableFilters = useTableFilters({
    defaultSort: { field: 'created_at', direction: 'desc' },
    defaultPageSize: 15,
    searchableFields: ['title', 'department', 'location', 'client_name'],
  });

  const { state, toggleSort, setSearch, setPage } = tableFilters;

  // Filter states
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Derive unique departments
  const departments = useMemo(() => {
    const set = new Set<string>();
    openings.forEach(o => { if (o.department) set.add(o.department); });
    return Array.from(set).sort();
  }, [openings]);

  // Apply filters, search, sort, pagination
  const processedData = useMemo(() => {
    let data = [...openings];
    if (deptFilter !== 'all') data = data.filter(o => o.department === deptFilter);
    if (statusFilter !== 'all') data = data.filter(o => o.status === statusFilter);
    const filtered = tableFilters.filterData(data as unknown as Record<string, unknown>[]) as unknown as JobOpening[];
    return filtered;
  }, [openings, deptFilter, statusFilter, tableFilters.filterData]);

  const totalCount = processedData.length;
  const paginatedData = tableFilters.paginateData(processedData as unknown as Record<string, unknown>[]) as unknown as JobOpening[];
  const totalPages = Math.ceil(totalCount / state.pageSize);

  const handleCloseJob = useCallback((id: string) => {
    update.mutate({ id, status: 'closed', closed_at: new Date().toISOString() });
  }, [update]);

  const handleReopenJob = useCallback((id: string) => {
    update.mutate({ id, status: 'open', closed_at: null });
  }, [update]);

  if (isLoading) return <div className="text-center py-12 text-muted-foreground text-sm">Loading job openings...</div>;


  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-1 flex-wrap">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search job openings..."
              value={state.search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
          <Select value={deptFilter} onValueChange={setDeptFilter}>
            <SelectTrigger className="w-40 h-8 text-xs">
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32 h-8 text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {mode === 'archive' ? (
                <SelectItem value="closed">Closed</SelectItem>
              ) : (
                <>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          {mode === 'active' && (
            <>
              <Button size="sm" variant="outline" onClick={() => setImportOpen(true)} className="h-8">
                <Upload className="w-3.5 h-3.5 mr-1" />Import
              </Button>
              <Button size="sm" variant="outline" onClick={() => setExportOpen(true)} className="h-8">
                <Download className="w-3.5 h-3.5 mr-1" />Export
              </Button>
              <Button size="sm" onClick={onCreateNew} className="h-8">
                <Plus className="w-3.5 h-3.5 mr-1" />New Opening
              </Button>
            </>
          )}
        </div>

      </div>

      {/* Table */}
      <div className="border border-border/50 rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <SortableTableHead field="title" currentSort={state.sort} onSort={toggleSort}>Job Title</SortableTableHead>
              <SortableTableHead field="department" currentSort={state.sort} onSort={toggleSort}>Department</SortableTableHead>
              <SortableTableHead field="positions_count" currentSort={state.sort} onSort={toggleSort}>Positions</SortableTableHead>
              <TableHead>Assigned</TableHead>
              <TableHead>Candidates</TableHead>
              <SortableTableHead field="status" currentSort={state.sort} onSort={toggleSort}>Status</SortableTableHead>
              <SortableTableHead field="priority" currentSort={state.sort} onSort={toggleSort}>Priority</SortableTableHead>
              <SortableTableHead field="created_at" currentSort={state.sort} onSort={toggleSort}>Created</SortableTableHead>
              <SortableTableHead field="updated_at" currentSort={state.sort} onSort={toggleSort}>Updated</SortableTableHead>
              <TableHead className="w-10">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-12 text-muted-foreground">
                  No job openings found.
                </TableCell>
              </TableRow>
            ) : paginatedData.map((opening: JobOpening) => (
              <JobRow
                key={opening.id}
                opening={opening}
                isExpanded={expandedId === opening.id}
                onToggleExpand={() => setExpandedId((prev: string | null) => prev === opening.id ? null : opening.id)}
                onView={() => onView(opening)}
                onEdit={() => onEdit(opening)}
                onAssign={() => setAssignJobId(opening.id)}
                onClose={() => handleCloseJob(opening.id)}
                onReopen={() => handleReopenJob(opening.id)}
                mode={mode}
              />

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

      {/* Assign Users Sheet */}
      {assignJobId && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center" onClick={() => setAssignJobId(null)}>
          <div className="bg-background border border-border rounded-lg p-6 w-full max-w-md shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-semibold text-sm mb-4">Assign Users to Job</h3>
            <JobOpeningAssignedUsers jobOpeningId={assignJobId} />
            <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => setAssignJobId(null)}>Close</Button>
          </div>
        </div>
      )}

      <JobOpeningImportDialog open={importOpen} onOpenChange={setImportOpen} />
      <JobOpeningExportDialog open={exportOpen} onOpenChange={setExportOpen} />
    </div>
  );
};

/* ─── Single Row ─── */
interface JobRowProps {
  opening: JobOpening;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onView: () => void;
  onEdit: () => void;
  onAssign: () => void;
  onClose: () => void;
  onReopen: () => void;
  mode: 'active' | 'archive';
}

const JobRow: React.FC<JobRowProps> = ({ opening, isExpanded, onToggleExpand, onView, onEdit, onAssign, onClose, onReopen, mode }) => {
  const { data: candidates = [] } = useHRCandidates(opening.id);


  return (
    <>
      <TableRow className="cursor-pointer" onClick={onToggleExpand}>
        <TableCell className="w-8 px-2">
          {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
        </TableCell>
        <TableCell>
          <div>
            <span className="font-medium text-foreground">{opening.title}</span>
            {opening.client_name && (
              <span className="block text-[10px] text-muted-foreground">{opening.client_name}</span>
            )}
          </div>
        </TableCell>
        <TableCell>{opening.department || '—'}</TableCell>
        <TableCell className="text-center">{opening.positions_count}</TableCell>
        <TableCell onClick={e => e.stopPropagation()}>
          <JobOpeningAssignedUsers jobOpeningId={opening.id} compact />
        </TableCell>
        <TableCell>
          <Badge variant="secondary" className="text-[10px]">{candidates.length}</Badge>
        </TableCell>
        <TableCell>
          <Badge variant="outline" className={cn('text-[10px]', statusColors[opening.status])}>
            {opening.status}
          </Badge>
        </TableCell>
        <TableCell>
          <Badge variant="outline" className={cn('text-[10px]', priorityColors[opening.priority || 'medium'])}>
            {opening.priority || 'medium'}
          </Badge>
        </TableCell>
        <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
          {format(parseISO(opening.created_at), 'dd MMM yyyy')}
        </TableCell>
        <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
          {format(parseISO(opening.updated_at), 'dd MMM yyyy')}
        </TableCell>
        <TableCell onClick={e => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={onView}><Eye className="w-3.5 h-3.5 mr-2" />View</DropdownMenuItem>
              <DropdownMenuItem onClick={onEdit}><Pencil className="w-3.5 h-3.5 mr-2" />Edit</DropdownMenuItem>
              <DropdownMenuItem onClick={onAssign}><UserPlus className="w-3.5 h-3.5 mr-2" />Assign</DropdownMenuItem>
              <DropdownMenuSeparator />
              {mode === 'active' && opening.status !== 'closed' && (
                <DropdownMenuItem onClick={onClose} className="text-destructive">
                  <XCircle className="w-3.5 h-3.5 mr-2" />Close & Archive
                </DropdownMenuItem>
              )}
              {mode === 'archive' && (
                <DropdownMenuItem onClick={onReopen}>
                  <Plus className="w-3.5 h-3.5 mr-2" />Reopen Job
                </DropdownMenuItem>
              )}

            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      </TableRow>

      {/* Expandable Detail Row */}
      {isExpanded && (
        <TableRow className="bg-muted/30 hover:bg-muted/30">
          <TableCell colSpan={11} className="p-0">
            <div className="px-6 py-4 space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                {opening.location && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5" />{opening.location}
                  </div>
                )}
                {opening.salary_min && opening.salary_max && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Briefcase className="w-3.5 h-3.5" />₹{(opening.salary_min / 100000).toFixed(1)}L – ₹{(opening.salary_max / 100000).toFixed(1)}L
                  </div>
                )}
                {(opening.experience_min || opening.experience_max) && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5" />
                    {opening.experience_min || 0}–{opening.experience_max || '?'} yrs exp
                  </div>
                )}
                {opening.required_skills && (
                  <div className="text-muted-foreground truncate">
                    Skills: {opening.required_skills}
                  </div>
                )}
              </div>
              {opening.description && (
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{opening.description}</p>
              )}
              {/* Mini candidate list */}
              {candidates.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-foreground mb-1.5">Recent Candidates</p>
                  <div className="flex flex-wrap gap-2">
                    {candidates.slice(0, 6).map(c => (
                      <Badge key={c.id} variant="outline" className="text-[10px] font-normal">
                        {c.full_name}
                      </Badge>
                    ))}
                    {candidates.length > 6 && (
                      <Badge variant="secondary" className="text-[10px]">+{candidates.length - 6} more</Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
};

export default JobOpeningsTable;
