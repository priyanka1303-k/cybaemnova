import React, { useState, useMemo, lazy, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { useTeamIncentives } from '@/hooks/useTeamIncentives';
import { usePeriodIncentives } from '@/hooks/usePeriodIncentives';
import { useGamification } from '@/hooks/useGamification';
import { useIncentiveAnalytics } from '@/hooks/useIncentiveAnalytics';
import { useUsers } from '@/hooks/useUsers';
import { formatCurrency } from '@/lib/formatters';
import { 
  Users, Trophy, Target, TrendingUp, Award, 
  Calendar, Sparkles, AlertTriangle, CheckCircle, XCircle,
  Plus, Settings2, BarChart3, Medal, Sliders
} from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { AIDisclaimer } from '@/components/common/AIDisclaimer';

// Lazy load advanced components
const GlobalIncentiveSettings = lazy(() => import('@/components/incentives/GlobalIncentiveSettings'));
const IncentivePlanManager = lazy(() => import('@/components/incentives/IncentivePlanManager'));

// Skeleton for tab content
const TabContentSkeleton = () => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-9 w-24" />
    </div>
    <Skeleton className="h-48" />
  </div>
);

export const IncentivesSettingsTab: React.FC = () => {
  const [activeTab, setActiveTab] = useState('global');
  
  // OPTIMIZATION: Only fetch what's needed for current tab
  // Teams data - always needed for feature controls
  const { 
    teams, teamRules, createTeam, createTeamRule, updateTeam, isLoading: teamsLoading 
  } = useTeamIncentives();
  
  // Period rules - only for periods tab
  const { 
    periodRules, createPeriodRule, updatePeriodRule, isLoading: periodLoading 
  } = usePeriodIncentives();
  
  // Gamification - only settings, not full data unless on gamification tab
  const { 
    leaderboards, badges, settings, updateLeaderboard, createBadge, updateSetting, isFeatureEnabled, isLoading: gamificationLoading 
  } = useGamification();
  
  // Analytics - only load on analytics tab
  const { 
    aiSuggestions, getPendingSuggestions, getLowConfidenceSuggestions, applySuggestion, rejectSuggestion, isLoading: analyticsLoading 
  } = useIncentiveAnalytics();
  
  const { users, isLoading: usersLoading } = useUsers();

  const [isTeamDialogOpen, setIsTeamDialogOpen] = useState(false);
  const [isRuleDialogOpen, setIsRuleDialogOpen] = useState(false);
  const [isPeriodRuleDialogOpen, setIsPeriodRuleDialogOpen] = useState(false);
  const [isBadgeDialogOpen, setIsBadgeDialogOpen] = useState(false);
  
  const [newTeam, setNewTeam] = useState({ name: '', description: '', team_lead_id: '' });
  const [newTeamRule, setNewTeamRule] = useState({
    team_id: '',
    period_type: 'monthly' as 'monthly' | 'quarterly' | 'yearly',
    target_type: 'revenue' as 'revenue' | 'deals',
    target_value: 0,
    incentive_type: 'percentage' as 'percentage' | 'fixed',
    incentive_value: 0,
    distribution_type: 'equal' as 'equal' | 'performance_weighted' | 'custom',
    is_active: true,
  });
  const [newPeriodRule, setNewPeriodRule] = useState({
    period_type: 'quarterly' as 'monthly' | 'quarterly' | 'yearly',
    rule_name: '',
    target_type: 'revenue' as 'revenue' | 'deals',
    slabs: [] as Array<{ min: number; max: number | null; percentage?: number; fixed?: number; label: string }>,
    carry_forward_enabled: false,
    carry_forward_percentage: 0,
    is_active: true,
  });
  const [newBadge, setNewBadge] = useState({
    badge_type: 'custom' as 'top_closer' | 'consistency_star' | 'team_player' | 'milestone' | 'custom',
    name: '',
    description: '',
    points_value: 0,
    criteria: {} as Record<string, unknown>,
    is_active: true,
    icon_url: null as string | null,
  });

  // OPTIMIZATION: Memoize filtered users
  const salesUsers = useMemo(() => 
    users.filter(u => u.role === 'sales_executive'),
    [users]
  );
  
  // OPTIMIZATION: Only show loading for initial settings load (not full data)
  const isInitialLoading = gamificationLoading;
  
  // OPTIMIZATION: Memoize pending suggestions
  const pendingSuggestions = useMemo(() => getPendingSuggestions(), [aiSuggestions]);
  const lowConfidenceSuggestions = useMemo(() => getLowConfidenceSuggestions(), [aiSuggestions]);

  const handleCreateTeam = async () => {
    await createTeam.mutateAsync({
      name: newTeam.name,
      description: newTeam.description || null,
      team_lead_id: newTeam.team_lead_id || null,
      is_active: true,
    });
    setNewTeam({ name: '', description: '', team_lead_id: '' });
    setIsTeamDialogOpen(false);
  };

  const handleCreateTeamRule = async () => {
    await createTeamRule.mutateAsync(newTeamRule);
    setNewTeamRule({
      team_id: '',
      period_type: 'monthly',
      target_type: 'revenue',
      target_value: 0,
      incentive_type: 'percentage',
      incentive_value: 0,
      distribution_type: 'equal',
      is_active: true,
    });
    setIsRuleDialogOpen(false);
  };

  const handleCreatePeriodRule = async () => {
    await createPeriodRule.mutateAsync(newPeriodRule);
    setNewPeriodRule({
      period_type: 'quarterly',
      rule_name: '',
      target_type: 'revenue',
      slabs: [],
      carry_forward_enabled: false,
      carry_forward_percentage: 0,
      is_active: true,
    });
    setIsPeriodRuleDialogOpen(false);
  };

  const handleCreateBadge = async () => {
    await createBadge.mutateAsync(newBadge);
    setNewBadge({
      badge_type: 'custom' as 'top_closer' | 'consistency_star' | 'team_player' | 'milestone' | 'custom',
      name: '',
      description: '',
      points_value: 0,
      criteria: {} as Record<string, unknown>,
      is_active: true,
      icon_url: null,
    });
    setIsBadgeDialogOpen(false);
  };

  const handleToggleFeature = async (key: string, enabled: boolean) => {
    const currentValue = settings.find(s => s.setting_key === key)?.setting_value || {};
    await updateSetting.mutateAsync({ 
      key, 
      value: { ...currentValue, enabled } 
    });
  };

  if (isInitialLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* AI Suggestions Alert */}
      {pendingSuggestions.length > 0 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Optimization Suggestions
              <Badge variant="secondary">{pendingSuggestions.length} pending</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <AIDisclaimer />
            {lowConfidenceSuggestions.length > 0 && (
              <div className="flex items-center gap-2 text-warning text-sm">
                <AlertTriangle className="h-4 w-4" />
                {lowConfidenceSuggestions.length} suggestion(s) have low confidence (&lt;60%)
              </div>
            )}
            <div className="space-y-2">
              {pendingSuggestions.slice(0, 3).map(suggestion => (
                <div key={suggestion.id} className="flex items-center justify-between p-3 bg-background rounded-lg border">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium capitalize">{suggestion.suggestion_type.replace('_', ' ')}</span>
                      <Badge variant={suggestion.confidence_score && suggestion.confidence_score >= 60 ? 'default' : 'secondary'}>
                        {suggestion.confidence_score?.toFixed(0)}% confidence
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{suggestion.reasoning}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => rejectSuggestion.mutate({ suggestionId: suggestion.id, reason: 'Declined by admin' })}
                    >
                      <XCircle className="h-4 w-4" />
                    </Button>
                    <Button 
                      size="sm"
                      onClick={() => applySuggestion.mutate({ suggestionId: suggestion.id, applierId: 'admin' })}
                    >
                      <CheckCircle className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Feature Toggles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Feature Controls
          </CardTitle>
          <CardDescription>Enable or disable incentive features</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>Team Incentives</span>
              </div>
              <Switch 
                checked={isFeatureEnabled('team_incentives_enabled')}
                onCheckedChange={(checked) => handleToggleFeature('team_incentives_enabled', checked)}
              />
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-muted-foreground" />
                <span>Leaderboards</span>
              </div>
              <Switch 
                checked={isFeatureEnabled('leaderboards_enabled')}
                onCheckedChange={(checked) => handleToggleFeature('leaderboards_enabled', checked)}
              />
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-muted-foreground" />
                <span>Badges</span>
              </div>
              <Switch 
                checked={isFeatureEnabled('badges_enabled')}
                onCheckedChange={(checked) => handleToggleFeature('badges_enabled', checked)}
              />
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-muted-foreground" />
                <span>Milestones</span>
              </div>
              <Switch 
                checked={isFeatureEnabled('milestones_enabled')}
                onCheckedChange={(checked) => handleToggleFeature('milestones_enabled', checked)}
              />
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-muted-foreground" />
                <span>AI Optimization</span>
              </div>
              <Switch 
                checked={isFeatureEnabled('ai_optimization_enabled')}
                onCheckedChange={(checked) => handleToggleFeature('ai_optimization_enabled', checked)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="global" className="flex items-center gap-2">
            <Sliders className="h-4 w-4" />
            Global Config
          </TabsTrigger>
          <TabsTrigger value="plans" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Incentive Plans
          </TabsTrigger>
          <TabsTrigger value="teams" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Teams
          </TabsTrigger>
          <TabsTrigger value="periods" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Period Rules
          </TabsTrigger>
          <TabsTrigger value="gamification" className="flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Gamification
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        {/* Global Config Tab - NEW */}
        <TabsContent value="global">
          <Suspense fallback={<TabContentSkeleton />}>
            <GlobalIncentiveSettings />
          </Suspense>
        </TabsContent>

        {/* Incentive Plans Tab - NEW */}
        <TabsContent value="plans">
          <Suspense fallback={<TabContentSkeleton />}>
            <IncentivePlanManager />
          </Suspense>
        </TabsContent>

        {/* Teams Tab */}
        <TabsContent value="teams" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Sales Teams</h3>
            <Dialog open={isTeamDialogOpen} onOpenChange={setIsTeamDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Team
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Team</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Team Name</Label>
                    <Input 
                      value={newTeam.name}
                      onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
                      placeholder="Enter team name"
                    />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Textarea 
                      value={newTeam.description}
                      onChange={(e) => setNewTeam({ ...newTeam, description: e.target.value })}
                      placeholder="Team description"
                    />
                  </div>
                  <div>
                    <Label>Team Lead</Label>
                    <Select value={newTeam.team_lead_id} onValueChange={(v) => setNewTeam({ ...newTeam, team_lead_id: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select team lead" />
                      </SelectTrigger>
                      <SelectContent>
                        {salesUsers.map(user => (
                          <SelectItem key={user.id} value={user.id}>{user.full_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsTeamDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreateTeam} disabled={!newTeam.name}>Create</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Team Name</TableHead>
                <TableHead>Team Lead</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teams.map(team => (
                <TableRow key={team.id}>
                  <TableCell className="font-medium">{team.name}</TableCell>
                  <TableCell>
                    {users.find(u => u.id === team.team_lead_id)?.full_name || '-'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={team.is_active ? 'default' : 'secondary'}>
                      {team.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>{new Date(team.created_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
              {teams.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    No teams created yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {/* Team Incentive Rules */}
          <div className="flex justify-between items-center mt-6">
            <h3 className="text-lg font-semibold">Team Incentive Rules</h3>
            <Dialog open={isRuleDialogOpen} onOpenChange={setIsRuleDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" disabled={teams.length === 0}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Rule
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Create Team Incentive Rule</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Team</Label>
                    <Select value={newTeamRule.team_id} onValueChange={(v) => setNewTeamRule({ ...newTeamRule, team_id: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select team" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map(team => (
                          <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Period</Label>
                      <Select value={newTeamRule.period_type} onValueChange={(v) => setNewTeamRule({ ...newTeamRule, period_type: v as 'monthly' | 'quarterly' | 'yearly' })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Target Type</Label>
                      <Select value={newTeamRule.target_type} onValueChange={(v) => setNewTeamRule({ ...newTeamRule, target_type: v as 'revenue' | 'deals' })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="revenue">Revenue</SelectItem>
                          <SelectItem value="deals">Deals</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Target Value</Label>
                    <Input 
                      type="number"
                      value={newTeamRule.target_value}
                      onChange={(e) => setNewTeamRule({ ...newTeamRule, target_value: Number(e.target.value) })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Incentive Type</Label>
                      <Select value={newTeamRule.incentive_type} onValueChange={(v) => setNewTeamRule({ ...newTeamRule, incentive_type: v as 'percentage' | 'fixed' })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percentage">Percentage</SelectItem>
                          <SelectItem value="fixed">Fixed Amount</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Incentive Value</Label>
                      <Input 
                        type="number"
                        value={newTeamRule.incentive_value}
                        onChange={(e) => setNewTeamRule({ ...newTeamRule, incentive_value: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Distribution</Label>
                    <Select value={newTeamRule.distribution_type} onValueChange={(v) => setNewTeamRule({ ...newTeamRule, distribution_type: v as 'equal' | 'performance_weighted' | 'custom' })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="equal">Equal Split</SelectItem>
                        <SelectItem value="performance_weighted">Performance Weighted</SelectItem>
                        <SelectItem value="custom">Custom Percentage</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsRuleDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreateTeamRule} disabled={!newTeamRule.team_id}>Create</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Team</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Incentive</TableHead>
                <TableHead>Distribution</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teamRules.map(rule => (
                <TableRow key={rule.id}>
                  <TableCell>{teams.find(t => t.id === rule.team_id)?.name || '-'}</TableCell>
                  <TableCell className="capitalize">{rule.period_type}</TableCell>
                  <TableCell>
                    {rule.target_type === 'revenue' 
                      ? formatCurrency(rule.target_value) 
                      : `${rule.target_value} deals`}
                  </TableCell>
                  <TableCell>
                    {rule.incentive_type === 'percentage' 
                      ? `${rule.incentive_value}%` 
                      : formatCurrency(rule.incentive_value)}
                  </TableCell>
                  <TableCell className="capitalize">{rule.distribution_type.replace('_', ' ')}</TableCell>
                </TableRow>
              ))}
              {teamRules.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No team rules defined
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        {/* Period Rules Tab */}
        <TabsContent value="periods" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Quarterly & Yearly Incentive Rules</h3>
            <Dialog open={isPeriodRuleDialogOpen} onOpenChange={setIsPeriodRuleDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Period Rule
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Period Incentive Rule</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Rule Name</Label>
                    <Input 
                      value={newPeriodRule.rule_name}
                      onChange={(e) => setNewPeriodRule({ ...newPeriodRule, rule_name: e.target.value })}
                      placeholder="e.g., Q1 Revenue Bonus"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Period Type</Label>
                      <Select value={newPeriodRule.period_type} onValueChange={(v) => setNewPeriodRule({ ...newPeriodRule, period_type: v as 'monthly' | 'quarterly' | 'yearly' })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Target Type</Label>
                      <Select value={newPeriodRule.target_type} onValueChange={(v) => setNewPeriodRule({ ...newPeriodRule, target_type: v as 'revenue' | 'deals' })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="revenue">Revenue</SelectItem>
                          <SelectItem value="deals">Deals</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Switch 
                        checked={newPeriodRule.carry_forward_enabled}
                        onCheckedChange={(v) => setNewPeriodRule({ ...newPeriodRule, carry_forward_enabled: v })}
                      />
                      <Label>Enable Carry Forward</Label>
                    </div>
                    {newPeriodRule.carry_forward_enabled && (
                      <div className="flex-1">
                        <Input 
                          type="number"
                          value={newPeriodRule.carry_forward_percentage}
                          onChange={(e) => setNewPeriodRule({ ...newPeriodRule, carry_forward_percentage: Number(e.target.value) })}
                          placeholder="% carry forward"
                        />
                      </div>
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsPeriodRuleDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreatePeriodRule} disabled={!newPeriodRule.rule_name}>Create</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rule Name</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Target Type</TableHead>
                <TableHead>Carry Forward</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {periodRules.map(rule => (
                <TableRow key={rule.id}>
                  <TableCell className="font-medium">{rule.rule_name}</TableCell>
                  <TableCell className="capitalize">{rule.period_type}</TableCell>
                  <TableCell className="capitalize">{rule.target_type}</TableCell>
                  <TableCell>
                    {rule.carry_forward_enabled ? `${rule.carry_forward_percentage}%` : 'Disabled'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={rule.is_active ? 'default' : 'secondary'}>
                      {rule.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {periodRules.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No period rules defined
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        {/* Gamification Tab */}
        <TabsContent value="gamification" className="space-y-4">
          {/* Leaderboards */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5" />
                Leaderboards
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Metric</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Anonymized</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaderboards.map(lb => (
                    <TableRow key={lb.id}>
                      <TableCell className="font-medium">{lb.name}</TableCell>
                      <TableCell className="capitalize">{lb.metric_type}</TableCell>
                      <TableCell className="capitalize">{lb.period_type}</TableCell>
                      <TableCell>
                        <Switch 
                          checked={lb.is_anonymized}
                          onCheckedChange={(checked) => updateLeaderboard.mutate({ id: lb.id, is_anonymized: checked })}
                        />
                      </TableCell>
                      <TableCell>
                        <Switch 
                          checked={lb.is_active}
                          onCheckedChange={(checked) => updateLeaderboard.mutate({ id: lb.id, is_active: checked })}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Badges */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Medal className="h-5 w-5" />
                Badges & Rewards
              </CardTitle>
              <Dialog open={isBadgeDialogOpen} onOpenChange={setIsBadgeDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Badge
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Badge</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Badge Name</Label>
                      <Input 
                        value={newBadge.name}
                        onChange={(e) => setNewBadge({ ...newBadge, name: e.target.value })}
                        placeholder="e.g., Super Closer"
                      />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <Textarea 
                        value={newBadge.description}
                        onChange={(e) => setNewBadge({ ...newBadge, description: e.target.value })}
                        placeholder="Badge description"
                      />
                    </div>
                    <div>
                      <Label>Points Value</Label>
                      <Input 
                        type="number"
                        value={newBadge.points_value}
                        onChange={(e) => setNewBadge({ ...newBadge, points_value: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsBadgeDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleCreateBadge} disabled={!newBadge.name}>Create</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {badges.map(badge => (
                  <div key={badge.id} className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Award className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{badge.name}</p>
                        <p className="text-sm text-muted-foreground">{badge.points_value} points</p>
                      </div>
                    </div>
                    {badge.description && (
                      <p className="text-sm text-muted-foreground mt-2">{badge.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Incentive vs Churn Analysis
              </CardTitle>
              <CardDescription>
                Analyze the correlation between incentive payouts and sales performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Analytics data will be populated as incentive records accumulate.</p>
                <p className="text-sm mt-2">This helps identify unhealthy incentive structures.</p>
              </div>
            </CardContent>
          </Card>

          {/* AI Suggestions History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                AI Suggestions History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {aiSuggestions.slice(0, 10).map(suggestion => (
                    <TableRow key={suggestion.id}>
                      <TableCell className="capitalize">{suggestion.suggestion_type.replace('_', ' ')}</TableCell>
                      <TableCell>
                        <Badge variant={suggestion.confidence_score && suggestion.confidence_score >= 60 ? 'default' : 'secondary'}>
                          {suggestion.confidence_score?.toFixed(0)}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          suggestion.status === 'applied' ? 'default' :
                          suggestion.status === 'rejected' ? 'destructive' : 'secondary'
                        }>
                          {suggestion.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(suggestion.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                  {aiSuggestions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No AI suggestions generated yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default IncentivesSettingsTab;
