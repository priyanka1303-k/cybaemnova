import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target } from 'lucide-react';
import { useMyPerformance } from '@/hooks/usePerformance';
import { DAILY_TARGET } from '@/types/crm';

const TargetProgressWidget: React.FC = () => {
  const { myPerformance } = useMyPerformance();
  const achieved = myPerformance?.dealsToday || 0;
  const target: number = DAILY_TARGET;
  const percent = Math.min((achieved / target) * 100, 100);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Target className="h-3.5 w-3.5" />
          Target Progress
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3 flex flex-col items-center justify-center">
        {target === 0 ? (
          <div className="flex flex-col items-center justify-center py-4 text-center">
            <Target className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No target set</p>
          </div>
        ) : (
          <>
            <svg width="100" height="100" className="transform -rotate-90">
              <circle cx="50" cy="50" r={radius} stroke="hsl(var(--muted))" strokeWidth="8" fill="none" />
              <circle
                cx="50" cy="50" r={radius}
                stroke={percent >= 100 ? 'hsl(var(--success))' : 'hsl(var(--primary))'}
                strokeWidth="8" fill="none" strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700"
              />
            </svg>
            <p className="text-lg font-bold -mt-2">{Math.round(percent)}%</p>
            <p className="text-[10px] text-muted-foreground">{achieved} / {target} deals today</p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default TargetProgressWidget;
