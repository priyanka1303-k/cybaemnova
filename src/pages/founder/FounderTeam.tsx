import React, { useState } from 'react';
import FounderLayout from '@/components/layout/FounderLayout';
import { useTeamManagement, TeamMember } from '@/hooks/useTeamManagement';
import { useServices } from '@/hooks/useServices';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Loader2, Edit2, Users, DollarSign, Building2 } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { MultiSelect } from '@/components/ui/multi-select';

const statusColors: Record<string, string> = {
  active: 'bg-success/10 text-success',
  pip: 'bg-warning/10 text-warning',
  exit: 'bg-destructive/10 text-destructive',
  inactive: 'bg-muted text-muted-foreground',
};

const FounderTeam: React.FC = () => {
  const { teamMembers, isLoading, updateTeamMember } = useTeamManagement();
  const { services } = useServices();
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [formData, setFormData] = useState({
    salary: '',
    pod: '',
    services_owned: [] as string[],
    reports_to: '',
    employee_status: '',
    start_date: '',
    employee_title: '',
  });

  const handleEdit = (member: TeamMember) => {
    setEditingMember(member);
    setFormData({
      salary: member.salary?.toString() || '',
      pod: member.pod || '',
      services_owned: member.services_owned || [],
      reports_to: member.reports_to || '',
      employee_status: member.employee_status || 'active',
      start_date: member.start_date || '',
      employee_title: member.employee_title || '',
    });
  };

  const handleSave = async () => {
    if (!editingMember) return;
    
    await updateTeamMember.mutateAsync({
      id: editingMember.id,
      salary: formData.salary ? parseFloat(formData.salary) : null,
      pod: (formData.pod as 'india' | 'global') || null,
      services_owned: formData.services_owned.length > 0 ? formData.services_owned : null,
      reports_to: formData.reports_to || null,
      employee_status: (formData.employee_status as TeamMember['employee_status']) || 'active',
      start_date: formData.start_date || null,
      employee_title: formData.employee_title || null,
    });
    
    setEditingMember(null);
  };

  const serviceOptions = services.map(s => ({ value: s.id, label: s.name }));
  const managerOptions = teamMembers
    .filter(m => m.role === 'admin' || m.role === 'branch_manager')
    .map(m => ({ value: m.id, label: m.full_name }));

  // Calculate stats
  const totalSalary = teamMembers.reduce((sum, m) => sum + (m.salary || 0), 0);
  const activeCount = teamMembers.filter(m => m.employee_status === 'active').length;
  const pipCount = teamMembers.filter(m => m.employee_status === 'pip').length;
  const indiaCount = teamMembers.filter(m => m.pod === 'india').length;
  const globalCount = teamMembers.filter(m => m.pod === 'global').length;

  return (
    <FounderLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Team Management</h1>
        <p className="text-muted-foreground">Manage employees, roles, and reporting hierarchy</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{activeCount}</p>
              <p className="text-xs text-muted-foreground">Active Employees</p>
            </div>
          </div>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning/10 rounded-lg">
              <Users className="w-5 h-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold">{pipCount}</p>
              <p className="text-xs text-muted-foreground">On PIP</p>
            </div>
          </div>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Building2 className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{indiaCount} / {globalCount}</p>
              <p className="text-xs text-muted-foreground">India / Global</p>
            </div>
          </div>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-500/10 rounded-lg">
              <DollarSign className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{formatCurrency(totalSalary)}</p>
              <p className="text-xs text-muted-foreground">Total Salary</p>
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Title / Role</TableHead>
                <TableHead>Pod</TableHead>
                <TableHead>Reports To</TableHead>
                <TableHead>Services Owned</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Salary</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teamMembers.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{member.full_name}</p>
                      <p className="text-xs text-muted-foreground">{member.email}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{member.employee_title || '-'}</p>
                      <p className="text-xs text-muted-foreground capitalize">{member.role?.replace('_', ' ')}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    {member.pod ? (
                      <Badge variant="outline" className="capitalize">{member.pod}</Badge>
                    ) : '-'}
                  </TableCell>
                  <TableCell className="text-sm">{member.reports_to_name || '-'}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {member.services_owned?.slice(0, 2).map((serviceId) => {
                        const service = services.find(s => s.id === serviceId);
                        return service ? (
                          <Badge key={serviceId} variant="secondary" className="text-xs">
                            {service.name}
                          </Badge>
                        ) : null;
                      })}
                      {(member.services_owned?.length || 0) > 2 && (
                        <Badge variant="secondary" className="text-xs">
                          +{member.services_owned!.length - 2}
                        </Badge>
                      )}
                      {!member.services_owned?.length && '-'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[member.employee_status || 'active']}>
                      {member.employee_status?.toUpperCase() || 'ACTIVE'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {member.salary ? formatCurrency(member.salary) : '-'}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(member)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingMember} onOpenChange={() => setEditingMember(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Team Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={formData.employee_title}
                  onChange={(e) => setFormData({ ...formData, employee_title: e.target.value })}
                  placeholder="e.g. Sales Lead"
                />
              </div>
              <div className="space-y-2">
                <Label>Salary</Label>
                <Input
                  type="number"
                  value={formData.salary}
                  onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                  placeholder="Monthly salary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Pod</Label>
                <Select value={formData.pod} onValueChange={(v) => setFormData({ ...formData, pod: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select pod" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="india">India</SelectItem>
                    <SelectItem value="global">Global</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={formData.employee_status} onValueChange={(v) => setFormData({ ...formData, employee_status: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="pip">PIP</SelectItem>
                    <SelectItem value="exit">Exit</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Reports To</Label>
              <Select value={formData.reports_to} onValueChange={(v) => setFormData({ ...formData, reports_to: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select manager" />
                </SelectTrigger>
                <SelectContent>
                  {managerOptions.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Services Owned</Label>
              <MultiSelect
                options={serviceOptions}
                selected={formData.services_owned}
                onChange={(vals) => setFormData({ ...formData, services_owned: vals })}
                placeholder="Select services"
              />
            </div>

            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingMember(null)}>Cancel</Button>
            <Button onClick={handleSave} disabled={updateTeamMember.isPending}>
              {updateTeamMember.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FounderLayout>
  );
};

export default FounderTeam;
