import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useGamification } from '@/hooks/useGamification';
import { useAuth } from '@/contexts/AuthContext';
import { Award, Star, Trophy, Target, Loader2 } from 'lucide-react';

export const UserBadgesCard: React.FC = () => {
  const { user } = useAuth();
  const { badges, getUserBadgesById, getTotalPoints, milestones, getUserMilestoneProgress, isFeatureEnabled, isLoading } = useGamification();

  const badgesEnabled = isFeatureEnabled('badges_enabled');
  const milestonesEnabled = isFeatureEnabled('milestones_enabled');

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (!badgesEnabled && !milestonesEnabled) {
    return null;
  }

  const userBadges = user ? getUserBadgesById(user.id) : [];
  const totalPoints = user ? getTotalPoints(user.id) : 0;
  const milestoneProgress = user ? getUserMilestoneProgress(user.id) : [];

  const getBadgeDetails = (badgeId: string) => {
    return badges.find(b => b.id === badgeId);
  };

  const getBadgeIcon = (type: string) => {
    switch (type) {
      case 'top_closer': return <Trophy className="h-6 w-6 text-yellow-500" />;
      case 'consistency_star': return <Star className="h-6 w-6 text-purple-500" />;
      case 'team_player': return <Target className="h-6 w-6 text-blue-500" />;
      case 'milestone': return <Award className="h-6 w-6 text-green-500" />;
      default: return <Award className="h-6 w-6 text-primary" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            Achievements
          </span>
          <Badge variant="secondary" className="text-lg">
            {totalPoints} pts
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Badges Section */}
        {badgesEnabled && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Earned Badges</h4>
            {userBadges.length > 0 ? (
              <div className="grid grid-cols-3 gap-3">
                {userBadges.map(ub => {
                  const badge = getBadgeDetails(ub.badge_id);
                  if (!badge) return null;
                  return (
                    <div 
                      key={ub.id} 
                      className="flex flex-col items-center p-3 bg-muted/50 rounded-lg"
                      title={badge.description || badge.name}
                    >
                      {getBadgeIcon(badge.badge_type)}
                      <span className="text-xs font-medium mt-1 text-center">{badge.name}</span>
                      <span className="text-xs text-muted-foreground">{badge.points_value} pts</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No badges earned yet. Keep closing deals!
              </p>
            )}
          </div>
        )}

        {/* Available Badges to Earn */}
        {badgesEnabled && userBadges.length < badges.length && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Available to Earn</h4>
            <div className="grid grid-cols-3 gap-3">
              {badges
                .filter(b => !userBadges.some(ub => ub.badge_id === b.id) && b.is_active)
                .slice(0, 3)
                .map(badge => (
                  <div 
                    key={badge.id} 
                    className="flex flex-col items-center p-3 border border-dashed rounded-lg opacity-50"
                    title={badge.description || badge.name}
                  >
                    {getBadgeIcon(badge.badge_type)}
                    <span className="text-xs font-medium mt-1 text-center">{badge.name}</span>
                    <span className="text-xs text-muted-foreground">{badge.points_value} pts</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Milestones Section */}
        {milestonesEnabled && milestones.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Milestone Progress</h4>
            <div className="space-y-3">
              {milestones.filter(m => m.is_active).slice(0, 3).map(milestone => {
                const progress = milestoneProgress.find(p => p.milestone_id === milestone.id);
                const percentage = progress 
                  ? Math.min((progress.current_value / milestone.threshold_value) * 100, 100)
                  : 0;
                const isAchieved = progress?.achieved || false;

                return (
                  <div key={milestone.id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className={isAchieved ? 'text-success font-medium' : ''}>
                        {milestone.name}
                      </span>
                      <span className="text-muted-foreground">
                        {progress?.current_value?.toLocaleString() || 0} / {milestone.threshold_value.toLocaleString()}
                      </span>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default UserBadgesCard;
