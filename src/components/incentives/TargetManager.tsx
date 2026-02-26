import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { useIncentiveEngine, UserSalesTarget } from '@/hooks/useIncentiveEngine';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { Plus, Target, Pencil, Trash2, Loader2 } from 'lucide-react';

const TargetManager: React.FC = () => {
  const { tenantId, user, role } = useAuth();
  const { targets, getTargetAchievement, createTarget, updateTarget, deleteTarget, isLoading } = useIncentiveEngine();
  const { users } = useUsers();
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<UserSalesTarget | null>(null);
  const [form, setForm] = useState<{
    user_id: string;
    target_period: 'monthly' | 'quarterly' | 'yearly';
    target_start_date: string;
    target_end_date: string;
    target_amount: string;
    target_type: 'revenue' | 'deal_count' | 'profit_margin';
    notes: string;
  }>({
    user_id: '',
    target_period: 'monthly',
    target_start_date: '',
    target_end_date: '',
    target_amount: '',
    target_type: 'revenue',
    notes: '',
  });

  const canManage = role === 'admin' || role === 'branch_manager' || (role as string) === 'sales_manager';
  const salesUsers = users.filter(u => u.role === 'sales_executive' || (u.role as string) === 'sales_manager');

  const openCreate = () => {
    setEditTarget(null);
    setForm({ user_id: '', target_period: 'monthly', target_start_date: '', target_end_date: '', target_amount: '', target_type: 'revenue', notes: '' });
    setOpen(true);
  };

  const openEdit = (t: UserSalesTarget) => {
    setEditTarget(t);
    setForm({
      user_id: t.user_id,
      target_period: t.target_period,
      target_start_date: t.target_start_date,
      target_end_date: t.target_end_date,
      target_amount: String(t.target_amount),
      target_type: t.target_type,
      notes: t.notes || '',
    });
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!tenantId || !form.user_id || !form.target_amount) return;
    const payload = {
      tenant_id: tenantId,
      user_id: form.user_id,
      target_period: form.target_period,
      target_start_date: form.target_start_date,
      target_end_date: form.target_end_date,
      target_amount: Number(form.target_amount),
      target_type: form.target_type,
      is_active: true,
      created_by: user?.id || null,
      notes: form.notes || null,
    };
    if (editTarget) {
      await updateTarget.mutateAsync({ id: editTarget.id, ...payload });
    } else {
      await createTarget.mutateAsync(payload);
    }
    setOpen(false);
  };

  const getAchievement = (target: UserSalesTarget) => {
    return getTargetAchievement(target);
  };

  const displayTargets = canManage ? targets : targets.filter(t => t.user_id === user?.id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Sales Targets</h2>
          <p className="text-sm text-muted-foreground">Individual performance targets by period</p>
        </div>
        {canManage && (
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4 mr-2" /> Set Target
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : displayTargets.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Target className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No targets set yet</p>
            {canManage && <Button className="mt-4" onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Set First Target</Button>}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rep</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Target</TableHead>
                  <TableHead>Achievement</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="w-20">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayTargets.map(t => {
                  const achievement = getAchievement(t);
                  const achPct = achievement.percentage;
                  return (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{t.user_name || t.user_id.slice(0, 8)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">{t.target_period}</Badge>
                      </TableCell>
                      <TableCell className="capitalize text-sm text-muted-foreground">{t.target_type.replace('_', ' ')}</TableCell>
                      <TableCell className="text-right font-semibold">{t.target_type === 'deal_count' ? t.target_amount : formatCurrency(t.target_amount)}</TableCell>
                      <TableCell className="min-w-[180px]">
                        <div className="flex items-center gap-2">
                          <Progress value={Math.min(achPct, 100)} className="h-1.5 flex-1" />
                          <span className="text-xs text-muted-foreground w-16 text-right">
                            {t.target_type === 'deal_count' 
                              ? `${achievement.achieved}/${t.target_amount}`
                              : `${achPct.toFixed(0)}%`
                            }
                          </span>
                        </div>
                        {t.target_type !== 'deal_count' && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {formatCurrency(achievement.achieved)} of {formatCurrency(t.target_amount)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={t.is_active ? 'default' : 'secondary'}>
                          {t.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      {canManage && (
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(t)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteTarget.mutate(t.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Edit Target' : 'Set Sales Target'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Sales Representative *</Label>
              <Select value={form.user_id} onValueChange={v => setForm(f => ({ ...f, user_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select rep..." /></SelectTrigger>
                <SelectContent>
                  {salesUsers.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Period *</Label>
                <Select value={form.target_period} onValueChange={(v: any) => setForm(f => ({ ...f, target_period: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Target Type *</Label>
                <Select value={form.target_type} onValueChange={(v: any) => setForm(f => ({ ...f, target_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="revenue">Revenue</SelectItem>
                    <SelectItem value="deal_count">Deal Count</SelectItem>
                    <SelectItem value="profit_margin">Profit Margin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start Date *</Label>
                <Input type="date" value={form.target_start_date} onChange={e => setForm(f => ({ ...f, target_start_date: e.target.value }))} />
              </div>
              <div>
                <Label>End Date *</Label>
                <Input type="date" value={form.target_end_date} onChange={e => setForm(f => ({ ...f, target_end_date: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Target Amount *</Label>
              <Input type="number" placeholder="0" value={form.target_amount} onChange={e => setForm(f => ({ ...f, target_amount: e.target.value }))} />
            </div>
            <div>
              <Label>Notes</Label>
              <Input placeholder="Optional notes..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createTarget.isPending || updateTarget.isPending}>
              {(createTarget.isPending || updateTarget.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editTarget ? 'Update' : 'Create Target'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TargetManager;
