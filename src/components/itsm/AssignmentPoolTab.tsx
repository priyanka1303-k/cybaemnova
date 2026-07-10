import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Plus, Trash2, Power } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';
import { useItsmRole } from '@/hooks/useItsmRole';
import { formatDistanceToNow } from 'date-fns';

const AssignmentPoolTab: React.FC = () => {
  const { tenantId } = useTenantFilter();
  const { isItManager } = useItsmRole();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('any');

  const { data: pool = [], isLoading } = useQuery({
    queryKey: ['assignment-pool', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('itsm_assignment_pool' as any)
        .select('*').order('last_assigned_at', { ascending: true, nullsFirst: true });
      if (error) throw error;
      return data || [];
    },
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-for-pool', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id,full_name,email').limit(500);
      if (error) throw error;
      const { filterActiveUsers } = await import('@/lib/itsm/filterDeletedUsers');
      return filterActiveUsers(data);
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['ticket-categories', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('ticket_categories' as any).select('id,name');
      if (error) throw error;
      return data || [];
    },
  });

  const profById = new Map((profiles as any[]).map(p => [p.id, p]));
  const catById = new Map((categories as any[]).map(c => [c.id, c]));

  const add = useMutation({
    mutationFn: async () => {
      const body: any = {
        tenant_id: tenantId,
        user_id: selectedUser,
        category_id: selectedCategory === 'any' ? null : selectedCategory,
        is_active: true,
      };
      const { error } = await supabase.from('itsm_assignment_pool' as any).insert(body);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assignment-pool'] });
      toast({ title: 'Engineer added to pool' });
      setOpen(false); setSelectedUser(''); setSelectedCategory('any');
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const toggle = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from('itsm_assignment_pool' as any).update({ is_active }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignment-pool'] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('itsm_assignment_pool' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['assignment-pool'] }); toast({ title: 'Removed from pool' }); },
  });

  return (
    <Card className="p-4">
      <div className="flex justify-between items-center mb-3">
        <div>
          <h3 className="font-semibold">Round-robin Assignment Pool</h3>
          <p className="text-sm text-muted-foreground">
            New tickets without an assignee are auto-routed to the next eligible engineer.
          </p>
        </div>
        {isItManager && (
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add Engineer
          </Button>
        )}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Engineer</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="text-right">Assigned (count)</TableHead>
            <TableHead>Last Assigned</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-24"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">Loading…</TableCell></TableRow>
          ) : pool.length === 0 ? (
            <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No engineers in pool. Add some to enable auto-assignment.</TableCell></TableRow>
          ) : (pool as any[]).map(p => {
            const u: any = profById.get(p.user_id);
            const c: any = p.category_id ? catById.get(p.category_id) : null;
            const name = u?.full_name || u?.email || 'Unknown';
            return (
              <TableRow key={p.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-7 w-7"><AvatarFallback className="text-xs">{name.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}</AvatarFallback></Avatar>
                    <span className="font-medium">{name}</span>
                  </div>
                </TableCell>
                <TableCell>{c ? <Badge variant="outline">{c.name}</Badge> : <Badge variant="outline">Any</Badge>}</TableCell>
                <TableCell className="text-right">{p.assignment_count}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {p.last_assigned_at ? formatDistanceToNow(new Date(p.last_assigned_at), { addSuffix: true }) : 'Never'}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Switch checked={p.is_active} disabled={!isItManager}
                      onCheckedChange={(v) => toggle.mutate({ id: p.id, is_active: v })} />
                    <span className="text-xs text-muted-foreground">{p.is_active ? 'Active' : 'Paused'}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {isItManager && (
                    <Button size="icon" variant="ghost" onClick={() => remove.mutate(p.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Engineer to Pool</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Engineer</Label>
              <Select value={selectedUser} onValueChange={setSelectedUser}>
                <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                <SelectContent>
                  {(profiles as any[]).map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.full_name || p.email}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Category (optional)</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any category</SelectItem>
                  {(categories as any[]).map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Category-specific entries take priority over "Any".
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => add.mutate()} disabled={!selectedUser || add.isPending}>Add to pool</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default AssignmentPoolTab;
