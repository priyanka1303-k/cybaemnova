import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useIncentiveEngine, IncentivePlan, IncentiveSlab } from '@/hooks/useIncentiveEngine';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight, Loader2, Settings2 } from 'lucide-react';

const IncentivePlanBuilder: React.FC = () => {
  const { tenantId, user } = useAuth();
  const { plans, slabs, createPlan, updatePlan, deletePlan, createSlab, deleteSlab } = useIncentiveEngine();
  const [expandedPlan, setExpandedPlan] = useState<string | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [slabOpen, setSlabOpen] = useState(false);
  const [editPlan, setEditPlan] = useState<IncentivePlan | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const [planForm, setPlanForm] = useState<{
    plan_name: string;
    applicable_role_key: string;
    calculation_type: 'percentage' | 'fixed' | 'slab_based';
    unlock_condition: 'after_target' | 'partial_target' | 'milestone';
    unlock_percentage: string;
    recurring_bonus: boolean;
    description: string;
  }>({
    plan_name: '',
    applicable_role_key: 'sales_executive',
    calculation_type: 'slab_based',
    unlock_condition: 'after_target',
    unlock_percentage: '100',
    recurring_bonus: false,
    description: '',
  });

  const [slabForm, setSlabForm] = useState({
    min_percentage_achievement: '',
    max_percentage_achievement: '',
    incentive_percentage: '',
    fixed_bonus: '',
    label: '',
  });

  const openCreatePlan = () => {
    setEditPlan(null);
    setPlanForm({ plan_name: '', applicable_role_key: 'sales_executive', calculation_type: 'slab_based', unlock_condition: 'after_target', unlock_percentage: '100', recurring_bonus: false, description: '' });
    setPlanOpen(true);
  };

  const openEditPlan = (p: IncentivePlan) => {
    setEditPlan(p);
    setPlanForm({
      plan_name: p.plan_name,
      applicable_role_key: p.applicable_role_key,
      calculation_type: p.calculation_type,
      unlock_condition: p.unlock_condition,
      unlock_percentage: String(p.unlock_percentage),
      recurring_bonus: p.recurring_bonus,
      description: p.description || '',
    });
    setPlanOpen(true);
  };

  const openAddSlab = (planId: string) => {
    setSelectedPlanId(planId);
    setSlabForm({ min_percentage_achievement: '', max_percentage_achievement: '', incentive_percentage: '', fixed_bonus: '', label: '' });
    setSlabOpen(true);
  };

  const handlePlanSubmit = async () => {
    if (!tenantId || !planForm.plan_name) return;
    const payload = {
      tenant_id: tenantId,
      plan_name: planForm.plan_name,
      applicable_role_key: planForm.applicable_role_key,
      calculation_type: planForm.calculation_type,
      unlock_condition: planForm.unlock_condition,
      unlock_percentage: Number(planForm.unlock_percentage),
      recurring_bonus: planForm.recurring_bonus,
      is_active: true,
      description: planForm.description || null,
      created_by: user?.id || null,
    };
    if (editPlan) {
      await updatePlan.mutateAsync({ id: editPlan.id, ...payload });
    } else {
      await createPlan.mutateAsync(payload);
    }
    setPlanOpen(false);
  };

  const handleSlabSubmit = async () => {
    if (!tenantId || !selectedPlanId) return;
    await createSlab.mutateAsync({
      tenant_id: tenantId,
      plan_id: selectedPlanId,
      min_percentage_achievement: Number(slabForm.min_percentage_achievement),
      max_percentage_achievement: slabForm.max_percentage_achievement ? Number(slabForm.max_percentage_achievement) : null,
      incentive_percentage: Number(slabForm.incentive_percentage || 0),
      fixed_bonus: Number(slabForm.fixed_bonus || 0),
      label: slabForm.label || null,
    });
    setSlabOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Incentive Plans</h2>
          <p className="text-sm text-muted-foreground">Configure slab-based commission structures</p>
        </div>
        <Button onClick={openCreatePlan} size="sm">
          <Plus className="h-4 w-4 mr-2" /> New Plan
        </Button>
      </div>

      {plans.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Settings2 className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No incentive plans configured</p>
            <Button className="mt-4" onClick={openCreatePlan}><Plus className="h-4 w-4 mr-2" />Create First Plan</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {plans.map(plan => {
            const planSlabs = slabs.filter(s => s.plan_id === plan.id);
            const isExpanded = expandedPlan === plan.id;
            return (
              <Card key={plan.id} className="overflow-hidden">
                <div
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedPlan(isExpanded ? null : plan.id)}
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                    <div>
                      <p className="font-semibold">{plan.plan_name}</p>
                      <p className="text-xs text-muted-foreground">{plan.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">{plan.calculation_type.replace('_', ' ')}</Badge>
                    <Badge variant="secondary" className="capitalize">{plan.unlock_condition.replace('_', ' ')}</Badge>
                    {plan.recurring_bonus && <Badge variant="secondary">Recurring</Badge>}
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); openEditPlan(plan); }}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={e => { e.stopPropagation(); deletePlan.mutate(plan.id); }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t">
                    <div className="p-4 bg-muted/20">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm font-medium">Commission Slabs ({planSlabs.length})</p>
                        <Button size="sm" variant="outline" onClick={() => openAddSlab(plan.id)}>
                          <Plus className="h-3.5 w-3.5 mr-1.5" /> Add Slab
                        </Button>
                      </div>
                      {planSlabs.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">No slabs added yet</p>
                      ) : (
                        <div className="space-y-2">
                          {planSlabs
                            .sort((a, b) => a.min_percentage_achievement - b.min_percentage_achievement)
                            .map(slab => (
                            <div key={slab.id} className="flex items-center justify-between bg-background rounded-lg px-3 py-2 border">
                              <div className="flex items-center gap-3">
                                <Badge variant="outline" className="font-mono text-xs">
                                  {slab.min_percentage_achievement}% – {slab.max_percentage_achievement ?? '∞'}%
                                </Badge>
                                <span className="text-sm text-muted-foreground">{slab.label}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                {slab.incentive_percentage > 0 && (
                                  <span className="text-sm font-semibold text-primary">{slab.incentive_percentage}% commission</span>
                                )}
                                {slab.fixed_bonus > 0 && (
                                  <span className="text-sm font-semibold text-primary">+ {formatCurrency(slab.fixed_bonus)}</span>
                                )}
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteSlab.mutate(slab.id)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Plan Dialog */}
      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editPlan ? 'Edit Plan' : 'Create Incentive Plan'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Plan Name *</Label>
              <Input placeholder="e.g. Q1 Revenue Slab" value={planForm.plan_name} onChange={e => setPlanForm(f => ({ ...f, plan_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Applicable Role</Label>
                <Select value={planForm.applicable_role_key} onValueChange={v => setPlanForm(f => ({ ...f, applicable_role_key: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sales_executive">Sales Executive</SelectItem>
                    <SelectItem value="branch_manager">Branch Manager</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Calculation Type *</Label>
                <Select value={planForm.calculation_type} onValueChange={(v: any) => setPlanForm(f => ({ ...f, calculation_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage</SelectItem>
                    <SelectItem value="fixed">Fixed</SelectItem>
                    <SelectItem value="slab_based">Slab Based</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Unlock Condition *</Label>
                <Select value={planForm.unlock_condition} onValueChange={(v: any) => setPlanForm(f => ({ ...f, unlock_condition: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="after_target">After Target</SelectItem>
                    <SelectItem value="partial_target">Partial Target</SelectItem>
                    <SelectItem value="milestone">Milestone</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Unlock at % Achievement</Label>
                <Input type="number" placeholder="100" value={planForm.unlock_percentage} onChange={e => setPlanForm(f => ({ ...f, unlock_percentage: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Input placeholder="Plan description..." value={planForm.description} onChange={e => setPlanForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={planForm.recurring_bonus} onCheckedChange={v => setPlanForm(f => ({ ...f, recurring_bonus: v }))} />
              <Label>Recurring bonus (MRR / renewals)</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlanOpen(false)}>Cancel</Button>
            <Button onClick={handlePlanSubmit} disabled={createPlan.isPending || updatePlan.isPending}>
              {(createPlan.isPending || updatePlan.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editPlan ? 'Update' : 'Create Plan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Slab Dialog */}
      <Dialog open={slabOpen} onOpenChange={setSlabOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Commission Slab</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Min Achievement % *</Label>
                <Input type="number" placeholder="100" value={slabForm.min_percentage_achievement} onChange={e => setSlabForm(f => ({ ...f, min_percentage_achievement: e.target.value }))} />
              </div>
              <div>
                <Label>Max Achievement %</Label>
                <Input type="number" placeholder="∞ (leave blank)" value={slabForm.max_percentage_achievement} onChange={e => setSlabForm(f => ({ ...f, max_percentage_achievement: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Commission %</Label>
                <Input type="number" placeholder="5" value={slabForm.incentive_percentage} onChange={e => setSlabForm(f => ({ ...f, incentive_percentage: e.target.value }))} />
              </div>
              <div>
                <Label>Fixed Bonus (₹)</Label>
                <Input type="number" placeholder="0" value={slabForm.fixed_bonus} onChange={e => setSlabForm(f => ({ ...f, fixed_bonus: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Label</Label>
              <Input placeholder="e.g. Star Achiever" value={slabForm.label} onChange={e => setSlabForm(f => ({ ...f, label: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSlabOpen(false)}>Cancel</Button>
            <Button onClick={handleSlabSubmit} disabled={createSlab.isPending}>
              {createSlab.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Slab
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default IncentivePlanBuilder;
