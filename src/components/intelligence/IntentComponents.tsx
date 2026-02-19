import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Flame, TrendingUp, Snowflake, Zap, Target } from 'lucide-react';
import type { IntelligenceProspect } from '@/hooks/useIntelligenceProspects';

interface IntentBadgeProps {
  level: string;
  score: number;
  showScore?: boolean;
}

export const IntentBadge: React.FC<IntentBadgeProps> = ({ level, score, showScore = true }) => {
  if (level === 'HOT') {
    return (
      <div className="flex items-center gap-1.5">
        <Badge className="bg-red-500/15 text-red-600 border-red-200 dark:bg-red-500/20 dark:text-red-400 dark:border-red-800 font-semibold">
          <Flame className="w-3 h-3 mr-1" />
          HOT
        </Badge>
        {showScore && <span className="text-xs font-bold text-red-600 dark:text-red-400">{score}</span>}
      </div>
    );
  }
  if (level === 'WARM') {
    return (
      <div className="flex items-center gap-1.5">
        <Badge className="bg-orange-500/15 text-orange-600 border-orange-200 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-800 font-semibold">
          <TrendingUp className="w-3 h-3 mr-1" />
          WARM
        </Badge>
        {showScore && <span className="text-xs font-bold text-orange-600 dark:text-orange-400">{score}</span>}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <Badge className="bg-blue-500/15 text-blue-600 border-blue-200 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-800 font-semibold">
        <Snowflake className="w-3 h-3 mr-1" />
        COLD
      </Badge>
      {showScore && <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{score}</span>}
    </div>
  );
};

interface AccountHeatMeterProps {
  heat: number;
  className?: string;
}

export const AccountHeatMeter: React.FC<AccountHeatMeterProps> = ({ heat, className }) => {
  const color = heat >= 80 ? 'bg-red-500' : heat >= 50 ? 'bg-orange-500' : 'bg-blue-400';
  return (
    <div className={`space-y-1 ${className}`}>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground flex items-center gap-1">
          <Zap className="w-3 h-3" /> Heat
        </span>
        <span className="font-semibold">{heat}%</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${heat}%` }} />
      </div>
    </div>
  );
};

interface SignalChipsProps {
  signals: { type: string; title: string; score_impact: number }[];
  max?: number;
}

export const SignalChips: React.FC<SignalChipsProps> = ({ signals, max = 3 }) => {
  const shown = signals.slice(0, max);
  const rest = signals.length - max;

  const signalColor = (type: string) => {
    if (type.includes('hiring') || type.includes('devops') || type.includes('security')) return 'bg-purple-500/10 text-purple-700 border-purple-200 dark:text-purple-300 dark:border-purple-800';
    if (type.includes('funding')) return 'bg-green-500/10 text-green-700 border-green-200 dark:text-green-300 dark:border-green-800';
    if (type.includes('cloud') || type.includes('aws') || type.includes('azure')) return 'bg-blue-500/10 text-blue-700 border-blue-200 dark:text-blue-300 dark:border-blue-800';
    if (type.includes('growth') || type.includes('expansion')) return 'bg-amber-500/10 text-amber-700 border-amber-200 dark:text-amber-300 dark:border-amber-800';
    return 'bg-muted text-muted-foreground';
  };

  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((s, i) => (
        <Badge key={i} variant="outline" className={`text-xs px-1.5 py-0 ${signalColor(s.type)}`}>
          +{s.score_impact} {s.title.length > 20 ? s.title.slice(0, 20) + '…' : s.title}
        </Badge>
      ))}
      {rest > 0 && (
        <Badge variant="outline" className="text-xs px-1.5 py-0 text-muted-foreground">
          +{rest} more
        </Badge>
      )}
    </div>
  );
};
