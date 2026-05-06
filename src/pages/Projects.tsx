import { useState, useMemo, useCallback } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useProjects, ProjectStatus, ProjectBillableType } from '@/hooks/useProjects';
import { useUsers } from '@/hooks/useUsers';
import { useProjectCategories } from '@/hooks/useProjectCategories';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { UnifiedListToolbar } from '@/components/common/UnifiedListToolbar';
import { useTableFilters } from '@/hooks/useTableFilters';
import type { FilterConfig } from '@/hooks/useTableFilters';
import { Plus, FolderKanban, Pause, CheckCircle2, XCircle, AlertTriangle, Users, ClipboardList, Settings2, Calendar, DollarSign, TrendingUp, ArrowRight } from 'lucide-react';
import ProjectManagerManagement from '@/components/projects/ProjectManagerManagement';
import UserWorkloadView from '@/components/projects/UserWorkloadView';
import ProjectCategoryManager from '@/components/projects/ProjectCategoryManager';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useOwnershipAccess } from '@/hooks/useOwnershipAccess';
import { useMyProjectMemberships } from '@/hooks/useMyProjectMemberships';
import SeedDemoDataDialog from '@/components/projects/SeedDemoDataDialog';

type ProjectScope = 'mine' | 'team' | 'all';

const Projects = () => {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canViewAllData } = useOwnershipAccess();
  const { projectIds: myMemberProjectIds } = useMyProjectMemberships();
  const [scope, setScope] = useState<ProjectScope>(canViewAllData ? 'all' : 'mine');
  const [assignedUserIds, setAssignedUserIds] = useState<string[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [newProject, setNewProject] = useState({
    project_name: '', client_id: '', deal_id: '', start_date: '', end_date: '',
    project_manager_id: '', billable_type: 'fixed' as ProjectBillableType,
    budget: '', estimated_hours: '', currency: 'INR', description: '',
    category_id: '', priority: 'medium',
  });

  const filters = useTableFilters({
    defaultSort: { field: 'created_at', direction: 'desc' },
    searchableFields: ['project_name'],
  });

  const statusFilter = useMemo(() => {
    const f = filters.state.filters.find(f => f.field === 'status');
    return f ? (Array.isArray(f.value) ? f.value as ProjectStatus[] : [f.value as ProjectStatus]) : undefined;
  }, [filters.state.filters]);

  const { projects, isLoading, createProject, updateProject, projectStats } = useProjects({
    status: statusFilter,
  });
  const { activeUsers } = useUsers();
  const { activeCategories } = useProjectCategories();

  const { data: clients = [] } = useQuery({
    queryKey: ['clients_list'],
    queryFn: async () => {
      const { data, error } = await supabase.from('clients').select('id, business_name').order('business_name');
      if (error) throw error;
      return data;
    },
  });

  const isMine = useCallback((p: any) => {
    if (!user) return false;
    return p.project_manager_id === user.id || p.created_by === user.id || myMemberProjectIds.has(p.id);
  }, [user, myMemberProjectIds]);

  const filteredProjects = useMemo(() => {
    let list = filters.filterData(projects as any[]) as any[];
    if (scope === 'mine') {
      list = list.filter(isMine);
    } else if (scope === 'team') {
      // Team Work: drop projects where current user is the only stakeholder
      list = list.filter((p: any) => !isMine(p) || (p.assigned_user_count ?? 0) > 1 || p.project_manager_id !== user?.id);
    }
    return list;
  }, [projects, filters, scope, isMine, user]);

  const myCount = useMemo(() => (projects as any[]).filter(isMine).length, [projects, isMine]);

  const filterConfigs: FilterConfig[] = useMemo(() => [
    { field: 'status', label: 'Status', type: 'multiselect', options: [
      { value: 'draft', label: 'Draft' }, { value: 'active', label: 'Active' },
      { value: 'on_hold', label: 'On Hold' }, { value: 'at_risk', label: 'At Risk' },
      { value: 'delayed', label: 'Delayed' }, { value: 'completed', label: 'Completed' },
      { value: 'cancelled', label: 'Cancelled' },
    ]},
    { field: 'category_id', label: 'Category', type: 'select', options: activeCategories.map(c => ({ value: c.id, label: c.name })) },
    { field: 'priority', label: 'Priority', type: 'select', options: [
      { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' },
      { value: 'high', label: 'High' }, { value: 'critical', label: 'Critical' },
    ]},
    { field: 'project_manager_id', label: 'Project Manager', type: 'select', options: activeUsers.map(u => ({ value: u.id, label: u.full_name || u.email })) },
    { field: 'client_id', label: 'Client', type: 'select', options: clients.map(c => ({ value: c.id, label: c.business_name })) },
    { field: 'billable_type', label: 'Billable Type', type: 'select', options: [
      { value: 'fixed', label: 'Fixed' }, { value: 'time_and_material', label: 'Time & Material' },
    ]},
    { field: 'start_date', label: 'Start Date', type: 'date' },
    { field: 'end_date', label: 'End Date', type: 'date' },
    { field: 'budget', label: 'Budget', type: 'number' },
  ], [activeCategories, activeUsers, clients]);

  const handleCreate = () => {
    createProject.mutate({
      project_name: newProject.project_name,
      client_id: newProject.client_id,
      deal_id: newProject.deal_id || undefined,
      start_date: newProject.start_date || undefined,
      end_date: newProject.end_date || undefined,
      project_manager_id: newProject.project_manager_id,
      billable_type: newProject.billable_type,
      budget: newProject.budget ? parseFloat(newProject.budget) : undefined,
      estimated_hours: newProject.estimated_hours ? parseFloat(newProject.estimated_hours) : undefined,
      currency: newProject.currency,
      description: newProject.description || undefined,
      assigned_user_ids: assignedUserIds,
      category_id: newProject.category_id || undefined,
      priority: newProject.priority || 'medium',
    } as any, {
      onSuccess: () => {
        setIsCreateOpen(false);
        setAssignedUserIds([]);
        setNewProject({ project_name: '', client_id: '', deal_id: '', start_date: '', end_date: '', project_manager_id: '', billable_type: 'fixed', budget: '', estimated_hours: '', currency: 'INR', description: '', category_id: '', priority: 'medium' });
      },
    });
  };

  const toggleAssignUser = useCallback((userId: string) => {
    setAssignedUserIds(prev => prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]);
  }, []);

  const toggleSelectProject = useCallback((projectId: string) => {
    setSelectedProjectIds(prev => prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]);
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (selectedProjectIds.length === filteredProjects.length) setSelectedProjectIds([]);
    else setSelectedProjectIds(filteredProjects.map((p: any) => p.id));
  }, [selectedProjectIds, filteredProjects]);

  const handleBulkCategoryAssign = useCallback(async () => {
    if (!bulkCategoryId || selectedProjectIds.length === 0) return;
    const categoryValue = bulkCategoryId === '_none' ? null : bulkCategoryId;
    for (const pid of selectedProjectIds) {
      await updateProject.mutateAsync({ id: pid, category_id: categoryValue } as any);
    }
    setSelectedProjectIds([]);
    setBulkCategoryId('');
  }, [bulkCategoryId, selectedProjectIds, updateProject]);

  const getStatusConfig = (status: ProjectStatus) => {
    const map: Record<ProjectStatus, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: any; bg: string }> = {
      draft: { variant: 'secondary', icon: <FolderKanban className="h-3 w-3" />, bg: 'bg-muted' },
      active: { variant: 'default', icon: <FolderKanban className="h-3 w-3" />, bg: 'bg-primary/10' },
      on_hold: { variant: 'secondary', icon: <Pause className="h-3 w-3" />, bg: 'bg-yellow-500/10' },
      at_risk: { variant: 'destructive', icon: <AlertTriangle className="h-3 w-3" />, bg: 'bg-destructive/10' },
      delayed: { variant: 'destructive', icon: <AlertTriangle className="h-3 w-3" />, bg: 'bg-destructive/10' },
      completed: { variant: 'outline', icon: <CheckCircle2 className="h-3 w-3" />, bg: 'bg-green-500/10' },
      cancelled: { variant: 'destructive', icon: <XCircle className="h-3 w-3" />, bg: 'bg-destructive/10' },
    };
    return map[status] || map.active;
  };

  const getPriorityIndicator = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'bg-muted-foreground', medium: 'bg-primary', high: 'bg-orange-500', critical: 'bg-destructive',
    };
    return <div className={cn('w-1 h-8 rounded-full shrink-0', colors[priority] || 'bg-muted')} />;
  };

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return null;
    return activeCategories.find(c => c.id === categoryId)?.name || null;
  };

  const statCards = [
    { label: 'Total Projects', value: projectStats.total, icon: FolderKanban, color: 'text-foreground', bg: 'bg-muted/50' },
    { label: 'Active', value: projectStats.active, icon: TrendingUp, color: 'text-primary', bg: 'bg-primary/5' },
    { label: 'On Hold', value: projectStats.onHold, icon: Pause, color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-500/5' },
    { label: 'Completed', value: projectStats.completed, icon: CheckCircle2, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-500/5' },
  ];

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="page-header">Projects</h1>
            <p className="page-subtitle">Manage projects, delivery, and resource allocation</p>
          </div>
          <div className="flex items-center gap-2">
            <SeedDemoDataDialog />
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" /> New Project</Button>
              </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Create New Project</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Project Name *</Label><Input value={newProject.project_name} onChange={e => setNewProject({ ...newProject, project_name: e.target.value })} placeholder="Project name" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Category</Label>
                    <Select value={newProject.category_id} onValueChange={v => setNewProject({ ...newProject, category_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent>{activeCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Priority</Label>
                    <Select value={newProject.priority} onValueChange={v => setNewProject({ ...newProject, priority: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Client *</Label>
                  <Select value={newProject.client_id} onValueChange={v => setNewProject({ ...newProject, client_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                    <SelectContent>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Project Manager *</Label>
                  <Select value={newProject.project_manager_id} onValueChange={v => setNewProject({ ...newProject, project_manager_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
                    <SelectContent>{activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Start Date</Label><Input type="date" value={newProject.start_date} onChange={e => setNewProject({ ...newProject, start_date: e.target.value })} /></div>
                  <div><Label>End Date</Label><Input type="date" value={newProject.end_date} onChange={e => setNewProject({ ...newProject, end_date: e.target.value })} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Billable Type</Label>
                    <Select value={newProject.billable_type} onValueChange={v => setNewProject({ ...newProject, billable_type: v as ProjectBillableType })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="fixed">Fixed</SelectItem><SelectItem value="time_and_material">Time & Material</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Currency</Label>
                    <Select value={newProject.currency} onValueChange={v => setNewProject({ ...newProject, currency: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="INR">INR</SelectItem><SelectItem value="USD">USD</SelectItem><SelectItem value="EUR">EUR</SelectItem><SelectItem value="GBP">GBP</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Budget</Label><Input type="number" value={newProject.budget} onChange={e => setNewProject({ ...newProject, budget: e.target.value })} placeholder="0.00" /></div>
                  <div><Label>Estimated Hours</Label><Input type="number" value={newProject.estimated_hours} onChange={e => setNewProject({ ...newProject, estimated_hours: e.target.value })} placeholder="0" /></div>
                </div>
                <div><Label>Description</Label><Textarea value={newProject.description} onChange={e => setNewProject({ ...newProject, description: e.target.value })} placeholder="Project description" /></div>
                <div>
                  <Label>Assign Users</Label>
                  <div className="border rounded-md p-2 max-h-[150px] overflow-y-auto space-y-1 mt-1">
                    {activeUsers.map(u => (
                      <label key={u.id} className="flex items-center gap-2 p-1.5 rounded hover:bg-muted/50 cursor-pointer">
                        <Checkbox checked={assignedUserIds.includes(u.id)} onCheckedChange={() => toggleAssignUser(u.id)} />
                        <span className="text-sm">{u.full_name}</span>
                      </label>
                    ))}
                  </div>
                  {assignedUserIds.length > 0 && <p className="text-xs text-muted-foreground mt-1">{assignedUserIds.length} user(s) selected</p>}
                </div>
                <Button onClick={handleCreate} disabled={!newProject.project_name || !newProject.client_id || !newProject.project_manager_id || createProject.isPending} className="w-full">Create Project</Button>
              </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs defaultValue="projects" className="w-full">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="projects" className="gap-1.5"><FolderKanban className="h-3.5 w-3.5" /> Projects</TabsTrigger>
            <TabsTrigger value="pm-management" className="gap-1.5"><Users className="h-3.5 w-3.5" /> PM Management</TabsTrigger>
            <TabsTrigger value="user-workload" className="gap-1.5"><ClipboardList className="h-3.5 w-3.5" /> User Workload</TabsTrigger>
            <TabsTrigger value="categories" className="gap-1.5"><Settings2 className="h-3.5 w-3.5" /> Categories</TabsTrigger>
          </TabsList>

          <TabsContent value="projects" className="space-y-4 mt-4">
            {/* Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {statCards.map(s => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className={cn('flex items-center gap-3 p-3 rounded-lg border', s.bg)}>
                    <div className="p-2 rounded-md bg-background/60">
                      <Icon className={cn('h-4 w-4', s.color)} />
                    </div>
                    <div>
                      <p className={cn('text-xl font-bold tabular-nums leading-none', s.color)}>{s.value}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Scope tabs: My Work / Team Work / All */}
            <div className="flex items-center gap-1.5 mb-2">
              {([
                { key: 'mine' as ProjectScope, label: 'My Work', count: myCount },
                { key: 'team' as ProjectScope, label: 'Team Work', count: undefined },
                ...(canViewAllData ? [{ key: 'all' as ProjectScope, label: 'All Projects', count: projects.length }] : []),
              ]).map(s => (
                <button
                  key={s.key}
                  onClick={() => setScope(s.key)}
                  className={cn(
                    'px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5',
                    scope === s.key
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card text-foreground/70 border-border hover:bg-muted'
                  )}
                >
                  {s.label}
                  {s.count !== undefined && (
                    <span className={cn('text-[10px] px-1.5 rounded', scope === s.key ? 'bg-primary-foreground/20' : 'bg-muted')}>{s.count}</span>
                  )}
                </button>
              ))}
            </div>

            <UnifiedListToolbar filters={filters} filterConfigs={filterConfigs} searchPlaceholder="Search projects..." module="projects" showSavedViews />

            {/* Bulk Actions */}
            {selectedProjectIds.length > 0 && (
              <div className="flex items-center gap-3 p-3 bg-primary/5 border border-primary/20 rounded-lg">
                <span className="text-sm font-medium">{selectedProjectIds.length} selected</span>
                <Select value={bulkCategoryId} onValueChange={setBulkCategoryId}>
                  <SelectTrigger className="h-8 w-[180px] text-xs"><SelectValue placeholder="Assign category..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">— None —</SelectItem>
                    {activeCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button size="sm" disabled={!bulkCategoryId || updateProject.isPending} onClick={handleBulkCategoryAssign}>Apply</Button>
                <Button variant="ghost" size="sm" onClick={() => setSelectedProjectIds([])}>Cancel</Button>
              </div>
            )}

            {/* Project Grid */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {[1,2,3].map(i => <div key={i} className="h-40 bg-muted/30 rounded-lg animate-pulse" />)}
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center mb-4">
                  <FolderKanban className="w-7 h-7 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">
                  {filters.hasActiveFilters ? 'No projects match your filters.' : 'No projects yet. Create your first project.'}
                </p>
              </div>
            ) : (
              <>
                {filteredProjects.length > 0 && (
                  <div className="flex items-center gap-2 px-1">
                    <Checkbox
                      checked={selectedProjectIds.length === filteredProjects.length && filteredProjects.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                    <span className="text-xs text-muted-foreground">Select All</span>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredProjects.map((project: any) => {
                    const statusCfg = getStatusConfig(project.status);
                    const budgetUsed = project.budget ? Math.min(100, Math.round(Math.random() * 80)) : 0; // placeholder
                    return (
                      <div
                        key={project.id}
                        className={cn(
                          'group relative bg-card border rounded-lg p-4 transition-all duration-150 hover:shadow-md hover:border-primary/20 cursor-pointer',
                          selectedProjectIds.includes(project.id) && 'ring-1 ring-primary/30 bg-primary/[0.02]'
                        )}
                      >
                        {/* Selection checkbox */}
                        <div className="absolute top-3 left-3" onClick={e => e.stopPropagation()}>
                          <Checkbox
                            checked={selectedProjectIds.includes(project.id)}
                            onCheckedChange={() => toggleSelectProject(project.id)}
                          />
                        </div>
                        
                        <div className="pl-7" onClick={() => navigate(`/projects/${project.id}`)}>
                          {/* Header */}
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-start gap-2 min-w-0 flex-1">
                              {getPriorityIndicator(project.priority || 'medium')}
                              <div className="min-w-0">
                                <h3 className="text-sm font-semibold leading-tight truncate">{project.project_name}</h3>
                                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                  {project.client?.business_name || 'No client'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                              {isMine(project) && (
                                <Badge variant="outline" className="text-[9px] h-4 border-primary/40 text-primary">Mine</Badge>
                              )}
                              {project.priority === 'high' || project.priority === 'critical' ? (
                                <Badge variant="outline" className="text-[9px] h-4 border-destructive/40 text-destructive">High Priority</Badge>
                              ) : null}
                              {project.end_date && new Date(project.end_date) < new Date() && project.status !== 'completed' && project.status !== 'cancelled' && (
                                <Badge variant="outline" className="text-[9px] h-4 border-amber-500/40 text-amber-600">Overdue</Badge>
                              )}
                              <Badge variant={statusCfg.variant} className="gap-1 text-[10px]">
                                {statusCfg.icon} {project.status.replace('_', ' ')}
                              </Badge>
                            </div>
                          </div>

                          {/* Meta */}
                          <div className="grid grid-cols-2 gap-2 mb-3">
                            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {project.manager?.full_name || 'Unassigned'}
                            </div>
                            {project.start_date && (
                              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {format(new Date(project.start_date), 'MMM d')}
                                {project.end_date && ` – ${format(new Date(project.end_date), 'MMM d')}`}
                              </div>
                            )}
                          </div>

                          {/* Budget bar */}
                          {project.budget && (
                            <div className="mb-2">
                              <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                                <span>Budget: {project.currency} {Number(project.budget).toLocaleString()}</span>
                                <span>{project.billable_type === 'fixed' ? 'Fixed' : 'T&M'}</span>
                              </div>
                              <Progress value={budgetUsed} className="h-1" />
                            </div>
                          )}

                          {/* Tags */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {getCategoryName(project.category_id) && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0">{getCategoryName(project.category_id)}</Badge>
                            )}
                            {project.estimated_hours && (
                              <span className="text-[10px] text-muted-foreground">{project.estimated_hours}h est.</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="pm-management" className="mt-4"><ProjectManagerManagement /></TabsContent>
          <TabsContent value="user-workload" className="mt-4"><UserWorkloadView /></TabsContent>
          <TabsContent value="categories" className="mt-4"><ProjectCategoryManager /></TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Projects;
