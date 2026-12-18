import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Target, Zap, Lightbulb, TrendingUp } from 'lucide-react';
import { getServiceRecommendations, ServiceRecommendation, FUTURA_SERVICES } from '@/lib/serviceIntelligence';

interface ServiceRecommendationCardProps {
  signals: Array<{ signal_type?: string; signal_category?: string; signal_title?: string; signal_detail?: string }>;
  companyName?: string;
  aiRecommendedServices?: Array<{ name: string; match_score: number; pitch_angle: string }>;
}

const ServiceRecommendationCard: React.FC<ServiceRecommendationCardProps> = ({ 
  signals, 
  companyName,
  aiRecommendedServices,
}) => {
  // Use AI-recommended services if available, otherwise calculate from signals
  const recommendations: ServiceRecommendation[] = aiRecommendedServices?.length 
    ? aiRecommendedServices.map(s => ({
        service: s.name,
        category: 'india' as const, // Default category
        pitch: s.pitch_angle,
        matchScore: s.match_score,
      }))
    : getServiceRecommendations(signals);

  if (!recommendations.length) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-4 text-center text-muted-foreground">
          <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No service recommendations yet</p>
          <p className="text-xs">Enrich prospect to detect intent signals</p>
        </CardContent>
      </Card>
    );
  }

  const topRecommendation = recommendations[0];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          Recommended Futura-IT Services
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Top Recommendation - Featured */}
        <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{topRecommendation.service}</span>
                <Badge 
                  variant="secondary" 
                  className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                >
                  {topRecommendation.matchScore}% match
                </Badge>
              </div>
              <Badge variant="outline" className="mt-1 text-[10px]">
                {topRecommendation.category === 'india' ? '🇮🇳 India' : '🌍 Global'}
              </Badge>
            </div>
          </div>
          
          <div className="mt-2 p-2 rounded bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
            <div className="flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-sm">{topRecommendation.pitch}</p>
            </div>
          </div>
        </div>

        {/* Other Recommendations */}
        {recommendations.length > 1 && (
          <>
            <Separator />
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Other matches</p>
              {recommendations.slice(1, 4).map((rec, i) => (
                <div 
                  key={i} 
                  className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant="outline" 
                      className={`text-[10px] ${
                        rec.matchScore >= 80 ? 'border-green-500 text-green-600' :
                        rec.matchScore >= 60 ? 'border-amber-500 text-amber-600' :
                        'border-slate-300 text-slate-600'
                      }`}
                    >
                      {rec.matchScore}%
                    </Badge>
                    <span className="text-sm">{rec.service}</span>
                  </div>
                  <Badge variant="outline" className="text-[9px]">
                    {rec.category === 'india' ? '🇮🇳' : '🌍'}
                  </Badge>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Signal Sources */}
        {signals.length > 0 && (
          <>
            <Separator />
            <div>
              <p className="text-xs text-muted-foreground mb-2">Based on detected signals</p>
              <div className="flex flex-wrap gap-1">
                {signals.slice(0, 5).map((signal, i) => (
                  <Badge key={i} variant="outline" className="text-[10px]">
                    <Zap className="w-2 h-2 mr-1 text-amber-500" />
                    {signal.signal_title || signal.signal_type || 'Signal'}
                  </Badge>
                ))}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ServiceRecommendationCard;
