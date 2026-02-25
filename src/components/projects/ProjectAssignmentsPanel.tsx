import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useProjectAssignments } from '@/hooks/useProjectAssignments';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole } from '@/types/crm';
import { Users, Plus, X, UserPlus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface ProjectAssignmentsPanelProps {
  projectId: string;
  projectManagerId: string;
}

const ProjectAssignmentsPanel: React.FC<ProjectAssignmentsPanelProps> = ({ projectId, projectManagerId }) => {
  const { assignments, assignedUserIds, assignUsers } = useProjectAssignments(projectId);
  const { activeUsers } = useUsers();
  const { role, tenantId, user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const canManageAssignments = isManagerRole(role) || user?.id === projectManagerId;

  const handleOpen = () => {
    setSelectedIds([...assignedUserIds]);
    setIsOpen(true);
  };

  const handleSave = () => {
    if (!tenantId) return;
    assignUsers.mutate(
      { projectId, userIds: selectedIds, tenantId },
      { onSuccess: () => setIsOpen(false) }
    );
  };

  const toggleUser = (userId: string) => {
    setSelectedIds(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  return (
    <Card>
      <CardHeader className="py-3 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            Assigned Users ({assignments.length})
          </CardTitle>
          {canManageAssignments && (
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={handleOpen}>
                  <UserPlus className="h-3.5 w-3.5 mr-1" />Manage
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-sm">
                <DialogHeader>
                  <DialogTitle>Manage Assignments</DialogTitle>
                </DialogHeader>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {activeUsers.map(u => (
                    <label
                      key={u.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedIds.includes(u.id)}
                        onCheckedChange={() => toggleUser(u.id)}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{u.full_name}</p>
                      </div>
                      {u.id === projectManagerId && (
                        <Badge variant="secondary" className="text-[10px] ml-auto shrink-0">PM</Badge>
                      )}
                    </label>
                  ))}
                </div>
                <Button onClick={handleSave} disabled={assignUsers.isPending} className="w-full">
                  Save Assignments
                </Button>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        {assignments.length === 0 ? (
          <p className="text-xs text-muted-foreground">No users assigned yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {assignments.map(a => (
              <Badge key={a.id} variant="outline" className="text-xs gap-1">
                {a.profile?.full_name || 'Unknown'}
                {a.user_id === projectManagerId && <span className="text-muted-foreground">(PM)</span>}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProjectAssignmentsPanel;
