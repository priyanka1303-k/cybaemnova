import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2, Plus, X } from 'lucide-react';
import { EnhancedUser } from '@/hooks/useEnhancedUsers';
import { useEnhancedUsers } from '@/hooks/useEnhancedUsers';
import { useAuth } from '@/contexts/AuthContext';
import RoleSearchSelect from '@/components/settings/RoleSearchSelect';

interface Role {
  id: string;
  role_key: string;
  role_name: string;
}

interface EditUserFormProps {
  selectedUser: EnhancedUser;
  setSelectedUser: (user: EnhancedUser) => void;
  availableRoles: Role[];
  users: EnhancedUser[];
  teams: { id: string; name: string }[];
  onSave: () => Promise<void>;
  onCancel: () => void;
  isSaving: boolean;
}

const EditUserForm: React.FC<EditUserFormProps> = ({
  selectedUser, setSelectedUser, availableRoles, users, teams, onSave, onCancel, isSaving
}) => {
  const { getUserSecondaryRoles, addSecondaryRole, removeSecondaryRole } = useEnhancedUsers();
  const { user: currentUser, refreshRoles } = useAuth();
  const [secondaryRoles, setSecondaryRoles] = useState<{ id: string; role_id: string; role_name?: string }[]>([]);
  const [loadingSecondary, setLoadingSecondary] = useState(true);
  const [addingRole, setAddingRole] = useState(false);
  const [newSecondaryRoleKey, setNewSecondaryRoleKey] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const roles = await getUserSecondaryRoles(selectedUser.id);
        setSecondaryRoles(roles);
      } catch {
        // ignore
      }
      setLoadingSecondary(false);
    };
    load();
  }, [selectedUser.id]);

  const handleAddSecondaryRole = async () => {
    const role = availableRoles.find(r => r.role_key === newSecondaryRoleKey);
    if (!role) return;
    
    // Don't add if already primary role or already added
    if (selectedUser.role === newSecondaryRoleKey) return;
    if (secondaryRoles.some(sr => sr.role_id === role.id)) return;

    setAddingRole(true);
    try {
      await addSecondaryRole.mutateAsync({ userId: selectedUser.id, roleId: role.id });
      setSecondaryRoles(prev => [...prev, { id: crypto.randomUUID(), role_id: role.id, role_name: role.role_name }]);
      setNewSecondaryRoleKey('');
      // Refresh current user's roles if editing self
      if (currentUser?.id === selectedUser.id) {
        await refreshRoles();
      }
    } catch {
      // error handled in mutation
    }
    setAddingRole(false);
  };

  const handleRemoveSecondaryRole = async (srId: string) => {
    try {
      await removeSecondaryRole.mutateAsync(srId);
      setSecondaryRoles(prev => prev.filter(r => r.id !== srId));
      // Refresh current user's roles if editing self
      if (currentUser?.id === selectedUser.id) {
        await refreshRoles();
      }
    } catch {
      // error handled in mutation
    }
  };

  // Filter available roles for secondary - exclude primary role and already assigned
  const secondaryRoleOptions = availableRoles.filter(r => {
    if (r.role_key === selectedUser.role) return false;
    if (secondaryRoles.some(sr => sr.role_id === r.id)) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Full Name</Label>
          <Input
            value={selectedUser.full_name}
            onChange={(e) => setSelectedUser({ ...selectedUser, full_name: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Mobile</Label>
          <Input
            value={selectedUser.mobile || ''}
            onChange={(e) => setSelectedUser({ ...selectedUser, mobile: e.target.value })}
          />
        </div>
      </div>
      
      {/* Primary Role */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Primary Role</Label>
          <RoleSearchSelect
            roles={availableRoles}
            value={selectedUser.role || 'sales_executive'}
            onValueChange={(val) => setSelectedUser({ ...selectedUser, role: val })}
            placeholder="Search & select role..."
          />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select
            value={selectedUser.user_status || 'active'}
            onValueChange={(val: any) => setSelectedUser({ ...selectedUser, user_status: val })}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="disabled">Disabled</SelectItem>
              <SelectItem value="exit">Exit</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Additional / Secondary Roles */}
      <div className="space-y-2">
        <Label>Additional Roles</Label>
        <p className="text-xs text-muted-foreground">Assign multiple roles to combine permissions across modules.</p>
        {loadingSecondary ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
            <Loader2 className="h-3 w-3 animate-spin" /> Loading roles...
          </div>
        ) : (
          <>
            {secondaryRoles.length > 0 && (
              <div className="flex flex-wrap gap-2 py-1">
                {secondaryRoles.map(sr => (
                  <Badge key={sr.id} variant="secondary" className="gap-1 pr-1">
                    {sr.role_name || sr.role_id}
                    <button
                      onClick={() => handleRemoveSecondaryRole(sr.id)}
                      className="ml-1 rounded-full hover:bg-muted p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
            {secondaryRoleOptions.length > 0 && (
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <RoleSearchSelect
                    roles={secondaryRoleOptions}
                    value={newSecondaryRoleKey}
                    onValueChange={setNewSecondaryRoleKey}
                    placeholder="Select additional role..."
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAddSecondaryRole}
                  disabled={!newSecondaryRoleKey || addingRole}
                >
                  {addingRole ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Pod</Label>
          <Select
            value={selectedUser.pod || 'india'}
            onValueChange={(val: any) => setSelectedUser({ ...selectedUser, pod: val })}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="india">India</SelectItem>
              <SelectItem value="global">Global</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Team</Label>
          <Select
            value={selectedUser.primary_team_id || 'none'}
            onValueChange={(val) => setSelectedUser({ ...selectedUser, primary_team_id: val === 'none' ? null : val })}
          >
            <SelectTrigger><SelectValue placeholder="Select team" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {teams.map((team) => (
                <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Reports To</Label>
        <Select
          value={selectedUser.reports_to || 'none'}
          onValueChange={(val) => setSelectedUser({ ...selectedUser, reports_to: val === 'none' ? null : val })}
        >
          <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            {users.filter(u => u.id !== selectedUser.id && u.user_status === 'active').map((user) => (
              <SelectItem key={user.id} value={user.id}>{user.full_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button onClick={onSave} disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Save Changes
        </Button>
      </DialogFooter>
    </div>
  );
};

export default EditUserForm;
