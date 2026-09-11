import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Search, Filter, X, CalendarIcon, Save, BookmarkCheck,
  ChevronDown, User, Users as UsersIcon,
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { PROSPECT_STATUS_LABELS, type Prospect, type ProspectStatus } from '@/hooks/useProspects';
import { PIPELINE_STAGES, STATUS_TO_PIPELINE, getStatusesForPipelineStage, type PipelineStage } from '@/components/prospects/ProspectTagSystem';
import { SavedViewsManager } from '@/components/search/SavedViewsManager';

export interface ProspectFilterState {
  search: string;
  pipelineStage: string;
  status: string;
  source: string;
  assignedUser: string;
  city: string;
  state: string;
  country: string;
  priority: string;
  tags: string[];
  dateFrom: Date | null;
  dateTo: Date | null;
  scope: 'my' | 'team' | 'all';
  showClosed: boolean;
  lastActivityDays: string;
  statusTab?: string;
}

const DEFAULT_FILTERS: ProspectFilterState = {
  search: '',
  pipelineStage: 'all',
  status: 'all',
  source: 'all',
  assignedUser: 'all',
  city: 'all',
  state: 'all',
  country: 'all',
  priority: 'all',
  tags: [],
  dateFrom: null,
  dateTo: null,
  scope: 'all',
  showClosed: false,
  lastActivityDays: 'all',
};

const CLOSED_STATUSES: ProspectStatus[] = ['converted_to_lead', 'not_interested', 'do_not_call'];

interface ProspectListFiltersProps {
  filters: ProspectFilterState;
  onFiltersChange: (filters: ProspectFilterState) => void;
  prospects: Prospect[];
  users: { id: string; full_name: string; role?: string }[];
  isAdmin: boolean;
  isManager?: boolean;
  currentUserId?: string;
  currentUserRole?: string;
}

export const ProspectListFilters: React.FC<ProspectListFiltersProps> = ({
  filters,
  onFiltersChange,
  prospects,
  users,
  isAdmin,
  isManager = false,
  currentUserId,
  currentUserRole,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const update = <K extends keyof ProspectFilterState>(key: K, value: ProspectFilterState[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  // Derived filter options from data
  const uniqueCities = useMemo(() => {
    const cities = prospects.map(p => p.city).filter((c): c is string => !!c && c.trim() !== '');
    return [...new Set(cities)].sort();
  }, [prospects]);

  const uniqueStates = useMemo(() => {
    const states = prospects.map(p => (p as any).state).filter((c): c is string => !!c && c.trim() !== '');
    return [...new Set(states)].sort();
  }, [prospects]);

  const uniqueCountries = useMemo(() => {
    const countries = prospects.map(p => (p as any).country).filter((c): c is string => !!c && c.trim() !== '');
    return [...new Set(countries)].sort();
  }, [prospects]);

  const uniqueTags = useMemo(() => {
    const tags = prospects.flatMap(p => p.tags || []);
    return [...new Set(tags)].sort();
  }, [prospects]);

  const salesUsers = useMemo(() => {
    return users.filter(u =>
      ['sales_executive', 'sales_manager', 'branch_manager', 'admin', 'tenant_admin', 'lead_partner'].includes(u.role || '')
    );
  }, [users]);

  // Active filter count
  const activeCount = useMemo(() => {
    let count = 0;
    if (filters.search) count++;
    if (filters.pipelineStage !== 'all') count++;
    if (filters.status !== 'all') count++;
    if (filters.source !== 'all') count++;
    if (filters.assignedUser !== 'all') count++;
    if (filters.city !== 'all') count++;
    if (filters.state !== 'all') count++;
    if (filters.country !== 'all') count++;
    if (filters.priority !== 'all') count++;
    if (filters.tags.length > 0) count++;
    if (filters.dateFrom || filters.dateTo) count++;
    if (filters.lastActivityDays !== 'all') count++;
    if (filters.showClosed) count++;
    if (filters.scope !== 'all') count++;
    return count;
  }, [filters]);

  const clearAll = () => onFiltersChange({ ...DEFAULT_FILTERS });

  // For SavedViewsManager integration
  const currentFiltersRecord = useMemo(() => {
    const record: Record<string, any> = {};
    if (filters.search) record._search = filters.search;
    if (filters.status !== 'all') record.status = { operator: 'equals', value: filters.status };
    if (filters.source !== 'all') record.source = { operator: 'equals', value: filters.source };
    if (filters.assignedUser !== 'all') record.assignedUser = { operator: 'equals', value: filters.assignedUser };
    if (filters.city !== 'all') record.city = { operator: 'equals', value: filters.city };
    if (filters.state !== 'all') record.state = { operator: 'equals', value: filters.state };
    if (filters.country !== 'all') record.country = { operator: 'equals', value: filters.country };
    if (filters.priority !== 'all') record.priority = { operator: 'equals', value: filters.priority };
    if (filters.tags.length > 0) record.tags = { operator: 'in', value: filters.tags };
    if (filters.dateFrom) record.dateFrom = { operator: 'gte', value: filters.dateFrom.toISOString() };
    if (filters.dateTo) record.dateTo = { operator: 'lte', value: filters.dateTo.toISOString() };
    if (filters.scope !== 'all') record.scope = { operator: 'equals', value: filters.scope };
    if (filters.showClosed) record.showClosed = { operator: 'equals', value: true };
    if (filters.lastActivityDays !== 'all') record.lastActivityDays = { operator: 'equals', value: filters.lastActivityDays };
    return record;
  }, [filters]);

  const handleApplyView = (viewFilters: Record<string, any>) => {
    const newFilters = { ...DEFAULT_FILTERS };
    if (viewFilters._search) newFilters.search = viewFilters._search;
    Object.entries(viewFilters).forEach(([key, val]) => {
      if (key === '_search') return;
      if (val && typeof val === 'object' && 'value' in val) {
        switch (key) {
          case 'status': newFilters.status = val.value; break;
          case 'source': newFilters.source = val.value; break;
          case 'assignedUser': newFilters.assignedUser = val.value; break;
          case 'city': newFilters.city = val.value; break;
          case 'state': newFilters.state = val.value; break;
          case 'country': newFilters.country = val.value; break;
          case 'priority': newFilters.priority = val.value; break;
          case 'tags': newFilters.tags = val.value; break;
          case 'dateFrom': newFilters.dateFrom = new Date(val.value); break;
          case 'dateTo': newFilters.dateTo = new Date(val.value); break;
          case 'scope': newFilters.scope = val.value; break;
          case 'showClosed': newFilters.showClosed = val.value; break;
          case 'lastActivityDays': newFilters.lastActivityDays = val.value; break;
        }
      }
    });
    onFiltersChange(newFilters);
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        {/* Row 1: Search + Primary Filters */}
        <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
          <div className="flex-1 relative min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, mobile, contact, email..."
              value={filters.search}
              onChange={e => update('search', e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={filters.pipelineStage} onValueChange={v => {
            update('pipelineStage', v);
            if (v !== 'all') update('status', 'all'); // reset granular when stage selected
          }}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Stages" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stages</SelectItem>
              {PIPELINE_STAGES.map(s => (
                <SelectItem key={s.key} value={s.key}>{s.emoji} {s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.status} onValueChange={v => update('status', v)}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {Object.entries(PROSPECT_STATUS_LABELS)
                .filter(([key]) => {
                  if (filters.pipelineStage !== 'all') {
                    return STATUS_TO_PIPELINE[key as ProspectStatus] === filters.pipelineStage;
                  }
                  return true;
                })
                .map(([v, l]) => (
                  <SelectItem key={v} value={v}>{l}</SelectItem>
                ))}
            </SelectContent>
          </Select>

          {(isAdmin || isManager) && (
            <Select value={filters.assignedUser} onValueChange={v => update('assignedUser', v)}>
              <SelectTrigger className="w-[170px]">
                <SelectValue placeholder="Assigned User" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="_unassigned">⚠️ Unassigned</SelectItem>
                {salesUsers.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={filters.source} onValueChange={v => update('source', v)}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Sources" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              <SelectItem value="manual">Manual Entry</SelectItem>
              <SelectItem value="ai_auto_discovery">AI Discovery</SelectItem>
              <SelectItem value="excel_upload">Excel Upload</SelectItem>
              <SelectItem value="csv_upload">CSV Upload</SelectItem>
              <SelectItem value="chrome_extension">Chrome Extension</SelectItem>
              <SelectItem value="campaign">Campaign</SelectItem>
              <SelectItem value="api">API</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="gap-1 h-10"
          >
            <Filter className="w-4 h-4" />
            Advanced
            {activeCount > 0 && (
              <Badge variant="secondary" className="ml-1 text-xs h-5 px-1.5">{activeCount}</Badge>
            )}
            <ChevronDown className={cn("w-3 h-3 transition-transform", showAdvanced && "rotate-180")} />
          </Button>

          {activeCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAll} className="gap-1 text-muted-foreground h-10">
              <X className="w-4 h-4" />
              Clear All
            </Button>
          )}

          <SavedViewsManager
            module="prospects"
            currentFilters={currentFiltersRecord}
            onApplyView={handleApplyView}
          />
        </div>

        {/* Row 2: Scope + Closed Toggle */}
        <div className="flex items-center gap-4 flex-wrap">
          {(isAdmin || isManager) && (
            <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-0.5">
              <Button
                variant={filters.scope === 'my' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 text-xs px-3"
                onClick={() => update('scope', 'my')}
              >
                <User className="w-3 h-3 mr-1" />
                My Data
              </Button>
              {(isAdmin || isManager) && (
                <Button
                  variant={filters.scope === 'team' ? 'default' : 'ghost'}
                  size="sm"
                  className="h-7 text-xs px-3"
                  onClick={() => update('scope', 'team')}
                >
                  <UsersIcon className="w-3 h-3 mr-1" />
                  Team
                </Button>
              )}
              {isAdmin && (
                <Button
                  variant={filters.scope === 'all' ? 'default' : 'ghost'}
                  size="sm"
                  className="h-7 text-xs px-3"
                  onClick={() => update('scope', 'all')}
                >
                  All Data
                </Button>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Switch
              id="show-closed"
              checked={filters.showClosed}
              onCheckedChange={v => update('showClosed', v)}
            />
            <Label htmlFor="show-closed" className="text-xs text-muted-foreground cursor-pointer">
              Show Converted / Not Interested / DNC
            </Label>
          </div>
        </div>

        {/* Row 3: Advanced Filters */}
        {showAdvanced && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-3 border-t border-border">
            {/* City */}
            <Select value={filters.city} onValueChange={v => update('city', v)}>
              <SelectTrigger>
                <SelectValue placeholder="All Cities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                {uniqueCities.map(city => (
                  <SelectItem key={city} value={city}>{city}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* State */}
            <Select value={filters.state} onValueChange={v => update('state', v)}>
              <SelectTrigger>
                <SelectValue placeholder="All States" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All States</SelectItem>
                {uniqueStates.map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Country */}
            <Select value={filters.country} onValueChange={v => update('country', v)}>
              <SelectTrigger>
                <SelectValue placeholder="All Countries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Countries</SelectItem>
                {uniqueCountries.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Priority */}
            <Select value={filters.priority} onValueChange={v => update('priority', v)}>
              <SelectTrigger>
                <SelectValue placeholder="All Priorities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="urgent">🔴 Urgent</SelectItem>
                <SelectItem value="high">🟠 High</SelectItem>
                <SelectItem value="medium">🟡 Medium</SelectItem>
                <SelectItem value="low">🟢 Low</SelectItem>
              </SelectContent>
            </Select>

            {/* Tags */}
            <Select
              value={filters.tags.length > 0 ? filters.tags[0] : 'all'}
              onValueChange={v => update('tags', v === 'all' ? [] : [v])}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Tags" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tags</SelectItem>
                {uniqueTags.map(tag => (
                  <SelectItem key={tag} value={tag}>{tag}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Date From */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "justify-start text-left font-normal h-10",
                    !filters.dateFrom && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {filters.dateFrom ? format(filters.dateFrom, 'dd MMM yyyy') : 'From Date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={filters.dateFrom || undefined}
                  onSelect={d => update('dateFrom', d || null)}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>

            {/* Date To */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "justify-start text-left font-normal h-10",
                    !filters.dateTo && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {filters.dateTo ? format(filters.dateTo, 'dd MMM yyyy') : 'To Date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={filters.dateTo || undefined}
                  onSelect={d => update('dateTo', d || null)}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>

            {/* Last Activity */}
            <Select value={filters.lastActivityDays} onValueChange={v => update('lastActivityDays', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Last Activity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any Activity</SelectItem>
                <SelectItem value="1">Today</SelectItem>
                <SelectItem value="7">Last 7 Days</SelectItem>
                <SelectItem value="30">Last 30 Days</SelectItem>
                <SelectItem value="90">Last 90 Days</SelectItem>
                <SelectItem value="inactive">No Activity (90+ Days)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Active filter pills */}
        {activeCount > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {filters.search && (
              <Badge variant="secondary" className="text-xs gap-1">
                Search: "{filters.search}"
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('search', '')} />
              </Badge>
            )}
            {filters.pipelineStage !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1">
                Stage: {PIPELINE_STAGES.find(s => s.key === filters.pipelineStage)?.label || filters.pipelineStage}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('pipelineStage', 'all')} />
              </Badge>
            )}
            {filters.status !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1">
                Status: {PROSPECT_STATUS_LABELS[filters.status as ProspectStatus] || filters.status}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('status', 'all')} />
              </Badge>
            )}
            {filters.assignedUser !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1">
                Assigned: {filters.assignedUser === '_unassigned' ? 'Unassigned' : salesUsers.find(u => u.id === filters.assignedUser)?.full_name || filters.assignedUser}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('assignedUser', 'all')} />
              </Badge>
            )}
            {filters.source !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1">
                Source: {filters.source}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('source', 'all')} />
              </Badge>
            )}
            {filters.city !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1">
                City: {filters.city}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('city', 'all')} />
              </Badge>
            )}
            {filters.state !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1">
                State: {filters.state}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('state', 'all')} />
              </Badge>
            )}
            {filters.country !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1">
                Country: {filters.country}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('country', 'all')} />
              </Badge>
            )}
            {filters.priority !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1">
                Priority: {filters.priority}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('priority', 'all')} />
              </Badge>
            )}
            {filters.tags.length > 0 && (
              <Badge variant="secondary" className="text-xs gap-1">
                Tags: {filters.tags.join(', ')}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('tags', [])} />
              </Badge>
            )}
            {(filters.dateFrom || filters.dateTo) && (
              <Badge variant="secondary" className="text-xs gap-1">
                Date: {filters.dateFrom ? format(filters.dateFrom, 'dd MMM') : '...'} – {filters.dateTo ? format(filters.dateTo, 'dd MMM') : '...'}
                <X className="w-3 h-3 cursor-pointer" onClick={() => { update('dateFrom', null); update('dateTo', null); }} />
              </Badge>
            )}
            {filters.lastActivityDays !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1">
                Activity: {filters.lastActivityDays === 'inactive' ? 'Inactive 90+' : `Last ${filters.lastActivityDays}d`}
                <X className="w-3 h-3 cursor-pointer" onClick={() => update('lastActivityDays', 'all')} />
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Filter logic — applies ProspectFilterState to Prospect[]
export function applyProspectFilters(prospects: Prospect[], filters: ProspectFilterState, currentUserId?: string): Prospect[] {
  return prospects.filter(p => {
    // Search
    if (filters.search) {
      const q = filters.search.toLowerCase().trim();
      const matchesSearch =
        (p.business_name?.toLowerCase() || '').includes(q) ||
        (p.mobile || '').includes(q) ||
        (p.contact_person?.toLowerCase() || '').includes(q) ||
        (p.email?.toLowerCase() || '').includes(q) ||
        (p.city?.toLowerCase() || '').includes(q);
      if (!matchesSearch) return false;
    }

    // Hide closed/converted statuses unless showClosed is toggled ON or an explicit closed status filter is selected
    const isExplicitClosedFilter =
      filters.status === 'converted_to_lead' ||
      filters.statusTab === 'converted_to_lead' ||
      (filters.status !== 'all' && CLOSED_STATUSES.includes(filters.status as ProspectStatus));

    if (!filters.showClosed && !isExplicitClosedFilter && (CLOSED_STATUSES.includes(p.status) || p.is_converted || !!p.converted_lead_id)) {
      return false;
    }

    // Pipeline Stage
    if (filters.pipelineStage !== 'all') {
      const stageStatuses = getStatusesForPipelineStage(filters.pipelineStage as PipelineStage);
      if (!stageStatuses.includes(p.status)) return false;
    }

    // Status
    if (filters.status !== 'all' && p.status !== filters.status) return false;

    // Source
    if (filters.source !== 'all' && p.source !== filters.source) return false;

    // Assigned User — supports multi-user assignment via junction table
    if (filters.assignedUser !== 'all') {
      if (filters.assignedUser === '_unassigned') {
        const hasAssignment = p.assigned_to || (p.prospect_assignments && p.prospect_assignments.length > 0);
        if (hasAssignment) return false;
      } else {
        const directMatch = p.assigned_to === filters.assignedUser;
        const junctionMatch = p.prospect_assignments?.some(a => a.user_id === filters.assignedUser);
        if (!directMatch && !junctionMatch) return false;
      }
    }

    // City
    if (filters.city !== 'all' && p.city !== filters.city) return false;
    if (filters.state !== 'all' && (p as any).state !== filters.state) return false;
    if (filters.country !== 'all' && (p as any).country !== filters.country) return false;

    // Priority (from AI score)
    if (filters.priority !== 'all') {
      const scorePriority = p.ai_score !== null
        ? (p.ai_score >= 80 ? 'urgent' : p.ai_score >= 60 ? 'high' : p.ai_score >= 40 ? 'medium' : 'low')
        : (p.call_list?.priority || 'low');
      if (scorePriority !== filters.priority) return false;
    }

    // Tags
    if (filters.tags.length > 0) {
      const prospectTags = p.tags || [];
      if (!filters.tags.some(t => prospectTags.includes(t))) return false;
    }

    // Date range
    if (filters.dateFrom) {
      const created = new Date(p.created_at);
      if (created < filters.dateFrom) return false;
    }
    if (filters.dateTo) {
      const created = new Date(p.created_at);
      const endOfDay = new Date(filters.dateTo);
      endOfDay.setHours(23, 59, 59, 999);
      if (created > endOfDay) return false;
    }

    // Last activity
    if (filters.lastActivityDays !== 'all') {
      const lastActivity = p.last_call_date || p.updated_at;
      const lastDate = new Date(lastActivity);
      const now = new Date();
      const daysDiff = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

      if (filters.lastActivityDays === 'inactive') {
        if (daysDiff < 90) return false;
      } else {
        const days = parseInt(filters.lastActivityDays);
        if (daysDiff > days) return false;
      }
    }

    // Scope — handled at data-fetching level, but double-check here
    if (filters.scope === 'my' && currentUserId) {
      const isAssigned = p.assigned_to === currentUserId;
      const isCreator = p.created_by_user_id === currentUserId;
      const isJunctionAssigned = p.prospect_assignments?.some(a => a.user_id === currentUserId);
      if (!isAssigned && !isCreator && !isJunctionAssigned) return false;
    }

    return true;
  });
}

export { DEFAULT_FILTERS };
