import React, { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DeliveryFilters } from '@/hooks/useDeliveryFilters';

interface AgileFilterBarProps {
  filters: DeliveryFilters;
  updateFilter: (key: keyof DeliveryFilters, value: string) => void;
  clearFilters: () => void;
  activeFilterCount: number;
  branches: { id: string; name: string }[];
  departments: { id: string; department_name: string }[];
  projects: { id: string; project_name: string }[];
  sprints: { id: string; sprint_name: string; sprint_status: string }[];
  assignees: { id: string; full_name: string }[];
  canFilterByBranch: boolean;
  canFilterByDepartment: boolean;
  canFilterByAssignee: boolean;
}

const STATUS_OPTIONS = [
  { id: 'active', label: 'Active' },
  { id: 'at_risk', label: 'At Risk' },
  { id: 'delayed', label: 'Delayed' },
  { id: 'on_hold', label: 'On Hold' },
  { id: 'completed', label: 'Completed' },
  { id: 'draft', label: 'Draft' },
];

const PRIORITY_OPTIONS = [
  { id: 'critical', label: 'Critical' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

const AgileFilterBar: React.FC<AgileFilterBarProps> = ({
  filters,
  updateFilter,
  clearFilters,
  activeFilterCount,
  branches,
  departments,
  projects,
  sprints,
  assignees,
  canFilterByBranch,
  canFilterByDepartment,
  canFilterByAssignee,
}) => {
  const [expanded, setExpanded] = useState(false);

  const renderSelect = (
    key: keyof DeliveryFilters,
    placeholder: string,
    value: string,
    options: { id: string; label: string }[],
  ) => (
    <Select value={value || 'all'} onValueChange={(v) => updateFilter(key, v === 'all' ? '' : v)}>
      <SelectTrigger className="h-8 text-xs w-[150px]">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{placeholder}</SelectItem>
        {options.map((opt) => (
          <SelectItem key={opt.id} value={opt.id}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const chipLabels: Record<string, string> = {};
  if (filters.branchId) chipLabels.branchId = `Branch: ${branches.find(b => b.id === filters.branchId)?.name || ''}`;
  if (filters.departmentId) chipLabels.departmentId = `Dept: ${departments.find(d => d.id === filters.departmentId)?.department_name || ''}`;
  if (filters.projectId) chipLabels.projectId = `Project: ${projects.find(p => p.id === filters.projectId)?.project_name || ''}`;
  if (filters.sprintId) chipLabels.sprintId = `Sprint: ${sprints.find(s => s.id === filters.sprintId)?.sprint_name || ''}`;
  if (filters.assigneeId) chipLabels.assigneeId = assignees.find(a => a.id === filters.assigneeId)?.full_name || '';
  if (filters.status) chipLabels.status = `Status: ${filters.status}`;
  if (filters.priority) chipLabels.priority = `Priority: ${filters.priority}`;

  const chips = Object.entries(chipLabels);

  return (
    <div className="bg-card border rounded-lg">
      <button
        className="w-full flex items-center justify-between px-4 py-2.5 text-sm"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-medium text-xs">Filters</span>
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="text-[10px] h-5 px-1.5">
              {activeFilterCount}
            </Badge>
          )}
        </div>
        {expanded ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
      </button>

      {expanded && (
        <div className="px-4 pb-3 border-t pt-3">
          <div className="flex flex-wrap gap-2">
            {canFilterByBranch && renderSelect('branchId', 'All Branches', filters.branchId, branches.map(b => ({ id: b.id, label: b.name })))}
            {canFilterByDepartment && renderSelect('departmentId', 'All Departments', filters.departmentId, departments.map(d => ({ id: d.id, label: d.department_name })))}
            {renderSelect('projectId', 'All Projects', filters.projectId, projects.map(p => ({ id: p.id, label: p.project_name })))}
            {renderSelect('sprintId', 'All Sprints', filters.sprintId, sprints.map(s => ({ id: s.id, label: s.sprint_name })))}
            {canFilterByAssignee && renderSelect('assigneeId', 'All Assignees', filters.assigneeId, assignees.map(a => ({ id: a.id, label: a.full_name || '' })))}
            {renderSelect('status', 'All Status', filters.status, STATUS_OPTIONS)}
            {renderSelect('priority', 'All Priority', filters.priority, PRIORITY_OPTIONS)}

            {activeFilterCount > 0 && (
              <Button variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground" onClick={clearFilters}>
                <X className="h-3 w-3 mr-1" />
                Clear all
              </Button>
            )}
          </div>

          {chips.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {chips.map(([key, label]) => (
                <Badge key={key} variant="outline" className="text-[10px] h-5 gap-1 pr-1">
                  {label}
                  <button className="hover:text-destructive" onClick={() => updateFilter(key as keyof DeliveryFilters, '')}>
                    <X className="h-2.5 w-2.5" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AgileFilterBar;
