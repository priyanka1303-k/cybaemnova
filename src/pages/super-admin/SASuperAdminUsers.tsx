import React, { useState, useEffect, useCallback } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import {
  ShieldAlert, Search, Plus, Trash2, RefreshCw, UserCheck, UserX, Crown, AlertTriangle,
} from 'lucide-react';
import { format } from 'date-fns';

interface SuperAdminUser {
  id: string;
  user_id: string;
  role: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
}

const SASuperAdminUsers: React.FC = () => {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<SuperAdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Grant dialog
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantEmail, setGrantEmail] = useState('');
  const [processing, setProcessing] = useState(false);

  // Revoke dialog
  const [revokeUser, setRevokeUser] = useState<SuperAdminUser | null>(null);

  const fetchSuperAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const { data: roleData, error } = await supabase
        .from('user_roles')
        .select('id, user_id, role, created_at')
        .eq('role', 'super_admin');

      if (error) throw error;

      if (!roleData?.length) {
        setUsers([]);
        setLoading(false);
        return;
      }

      const userIds = roleData.map(r => r.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email, is_active')
        .in('id', userIds);

      const profileMap = new Map((profiles || []).map(p => [p.id, p]));

      const merged: SuperAdminUser[] = roleData.map(r => {
        const p = profileMap.get(r.user_id);
        return {
          id: r.id,
          user_id: r.user_id,
          role: r.role,
          email: p?.email || '—',
          full_name: p?.full_name || 'Unknown',
          is_active: p?.is_active ?? true,
          created_at: r.created_at,
        };
      });

      setUsers(merged);
    } catch (err: any) {
      toast({ title: 'Failed to load super admins', description: err.message, variant: 'destructive' });
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => { fetchSuperAdmins(); }, [fetchSuperAdmins]);

  const handleGrant = async () => {
    if (!grantEmail.trim()) {
      toast({ title: 'Enter an email address', variant: 'destructive' });
      return;
    }
    setProcessing(true);
    try {
      // Look up profile by email
      const { data: profile, error: pErr } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('email', grantEmail.trim().toLowerCase())
        .maybeSingle();

      if (pErr) throw pErr;
      if (!profile) throw new Error('No user found with that email');

      // Check if already super_admin
      const existing = users.find(u => u.user_id === profile.id);
      if (existing) {
        toast({ title: 'Already a Super Admin', variant: 'destructive' });
        setProcessing(false);
        return;
      }

      // Insert role
      const { error: insertErr } = await supabase
        .from('user_roles')
        .insert({ user_id: profile.id, role: 'super_admin' });

      if (insertErr) throw insertErr;

      toast({ title: 'Super Admin access granted', description: `${profile.full_name} (${profile.email}) is now a Super Admin` });
      setGrantOpen(false);
      setGrantEmail('');
      fetchSuperAdmins();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setProcessing(false);
  };

  const handleRevoke = async () => {
    if (!revokeUser) return;
    setProcessing(true);
    try {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('id', revokeUser.id);

      if (error) throw error;

      toast({ title: 'Super Admin access revoked', description: `${revokeUser.full_name} no longer has Super Admin access` });
      setRevokeUser(null);
      fetchSuperAdmins();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setProcessing(false);
  };

  const filtered = users.filter(u =>
    !search || u.full_name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  const PRIMARY_SA_EMAIL = 'nova@cybaemtech.com';

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-destructive" /> Super Admin Users
          </h1>
          <p className="text-muted-foreground text-sm">Manage platform-level Super Admin access. Only Super Admins can grant or revoke this role.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                <Crown className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{users.length}</p>
                <p className="text-xs text-muted-foreground">Total Super Admins</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <UserCheck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{users.filter(u => u.is_active).length}</p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <UserX className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{users.filter(u => !u.is_active).length}</p>
                <p className="text-xs text-muted-foreground">Inactive</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Warning */}
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="pt-4 pb-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-destructive">Critical Access Level</p>
              <p className="text-muted-foreground">Super Admins have unrestricted platform access across all tenants. Grant this role with extreme caution. The primary account (<strong>{PRIMARY_SA_EMAIL}</strong>) cannot be revoked.</p>
            </div>
          </CardContent>
        </Card>

        {/* Actions Bar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Button onClick={() => { setGrantEmail(''); setGrantOpen(true); }} className="bg-destructive hover:bg-destructive/90">
            <Plus className="h-4 w-4 mr-2" /> Grant Super Admin
          </Button>
          <Button variant="outline" size="sm" onClick={fetchSuperAdmins} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Granted On</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No super admin users found</TableCell></TableRow>
                ) : filtered.map(u => {
                  const isPrimary = u.email.toLowerCase() === PRIMARY_SA_EMAIL;
                  const isSelf = u.user_id === currentUser?.id;
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {u.full_name}
                          {isPrimary && <Badge variant="outline" className="text-[10px] border-destructive/40 text-destructive">Primary</Badge>}
                          {isSelf && <Badge variant="secondary" className="text-[10px]">You</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={u.is_active ? 'default' : 'destructive'}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center text-sm text-muted-foreground">
                        {u.created_at ? format(new Date(u.created_at), 'dd MMM yyyy') : '—'}
                      </TableCell>
                      <TableCell className="text-center">
                        {isPrimary ? (
                          <span className="text-xs text-muted-foreground">Protected</span>
                        ) : isSelf ? (
                          <span className="text-xs text-muted-foreground">Cannot revoke self</span>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setRevokeUser(u)}
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-1" /> Revoke
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Grant Dialog */}
        <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-destructive" /> Grant Super Admin Access
              </DialogTitle>
              <DialogDescription>
                Enter the email of an existing user to grant them Super Admin access. This gives unrestricted platform control.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>User Email *</Label>
                <Input
                  type="email"
                  placeholder="user@example.com"
                  value={grantEmail}
                  onChange={e => setGrantEmail(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div className="bg-destructive/5 border border-destructive/20 rounded-md p-3 text-sm text-muted-foreground">
                <strong className="text-destructive">⚠ Warning:</strong> Super Admin access grants full control over all tenants, subscriptions, billing, and platform settings. This action is logged in the audit trail.
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setGrantOpen(false)}>Cancel</Button>
              <Button onClick={handleGrant} disabled={processing} className="bg-destructive hover:bg-destructive/90">
                {processing ? 'Granting...' : 'Grant Super Admin'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Revoke Dialog */}
        <Dialog open={!!revokeUser} onOpenChange={o => !o && setRevokeUser(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-destructive">Revoke Super Admin Access</DialogTitle>
              <DialogDescription>
                Are you sure you want to remove Super Admin access from <strong>{revokeUser?.full_name}</strong> ({revokeUser?.email})? They will retain their other roles.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRevokeUser(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handleRevoke} disabled={processing}>
                {processing ? 'Revoking...' : 'Revoke Access'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SASuperAdminUsers;
