import { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useProjects, ProjectStatus, ProjectBillableType } from '@/hooks/useProjects';
import { useUsers } from '@/hooks/useUsers';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Search, FolderKanban, Pause, CheckCircle2, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const Projects = () => {
  const [statusFilter, setStatusFilter] = useState<ProjectStatus[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const navigate = useNavigate();
  const [newProject, setNewProject] = useState({
    project_name: '',
    client_id: '',
    deal_id: '',
    start_date: '',
    end_date: '',
    project_manager_id: '',
    billable_type: 'fixed' as ProjectBillableType,
    budget: '',
    estimated_hours: '',
    currency: 'INR',
    description: '',
  });

  const { projects, isLoading, createProject, projectStats } = useProjects({
    status: statusFilter.length > 0 ? statusFilter : undefined,
  });
  const { activeUsers } = useUsers();

  // Fetch clients for dropdown
  const { data: clients = [] } = useQuery({
    queryKey: ['clients_list'],
    queryFn: async () => {
      const { data, error } = await supabase.from('clients').select('id, business_name').order('business_name');
      if (error) throw error;
      return data;
    },
  });

  const filteredProjects = projects.filter(p =>
    p.project_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
    }, {
      onSuccess: () => {
        setIsCreateOpen(false);
        setNewProject({ project_name: '', client_id: '', deal_id: '', start_date: '', end_date: '', project_manager_id: '', billable_type: 'fixed', budget: '', estimated_hours: '', currency: 'INR', description: '' });
      },
    });
  };

  const getStatusBadge = (status: ProjectStatus) => {
    const map: Record<ProjectStatus, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: any }> = {
      active: { variant: 'default', icon: <FolderKanban className="h-3 w-3" /> },
      on_hold: { variant: 'secondary', icon: <Pause className="h-3 w-3" /> },
      completed: { variant: 'outline', icon: <CheckCircle2 className="h-3 w-3" /> },
      cancelled: { variant: 'destructive', icon: <XCircle className="h-3 w-3" /> },
    };
    const { variant, icon } = map[status];
    return <Badge variant={variant} className="gap-1">{icon} {status.replace('_', ' ')}</Badge>;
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
              <DialogHeader>
                <DialogTitle>Create New Project</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Project Name *</Label>
                  <Input value={newProject.project_name} onChange={e => setNewProject({ ...newProject, project_name: e.target.value })} placeholder="Project name" />
                </div>
                <div>
                  <Label>Client *</Label>
                  <Select value={newProject.client_id} onValueChange={v => setNewProject({ ...newProject, client_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                    <SelectContent>
                      {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Project Manager *</Label>
                  <Select value={newProject.project_manager_id} onValueChange={v => setNewProject({ ...newProject, project_manager_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
                    <SelectContent>
                      {activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Start Date</Label>
                    <Input type="date" value={newProject.start_date} onChange={e => setNewProject({ ...newProject, start_date: e.target.value })} />
                  </div>
                  <div>
                    <Label>End Date</Label>
                    <Input type="date" value={newProject.end_date} onChange={e => setNewProject({ ...newProject, end_date: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Billable Type</Label>
                    <Select value={newProject.billable_type} onValueChange={v => setNewProject({ ...newProject, billable_type: v as ProjectBillableType })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fixed">Fixed</SelectItem>
                        <SelectItem value="time_and_material">Time & Material</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Currency</Label>
                    <Select value={newProject.currency} onValueChange={v => setNewProject({ ...newProject, currency: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INR">INR</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Budget</Label>
                    <Input type="number" value={newProject.budget} onChange={e => setNewProject({ ...newProject, budget: e.target.value })} placeholder="0.00" />
                  </div>
                  <div>
                    <Label>Estimated Hours</Label>
                    <Input type="number" value={newProject.estimated_hours} onChange={e => setNewProject({ ...newProject, estimated_hours: e.target.value })} placeholder="0" />
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea value={newProject.description} onChange={e => setNewProject({ ...newProject, description: e.target.value })} placeholder="Project description" />
                </div>
                <Button onClick={handleCreate} disabled={!newProject.project_name || !newProject.client_id || !newProject.project_manager_id || createProject.isPending} className="w-full">
                  Create Project
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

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

        {/* Filters */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search projects..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
          </div>
          <Select value={statusFilter[0] || 'all'} onValueChange={v => setStatusFilter(v === 'all' ? [] : [v as ProjectStatus])}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Project List */}
        <Card>
          <CardHeader><CardTitle>Project List</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading projects...</div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No projects found. Create your first project.</div>
            ) : (
              <div className="space-y-3">
                {filteredProjects.map(project => (
                  <div
                    key={project.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/projects/${project.id}`)}
                  >
                    <div className="space-y-1">
                      <h3 className="font-medium">{project.project_name}</h3>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span>{project.client?.business_name || 'No client'}</span>
                        <span>•</span>
                        <span>PM: {project.manager?.full_name || 'Unassigned'}</span>
                        {project.start_date && (
                          <>
                            <span>•</span>
                            <span>{format(new Date(project.start_date), 'MMM d, yyyy')}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-xs">{project.billable_type.replace('_', ' & ')}</Badge>
                      {getStatusBadge(project.status)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default Projects;
