import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Flame, Thermometer, Snowflake, Mail, MousePointer, MessageSquare, AlertTriangle, TrendingUp } from 'lucide-react';
import { useLeadBehaviorScoring } from '@/hooks/useLeadBehaviorScoring';
import { formatDistanceToNow } from 'date-fns';

interface LeadEngagementScorecardProps {
  leadId: string;
}

const LeadEngagementScorecard: React.FC<LeadEngagementScorecardProps> = ({ leadId }) => {
  const { score, SCORING_RULES } = useLeadBehaviorScoring(leadId);

  if (!score) {
    return (
      <Card className="border-border/60">
        <CardContent className="py-6 text-center text-muted-foreground">
          <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No engagement data yet</p>
          <p className="text-xs mt-1">Score updates when emails are opened, clicked, or replied to</p>
        </CardContent>
      </Card>
    );
  }

  const tempConfig = {
    hot: { icon: <Flame className="w-5 h-5" />, color: 'text-destructive', bg: 'bg-destructive/10' },
    warm: { icon: <Thermometer className="w-5 h-5" />, color: 'text-warning', bg: 'bg-warning/10' },
    cold: { icon: <Snowflake className="w-5 h-5" />, color: 'text-muted-foreground', bg: 'bg-muted' },
  };

  const config = tempConfig[score.temperature];

  const metrics = [
    { label: 'Email Opens', value: score.email_opens, points: `+${SCORING_RULES.email_opened}/ea`, icon: <Mail className="w-3.5 h-3.5" /> },
    { label: 'Link Clicks', value: score.link_clicks, points: `+${SCORING_RULES.link_clicked}/ea`, icon: <MousePointer className="w-3.5 h-3.5" /> },
    { label: 'Replies', value: score.replies_received, points: `+${SCORING_RULES.reply_received}/ea`, icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { label: 'No-Response', value: score.no_response_penalties, points: `${SCORING_RULES.no_response_7days}/ea`, icon: <AlertTriangle className="w-3.5 h-3.5" /> },
  ];

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <TrendingUp className="w-4 h-4" />
          Engagement Score
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Score Display */}
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center ${config.bg}`}>
            <span className={`text-xl font-bold ${config.color}`}>{score.total_score}</span>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="gap-1 text-xs capitalize">
                {config.icon}
                {score.temperature}
              </Badge>
              {score.auto_qualified && (
                <Badge variant="default" className="text-[10px]">Auto-Qualified</Badge>
              )}
            </div>
            <Progress value={score.total_score} className="h-2" />
            <div className="flex justify-between mt-1">
              <span className="text-[10px] text-muted-foreground">0 (Cold)</span>
              <span className="text-[10px] text-muted-foreground">100 (Hot)</span>
            </div>
          </div>
        </div>

        {/* Breakdown */}
        <div className="grid grid-cols-2 gap-2">
          {metrics.map((m) => (
            <div key={m.label} className="flex items-center gap-2 p-2 rounded-md border bg-muted/30">
              <div className="text-muted-foreground">{m.icon}</div>
              <div className="min-w-0">
                <p className="text-xs font-medium">{m.value}</p>
                <p className="text-[10px] text-muted-foreground truncate">{m.label} ({m.points})</p>
              </div>
            </div>
          ))}
        </div>

        {score.last_engagement_at && (
          <p className="text-[10px] text-muted-foreground text-center">
            Last engagement: {formatDistanceToNow(new Date(score.last_engagement_at), { addSuffix: true })}
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default LeadEngagementScorecard;
