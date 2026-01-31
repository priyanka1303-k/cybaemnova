import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Zap,
  Cloud,
  Shield,
  Users,
  TrendingUp,
  DollarSign,
  Settings,
  Server,
  AlertTriangle,
} from 'lucide-react';
import { useAIProspectDetails, ITSignal, IntentSignal } from '@/hooks/useAIProspectDetails';

interface ITSignalsCardProps {
  prospectId: string;
}

const getSignalIcon = (category: string) => {
  switch (category) {
    case 'job_posting': return <Users className="w-4 h-4 text-blue-500" />;
    case 'tech_adoption': return <Settings className="w-4 h-4 text-purple-500" />;
    case 'funding': return <DollarSign className="w-4 h-4 text-green-500" />;
    case 'expansion': return <TrendingUp className="w-4 h-4 text-amber-500" />;
    case 'migration': return <Cloud className="w-4 h-4 text-sky-500" />;
    case 'security': return <Shield className="w-4 h-4 text-red-500" />;
    case 'hiring_burst': return <Zap className="w-4 h-4 text-orange-500" />;
    default: return <Server className="w-4 h-4 text-muted-foreground" />;
  }
};

const getIntentIcon = (signalType: string) => {
  switch (signalType) {
    case 'cloud_devops': return <Cloud className="w-4 h-4 text-sky-500" />;
    case 'cybersecurity': return <Shield className="w-4 h-4 text-red-500" />;
    case 'it_manager_hiring': return <Users className="w-4 h-4 text-blue-500" />;
    case 'tech_adoption': return <Settings className="w-4 h-4 text-purple-500" />;
    case 'hiring': return <Users className="w-4 h-4 text-green-500" />;
    case 'funding': return <DollarSign className="w-4 h-4 text-emerald-500" />;
    case 'expansion': return <TrendingUp className="w-4 h-4 text-amber-500" />;
    case 'office_expansion': return <TrendingUp className="w-4 h-4 text-orange-500" />;
    case 'tech_migration': return <Cloud className="w-4 h-4 text-indigo-500" />;
    default: return <Zap className="w-4 h-4 text-muted-foreground" />;
  }
};

const getCategoryLabel = (category: string) => {
  const labels: Record<string, string> = {
    job_posting: 'Job Posting',
    tech_adoption: 'Tech Adoption',
    funding: 'Funding',
    expansion: 'Expansion',
    migration: 'Migration',
    security: 'Security',
    hiring_burst: 'Hiring Burst',
  };
  return labels[category] || category;
};

const getPointsColor = (points: number) => {
  if (points >= 25) return 'text-red-600';
  if (points >= 15) return 'text-amber-600';
  return 'text-slate-600';
};

const ITSignalsCard: React.FC<ITSignalsCardProps> = ({ prospectId }) => {
  const { itSignals, intentSignals, isLoading } = useAIProspectDetails(prospectId);

  const totalPoints = (itSignals || []).reduce((sum, s) => sum + s.points_awarded, 0);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Zap className="w-4 h-4" />
            IT Intent Signals
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasSignals = (itSignals && itSignals.length > 0) || (intentSignals && intentSignals.length > 0);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            IT Intent Signals
          </CardTitle>
          {totalPoints > 0 && (
            <Badge variant="secondary" className={`${getPointsColor(totalPoints)} font-mono`}>
              +{totalPoints} pts
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {!hasSignals ? (
          <div className="text-center py-4 text-muted-foreground">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No IT signals detected</p>
            <p className="text-xs">Run AI analysis to detect signals</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[250px]">
            <div className="space-y-3">
              {/* IT Signals (from job postings, etc.) */}
              {itSignals && itSignals.map((signal) => (
                <div key={signal.id} className="p-2 rounded-lg bg-muted/30 border border-border/50">
                  <div className="flex items-start gap-2">
                    {getSignalIcon(signal.signal_category)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-sm truncate">{signal.signal_title}</span>
                        <Badge variant="outline" className={`text-xs shrink-0 ${getPointsColor(signal.points_awarded)}`}>
                          +{signal.points_awarded}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{signal.signal_detail}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {getCategoryLabel(signal.signal_category)}
                        </Badge>
                        {signal.tech_stack_detected && signal.tech_stack_detected.length > 0 && (
                          <div className="flex gap-1">
                            {signal.tech_stack_detected.slice(0, 3).map((tech, i) => (
                              <Badge key={i} variant="outline" className="text-[10px] px-1">
                                {tech}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Intent Signals */}
              {intentSignals && intentSignals.length > 0 && (
                <>
                  {itSignals && itSignals.length > 0 && (
                    <div className="text-xs text-muted-foreground font-medium pt-2">Intent Analysis</div>
                  )}
                  {intentSignals.map((signal) => (
                    <div key={signal.id} className="p-2 rounded-lg bg-primary/5 border border-primary/10">
                      <div className="flex items-start gap-2">
                        {getIntentIcon(signal.signal_type)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm truncate">{signal.signal_title}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-xs text-muted-foreground">Strength:</span>
                              <Progress value={signal.strength} className="w-12 h-1.5" />
                              <span className="text-xs font-mono">{signal.strength}%</span>
                            </div>
                          </div>
                          {signal.signal_description && (
                            <p className="text-xs text-muted-foreground mt-0.5">{signal.signal_description}</p>
                          )}
                          <div className="flex items-center gap-2 mt-1.5">
                            <Badge variant="outline" className="text-[10px]">
                              {signal.signal_type.replace(/_/g, ' ')}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground">
                              Confidence: {signal.confidence_score}%
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};

export default ITSignalsCard;
