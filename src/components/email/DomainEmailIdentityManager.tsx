import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Plus, MoreHorizontal, Pencil, Trash2, Star, Users, User, Shield, Mail } from 'lucide-react';
import { useDomainEmailIdentities, DomainEmailIdentity } from '@/hooks/useDomainEmailIdentities';

const DomainEmailIdentityManager: React.FC = () => {
  const {
    identities, isLoading, createIdentity, updateIdentity,
    deleteIdentity, setDefault, accessGrants,
  } = useDomainEmailIdentities();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingIdentity, setEditingIdentity] = useState<DomainEmailIdentity | null>(null);
  const [form, setForm] = useState({
    display_name: '',
    email_address: '',
    identity_type: 'personal' as 'personal' | 'shared',
    reply_to_email: '',
    signature_override: '',
  });

  const openCreate = () => {
    setEditingIdentity(null);
    setForm({ display_name: '', email_address: '', identity_type: 'personal', reply_to_email: '', signature_override: '' });
    setDialogOpen(true);
  };

  const openEdit = (identity: DomainEmailIdentity) => {
    setEditingIdentity(identity);
    setForm({
      display_name: identity.display_name,
      email_address: identity.email_address,
      identity_type: identity.identity_type,
      reply_to_email: identity.reply_to_email || '',
      signature_override: identity.signature_override || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.display_name.trim() || !form.email_address.trim()) return;
    if (editingIdentity) {
      await updateIdentity.mutateAsync({
        id: editingIdentity.id,
        display_name: form.display_name.trim(),
        email_address: form.email_address.trim(),
        identity_type: form.identity_type,
        reply_to_email: form.reply_to_email.trim() || null,
        signature_override: form.signature_override.trim() || null,
      });
    } else {
      await createIdentity.mutateAsync({
        display_name: form.display_name.trim(),
        email_address: form.email_address.trim(),
        identity_type: form.identity_type,
        reply_to_email: form.reply_to_email.trim() || null,
        signature_override: form.signature_override.trim() || null,
      });
    }
    setDialogOpen(false);
  };

  const getAccessLabel = (identity: DomainEmailIdentity) => {
    if (identity.identity_type === 'personal') return 'Self';
    const grants = accessGrants.filter((g) => g.identity_id === identity.id);
    if (grants.length === 0) return 'Creator only';
    const teams = grants.filter(g => g.team_name).map(g => g.team_name);
    const userCount = grants.filter(g => g.user_id).length;
    const parts: string[] = [];
    if (teams.length) parts.push(teams.join(', '));
    if (userCount) parts.push(`${userCount} user${userCount > 1 ? 's' : ''}`);
    return parts.join(' + ') || 'Assigned';
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            Domain Email Identities
          </CardTitle>
          <CardDescription className="text-xs mt-1">
            Create and manage email identities under your verified domain
          </CardDescription>
        </div>
        <Button size="sm" className="gap-1.5" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" /> Add Identity
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-xs text-muted-foreground py-4 text-center">Loading identities...</p>
        ) : identities.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <Mail className="h-8 w-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No email identities configured yet</p>
            <p className="text-xs text-muted-foreground">Create personal or shared email identities for your domain</p>
          </div>
        ) : (
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-xs font-medium">Name</TableHead>
                  <TableHead className="text-xs font-medium">Email</TableHead>
                  <TableHead className="text-xs font-medium">Type</TableHead>
                  <TableHead className="text-xs font-medium">Status</TableHead>
                  <TableHead className="text-xs font-medium">Access</TableHead>
                  <TableHead className="text-xs font-medium w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {identities.map((identity) => (
                  <TableRow key={identity.id} className="text-xs">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-1.5">
                        {identity.display_name}
                        {identity.is_default && (
                          <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{identity.email_address}</TableCell>
                    <TableCell>
                      <Badge variant={identity.identity_type === 'shared' ? 'default' : 'secondary'} className="text-[10px] h-5 gap-1">
                        {identity.identity_type === 'shared' ? <Users className="h-2.5 w-2.5" /> : <User className="h-2.5 w-2.5" />}
                        {identity.identity_type === 'shared' ? 'Shared' : 'Personal'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={identity.is_active ? 'default' : 'outline'} className={`text-[10px] h-5 ${identity.is_active ? 'bg-emerald-500/10 text-emerald-600 border-emerald-200' : ''}`}>
                        {identity.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Shield className="h-3 w-3" />
                        {getAccessLabel(identity)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7">
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="text-xs">
                          <DropdownMenuItem onClick={() => openEdit(identity)} className="gap-2">
                            <Pencil className="h-3 w-3" /> Edit
                          </DropdownMenuItem>
                          {!identity.is_default && (
                            <DropdownMenuItem onClick={() => setDefault.mutate(identity.id)} className="gap-2">
                              <Star className="h-3 w-3" /> Set Default
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => deleteIdentity.mutate(identity.id)}
                            className="gap-2 text-destructive focus:text-destructive"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              {editingIdentity ? 'Edit Email Identity' : 'Add Email Identity'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {editingIdentity ? 'Update this email identity' : 'Create a new sender identity for your domain'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Display Name</Label>
              <Input
                placeholder="e.g. Sales Team"
                value={form.display_name}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Email Address</Label>
              <Input
                placeholder="e.g. sales@yourdomain.com"
                type="email"
                value={form.email_address}
                onChange={(e) => setForm({ ...form, email_address: e.target.value })}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Type</Label>
              <Select value={form.identity_type} onValueChange={(v) => setForm({ ...form, identity_type: v as any })}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="personal">Personal – visible only to you</SelectItem>
                  <SelectItem value="shared">Shared – assign to teams/users</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Reply-To Email <span className="text-muted-foreground">(optional)</span></Label>
              <Input
                placeholder="replies@yourdomain.com"
                type="email"
                value={form.reply_to_email}
                onChange={(e) => setForm({ ...form, reply_to_email: e.target.value })}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Signature Override <span className="text-muted-foreground">(optional)</span></Label>
              <Textarea
                placeholder="HTML or plain text signature for this identity"
                value={form.signature_override}
                onChange={(e) => setForm({ ...form, signature_override: e.target.value })}
                className="text-sm min-h-[60px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={!form.display_name.trim() || !form.email_address.trim() || createIdentity.isPending || updateIdentity.isPending}
            >
              {editingIdentity ? 'Save Changes' : 'Create Identity'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default DomainEmailIdentityManager;
