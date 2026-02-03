import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, TrendingUp, TrendingDown, AlertTriangle, Check, Info } from 'lucide-react';
import { useAIPricing, PricingRecommendation } from '@/hooks/useAIPricing';
import { formatCurrency } from '@/lib/formatters';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';

interface AIPricingAdvisorProps {
  serviceId: string;
  serviceName: string;
  clientIndustry?: string;
  clientCountry?: string;
  dealSize?: string;
  currency: string;
  currentPrice?: number;
  quotationId?: string;
  onAcceptPrice?: (price: number) => void;
}

const AIPricingAdvisor: React.FC<AIPricingAdvisorProps> = ({
  serviceId,
  serviceName,
  clientIndustry,
  clientCountry,
  dealSize,
  currency,
  currentPrice,
  quotationId,
  onAcceptPrice,
}) => {
  const { getRecommendation, isLoading } = useAIPricing();
  const [recommendation, setRecommendation] = React.useState<PricingRecommendation | null>(null);

  const fetchRecommendation = async () => {
    try {
      const result = await getRecommendation.mutateAsync({
        service_id: serviceId,
        service_name: serviceName,
        client_industry: clientIndustry,
        client_country: clientCountry,
        deal_size: dealSize,
        currency,
        current_price: currentPrice,
        quotation_id: quotationId,
      });
      setRecommendation(result);
    } catch (error) {
      console.error('Failed to get recommendation:', error);
    }
  };

  const getRiskBadge = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low':
        return <Badge className="bg-green-500 text-white">Low Risk</Badge>;
      case 'high':
        return <Badge className="bg-red-500 text-white">High Risk</Badge>;
      default:
        return <Badge variant="secondary">Normal</Badge>;
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'bg-green-500';
    if (confidence >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (!recommendation) {
    return (
      <Card className="border-dashed border-primary/50 bg-gradient-to-br from-primary/5 to-transparent">
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-primary/10">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-medium">AI Pricing Advisor</p>
              <p className="text-sm text-muted-foreground">Get smart pricing recommendations</p>
            </div>
          </div>
          <Button onClick={fetchRecommendation} disabled={isLoading} size="sm">
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Get Suggestion
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-base">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Pricing Recommendation
          </div>
          {getRiskBadge(recommendation.risk_level)}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Confidence */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Confidence</span>
            <span className="font-medium">{recommendation.confidence_percent}%</span>
          </div>
          <Progress 
            value={recommendation.confidence_percent} 
            className={`h-2 ${getConfidenceColor(recommendation.confidence_percent)}`}
          />
          {recommendation.confidence_percent < 60 && (
            <p className="text-xs text-amber-600 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              Low confidence - limited historical data
            </p>
          )}
        </div>

        {/* Price Range Visualization */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Price Range</span>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>Based on guardrails & historical data</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <TrendingDown className="w-4 h-4 text-red-500" />
            <span className="text-red-600">{formatCurrency(recommendation.price_range.min)}</span>
            <div className="flex-1 h-2 bg-gradient-to-r from-red-200 via-green-200 to-blue-200 rounded-full relative">
              <div 
                className="absolute w-3 h-3 bg-primary rounded-full -top-0.5 border-2 border-white shadow"
                style={{
                  left: `${Math.min(100, Math.max(0, ((recommendation.recommended_price - recommendation.price_range.min) / (recommendation.price_range.max - recommendation.price_range.min)) * 100))}%`,
                  transform: 'translateX(-50%)',
                }}
              />
            </div>
            <span className="text-blue-600">{formatCurrency(recommendation.price_range.max)}</span>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
        </div>

        {/* Recommended Price */}
        <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Recommended Price</p>
              <p className="text-2xl font-bold text-primary">
                {formatCurrency(recommendation.recommended_price)}
              </p>
            </div>
            {onAcceptPrice && (
              <Button 
                size="sm" 
                onClick={() => onAcceptPrice(recommendation.recommended_price)}
              >
                <Check className="w-4 h-4 mr-1" />
                Apply
              </Button>
            )}
          </div>
        </div>

        {/* Reasoning */}
        <div className="text-sm">
          <p className="text-muted-foreground mb-1">AI Reasoning:</p>
          <p className="text-foreground">{recommendation.reasoning}</p>
        </div>

        {/* Historical Context */}
        {recommendation.historical_data.similar_deals_count > 0 && (
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2 bg-muted rounded">
              <p className="font-medium">{recommendation.historical_data.similar_deals_count}</p>
              <p className="text-muted-foreground">Similar Deals</p>
            </div>
            <div className="p-2 bg-muted rounded">
              <p className="font-medium">{formatCurrency(recommendation.historical_data.average_price)}</p>
              <p className="text-muted-foreground">Avg Price</p>
            </div>
            <div className="p-2 bg-muted rounded">
              <p className="font-medium">{recommendation.historical_data.win_rate.toFixed(0)}%</p>
              <p className="text-muted-foreground">Win Rate</p>
            </div>
          </div>
        )}

        {/* Current vs Recommended */}
        {currentPrice && currentPrice !== recommendation.recommended_price && (
          <div className="flex items-center gap-2 p-2 rounded bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>
              Your price ({formatCurrency(currentPrice)}) differs from recommendation by{' '}
              <strong>
                {((Math.abs(currentPrice - recommendation.recommended_price) / recommendation.recommended_price) * 100).toFixed(1)}%
              </strong>
            </span>
          </div>
        )}

        {/* Guardrail Warning */}
        {currentPrice && currentPrice < recommendation.guardrails.minimum && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 text-sm">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span className="text-red-700 dark:text-red-400">
              Price is below minimum guardrail. Approval required.
            </span>
          </div>
        )}

        {/* Refresh */}
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={fetchRecommendation}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
          Refresh Recommendation
        </Button>
      </CardContent>
    </Card>
  );
};

export default AIPricingAdvisor;
