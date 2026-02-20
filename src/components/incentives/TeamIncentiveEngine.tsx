import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { useIncentiveEngine } from '@/hooks/useIncentiveEngine';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { Users, Plus, Target, Loader2 } from 'lucide-react';

const TeamIncentiveEngine: React.FC = () => {
  const { tenantId, user } = useAuth();
  const { teamTargets, teamDistributions, createTeamTarget, createTeamDistribution } = useIncentiveEngine();
  const [targetOpen, setTargetOpen] = useState(false);
  const [distOpen, setDistOpen] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  const [targetForm, setTargetForm] = useState({
    team_name: '', target_amount: '', target_type: 'revenue' as const,
    period_start: '', period_end: '',
  });

  const [distForm, setDistForm] = useState({
    total_team_incentive: '', achieved_amount: '',
    distribution_logic: 'equal' as const,
    period_start: '', period_end: '',
  });

  const handleCreateTarget = async () => {
    if (!tenantId) return;
    await createTeamTarget.mutateAsync({
      tenant_id: tenantId,
      team_name: targetForm.team_name,
      manager_id: user?.id || null,
      target_amount: Number(targetForm.target_amount),
      target_type: targetForm.target_type,
      period_start: targetForm.period_start,
      period_end: targetForm.period_end,
      is_active: true,
      created_by: user?.id || null,
    });
    setTargetOpen(false);
  };

  const handleCreateDist = async () => {
    if (!tenantId || !selectedTeamId) return;
    const achieved = Number(distForm.achieved_amount);
    const teamTarget = teamTargets.find(t => t.id === selectedTeamId);
    const achievementPct = teamTarget ? (achieved / teamTarget.target_amount) * 100 : 0;

    await createTeamDistribution.mutateAsync({
      tenant_id: tenantId,
      team_id: selectedTeamId,
      total_team_incentive: Number(distForm.total_team_incentive),
      achieved_amount: achieved,
      achievement_percentage: achievementPct,
      distribution_logic: distForm.distribution_logic,
      payout_status: 'pending',
      period_start: distForm.period_start,
      period_end: distForm.period_end,
    });
    setDistOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Team Incentive Engine</h2>
          <p className="text-sm text-muted-foreground">Manage team targets and incentive distributions</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setTargetOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Team Target
          </Button>
          <Button size="sm" onClick={() => setDistOpen(true)} disabled={teamTargets.length === 0}>
            <Plus className="h-4 w-4 mr-2" /> Distribution
          </Button>
        </div>
      </div>

      {teamTargets.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No team targets configured</p>
            <Button className="mt-4" onClick={() => setTargetOpen(true)}><Plus className="h-4 w-4 mr-2" />Create Team Target</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {teamTargets.map(team => {
            const dist = teamDistributions.filter(d => d.team_id === team.id);
            const latestDist = dist[0];
            const achPct = latestDist?.achievement_percentage || 0;
            return (
              <Card key={team.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{team.team_name}</CardTitle>
                    <Badge variant={team.is_active ? 'default' : 'secondary'}>
                      {team.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <CardDescription>
                    {new Date(team.period_start).toLocaleDateString()} – {new Date(team.period_end).toLocaleDateString()}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Target</span>
                    <span className="font-semibold">{formatCurrency(team.target_amount)}</span>
                  </div>
                  {latestDist && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Achieved</span>
                        <span className="font-semibold">{formatCurrency(latestDist.achieved_amount)}</span>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                          <span>Achievement</span>
                          <span>{achPct.toFixed(1)}%</span>
                        </div>
                        <Progress value={Math.min(achPct, 100)} className="h-2" />
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Team Incentive</span>
                        <span className="font-bold text-primary">{formatCurrency(latestDist.total_team_incentive)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="capitalize text-xs">{latestDist.distribution_logic.replace('_', ' ')}</Badge>
                        <Badge variant={latestDist.payout_status === 'paid' ? 'default' : 'secondary'} className="capitalize text-xs">
                          {latestDist.payout_status}
                        </Badge>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Team Target Dialog */}
      <Dialog open={targetOpen} onOpenChange={setTargetOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Team Target</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Team Name *</Label>
              <Input placeholder="e.g. India Sales Pod" value={targetForm.team_name} onChange={e => setTargetForm(f => ({ ...f, team_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Target Amount *</Label>
                <Input type="number" placeholder="0" value={targetForm.target_amount} onChange={e => setTargetForm(f => ({ ...f, target_amount: e.target.value }))} />
              </div>
              <div>
                <Label>Target Type</Label>
                <Select value={targetForm.target_type} onValueChange={(v: any) => setTargetForm(f => ({ ...f, target_type: v }))}>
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
                <Label>Period Start *</Label>
                <Input type="date" value={targetForm.period_start} onChange={e => setTargetForm(f => ({ ...f, period_start: e.target.value }))} />
              </div>
              <div>
                <Label>Period End *</Label>
                <Input type="date" value={targetForm.period_end} onChange={e => setTargetForm(f => ({ ...f, period_end: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTargetOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateTarget} disabled={createTeamTarget.isPending}>
              {createTeamTarget.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Distribution Dialog */}
      <Dialog open={distOpen} onOpenChange={setDistOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Record Team Distribution</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Team *</Label>
              <Select value={selectedTeamId || ''} onValueChange={setSelectedTeamId}>
                <SelectTrigger><SelectValue placeholder="Select team..." /></SelectTrigger>
                <SelectContent>
                  {teamTargets.map(t => <SelectItem key={t.id} value={t.id}>{t.team_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Achieved Amount</Label>
                <Input type="number" placeholder="0" value={distForm.achieved_amount} onChange={e => setDistForm(f => ({ ...f, achieved_amount: e.target.value }))} />
              </div>
              <div>
                <Label>Total Incentive</Label>
                <Input type="number" placeholder="0" value={distForm.total_team_incentive} onChange={e => setDistForm(f => ({ ...f, total_team_incentive: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Distribution Logic</Label>
              <Select value={distForm.distribution_logic} onValueChange={(v: any) => setDistForm(f => ({ ...f, distribution_logic: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="equal">Equal Split</SelectItem>
                  <SelectItem value="weighted_by_revenue">Weighted by Revenue</SelectItem>
                  <SelectItem value="manager_bonus">Manager Bonus</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Period Start</Label>
                <Input type="date" value={distForm.period_start} onChange={e => setDistForm(f => ({ ...f, period_start: e.target.value }))} />
              </div>
              <div>
                <Label>Period End</Label>
                <Input type="date" value={distForm.period_end} onChange={e => setDistForm(f => ({ ...f, period_end: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDistOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateDist} disabled={createTeamDistribution.isPending}>
              {createTeamDistribution.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Distribution
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TeamIncentiveEngine;
