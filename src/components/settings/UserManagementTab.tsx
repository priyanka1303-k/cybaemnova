import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useEnhancedUsers, EnhancedUser } from '@/hooks/useEnhancedUsers';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useTeamManagement } from '@/hooks/useTeamManagement';
import { Plus, MoreVertical, Loader2, Search, UserCheck, UserX, Trash2, RefreshCw, Edit, AlertCircle, KeyRound, Eye, EyeOff, RotateCcw, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  disabled: 'bg-yellow-100 text-yellow-800',
  exit: 'bg-red-100 text-red-800',
};

// Validation helper
const validateUserForm = (user: {
  email: string;
  password: string;
  full_name: string;
  role: string;
}) => {
  const errors: string[] = [];
  
  if (!user.full_name.trim()) {
    errors.push('Full name is required');
  } else if (user.full_name.trim().length < 2) {
    errors.push('Full name must be at least 2 characters');
  }
  
  if (!user.email.trim()) {
    errors.push('Email is required');
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
    errors.push('Please enter a valid email address');
  }
  
  if (!user.password) {
    errors.push('Password is required');
  } else if (user.password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }
  
  if (!user.role) {
    errors.push('Role is required');
  }
  
  return errors;
};

export const UserManagementTab: React.FC = () => {
  const { users, deletedUsers, isLoading, createUser, updateUser, disableUser, reactivateUser, softDeleteUser, restoreDeletedUser, permanentDeleteUser, refetch } = useEnhancedUsers();
  const { activeRoles } = useAccessControl();
  const { role: currentUserRole } = useAuth();
  useTeamManagement();

  // Filter super_admin role from dropdowns unless current user is super_admin
  const availableRoles = useMemo(() => {
    return activeRoles.filter(r => {
      if (r.role_key === 'super_admin' && currentUserRole !== 'super_admin') return false;
      return true;
    });
  }, [activeRoles, currentUserRole]);

  // Get teams from sales_teams
  const [teams, setTeams] = React.useState<{id: string; name: string}[]>([]);
  React.useEffect(() => {
    const fetchTeams = async () => {
      const { data } = await (await import('@/integrations/supabase/client')).supabase
        .from('sales_teams')
        .select('id, name')
        .eq('is_active', true);
      setTeams(data || []);
    };
    fetchTeams();
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [permanentDeleteDialogOpen, setPermanentDeleteDialogOpen] = useState(false);
  const [resetPasswordDialogOpen, setResetPasswordDialogOpen] = useState(false);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [selectedUser, setSelectedUser] = useState<EnhancedUser | null>(null);
  const [viewMode, setViewMode] = useState<'active' | 'deleted'>('active');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    full_name: '',
    mobile: '',
    role: 'sales_executive',
    pod: 'india',
    reports_to: '',
    primary_team_id: '',
    start_date: '',
  });

  // Active users for dropdowns (excluding deleted and disabled)
  const activeUsers = useMemo(() => 
    users.filter(u => u.user_status === 'active' && !u.is_deleted),
    [users]
  );

  const displayUsers = viewMode === 'deleted' ? deletedUsers : users;
  
  const filteredUsers = useMemo(() => displayUsers.filter(user => {
    const matchesSearch = user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.toLowerCase());
    const userStatus = user.user_status || (user.is_active === false ? 'disabled' : 'active');
    const matchesStatus = statusFilter === 'all' || userStatus === statusFilter;
    return matchesSearch && matchesStatus;
  }), [displayUsers, searchQuery, statusFilter]);

  const handleCreateUser = async () => {
    // Validate form
    const errors = validateUserForm(newUser);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }
    
    setValidationErrors([]);
    
    try {
      await createUser.mutateAsync(newUser);
      setCreateDialogOpen(false);
      setNewUser({
        email: '',
        password: '',
        full_name: '',
        mobile: '',
        role: 'sales_executive',
        pod: 'india',
        reports_to: '',
        primary_team_id: '',
        start_date: '',
      });
      // Refresh user list to ensure new user appears everywhere
      refetch();
    } catch (error) {
      // Error is handled in the mutation
    }
  };

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setValidationErrors([]);
      setNewUser({
        email: '',
        password: '',
        full_name: '',
        mobile: '',
        role: 'sales_executive',
        pod: 'india',
        reports_to: '',
        primary_team_id: '',
        start_date: '',
      });
    }
    setCreateDialogOpen(open);
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;
    try {
      await updateUser.mutateAsync({
        id: selectedUser.id,
        full_name: selectedUser.full_name,
        mobile: selectedUser.mobile,
        pod: selectedUser.pod,
        reports_to: selectedUser.reports_to,
        user_status: selectedUser.user_status,
        primary_team_id: selectedUser.primary_team_id,
        role: selectedUser.role,
      });
      setEditDialogOpen(false);
      setSelectedUser(null);
      refetch();
    } catch (error) {
      // Error handled in mutation
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    try {
      await softDeleteUser.mutateAsync(selectedUser.id);
      setDeleteDialogOpen(false);
      setSelectedUser(null);
      refetch();
    } catch (error) {
      // Error handled in mutation
    }
  };

  const handleRestoreUser = async () => {
    if (!selectedUser) return;
    try {
      await restoreDeletedUser.mutateAsync(selectedUser.id);
      setRestoreDialogOpen(false);
      setSelectedUser(null);
      refetch();
    } catch (error) {
      // Error handled in mutation
    }
  };

  const handlePermanentDelete = async () => {
    if (!selectedUser) return;
    try {
      await permanentDeleteUser.mutateAsync(selectedUser.id);
      setPermanentDeleteDialogOpen(false);
      setSelectedUser(null);
      refetch();
    } catch (error) {
      // Error handled in mutation
    }
  };

  const handleResetPassword = async () => {
    if (!selectedUser) return;
    if (resetPasswordValue.length < 8) {
      toast({ title: 'Password too short', description: 'Password must be at least 8 characters.', variant: 'destructive' });
      return;
    }
    if (resetPasswordValue !== resetPasswordConfirm) {
      toast({ title: 'Passwords do not match', description: 'Please ensure both passwords are the same.', variant: 'destructive' });
      return;
    }
    setIsResettingPassword(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      const { data, error } = await supabase.functions.invoke('password-reset', {
        body: { action: 'admin_reset', user_id: selectedUser.id, password: resetPasswordValue },
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (error || data?.error) {
        toast({ title: 'Reset Failed', description: error?.message || data?.error, variant: 'destructive' });
      } else {
        toast({ title: 'Password Reset', description: `Password for ${selectedUser.full_name} has been updated successfully.` });
        setResetPasswordDialogOpen(false);
        setResetPasswordValue('');
        setResetPasswordConfirm('');
        setSelectedUser(null);
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setIsResettingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">User Management</h3>
          <p className="text-sm text-muted-foreground">
            Manage users, assign roles and teams
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create User
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
              <DialogDescription>
                Create a new user account with role and team assignment.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {/* Validation Errors */}
              {validationErrors.length > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <ul className="list-disc list-inside">
                      {validationErrors.map((error, i) => (
                        <li key={i}>{error}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input
                    value={newUser.full_name}
                    onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    placeholder="john@example.com"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Password *</Label>
                  <Input
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="••••••••"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mobile</Label>
                  <Input
                    value={newUser.mobile}
                    onChange={(e) => setNewUser({ ...newUser, mobile: e.target.value })}
                    placeholder="+91 XXXXXXXXXX"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Role *</Label>
                  <Select value={newUser.role} onValueChange={(val) => setNewUser({ ...newUser, role: val })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableRoles.map((role) => (
                        <SelectItem key={role.id} value={role.role_key}>
                          {role.role_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Pod</Label>
                  <Select value={newUser.pod} onValueChange={(val) => setNewUser({ ...newUser, pod: val })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="india">India</SelectItem>
                      <SelectItem value="global">Global</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Reports To</Label>
                  <Select 
                    value={newUser.reports_to || 'none'} 
                    onValueChange={(val) => setNewUser({ ...newUser, reports_to: val === 'none' ? '' : val })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select manager" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {users.filter(u => u.user_status === 'active').map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={newUser.start_date}
                  onChange={(e) => setNewUser({ ...newUser, start_date: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateUser} disabled={createUser.isPending}>
                {createUser.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users..."
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="disabled">Disabled</SelectItem>
                <SelectItem value="exit">Exit</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-1 border rounded-md p-1">
              <Button
                variant={viewMode === 'active' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('active')}
              >
                <UserCheck className="h-4 w-4 mr-1" />
                Active ({users.length})
              </Button>
              <Button
                variant={viewMode === 'deleted' ? 'destructive' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('deleted')}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Deleted ({deletedUsers.length})
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Team</TableHead>
                <TableHead>Pod</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reports To</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.full_name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {user.role?.replace('_', ' ') || 'N/A'}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.team_name || '-'}</TableCell>
                  <TableCell className="capitalize">{user.pod || '-'}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_COLORS[user.user_status || 'active'] || ''}>
                      {user.user_status || 'active'}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.reports_to_name || '-'}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {viewMode === 'deleted' ? (
                          <>
                            <DropdownMenuItem onClick={() => { setSelectedUser(user); setRestoreDialogOpen(true); }}>
                              <RotateCcw className="h-4 w-4 mr-2" />
                              Restore User
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              className="text-destructive"
                              onClick={() => { setSelectedUser(user); setPermanentDeleteDialogOpen(true); }}
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              Permanent Delete
                            </DropdownMenuItem>
                          </>
                        ) : (
                          <>
                            <DropdownMenuItem onClick={() => { setSelectedUser(user); setEditDialogOpen(true); }}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit User
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedUser(user); setResetPasswordValue(''); setResetPasswordConfirm(''); setResetPasswordDialogOpen(true); }}>
                              <KeyRound className="h-4 w-4 mr-2" />
                              Reset Password
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {user.user_status === 'active' && (
                              <DropdownMenuItem onClick={() => disableUser.mutate(user.id)}>
                                <UserX className="h-4 w-4 mr-2" />
                                Disable User
                              </DropdownMenuItem>
                            )}
                            {user.user_status === 'disabled' && (
                              <DropdownMenuItem onClick={() => reactivateUser.mutate(user.id)}>
                                <RefreshCw className="h-4 w-4 mr-2" />
                                Reactivate User
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem 
                              className="text-destructive"
                              onClick={() => { setSelectedUser(user); setDeleteDialogOpen(true); }}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Remove User
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {filteredUsers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    No users found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          {selectedUser && (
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
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select 
                    value={selectedUser.role || 'sales_executive'} 
                    onValueChange={(val) => setSelectedUser({ ...selectedUser, role: val })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableRoles.map((role) => (
                        <SelectItem key={role.id} value={role.role_key}>
                          {role.role_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select 
                    value={selectedUser.user_status || 'active'} 
                    onValueChange={(val: any) => setSelectedUser({ ...selectedUser, user_status: val })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="disabled">Disabled</SelectItem>
                      <SelectItem value="exit">Exit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Pod</Label>
                  <Select 
                    value={selectedUser.pod || 'india'} 
                    onValueChange={(val: any) => setSelectedUser({ ...selectedUser, pod: val })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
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
                    <SelectTrigger>
                      <SelectValue placeholder="Select team" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {teams.map((team) => (
                        <SelectItem key={team.id} value={team.id}>
                          {team.name}
                        </SelectItem>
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
                  <SelectTrigger>
                    <SelectValue placeholder="Select manager" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {users.filter(u => u.id !== selectedUser.id && u.user_status === 'active').map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateUser} disabled={updateUser.isPending}>
              {updateUser.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {selectedUser?.full_name}? Their historical data will be preserved but they will lose access immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive text-destructive-foreground">
              Remove User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Restore User Confirmation Dialog */}
      <AlertDialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to restore <strong>{selectedUser?.full_name}</strong>? They will regain access to the system with their previous role and settings.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestoreUser} className="bg-green-600 text-white hover:bg-green-700">
              <RotateCcw className="h-4 w-4 mr-2" />
              Restore User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Permanent Delete Confirmation Dialog */}
      <AlertDialog open={permanentDeleteDialogOpen} onOpenChange={setPermanentDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">⚠️ Permanent Delete</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. Are you sure you want to permanently delete <strong>{selectedUser?.full_name}</strong>? 
              All personal data will be anonymized and this user will no longer be recoverable.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePermanentDelete} className="bg-destructive text-destructive-foreground">
              <XCircle className="h-4 w-4 mr-2" />
              Permanently Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset Password Dialog */}
      <Dialog open={resetPasswordDialogOpen} onOpenChange={(open) => { setResetPasswordDialogOpen(open); if (!open) { setResetPasswordValue(''); setResetPasswordConfirm(''); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              Reset Password
            </DialogTitle>
            <DialogDescription>
              Set a new password for <strong>{selectedUser?.full_name}</strong>. They will need to use this new password to sign in.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>New Password</Label>
              <div className="relative">
                <Input
                  type={showResetPassword ? 'text' : 'password'}
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowResetPassword(!showResetPassword)}
                >
                  {showResetPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Confirm New Password</Label>
              <Input
                type={showResetPassword ? 'text' : 'password'}
                value={resetPasswordConfirm}
                onChange={(e) => setResetPasswordConfirm(e.target.value)}
                placeholder="Re-enter new password"
              />
            </div>
            {resetPasswordValue && resetPasswordConfirm && resetPasswordValue !== resetPasswordConfirm && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="h-3 w-3" /> Passwords do not match
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetPasswordDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleResetPassword} disabled={isResettingPassword || !resetPasswordValue || !resetPasswordConfirm}>
              {isResettingPassword && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Reset Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserManagementTab;
