import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUsers } from '@/hooks/useUsers';
import { formatCurrency } from '@/lib/formatters';
import { AlertTriangle, Plus, Undo2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface Penalty {
  id: string;
  user_id: string;
  penalty_type: string;
  penalty_amount: number;
  reason: string | null;
  applied_at: string;
  is_reversed: boolean;
  reversed_at: string | null;
}

export const PenaltyManager: React.FC = () => {
  const { user } = useAuth();
  const { users } = useUsers();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ user_id: '', penalty_type: 'sla_breach', penalty_amount: '', reason: '' });

  const { data: penalties = [], isLoading } = useQuery({
    queryKey: ['incentive-penalties'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('incentive_penalties')
        .select('*')
        .order('applied_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as Penalty[];
    },
    staleTime: 2 * 60_000,
  });

  const createPenalty = useMutation({
    mutationFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const tenantId = (session?.session?.user?.app_metadata as any)?.tenant_id;
      const { error } = await (supabase as any)
        .from('incentive_penalties')
        .insert({
          tenant_id: tenantId,
          user_id: form.user_id,
          penalty_type: form.penalty_type,
          penalty_amount: parseFloat(form.penalty_amount),
          reason: form.reason || null,
          created_by: user?.id,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-penalties'] });
      queryClient.invalidateQueries({ queryKey: ['incentive-wallet'] });
      toast.success('Penalty applied');
      setOpen(false);
      setForm({ user_id: '', penalty_type: 'sla_breach', penalty_amount: '', reason: '' });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reversePenalty = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('incentive_penalties')
        .update({ is_reversed: true, reversed_at: new Date().toISOString(), reversed_by: user?.id })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-penalties'] });
      queryClient.invalidateQueries({ queryKey: ['incentive-wallet'] });
      toast.success('Penalty reversed');
    },
  });

  const getUserName = (uid: string) => users.find(u => u.id === uid)?.full_name || uid.slice(0, 8);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Penalty & Deductions
          </CardTitle>
          <CardDescription>SLA breaches, policy violations, and manual deductions</CardDescription>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Apply Penalty</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Apply Penalty</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>User</Label>
                <Select value={form.user_id} onValueChange={v => setForm(p => ({ ...p, user_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                  <SelectContent>
                    {users.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Type</Label>
                <Select value={form.penalty_type} onValueChange={v => setForm(p => ({ ...p, penalty_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sla_breach">SLA Breach</SelectItem>
                    <SelectItem value="policy_violation">Policy Violation</SelectItem>
                    <SelectItem value="churn_penalty">Churn Penalty</SelectItem>
                    <SelectItem value="manual">Manual Deduction</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Amount (₹)</Label>
                <Input type="number" value={form.penalty_amount} onChange={e => setForm(p => ({ ...p, penalty_amount: e.target.value }))} />
              </div>
              <div>
                <Label>Reason</Label>
                <Textarea value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => createPenalty.mutate()} disabled={!form.user_id || !form.penalty_amount || createPenalty.isPending}>
                {createPenalty.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                Apply Penalty
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {penalties.map(p => (
              <TableRow key={p.id} className={p.is_reversed ? 'opacity-50' : ''}>
                <TableCell className="font-medium">{getUserName(p.user_id)}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize">{p.penalty_type.replace('_', ' ')}</Badge>
                </TableCell>
                <TableCell className="font-medium text-destructive">-{formatCurrency(p.penalty_amount)}</TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{p.reason || '—'}</TableCell>
                <TableCell className="text-sm">{new Date(p.applied_at).toLocaleDateString()}</TableCell>
                <TableCell>
                  <Badge variant={p.is_reversed ? 'secondary' : 'destructive'}>
                    {p.is_reversed ? 'Reversed' : 'Active'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {!p.is_reversed && (
                    <Button variant="ghost" size="sm" onClick={() => reversePenalty.mutate(p.id)}>
                      <Undo2 className="h-4 w-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {penalties.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  No penalties applied.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default PenaltyManager;
