import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useIncentiveEngine, UserSalesTarget } from '@/hooks/useIncentiveEngine';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { Plus, Target, Pencil, Trash2, Loader2, Calendar, Filter, BarChart3, TrendingUp } from 'lucide-react';
import { format, parseISO } from 'date-fns';

// ── Helpers ──────────────────────────────────────────────────

const formatPeriodLabel = (target: UserSalesTarget): string => {
  const start = parseISO(target.target_start_date);
  const end = parseISO(target.target_end_date);

  if (target.target_period === 'monthly') {
    return format(start, 'MMMM yyyy');
  }
  if (target.target_period === 'quarterly') {
    const q = Math.ceil((start.getMonth() + 1) / 3);
    return `Q${q} ${format(start, 'yyyy')}`;
  }
  if (target.target_period === 'half_yearly') {
    const h = start.getMonth() < 6 ? 'H1' : 'H2';
    return `${h} ${format(start, 'yyyy')}`;
  }
  if (target.target_period === 'yearly') {
    return format(start, 'yyyy');
  }
  return `${format(start, 'MMM d')} – ${format(end, 'MMM d, yyyy')}`;
};

const getQuarter = (dateStr: string): number => {
  const m = parseISO(dateStr).getMonth();
  return Math.ceil((m + 1) / 3);
};

const getYear = (dateStr: string): number => parseISO(dateStr).getFullYear();

// ── Quarter Report types ─────────────────────────────────────

interface QuarterSummary {
  quarter: string;
  year: number;
  targets: UserSalesTarget[];
  totalTarget: number;
  totalAchieved: number;
  avgPercentage: number;
}

// ── Component ────────────────────────────────────────────────

const TargetManager: React.FC = () => {
  const { tenantId, user, role } = useAuth();
  const { targets, getTargetAchievement, createTarget, updateTarget, deleteTarget, isLoading } = useIncentiveEngine();
  const { users } = useUsers();
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<UserSalesTarget | null>(null);
  const [periodFilter, setPeriodFilter] = useState<string>('all');
  const [activeView, setActiveView] = useState<'list' | 'quarterly'>('list');
  const [form, setForm] = useState<{
    user_id: string;
    target_period: 'monthly' | 'quarterly' | 'half_yearly' | 'yearly';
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

  // Filtered targets
  const allTargets = canManage ? targets : targets.filter(t => t.user_id === user?.id);

  const displayTargets = useMemo(() => {
    if (periodFilter === 'all') return allTargets;
    return allTargets.filter(t => t.target_period === periodFilter);
  }, [allTargets, periodFilter]);

  // Quarter-wise report data
  const quarterSummaries = useMemo((): QuarterSummary[] => {
    const map = new Map<string, QuarterSummary>();
    allTargets.forEach(t => {
      const q = getQuarter(t.target_start_date);
      const y = getYear(t.target_start_date);
      const key = `Q${q}-${y}`;
      if (!map.has(key)) {
        map.set(key, { quarter: `Q${q}`, year: y, targets: [], totalTarget: 0, totalAchieved: 0, avgPercentage: 0 });
      }
      const s = map.get(key)!;
      s.targets.push(t);
      const ach = getTargetAchievement(t);
      s.totalTarget += t.target_type !== 'deal_count' ? t.target_amount : 0;
      s.totalAchieved += t.target_type !== 'deal_count' ? ach.achieved : 0;
    });
    // Compute avg percentage
    map.forEach(s => {
      if (s.targets.length > 0) {
        const totalPct = s.targets.reduce((sum, t) => sum + getTargetAchievement(t).percentage, 0);
        s.avgPercentage = totalPct / s.targets.length;
      }
    });
    return Array.from(map.values()).sort((a, b) => b.year - a.year || b.quarter.localeCompare(a.quarter));
  }, [allTargets]);

  // Period filter counts
  const periodCounts = useMemo(() => ({
    all: allTargets.length,
    monthly: allTargets.filter(t => t.target_period === 'monthly').length,
    quarterly: allTargets.filter(t => t.target_period === 'quarterly').length,
    half_yearly: allTargets.filter(t => t.target_period === 'half_yearly').length,
    yearly: allTargets.filter(t => t.target_period === 'yearly').length,
  }), [allTargets]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Sales Targets</h2>
          <p className="text-sm text-muted-foreground">Individual performance targets by period</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex border rounded-md bg-muted/30">
            <Button
              variant={activeView === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveView('list')}
              className="rounded-r-none gap-1"
            >
              <Target className="h-3.5 w-3.5" /> Targets
            </Button>
            <Button
              variant={activeView === 'quarterly' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveView('quarterly')}
              className="rounded-l-none gap-1"
            >
              <BarChart3 className="h-3.5 w-3.5" /> Quarter Report
            </Button>
          </div>
          {canManage && (
            <Button onClick={openCreate} size="sm">
              <Plus className="h-4 w-4 mr-2" /> Set Target
            </Button>
          )}
        </div>
      </div>

      {/* Period Filters */}
      {activeView === 'list' && (
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <div className="flex gap-1.5">
            {(['all', 'monthly', 'quarterly', 'half_yearly', 'yearly'] as const).map(p => (
              <Button
                key={p}
                variant={periodFilter === p ? 'default' : 'outline'}
                size="sm"
                className="h-7 text-xs capitalize"
                onClick={() => setPeriodFilter(p)}
              >
                {p === 'all' ? 'All' : p} ({periodCounts[p]})
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* List View */}
      {activeView === 'list' && (
        <>
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : displayTargets.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Target className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No targets found{periodFilter !== 'all' ? ` for ${periodFilter} period` : ''}</p>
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
                      const achievement = getTargetAchievement(t);
                      const achPct = achievement.percentage;
                      return (
                        <TableRow key={t.id}>
                          <TableCell className="font-medium">{t.user_name || t.user_id.slice(0, 8)}</TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-0.5">
                              <Badge variant="outline" className="capitalize w-fit">{t.target_period}</Badge>
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatPeriodLabel(t)}
                              </span>
                            </div>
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
        </>
      )}

      {/* Quarter Report View */}
      {activeView === 'quarterly' && (
        <div className="space-y-4">
          {quarterSummaries.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No quarterly data available</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Quarter Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {quarterSummaries.slice(0, 4).map(qs => (
                  <Card key={`${qs.quarter}-${qs.year}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-lg font-bold">{qs.quarter} {qs.year}</span>
                        <Badge variant={qs.avgPercentage >= 100 ? 'default' : qs.avgPercentage >= 70 ? 'secondary' : 'outline'}>
                          {qs.avgPercentage.toFixed(0)}%
                        </Badge>
                      </div>
                      <Progress value={Math.min(qs.avgPercentage, 100)} className="h-2 mb-2" />
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <p className="text-muted-foreground">Target</p>
                          <p className="font-semibold">{formatCurrency(qs.totalTarget)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Achieved</p>
                          <p className="font-semibold">{formatCurrency(qs.totalAchieved)}</p>
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1">{qs.targets.length} target(s)</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Quarter Detail Table */}
              {quarterSummaries.map(qs => (
                <Card key={`detail-${qs.quarter}-${qs.year}`}>
                  <CardHeader className="py-3 px-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        {qs.quarter} {qs.year}
                      </CardTitle>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-muted-foreground">Avg Achievement:</span>
                        <Badge variant={qs.avgPercentage >= 100 ? 'default' : 'secondary'}>
                          {qs.avgPercentage.toFixed(1)}%
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Rep</TableHead>
                          <TableHead>Period</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead className="text-right">Target</TableHead>
                          <TableHead>Achievement</TableHead>
                          <TableHead className="text-right">%</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {qs.targets.map(t => {
                          const ach = getTargetAchievement(t);
                          return (
                            <TableRow key={t.id}>
                              <TableCell className="font-medium">{t.user_name || t.user_id.slice(0, 8)}</TableCell>
                              <TableCell>
                                <span className="text-xs text-muted-foreground">{formatPeriodLabel(t)}</span>
                              </TableCell>
                              <TableCell className="capitalize text-sm text-muted-foreground">{t.target_type.replace('_', ' ')}</TableCell>
                              <TableCell className="text-right font-semibold">
                                {t.target_type === 'deal_count' ? t.target_amount : formatCurrency(t.target_amount)}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Progress value={Math.min(ach.percentage, 100)} className="h-1.5 flex-1" />
                                  {t.target_type !== 'deal_count' && (
                                    <span className="text-xs text-muted-foreground">{formatCurrency(ach.achieved)}</span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <span className={`text-sm font-semibold ${ach.percentage >= 100 ? 'text-green-600 dark:text-green-400' : ach.percentage >= 70 ? 'text-yellow-600 dark:text-yellow-400' : 'text-destructive'}`}>
                                  {ach.percentage.toFixed(0)}%
                                </span>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        {/* Quarter Totals Row */}
                        <TableRow className="bg-muted/50 font-semibold">
                          <TableCell colSpan={3}>Quarter Total</TableCell>
                          <TableCell className="text-right">{formatCurrency(qs.totalTarget)}</TableCell>
                          <TableCell>{formatCurrency(qs.totalAchieved)}</TableCell>
                          <TableCell className="text-right">{qs.avgPercentage.toFixed(0)}%</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </div>
      )}

      {/* Create/Edit Dialog */}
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
                    <SelectItem value="half_yearly">Half-Yearly</SelectItem>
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
