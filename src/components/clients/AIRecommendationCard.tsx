import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Sparkles, Check, X, TrendingUp, Info } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { type ClientAIRecommendation } from '@/hooks/useClients';
import { AIDisclaimer } from '@/components/common/AIDisclaimer';

interface AIRecommendationCardProps {
  recommendations: ClientAIRecommendation[];
  onAccept: (id: string) => void;
  onIgnore: (id: string) => void;
  currency?: string;
}

export const AIRecommendationCard: React.FC<AIRecommendationCardProps> = ({
  recommendations,
  onAccept,
  onIgnore,
  currency = 'INR',
}) => {
  if (recommendations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Best Next Offer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <Sparkles className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No recommendations available</p>
            <p className="text-sm">Check back later for AI-powered suggestions</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Best Next Offer
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            {recommendations.length} suggestion{recommendations.length > 1 ? 's' : ''}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className="p-4 rounded-lg border bg-gradient-to-br from-primary/5 to-transparent"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div>
                <Badge variant="secondary" className="mb-2">
                  {rec.recommendation_type === 'next_offer' && 'Next Offer'}
                  {rec.recommendation_type === 'upsell' && 'Upsell'}
                  {rec.recommendation_type === 'cross_sell' && 'Cross-Sell'}
                  {rec.recommendation_type === 'retention' && 'Retention'}
                </Badge>
                <h4 className="font-semibold">
                  {rec.services?.name || rec.recommended_package || 'Service Recommendation'}
                </h4>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground mb-1">Confidence</p>
                <div className="flex items-center gap-2">
                  <Progress 
                    value={rec.confidence_score || 0} 
                    className="w-16 h-2" 
                  />
                  <span className="text-sm font-medium">{rec.confidence_score}%</span>
                </div>
              </div>
            </div>

            {/* Reasoning */}
            {rec.reasoning && (
              <p className="text-sm text-muted-foreground mb-3">
                {rec.reasoning}
              </p>
            )}

            {/* Expected Revenue */}
            {(rec.expected_revenue_min || rec.expected_revenue_max) && (
              <div className="flex items-center gap-2 mb-4 p-2 rounded bg-muted/50">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-sm">
                  Expected Revenue: {formatCurrency(rec.expected_revenue_min || 0)}
                  {rec.expected_revenue_max && ` - ${formatCurrency(rec.expected_revenue_max)}`}
                </span>
              </div>
            )}

            {/* Low confidence warning */}
            {(rec.confidence_score || 0) < 60 && (
              <div className="flex items-center gap-2 mb-3 p-2 rounded bg-warning/10 text-warning-foreground">
                <Info className="w-4 h-4" />
                <span className="text-xs">Low confidence - consider additional analysis</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="default"
                onClick={() => onAccept(rec.id)}
                className="flex-1"
              >
                <Check className="w-4 h-4 mr-1" />
                Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onIgnore(rec.id)}
                className="flex-1"
              >
                <X className="w-4 h-4 mr-1" />
                Ignore
              </Button>
            </div>
          </div>
        ))}

        <AIDisclaimer />
      </CardContent>
    </Card>
  );
};
