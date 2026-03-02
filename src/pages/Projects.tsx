import { useState, useMemo, useCallback } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useProjects, ProjectStatus, ProjectBillableType } from '@/hooks/useProjects';
import { useUsers } from '@/hooks/useUsers';
import { useProjectCategories } from '@/hooks/useProjectCategories';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { UnifiedListToolbar } from '@/components/common/UnifiedListToolbar';
import { useTableFilters } from '@/hooks/useTableFilters';
import type { FilterConfig } from '@/hooks/useTableFilters';
import { Plus, FolderKanban, Pause, CheckCircle2, XCircle, AlertTriangle, Users, ClipboardList, Settings2 } from 'lucide-react';
import ProjectManagerManagement from '@/components/projects/ProjectManagerManagement';
import UserWorkloadView from '@/components/projects/UserWorkloadView';
import ProjectCategoryManager from '@/components/projects/ProjectCategoryManager';

import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const Projects = () => {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const navigate = useNavigate();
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

  const filteredProjects = useMemo(() => {
    return filters.filterData(projects as any[]) as any[];
  }, [projects, filters]);

  const filterConfigs: FilterConfig[] = useMemo(() => [
    {
      field: 'status',
      label: 'Status',
      type: 'multiselect',
      options: [
        { value: 'draft', label: 'Draft' },
        { value: 'active', label: 'Active' },
        { value: 'on_hold', label: 'On Hold' },
        { value: 'at_risk', label: 'At Risk' },
        { value: 'delayed', label: 'Delayed' },
        { value: 'completed', label: 'Completed' },
        { value: 'cancelled', label: 'Cancelled' },
      ],
    },
    {
      field: 'category_id',
      label: 'Category',
      type: 'select',
      options: activeCategories.map(c => ({ value: c.id, label: c.name })),
    },
    {
      field: 'priority',
      label: 'Priority',
      type: 'select',
      options: [
        { value: 'low', label: 'Low' },
        { value: 'medium', label: 'Medium' },
        { value: 'high', label: 'High' },
        { value: 'critical', label: 'Critical' },
      ],
    },
    {
      field: 'project_manager_id',
      label: 'Project Manager',
      type: 'select',
      options: activeUsers.map(u => ({ value: u.id, label: u.full_name || u.email })),
    },
    {
      field: 'client_id',
      label: 'Client',
      type: 'select',
      options: clients.map(c => ({ value: c.id, label: c.business_name })),
    },
    {
      field: 'billable_type',
      label: 'Billable Type',
      type: 'select',
      options: [
        { value: 'fixed', label: 'Fixed' },
        { value: 'time_and_material', label: 'Time & Material' },
      ],
    },
    {
      field: 'start_date',
      label: 'Start Date',
      type: 'date',
    },
    {
      field: 'end_date',
      label: 'End Date',
      type: 'date',
    },
    {
      field: 'budget',
      label: 'Budget',
      type: 'number',
    },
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
    setAssignedUserIds(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  }, []);

  const toggleSelectProject = useCallback((projectId: string) => {
    setSelectedProjectIds(prev =>
      prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]
    );
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (selectedProjectIds.length === filteredProjects.length) {
      setSelectedProjectIds([]);
    } else {
      setSelectedProjectIds(filteredProjects.map((p: any) => p.id));
    }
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

  const getStatusBadge = (status: ProjectStatus) => {
    const map: Record<ProjectStatus, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: any }> = {
      draft: { variant: 'secondary', icon: <FolderKanban className="h-3 w-3" /> },
      active: { variant: 'default', icon: <FolderKanban className="h-3 w-3" /> },
      on_hold: { variant: 'secondary', icon: <Pause className="h-3 w-3" /> },
      at_risk: { variant: 'destructive', icon: <AlertTriangle className="h-3 w-3" /> },
      delayed: { variant: 'destructive', icon: <AlertTriangle className="h-3 w-3" /> },
      completed: { variant: 'outline', icon: <CheckCircle2 className="h-3 w-3" /> },
      cancelled: { variant: 'destructive', icon: <XCircle className="h-3 w-3" /> },
    };
    const { variant, icon } = map[status] || map.active;
    return <Badge variant={variant} className="gap-1">{icon} {status.replace('_', ' ')}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'bg-muted text-muted-foreground',
      medium: 'bg-primary/10 text-primary',
      high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
      critical: 'bg-destructive/10 text-destructive',
    };
    return <Badge variant="outline" className={`text-[10px] px-1.5 ${colors[priority] || ''}`}>{priority}</Badge>;
  };

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return null;
    return activeCategories.find(c => c.id === categoryId)?.name || null;
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Projects</h1>
            <p className="text-muted-foreground">Manage projects, tasks, and time tracking</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" /> New Project</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Create New Project</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Project Name *</Label><Input value={newProject.project_name} onChange={e => setNewProject({ ...newProject, project_name: e.target.value })} placeholder="Project name" /></div>
                <div className="grid grid-cols-2 gap-4">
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
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Start Date</Label><Input type="date" value={newProject.start_date} onChange={e => setNewProject({ ...newProject, start_date: e.target.value })} /></div>
                  <div><Label>End Date</Label><Input type="date" value={newProject.end_date} onChange={e => setNewProject({ ...newProject, end_date: e.target.value })} /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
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
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Budget</Label><Input type="number" value={newProject.budget} onChange={e => setNewProject({ ...newProject, budget: e.target.value })} placeholder="0.00" /></div>
                  <div><Label>Estimated Hours</Label><Input type="number" value={newProject.estimated_hours} onChange={e => setNewProject({ ...newProject, estimated_hours: e.target.value })} placeholder="0" /></div>
                </div>
                <div><Label>Description</Label><Textarea value={newProject.description} onChange={e => setNewProject({ ...newProject, description: e.target.value })} placeholder="Project description" /></div>
                <div>
                  <Label>Assign Users</Label>
                  <div className="border rounded-md p-2 max-h-[150px] overflow-y-auto space-y-1 mt-1">
                    {activeUsers.map(u => (
                      <label key={u.id} className="flex items-center gap-2 p-1.5 rounded hover:bg-muted/50 cursor-pointer">
                        <Checkbox
                          checked={assignedUserIds.includes(u.id)}
                          onCheckedChange={() => toggleAssignUser(u.id)}
                        />
                        <span className="text-sm">{u.full_name}</span>
                      </label>
                    ))}
                  </div>
                  {assignedUserIds.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">{assignedUserIds.length} user(s) selected</p>
                  )}
                </div>
                <Button onClick={handleCreate} disabled={!newProject.project_name || !newProject.client_id || !newProject.project_manager_id || createProject.isPending} className="w-full">Create Project</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="projects" className="w-full">
          <TabsList>
            <TabsTrigger value="projects" className="gap-1.5">
              <FolderKanban className="h-3.5 w-3.5" /> Projects
            </TabsTrigger>
            <TabsTrigger value="pm-management" className="gap-1.5">
              <Users className="h-3.5 w-3.5" /> PM Management
            </TabsTrigger>
            <TabsTrigger value="user-workload" className="gap-1.5">
              <ClipboardList className="h-3.5 w-3.5" /> User Workload
            </TabsTrigger>
            <TabsTrigger value="categories" className="gap-1.5">
              <Settings2 className="h-3.5 w-3.5" /> Categories
            </TabsTrigger>
          </TabsList>

          <TabsContent value="projects" className="space-y-6 mt-4">
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total', value: projectStats.total, color: '' },
                { label: 'Active', value: projectStats.active, color: 'text-blue-500' },
                { label: 'On Hold', value: projectStats.onHold, color: 'text-yellow-500' },
                { label: 'Completed', value: projectStats.completed, color: 'text-green-500' },
              ].map(s => (
                <Card key={s.label}>
                  <CardContent className="pt-4">
                    <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                    <p className="text-muted-foreground text-sm">{s.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Unified Filters */}
            <UnifiedListToolbar
              filters={filters}
              filterConfigs={filterConfigs}
              searchPlaceholder="Search projects..."
              module="projects"
              showSavedViews
            />

            {/* Project List */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Project List</CardTitle>
                  {filteredProjects.length > 0 && (
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground">
                      <Checkbox
                        checked={selectedProjectIds.length === filteredProjects.length && filteredProjects.length > 0}
                        onCheckedChange={toggleSelectAll}
                      />
                      Select All
                    </label>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {/* Bulk Action Bar */}
                {selectedProjectIds.length > 0 && (
                  <div className="mb-4 p-3 bg-muted/60 border rounded-lg flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium">{selectedProjectIds.length} selected</span>
                    <Select value={bulkCategoryId} onValueChange={setBulkCategoryId}>
                      <SelectTrigger className="h-8 w-[180px] text-xs"><SelectValue placeholder="Assign category..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="_none">— None —</SelectItem>
                        {activeCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button size="sm" disabled={!bulkCategoryId || updateProject.isPending} onClick={handleBulkCategoryAssign}>
                      Apply
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedProjectIds([])}>Cancel</Button>
                  </div>
                )}
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading projects...</div>
                ) : filteredProjects.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    {filters.hasActiveFilters ? 'No projects match your filters.' : 'No projects found. Create your first project.'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredProjects.map((project: any) => (
                      <div
                        key={project.id}
                        className="flex items-center gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                      >
                        <Checkbox
                          checked={selectedProjectIds.includes(project.id)}
                          onCheckedChange={() => toggleSelectProject(project.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="flex-1 flex items-center justify-between" onClick={() => navigate(`/projects/${project.id}`)}>
                          <div className="space-y-1">
                            <h3 className="font-medium">{project.project_name}</h3>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground flex-wrap">
                              <span>{project.client?.business_name || 'No client'}</span>
                              <span>•</span>
                              <span>PM: {project.manager?.full_name || 'Unassigned'}</span>
                              {project.start_date && (
                                <><span>•</span><span>{format(new Date(project.start_date), 'MMM d, yyyy')}</span></>
                              )}
                              {getCategoryName(project.category_id) && (
                                <><span>•</span><Badge variant="outline" className="text-[10px] px-1.5 py-0">{getCategoryName(project.category_id)}</Badge></>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {project.priority && getPriorityBadge(project.priority)}
                            <Badge variant="outline" className="text-xs">{project.billable_type.replace('_', ' & ')}</Badge>
                            {getStatusBadge(project.status)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pm-management" className="mt-4">
            <ProjectManagerManagement />
          </TabsContent>
          <TabsContent value="user-workload" className="mt-4">
            <UserWorkloadView />
          </TabsContent>
          <TabsContent value="categories" className="mt-4">
            <ProjectCategoryManager />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Projects;
