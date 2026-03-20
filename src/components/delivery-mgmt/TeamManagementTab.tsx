import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useDeliveryTeams } from '@/hooks/useDeliveryTeams';
import { Plus, Users, UserPlus, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const TEAM_TYPES = [
  { value: 'it_support', label: 'IT Support' },
  { value: 'cloud_operations', label: 'Cloud Operations' },
  { value: 'software_development', label: 'Software Development' },
  { value: 'field_service', label: 'Field Service' },
  { value: 'other', label: 'Other' },
];

const TeamManagementTab: React.FC = () => {
  const { teams, teamMembers, createTeam, addMember, removeMember } = useDeliveryTeams();
  const [showCreate, setShowCreate] = useState(false);
  const [showAddMember, setShowAddMember] = useState<string | null>(null);
  const [form, setForm] = useState({ team_name: '', team_type: 'it_support', description: '' });
  const [memberForm, setMemberForm] = useState({ user_id: '', role: 'engineer' });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['all-profiles-for-teams'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, email').order('full_name');
      return data || [];
    },
  });

  const handleCreateTeam = () => {
    createTeam.mutate(form as any, {
      onSuccess: () => {
        setShowCreate(false);
        setForm({ team_name: '', team_type: 'it_support', description: '' });
      },
    });
  };

  const handleAddMember = () => {
    if (!showAddMember || !memberForm.user_id) return;
    addMember.mutate({ team_id: showAddMember, user_id: memberForm.user_id, role: memberForm.role }, {
      onSuccess: () => {
        setShowAddMember(null);
        setMemberForm({ user_id: '', role: 'engineer' });
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Delivery Teams</h2>
        <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1" />Create Team</Button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {teams.map(team => {
          const members = teamMembers.filter(m => m.team_id === team.id);
          return (
            <Card key={team.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">{team.team_name}</CardTitle>
                  <Badge variant="outline" className="text-[10px]">
                    {TEAM_TYPES.find(t => t.value === team.team_type)?.label}
                  </Badge>
                </div>
                {team.description && <p className="text-xs text-muted-foreground">{team.description}</p>}
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><Users className="h-3 w-3" />{members.length} members</span>
                  <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setShowAddMember(team.id)}>
                    <UserPlus className="h-3 w-3 mr-1" />Add
                  </Button>
                </div>
                {members.map(m => (
                  <div key={m.id} className="flex items-center justify-between p-1.5 rounded bg-muted/50 text-xs">
                    <div>
                      <span className="font-medium">{m.user_name}</span>
                      <Badge variant="secondary" className="ml-2 text-[9px]">{m.role}</Badge>
                    </div>
                    <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => removeMember.mutate(m.id)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
                {team.lead_name && <p className="text-[10px] text-muted-foreground">Lead: {team.lead_name}</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Create Team Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Team</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Team Name</Label><Input value={form.team_name} onChange={e => setForm(f => ({ ...f, team_name: e.target.value }))} /></div>
            <div>
              <Label>Type</Label>
              <Select value={form.team_type} onValueChange={v => setForm(f => ({ ...f, team_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TEAM_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button onClick={handleCreateTeam} disabled={!form.team_name}>Create</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Member Dialog */}
      <Dialog open={!!showAddMember} onOpenChange={() => setShowAddMember(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Team Member</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>User</Label>
              <Select value={memberForm.user_id} onValueChange={v => setMemberForm(f => ({ ...f, user_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                <SelectContent>{allUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name} ({u.email})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Role</Label>
              <Select value={memberForm.role} onValueChange={v => setMemberForm(f => ({ ...f, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="engineer">Engineer</SelectItem>
                  <SelectItem value="lead">Lead</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter><Button onClick={handleAddMember} disabled={!memberForm.user_id}>Add Member</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TeamManagementTab;
