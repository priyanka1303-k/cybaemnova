import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTeamIncentives } from '@/hooks/useTeamIncentives';
import { useAuth } from '@/contexts/AuthContext';
import { useUsers } from '@/hooks/useUsers';
import { formatCurrency } from '@/lib/formatters';
import { Users, Target, TrendingUp, Award, Loader2 } from 'lucide-react';
import { useGamification } from '@/hooks/useGamification';

export const TeamPerformanceCard: React.FC = () => {
  const { user } = useAuth();
  const { teams, teamMembers, teamRecords, getTeamPerformance, getUserDistributions, isLoading } = useTeamIncentives();
  const { users } = useUsers();
  const { isFeatureEnabled } = useGamification();

  const isEnabled = isFeatureEnabled('team_incentives_enabled');

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (!isEnabled) {
    return null;
  }

  // Find user's team
  const userMembership = user ? teamMembers.find(m => m.user_id === user.id && m.is_active) : null;
  const userTeam = userMembership ? teams.find(t => t.id === userMembership.team_id) : null;

  if (!userTeam) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Team Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            You are not assigned to any team yet.
          </p>
        </CardContent>
      </Card>
    );
  }

  const teamPerformance = getTeamPerformance(userTeam.id);
  const userDistributions = user ? getUserDistributions(user.id) : [];
  const teamLead = users.find(u => u.id === userTeam.team_lead_id);
  const teamMembersList = teamMembers.filter(m => m.team_id === userTeam.id && m.is_active);

  // Get current period record
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7); // YYYY-MM
  const currentPeriodRecord = teamRecords.find(r => 
    r.team_id === userTeam.id && 
    r.period_start.startsWith(currentMonth)
  );

  const progressPercentage = currentPeriodRecord
    ? Math.min((currentPeriodRecord.achieved_value / currentPeriodRecord.target_value) * 100, 100)
    : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            {userTeam.name}
          </span>
          <Badge variant="outline">{teamMembersList.length} members</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Team Lead */}
        {teamLead && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Award className="h-4 w-4" />
            Team Lead: <span className="font-medium text-foreground">{teamLead.full_name}</span>
          </div>
        )}

        {/* Current Target Progress */}
        {currentPeriodRecord && (
          <div className="p-4 bg-muted/50 rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Current Period Target</span>
              <Badge variant={currentPeriodRecord.target_met ? 'default' : 'secondary'}>
                {currentPeriodRecord.target_met ? 'Achieved!' : 'In Progress'}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span>{formatCurrency(currentPeriodRecord.achieved_value)}</span>
              <span className="text-muted-foreground">/ {formatCurrency(currentPeriodRecord.target_value)}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-muted/30 rounded-lg text-center">
            <TrendingUp className="h-5 w-5 mx-auto text-primary mb-1" />
            <p className="text-lg font-bold">{formatCurrency(teamPerformance.totalEarned)}</p>
            <p className="text-xs text-muted-foreground">Total Earned</p>
          </div>
          <div className="p-3 bg-muted/30 rounded-lg text-center">
            <Target className="h-5 w-5 mx-auto text-success mb-1" />
            <p className="text-lg font-bold">{teamPerformance.records.filter(r => r.target_met).length}</p>
            <p className="text-xs text-muted-foreground">Targets Met</p>
          </div>
        </div>

        {/* User's Share */}
        {userDistributions.length > 0 && (
          <div className="p-3 border rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Your Team Incentive Share</p>
            <p className="text-xl font-bold text-success">
              {formatCurrency(userDistributions.reduce((sum, d) => sum + d.amount, 0))}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TeamPerformanceCard;
