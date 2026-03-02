import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useToast } from '@/hooks/use-toast';
import { Users, Plus, Trash2, ArrowRight, GitMerge } from 'lucide-react';

interface RoleInheritanceEntry {
  id: string;
  tenant_id: string;
  parent_role_key: string;
  child_role_key: string;
  is_active: boolean;
  created_at: string;
}

const RoleInheritancePanel: React.FC = () => {
  const { tenantId } = useAuth();
  const { roles } = useAccessControl();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [parentRole, setParentRole] = useState('');
  const [childRole, setChildRole] = useState('');

  const { data: inheritanceRules = [], isLoading } = useQuery({
    queryKey: ['role-inheritance'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('role_inheritance')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as RoleInheritanceEntry[];
    },
  });

  const addRule = useMutation({
    mutationFn: async () => {
      if (!tenantId || !parentRole || !childRole) throw new Error('Missing fields');
      if (parentRole === childRole) throw new Error('Parent and child cannot be the same');

      // Check for circular dependency
      const wouldCreateCycle = inheritanceRules.some(
        r => r.parent_role_key === childRole && r.child_role_key === parentRole
      );
      if (wouldCreateCycle) throw new Error('This would create a circular dependency');

      const { error } = await supabase.from('role_inheritance').insert({
        tenant_id: tenantId,
        parent_role_key: parentRole,
        child_role_key: childRole,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role-inheritance'] });
      toast({ title: 'Inheritance rule added' });
      setAddOpen(false);
      setParentRole('');
      setChildRole('');
    },
    onError: (e: Error) => {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' });
    },
  });

  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('role_inheritance').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role-inheritance'] });
      toast({ title: 'Rule removed' });
    },
  });

  const toggleRule = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from('role_inheritance').update({ is_active }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role-inheritance'] });
    },
  });

  const getRoleName = (key: string) => roles.find(r => r.role_key === key)?.role_name || key;

  const activeRoles = roles.filter(r => r.is_active);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <GitMerge className="h-4.5 w-4.5" />
              Role Inheritance
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Child roles inherit all permissions from parent roles. Permissions resolve dynamically.
            </p>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="h-7 text-xs">
                <Plus className="h-3.5 w-3.5 mr-1" />Add Rule
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader><DialogTitle>Add Inheritance Rule</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Parent Role (provides permissions)</label>
                  <Select value={parentRole} onValueChange={setParentRole}>
                    <SelectTrigger><SelectValue placeholder="Select parent role..." /></SelectTrigger>
                    <SelectContent>
                      {activeRoles.map(r => <SelectItem key={r.role_key} value={r.role_key}>{r.role_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-center">
                  <ArrowRight className="h-4 w-4 text-muted-foreground rotate-90" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Child Role (inherits permissions)</label>
                  <Select value={childRole} onValueChange={setChildRole}>
                    <SelectTrigger><SelectValue placeholder="Select child role..." /></SelectTrigger>
                    <SelectContent>
                      {activeRoles.filter(r => r.role_key !== parentRole).map(r => (
                        <SelectItem key={r.role_key} value={r.role_key}>{r.role_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={() => addRule.mutate()} disabled={!parentRole || !childRole} className="w-full">
                  Add Inheritance Rule
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-xs text-muted-foreground">Loading...</p>
        ) : inheritanceRules.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No inheritance rules configured. All roles use flat permissions.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Parent Role</TableHead>
                <TableHead className="text-xs" />
                <TableHead className="text-xs">Child Role</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs w-[60px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inheritanceRules.map(rule => (
                <TableRow key={rule.id}>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{getRoleName(rule.parent_role_key)}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground mx-auto" />
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-xs">{getRoleName(rule.child_role_key)}</Badge>
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={() => toggleRule.mutate({ id: rule.id, is_active: !rule.is_active })}
                      className={`text-[10px] px-2 py-0.5 rounded-full ${
                        rule.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {rule.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => deleteRule.mutate(rule.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default RoleInheritancePanel;
