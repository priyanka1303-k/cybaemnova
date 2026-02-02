import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Star, ThumbsUp, ThumbsDown, Minus, CheckCircle } from 'lucide-react';
import { useWorkItemSatisfaction } from '@/hooks/useItilGovernance';

interface CsatSurveyWidgetProps {
  workItemId: string;
  csatSent: boolean;
}

export const CsatSurveyWidget = ({ workItemId, csatSent }: CsatSurveyWidgetProps) => {
  const { satisfaction, submitSurvey, isLoading } = useWorkItemSatisfaction(workItemId);
  const [csatScore, setCsatScore] = useState<number>(0);
  const [npsScore, setNpsScore] = useState<number | null>(null);
  const [comment, setComment] = useState('');

  if (!csatSent || !satisfaction) {
    return null;
  }

  if (satisfaction.submitted_at) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            Feedback Received
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">CSAT:</span>
            <div className="flex">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-5 w-5 ${star <= (satisfaction.csat_score || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`}
                />
              ))}
            </div>
            <span className="font-medium">{satisfaction.csat_score}/5</span>
          </div>
          {satisfaction.nps_score !== null && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">NPS:</span>
              <Badge variant={satisfaction.nps_score >= 9 ? 'default' : satisfaction.nps_score >= 7 ? 'secondary' : 'destructive'}>
                {satisfaction.nps_score}/10
              </Badge>
              <span className="text-xs text-muted-foreground">
                {satisfaction.nps_score >= 9 ? '(Promoter)' : satisfaction.nps_score >= 7 ? '(Passive)' : '(Detractor)'}
              </span>
            </div>
          )}
          {satisfaction.feedback_comment && (
            <div>
              <span className="text-sm text-muted-foreground">Comment:</span>
              <p className="text-sm mt-1">{satisfaction.feedback_comment}</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  const handleSubmit = async () => {
    await submitSurvey.mutateAsync({
      id: satisfaction.id,
      csatScore,
      npsScore: npsScore || undefined,
      comment: comment || undefined,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5" />
          Customer Satisfaction Survey
        </CardTitle>
        <CardDescription>
          Help us improve by rating your experience
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label>How satisfied are you with the resolution? *</Label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setCsatScore(star)}
                className="p-1 hover:scale-110 transition-transform"
              >
                <Star
                  className={`h-8 w-8 ${star <= csatScore ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`}
                />
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {csatScore === 1 && 'Very Dissatisfied'}
            {csatScore === 2 && 'Dissatisfied'}
            {csatScore === 3 && 'Neutral'}
            {csatScore === 4 && 'Satisfied'}
            {csatScore === 5 && 'Very Satisfied'}
          </p>
        </div>

        <div className="space-y-2">
          <Label>How likely are you to recommend us? (0-10)</Label>
          <div className="flex flex-wrap gap-1">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
              <button
                key={score}
                type="button"
                onClick={() => setNpsScore(score)}
                className={`w-9 h-9 rounded-md border text-sm font-medium transition-colors ${
                  npsScore === score
                    ? score >= 9
                      ? 'bg-green-500 text-white border-green-500'
                      : score >= 7
                      ? 'bg-yellow-500 text-white border-yellow-500'
                      : 'bg-red-500 text-white border-red-500'
                    : 'hover:bg-muted'
                }`}
              >
                {score}
              </button>
            ))}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><ThumbsDown className="h-3 w-3" /> Not at all likely</span>
            <span className="flex items-center gap-1">Extremely likely <ThumbsUp className="h-3 w-3" /></span>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Additional Comments</Label>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell us more about your experience..."
            rows={3}
          />
        </div>

        <Button
          onClick={handleSubmit}
          disabled={csatScore === 0 || submitSurvey.isPending}
          className="w-full"
        >
          Submit Feedback
        </Button>
      </CardContent>
    </Card>
  );
};

// Analytics component for dashboard
export const CsatAnalyticsCard = () => {
  const { analytics } = useWorkItemSatisfaction();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Satisfaction</CardTitle>
        <CardDescription>CSAT & NPS metrics from resolved issues</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-3xl font-bold">{analytics.avgCsat.toFixed(1)}</div>
            <div className="text-xs text-muted-foreground">Avg CSAT (1-5)</div>
            <div className="flex justify-center mt-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-3 w-3 ${star <= Math.round(analytics.avgCsat) ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`}
                />
              ))}
            </div>
          </div>
          <div className="text-center">
            <div className={`text-3xl font-bold ${analytics.npsScore >= 50 ? 'text-green-500' : analytics.npsScore >= 0 ? 'text-yellow-500' : 'text-red-500'}`}>
              {analytics.npsScore > 0 ? '+' : ''}{analytics.npsScore}
            </div>
            <div className="text-xs text-muted-foreground">NPS Score</div>
            <div className="text-xs mt-1">
              {analytics.npsScore >= 50 ? 'Excellent' : analytics.npsScore >= 0 ? 'Good' : 'Needs Improvement'}
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold">{analytics.totalResponses}</div>
            <div className="text-xs text-muted-foreground">Responses</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-red-500">{analytics.lowCsatCount}</div>
            <div className="text-xs text-muted-foreground">Low CSAT Alerts</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
