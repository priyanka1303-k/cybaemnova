import React, { useState, useEffect, useCallback } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Users, Search, Plus, Edit, Trash2, Key, Mail, LogOut,
  UserCheck, UserX, Shield, RefreshCw, Building2
} from 'lucide-react';

interface TenantOption { id: string; name: string; status: string; max_users: number; }
interface AdminUser {
  id: string; email: string; full_name: string; mobile: string | null;
  is_active: boolean; role: string; is_owner: boolean; joined_at: string;
}

const SATenantAdmins: React.FC = () => {
  const { toast } = useToast();
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<string>('');
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [tenantsLoading, setTenantsLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [search, setSearch] = useState('');

  // Dialogs
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [emailDialog, setEmailDialog] = useState<AdminUser | null>(null);
  const [passwordDialog, setPasswordDialog] = useState<AdminUser | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<AdminUser | null>(null);

  // Form state
  const [form, setForm] = useState({ email: '', password: '', full_name: '', mobile: '', role: 'admin' });
  const [newEmail, setNewEmail] = useState('');
  const [tempPassword, setTempPassword] = useState('');

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('tenants').select('id, name, status, max_users').order('name');
      setTenants((data || []) as unknown as TenantOption[]);
      setTenantsLoading(false);
    })();
  }, []);

  const callApi = useCallback(async (body: any) => {
    const { data, error } = await supabase.functions.invoke('manage-tenant-admin', { body });
    if (error) throw new Error(error.message);
    if (data?.error) throw new Error(data.error);
    return data;
  }, []);

  const fetchAdmins = useCallback(async (tenantId: string) => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const data = await callApi({ action: 'list_admins', tenant_id: tenantId });
      setAdmins(data.admins || []);
    } catch (err: any) {
      toast({ title: 'Error loading admins', description: err.message, variant: 'destructive' });
    }
    setLoading(false);
  }, [callApi, toast]);

  useEffect(() => { if (selectedTenant) fetchAdmins(selectedTenant); }, [selectedTenant, fetchAdmins]);

  const handleCreate = async () => {
    if (!form.email || !form.password || !form.full_name) { toast({ title: 'Fill all required fields', variant: 'destructive' }); return; }
    setProcessing(true);
    try {
      await callApi({ action: 'create_admin', tenant_id: selectedTenant, ...form });
      toast({ title: 'Admin user created' });
      setCreateOpen(false);
      setForm({ email: '', password: '', full_name: '', mobile: '', role: 'admin' });
      fetchAdmins(selectedTenant);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setProcessing(false);
  };

  const handleUpdate = async () => {
    if (!editUser) return;
    setProcessing(true);
    try {
      await callApi({
        action: 'update_admin', tenant_id: selectedTenant, user_id: editUser.id,
        full_name: form.full_name, mobile: form.mobile, role: form.role,
      });
      toast({ title: 'Admin updated' });
      setEditUser(null);
      fetchAdmins(selectedTenant);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setProcessing(false);
  };

  const handleEmailUpdate = async () => {
    if (!emailDialog || !newEmail) return;
    setProcessing(true);
    try {
      await callApi({ action: 'update_email', tenant_id: selectedTenant, user_id: emailDialog.id, new_email: newEmail });
      toast({ title: 'Email updated & sessions invalidated' });
      setEmailDialog(null); setNewEmail('');
      fetchAdmins(selectedTenant);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setProcessing(false);
  };

  const handlePasswordReset = async (sendEmail: boolean) => {
    if (!passwordDialog) return;
    setProcessing(true);
    try {
      await callApi({
        action: 'reset_password', tenant_id: selectedTenant, user_id: passwordDialog.id,
        send_reset_email: sendEmail, temp_password: sendEmail ? undefined : tempPassword,
      });
      toast({ title: sendEmail ? 'Reset email sent' : 'Temp password set & sessions cleared' });
      setPasswordDialog(null); setTempPassword('');
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setProcessing(false);
  };

  const handleToggleStatus = async (user: AdminUser) => {
    setProcessing(true);
    try {
      await callApi({
        action: user.is_active ? 'deactivate_admin' : 'reactivate_admin',
        tenant_id: selectedTenant, user_id: user.id,
      });
      toast({ title: user.is_active ? 'Admin deactivated' : 'Admin reactivated' });
      fetchAdmins(selectedTenant);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setProcessing(false);
  };

  const handleForceLogout = async (user: AdminUser) => {
    try {
      await callApi({ action: 'force_logout', tenant_id: selectedTenant, user_id: user.id });
      toast({ title: 'All sessions terminated' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;
    setProcessing(true);
    try {
      await callApi({ action: 'delete_admin', tenant_id: selectedTenant, user_id: deleteDialog.id });
      toast({ title: 'Admin deleted' });
      setDeleteDialog(null);
      fetchAdmins(selectedTenant);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setProcessing(false);
  };

  const filteredAdmins = admins.filter(a =>
    !search || a.full_name.toLowerCase().includes(search.toLowerCase()) || a.email.toLowerCase().includes(search.toLowerCase())
  );

  const currentTenant = tenants.find(t => t.id === selectedTenant);

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Users className="h-6 w-6" /> Tenant Admin Management</h1>
          <p className="text-muted-foreground text-sm">Create, edit, and manage admin users per tenant</p>
        </div>

        {/* Tenant Selector */}
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex-1 max-w-sm">
                <Label className="text-xs text-muted-foreground">Select Tenant</Label>
                <Select value={selectedTenant} onValueChange={setSelectedTenant} disabled={tenantsLoading}>
                  <SelectTrigger className="mt-1"><Building2 className="h-4 w-4 mr-2" /><SelectValue placeholder="Choose a tenant..." /></SelectTrigger>
                  <SelectContent>
                    {tenants.map(t => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} <span className="text-muted-foreground ml-1">({t.status})</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {currentTenant && (
                <div className="flex items-center gap-4 text-sm">
                  <Badge variant="outline">{currentTenant.status.toUpperCase()}</Badge>
                  <span className="text-muted-foreground">Max Users: <strong>{currentTenant.max_users}</strong></span>
                  <span className="text-muted-foreground">Active: <strong>{admins.filter(a => a.is_active).length}</strong></span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {selectedTenant && (
          <>
            {/* Actions Bar */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search admins..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
              </div>
              <Button onClick={() => { setForm({ email: '', password: '', full_name: '', mobile: '', role: 'admin' }); setCreateOpen(true); }}>
                <Plus className="h-4 w-4 mr-2" /> Add Admin
              </Button>
              <Button variant="outline" size="sm" onClick={() => fetchAdmins(selectedTenant)} disabled={loading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            </div>

            {/* Admin Table */}
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead className="text-center">Role</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-center">Owner</TableHead>
                      <TableHead className="text-center">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                    ) : filteredAdmins.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No admin users found</TableCell></TableRow>
                    ) : filteredAdmins.map(a => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.full_name}</TableCell>
                        <TableCell className="text-sm">{a.email}</TableCell>
                        <TableCell className="text-sm">{a.mobile || '—'}</TableCell>
                        <TableCell className="text-center"><Badge variant="outline">{a.role}</Badge></TableCell>
                        <TableCell className="text-center">
                          <Badge variant={a.is_active ? 'default' : 'destructive'}>{a.is_active ? 'Active' : 'Inactive'}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {a.is_owner && <Shield className="h-4 w-4 text-primary mx-auto" />}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 justify-center flex-wrap">
                            <Button variant="ghost" size="sm" title="Edit" onClick={() => {
                              setForm({ email: a.email, password: '', full_name: a.full_name, mobile: a.mobile || '', role: a.role });
                              setEditUser(a);
                            }}><Edit className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="sm" title="Change Email" onClick={() => { setNewEmail(a.email); setEmailDialog(a); }}>
                              <Mail className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" title="Reset Password" onClick={() => setPasswordDialog(a)}>
                              <Key className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" title="Force Logout" onClick={() => handleForceLogout(a)}>
                              <LogOut className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" title={a.is_active ? 'Deactivate' : 'Reactivate'} onClick={() => handleToggleStatus(a)}>
                              {a.is_active ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                            </Button>
                            {!a.is_owner && (
                              <Button variant="ghost" size="sm" title="Delete" className="text-destructive" onClick={() => setDeleteDialog(a)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}

        {/* Create Admin Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Admin User</DialogTitle><DialogDescription>Add a new admin to {currentTenant?.name}</DialogDescription></DialogHeader>
            <div className="space-y-3">
              <div><Label>Full Name *</Label><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="mt-1" /></div>
              <div><Label>Email *</Label><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="mt-1" /></div>
              <div><Label>Password *</Label><Input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="mt-1" placeholder="Min 8 characters" /></div>
              <div><Label>Phone</Label><Input value={form.mobile} onChange={e => setForm({ ...form, mobile: e.target.value })} className="mt-1" /></div>
              <div><Label>Role</Label>
                <Select value={form.role} onValueChange={v => setForm({ ...form, role: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tenant_admin">Tenant Admin</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="sales_executive">Sales Executive</SelectItem>
                    <SelectItem value="sales_manager">Sales Manager</SelectItem>
                    <SelectItem value="delivery">Delivery</SelectItem>
                    <SelectItem value="branch_manager">Branch Manager</SelectItem>
                    <SelectItem value="founder">Founder</SelectItem>
                    <SelectItem value="accounts">Accounts</SelectItem>
                    <SelectItem value="lead_partner">Lead Partner</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={processing}>{processing ? 'Creating...' : 'Create Admin'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Admin Dialog */}
        <Dialog open={!!editUser} onOpenChange={o => !o && setEditUser(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Edit Admin — {editUser?.full_name}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Full Name</Label><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="mt-1" /></div>
              <div><Label>Phone</Label><Input value={form.mobile} onChange={e => setForm({ ...form, mobile: e.target.value })} className="mt-1" /></div>
              <div><Label>Role</Label>
                <Select value={form.role} onValueChange={v => setForm({ ...form, role: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tenant_admin">Tenant Admin</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="sales_executive">Sales Executive</SelectItem>
                    <SelectItem value="sales_manager">Sales Manager</SelectItem>
                    <SelectItem value="delivery">Delivery</SelectItem>
                    <SelectItem value="branch_manager">Branch Manager</SelectItem>
                    <SelectItem value="founder">Founder</SelectItem>
                    <SelectItem value="accounts">Accounts</SelectItem>
                    <SelectItem value="lead_partner">Lead Partner</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditUser(null)}>Cancel</Button>
              <Button onClick={handleUpdate} disabled={processing}>{processing ? 'Saving...' : 'Save Changes'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Email Update Dialog */}
        <Dialog open={!!emailDialog} onOpenChange={o => !o && setEmailDialog(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Email — {emailDialog?.full_name}</DialogTitle>
              <DialogDescription>Old sessions will be invalidated after email change.</DialogDescription>
            </DialogHeader>
            <div><Label>New Email</Label><Input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} className="mt-1" /></div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEmailDialog(null)}>Cancel</Button>
              <Button onClick={handleEmailUpdate} disabled={processing}>{processing ? 'Updating...' : 'Update Email'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Password Reset Dialog */}
        <Dialog open={!!passwordDialog} onOpenChange={o => !o && setPasswordDialog(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reset Password — {passwordDialog?.full_name}</DialogTitle>
              <DialogDescription>All active sessions will be terminated.</DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="email">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="email">Send Reset Email</TabsTrigger>
                <TabsTrigger value="temp">Set Temp Password</TabsTrigger>
              </TabsList>
              <TabsContent value="email" className="pt-4">
                <p className="text-sm text-muted-foreground mb-4">A secure password reset link will be sent to <strong>{passwordDialog?.email}</strong>.</p>
                <Button onClick={() => handlePasswordReset(true)} disabled={processing} className="w-full">
                  {processing ? 'Sending...' : 'Send Reset Email'}
                </Button>
              </TabsContent>
              <TabsContent value="temp" className="pt-4 space-y-3">
                <div><Label>Temporary Password</Label><Input type="password" value={tempPassword} onChange={e => setTempPassword(e.target.value)} className="mt-1" placeholder="Min 8 characters" /></div>
                <Button onClick={() => handlePasswordReset(false)} disabled={processing || tempPassword.length < 8} className="w-full">
                  {processing ? 'Setting...' : 'Set Temp Password'}
                </Button>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={!!deleteDialog} onOpenChange={o => !o && setDeleteDialog(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Admin — {deleteDialog?.full_name}</DialogTitle>
              <DialogDescription>This will soft-delete the admin and remove their access. This action can be recovered within 30 days.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialog(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={processing}>{processing ? 'Deleting...' : 'Delete Admin'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SATenantAdmins;
