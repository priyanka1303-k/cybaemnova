import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useRoleGovernance } from '@/hooks/useRoleGovernance';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useEnhancedUsers } from '@/hooks/useEnhancedUsers';
import { Clock, Plus, Loader2, XCircle, AlertTriangle, CheckCircle } from 'lucide-react';
import { format, isPast, isFuture, isWithinInterval } from 'date-fns';

export const TemporaryRoleSection: React.FC = () => {
  const { temporaryAssignments, assignTemporaryRole, revokeTemporaryRole } = useRoleGovernance();
  const { activeRoles } = useAccessControl();
  const { users } = useEnhancedUsers();
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    userId: '',
    tempRoleId: '',
    startDatetime: '',
    endDatetime: '',
    reason: '',
  });

  const activeUsers = users.filter(u => u.user_status === 'active' || !u.user_status);

  const getAssignmentStatus = (assignment: typeof temporaryAssignments[0]) => {
    const now = new Date();
    const start = new Date(assignment.start_datetime);
    const end = new Date(assignment.end_datetime);

    if (!assignment.is_active) {
      return { label: 'Expired/Revoked', color: 'bg-gray-100 text-gray-800', icon: XCircle };
    }
    if (isPast(end)) {
      return { label: 'Expired', color: 'bg-red-100 text-red-800', icon: AlertTriangle };
    }
    if (isFuture(start)) {
      return { label: 'Scheduled', color: 'bg-blue-100 text-blue-800', icon: Clock };
    }
    if (isWithinInterval(now, { start, end })) {
      return { label: 'Active', color: 'bg-green-100 text-green-800', icon: CheckCircle };
    }
    return { label: 'Unknown', color: 'bg-gray-100 text-gray-800', icon: Clock };
  };

  const handleAssign = async () => {
    const selectedUser = activeUsers.find(u => u.id === formData.userId);
    if (!selectedUser) return;

    await assignTemporaryRole.mutateAsync({
      userId: formData.userId,
      tempRoleId: formData.tempRoleId,
      originalRoleKey: selectedUser.role || 'sales_executive',
      startDatetime: new Date(formData.startDatetime).toISOString(),
      endDatetime: new Date(formData.endDatetime).toISOString(),
      reason: formData.reason,
    });

    setAssignDialogOpen(false);
    setFormData({ userId: '', tempRoleId: '', startDatetime: '', endDatetime: '', reason: '' });
  };

  const handleRevoke = async (assignmentId: string) => {
    await revokeTemporaryRole.mutateAsync(assignmentId);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Temporary Role Assignments
            </CardTitle>
            <CardDescription>
              Assign temporary roles that auto-expire after the specified period
            </CardDescription>
          </div>
          <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Assign Temporary Role
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Assign Temporary Role</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>User *</Label>
                  <Select value={formData.userId} onValueChange={(val) => setFormData({ ...formData, userId: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select user" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeUsers.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name} ({user.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Temporary Role *</Label>
                  <Select value={formData.tempRoleId} onValueChange={(val) => setFormData({ ...formData, tempRoleId: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeRoles.map((role) => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.role_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Date & Time *</Label>
                    <Input
                      type="datetime-local"
                      value={formData.startDatetime}
                      onChange={(e) => setFormData({ ...formData, startDatetime: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End Date & Time *</Label>
                    <Input
                      type="datetime-local"
                      value={formData.endDatetime}
                      onChange={(e) => setFormData({ ...formData, endDatetime: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Reason</Label>
                  <Input
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    placeholder="e.g., Acting manager during leave"
                  />
                </div>

                <div className="p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                  <p className="text-sm text-yellow-800">
                    <strong>Note:</strong> The temporary role will override the user's primary role during the specified period.
                    Access will automatically revert after expiry.
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleAssign} 
                  disabled={
                    assignTemporaryRole.isPending || 
                    !formData.userId || 
                    !formData.tempRoleId ||
                    !formData.startDatetime ||
                    !formData.endDatetime
                  }
                >
                  {assignTemporaryRole.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Assign Role
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {temporaryAssignments.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No temporary role assignments</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Temporary Role</TableHead>
                <TableHead>Original Role</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {temporaryAssignments.map((assignment) => {
                const status = getAssignmentStatus(assignment);
                const StatusIcon = status.icon;
                return (
                  <TableRow key={assignment.id}>
                    <TableCell className="font-medium">{assignment.user_name}</TableCell>
                    <TableCell>{assignment.temp_role_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {assignment.original_role_key.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div>{format(new Date(assignment.start_datetime), 'MMM d, yyyy HH:mm')}</div>
                      <div className="text-muted-foreground">to {format(new Date(assignment.end_datetime), 'MMM d, yyyy HH:mm')}</div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[150px] truncate">
                      {assignment.reason || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge className={status.color}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {assignment.is_active && !isPast(new Date(assignment.end_datetime)) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevoke(assignment.id)}
                          disabled={revokeTemporaryRole.isPending}
                        >
                          <XCircle className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default TemporaryRoleSection;
