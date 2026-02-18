import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Brain, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2, Target, MessageSquare, Minus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/formatters';

interface DealCoachProps {
  closure: {
    id: string;
    business_name?: string;
    amount?: number;
    payment_status?: string;
    created_at?: string;
    client_category?: string;
    services_selected?: any;
    discount_percentage?: number;
  };
}

interface CoachInsight {
  win_probability: number;
  risk_level: 'low' | 'medium' | 'high';
  risk_factors: string[];
  suggested_next_action: string;
  follow_up_message: string;
  discount_alert?: string;
  stage_duration_analysis: string;
  similar_deals_insight: string;
}

export const AIDealCoach: React.FC<DealCoachProps> = ({ closure }) => {
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState<CoachInsight | null>(null);

  const analyzeeDeal = async () => {
    setLoading(true);
    try {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-router`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.session?.access_token}`,
          },
          body: JSON.stringify({
            task: 'analysis',
            prompt: `Analyze this deal and provide coaching insights. Return JSON with: win_probability (0-100), risk_level (low/medium/high), risk_factors (array of strings), suggested_next_action (string), follow_up_message (string), discount_alert (string or null), stage_duration_analysis (string), similar_deals_insight (string).

Deal details:
- Business: ${closure.business_name}
- Amount: ₹${closure.amount}
- Payment Status: ${closure.payment_status}
- Created: ${closure.created_at}
- Category: ${closure.client_category}
- Discount: ${closure.discount_percentage || 0}%
- Services: ${JSON.stringify(closure.services_selected)}

Consider: deal age, payment status, discount level, and suggest concrete next steps.`,
            entityType: 'deal',
            entityId: closure.id,
          }),
        }
      );

      if (!response.ok) throw new Error('Analysis failed');
      const data = await response.json();
      
      if (data.success && typeof data.response === 'object') {
        setInsight(data.response as CoachInsight);
      } else {
        toast.error('Could not parse AI analysis');
      }
    } catch (error) {
      toast.error('Deal analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const riskColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-success bg-success/10';
      case 'medium': return 'text-warning bg-warning/10';
      case 'high': return 'text-destructive bg-destructive/10';
      default: return '';
    }
  };

  const probColor = (prob: number) => {
    if (prob >= 70) return 'text-success';
    if (prob >= 40) return 'text-warning';
    return 'text-destructive';
  };

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            AI Deal Coach
          </CardTitle>
          <Button size="sm" variant="outline" onClick={analyzeeDeal} disabled={loading}>
            {loading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Target className="h-3 w-3 mr-1" />}
            {insight ? 'Re-analyze' : 'Analyze Deal'}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {!insight && !loading && (
          <p className="text-xs text-muted-foreground text-center py-4">
            Click "Analyze Deal" to get AI-powered coaching insights
          </p>
        )}

        {loading && (
          <div className="flex items-center justify-center py-6 gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">Analyzing deal...</span>
          </div>
        )}

        {insight && (
          <>
            {/* Win Probability & Risk */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted/50 p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Win Probability</p>
                <p className={`text-2xl font-bold ${probColor(insight.win_probability)}`}>
                  {insight.win_probability}%
                </p>
                {insight.win_probability >= 50 ? (
                  <TrendingUp className="h-3 w-3 mx-auto mt-1 text-success" />
                ) : (
                  <TrendingDown className="h-3 w-3 mx-auto mt-1 text-destructive" />
                )}
              </div>
              <div className="rounded-lg bg-muted/50 p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Risk Level</p>
                <Badge className={`${riskColor(insight.risk_level)} capitalize text-xs`}>
                  {insight.risk_level}
                </Badge>
              </div>
            </div>

            {/* Risk Factors */}
            {insight.risk_factors?.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Risk Factors</p>
                {insight.risk_factors.map((factor, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <AlertTriangle className="h-3 w-3 text-warning shrink-0 mt-0.5" />
                    <span>{factor}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Discount Alert */}
            {insight.discount_alert && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-2">
                <p className="text-xs font-medium text-destructive flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Discount Alert
                </p>
                <p className="text-xs text-muted-foreground mt-1">{insight.discount_alert}</p>
              </div>
            )}

            {/* Next Action */}
            <div className="rounded-lg bg-primary/5 border border-primary/10 p-2">
              <p className="text-xs font-medium flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-primary" />
                Suggested Next Action
              </p>
              <p className="text-xs text-muted-foreground mt-1">{insight.suggested_next_action}</p>
            </div>

            {/* Follow-up Message */}
            <div className="rounded-lg bg-muted/50 p-2">
              <p className="text-xs font-medium flex items-center gap-1 mb-1">
                <MessageSquare className="h-3 w-3" />
                Suggested Follow-up
              </p>
              <p className="text-xs text-muted-foreground italic">"{insight.follow_up_message}"</p>
            </div>

            {/* Stage Duration */}
            <div className="text-xs text-muted-foreground">
              <Minus className="h-3 w-3 inline mr-1" />
              {insight.stage_duration_analysis}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
