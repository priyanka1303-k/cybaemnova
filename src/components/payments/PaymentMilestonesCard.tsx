import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import {
  Banknote, Plus, Trash2, CheckCircle2, Clock, AlertTriangle, CircleDollarSign,
  Receipt, Loader2, CalendarDays, Pencil, X,
} from 'lucide-react';
import { usePaymentMilestones, MILESTONE_TEMPLATES, type MilestoneStatus } from '@/hooks/usePaymentMilestones';
import { formatCurrency } from '@/lib/formatters';
import { format } from 'date-fns';

interface PaymentMilestonesCardProps {
  closureId: string;
  dealAmount: number;
  projectId?: string;
  hideFinance?: boolean;
  className?: string;
}

const STATUS_CONFIG: Record<MilestoneStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ElementType }> = {
  pending: { label: 'Pending', variant: 'outline', icon: Clock },
  invoiced: { label: 'Invoiced', variant: 'secondary', icon: Receipt },
  received: { label: 'Received', variant: 'default', icon: CheckCircle2 },
  overdue: { label: 'Overdue', variant: 'destructive', icon: AlertTriangle },
  cancelled: { label: 'Cancelled', variant: 'outline', icon: X },
};

export const PaymentMilestonesCard: React.FC<PaymentMilestonesCardProps> = ({
  closureId,
  dealAmount,
  projectId,
  hideFinance = false,
  className,
}) => {
  const { milestones, isLoading, createMilestones, updateMilestone, deleteMilestones, stats } = usePaymentMilestones(closureId);
  const [showSetup, setShowSetup] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [customSplits, setCustomSplits] = useState<{ title: string; percentage: number; due_date: string }[]>([
    { title: 'Advance Payment', percentage: 50, due_date: '' },
    { title: 'Final Payment', percentage: 50, due_date: '' },
  ]);
  const [autoCreateTasks, setAutoCreateTasks] = useState(true);
  const [editingMilestone, setEditingMilestone] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<MilestoneStatus>('pending');
  const [editReceivedAmount, setEditReceivedAmount] = useState('');
  const [editReceivedDate, setEditReceivedDate] = useState('');

  const totalPercentage = useMemo(() => customSplits.reduce((sum, s) => sum + s.percentage, 0), [customSplits]);

  const handleTemplateSelect = (label: string) => {
    setSelectedTemplate(label);
    const tpl = MILESTONE_TEMPLATES.find(t => t.label === label);
    if (tpl) {
      setCustomSplits(tpl.splits.map(s => ({ ...s, due_date: '' })));
    }
  };

  const addSplit = () => {
    setCustomSplits(prev => [...prev, { title: `Payment ${prev.length + 1}`, percentage: 0, due_date: '' }]);
  };

  const removeSplit = (idx: number) => {
    setCustomSplits(prev => prev.filter((_, i) => i !== idx));
  };

  const updateSplit = (idx: number, field: string, value: string | number) => {
    setCustomSplits(prev => prev.map((s, i) => i === idx ? { ...s, [field]: value } : s));
  };

  const handleCreate = () => {
    createMilestones.mutate({
      splits: customSplits,
      dealAmount,
      projectId,
      autoCreateTasks,
    }, {
      onSuccess: () => setShowSetup(false),
    });
  };

  const handleUpdateStatus = (milestoneId: string) => {
    const updates: Record<string, unknown> = { status: editStatus };
    if (editStatus === 'received') {
      updates.received_amount = parseFloat(editReceivedAmount) || 0;
      updates.received_date = editReceivedDate || new Date().toISOString().split('T')[0];
    }
    updateMilestone.mutate({ id: milestoneId, ...updates } as any, {
      onSuccess: () => setEditingMilestone(null),
    });
  };

  if (hideFinance) return null;

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  // No milestones yet — show setup prompt
  if (milestones.length === 0) {
    return (
      <>
        <Card className={className}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Banknote className="h-4 w-4" />
              Payment Terms
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-4">
              <CircleDollarSign className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
              <p className="text-sm text-muted-foreground mb-3">No payment terms defined yet</p>
              <Button size="sm" onClick={() => setShowSetup(true)}>
                <Plus className="h-4 w-4 mr-2" /> Define Payment Terms
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Setup Dialog */}
        <Dialog open={showSetup} onOpenChange={setShowSetup}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Banknote className="h-5 w-5" />
                Setup Payment Terms
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              {/* Deal amount display */}
              <div className="bg-muted/50 rounded-lg p-3 flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Deal Amount</span>
                <span className="text-lg font-bold">{formatCurrency(dealAmount)}</span>
              </div>

              {/* Template selection */}
              <div>
                <Label className="text-xs text-muted-foreground">Quick Templates</Label>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {MILESTONE_TEMPLATES.map(tpl => (
                    <Button
                      key={tpl.label}
                      variant={selectedTemplate === tpl.label ? 'default' : 'outline'}
                      size="sm"
                      className="text-xs h-7"
                      onClick={() => handleTemplateSelect(tpl.label)}
                    >
                      {tpl.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Custom splits */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">Payment Milestones</Label>
                  <Badge variant={totalPercentage === 100 ? 'default' : 'destructive'} className="text-xs">
                    {totalPercentage}% / 100%
                  </Badge>
                </div>

                {customSplits.map((split, idx) => (
                  <div key={idx} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-muted-foreground w-5">#{idx + 1}</span>
                      <Input
                        value={split.title}
                        onChange={(e) => updateSplit(idx, 'title', e.target.value)}
                        placeholder="Milestone title"
                        className="h-8 text-sm flex-1"
                      />
                      {customSplits.length > 1 && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeSplit(idx)}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <Label className="text-[10px] text-muted-foreground">Percentage</Label>
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            min={1}
                            max={100}
                            value={split.percentage}
                            onChange={(e) => updateSplit(idx, 'percentage', parseFloat(e.target.value) || 0)}
                            className="h-8 text-sm"
                          />
                          <span className="text-xs text-muted-foreground">%</span>
                        </div>
                      </div>
                      <div className="flex-1">
                        <Label className="text-[10px] text-muted-foreground">Amount</Label>
                        <div className="h-8 flex items-center text-sm font-medium">
                          {formatCurrency(Math.round(dealAmount * split.percentage / 100))}
                        </div>
                      </div>
                      <div className="flex-1">
                        <Label className="text-[10px] text-muted-foreground">Due Date</Label>
                        <Input
                          type="date"
                          value={split.due_date}
                          onChange={(e) => updateSplit(idx, 'due_date', e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <Button variant="outline" size="sm" className="w-full" onClick={addSplit}>
                  <Plus className="h-3 w-3 mr-2" /> Add Milestone
                </Button>
              </div>

              {/* Auto-create tasks toggle */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoCreateTasks}
                  onChange={(e) => setAutoCreateTasks(e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm">Auto-create tasks for each payment milestone</span>
              </label>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowSetup(false)}>Cancel</Button>
              <Button
                onClick={handleCreate}
                disabled={totalPercentage !== 100 || customSplits.some(s => !s.title) || createMilestones.isPending}
              >
                {createMilestones.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Create Payment Terms
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // Milestones exist — show progress and list
  return (
    <>
      <Card className={className}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Banknote className="h-4 w-4" />
              Payment Terms ({stats.completedMilestones}/{stats.totalMilestones})
            </CardTitle>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <Trash2 className="h-3 w-3 text-muted-foreground" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove Payment Terms?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will delete all payment milestones. Linked tasks will not be deleted.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => deleteMilestones.mutate()}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Summary bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">
                Received: {formatCurrency(stats.receivedAmount)}
              </span>
              <span className="text-muted-foreground">
                Total: {formatCurrency(stats.totalAmount)}
              </span>
            </div>
            <Progress value={stats.progressPercent} className="h-2" />
            {stats.overdueMilestones > 0 && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {stats.overdueMilestones} overdue payment{stats.overdueMilestones > 1 ? 's' : ''}
              </p>
            )}
          </div>

          {/* Milestones list */}
          <div className="space-y-2">
            {milestones.map((m) => {
              const config = STATUS_CONFIG[m.status as MilestoneStatus] || STATUS_CONFIG.pending;
              const Icon = config.icon;
              const isOverdue = m.status === 'pending' && m.due_date && new Date(m.due_date) < new Date();

              return (
                <div
                  key={m.id}
                  className={`border rounded-lg p-3 space-y-1 ${isOverdue ? 'border-destructive/50 bg-destructive/5' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className={`h-4 w-4 ${isOverdue ? 'text-destructive' : m.status === 'received' ? 'text-green-600' : 'text-muted-foreground'}`} />
                      <span className="text-sm font-medium">{m.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={isOverdue ? 'destructive' : config.variant} className="text-[10px] px-1.5 py-0">
                        {isOverdue ? 'Overdue' : config.label}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => {
                          setEditingMilestone(m.id);
                          setEditStatus(m.status as MilestoneStatus);
                          setEditReceivedAmount(String(m.received_amount || ''));
                          setEditReceivedDate(m.received_date || '');
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{formatCurrency(Number(m.amount))} ({m.percentage}%)</span>
                    {m.due_date && (
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {format(new Date(m.due_date), 'MMM d, yyyy')}
                      </span>
                    )}
                    {m.status === 'received' && m.received_amount > 0 && (
                      <span className="text-green-600">
                        Received: {formatCurrency(Number(m.received_amount))}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Update milestone status dialog */}
      <Dialog open={!!editingMilestone} onOpenChange={(open) => !open && setEditingMilestone(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Update Payment Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Status</Label>
              <Select value={editStatus} onValueChange={(v) => setEditStatus(v as MilestoneStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="invoiced">Invoiced</SelectItem>
                  <SelectItem value="received">Received</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editStatus === 'received' && (
              <>
                <div>
                  <Label>Received Amount</Label>
                  <Input
                    type="number"
                    value={editReceivedAmount}
                    onChange={(e) => setEditReceivedAmount(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label>Received Date</Label>
                  <Input
                    type="date"
                    value={editReceivedDate}
                    onChange={(e) => setEditReceivedDate(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingMilestone(null)}>Cancel</Button>
            <Button onClick={() => editingMilestone && handleUpdateStatus(editingMilestone)} disabled={updateMilestone.isPending}>
              {updateMilestone.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PaymentMilestonesCard;
