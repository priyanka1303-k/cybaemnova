import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, RefreshCw, AlertTriangle } from 'lucide-react';
import { useAiSummary, useGenerateAiSummary } from '@/hooks/useAppraisalPhase3';

const READINESS_LABEL: Record<string, string> = {
  ready_now: 'Ready Now', ready_6_12_months: 'Ready 6–12 months',
  develop: 'Develop further', not_ready: 'Not Ready',
};

export const AiSummaryCard: React.FC<{ appraisalId: string; canGenerate: boolean }> = ({ appraisalId, canGenerate }) => {
  const { data: summary } = useAiSummary(appraisalId);
  const generate = useGenerateAiSummary();

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center justify-between">
          <span className="flex items-center gap-2"><Sparkles className="h-4 w-4" /> AI Performance Summary</span>
          {canGenerate && (
            <Button size="sm" variant="outline" disabled={generate.isPending} onClick={() => generate.mutate(appraisalId)}>
              <RefreshCw className={`h-3 w-3 mr-1 ${generate.isPending ? 'animate-spin' : ''}`} />
              {summary ? 'Regenerate' : 'Generate'}
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {!summary && <p className="text-xs text-muted-foreground">No AI summary yet. Generate one once reviews are complete.</p>}
        {summary && (
          <>
            {summary.summary && <p className="text-sm leading-relaxed">{summary.summary}</p>}
            <div className="grid md:grid-cols-2 gap-3">
              {summary.strengths?.length > 0 && (
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground mb-1">Strengths</div>
                  <ul className="text-xs space-y-1 list-disc pl-4">{summary.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                </div>
              )}
              {summary.improvement_areas?.length > 0 && (
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground mb-1">Improvement Areas</div>
                  <ul className="text-xs space-y-1 list-disc pl-4">{summary.improvement_areas.map((s, i) => <li key={i}>{s}</li>)}</ul>
                </div>
              )}
              {summary.training_recommendations?.length > 0 && (
                <div className="md:col-span-2">
                  <div className="text-[10px] uppercase text-muted-foreground mb-1">Recommended Training</div>
                  <ul className="text-xs space-y-1 list-disc pl-4">{summary.training_recommendations.map((s, i) => <li key={i}>{s}</li>)}</ul>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {summary.promotion_readiness && (
                <Badge variant="secondary">Promotion: {READINESS_LABEL[summary.promotion_readiness] || summary.promotion_readiness}</Badge>
              )}
              {summary.risk_flags?.map((r, i) => (
                <Badge key={i} variant="destructive" className="text-xs"><AlertTriangle className="h-3 w-3 mr-1" />{r}</Badge>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground italic">AI suggestions are advisory only. Final decisions require human approval.</p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default AiSummaryCard;
