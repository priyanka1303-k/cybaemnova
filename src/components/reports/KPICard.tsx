import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, TrendingDown, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KPICardProps {
  label: string;
  value: string;
  change?: string;
  positive?: boolean;
  icon: LucideIcon;
}

const KPICard: React.FC<KPICardProps> = ({ label, value, change, positive, icon: Icon }) => (
  <Card className="bg-card">
    <CardContent className="pt-3 pb-3 px-3">
      <div className="flex items-start justify-between mb-2">
        <div className="p-1.5 rounded-lg bg-primary/10">
          <Icon className="h-3.5 w-3.5 text-primary" />
        </div>
        {change && (
          <span className={cn('text-[10px] font-medium flex items-center gap-0.5',
            positive ? 'text-emerald-600' : 'text-rose-500')}>
            {positive ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
            {change}
          </span>
        )}
      </div>
      <div className="text-base font-bold text-foreground leading-none mb-0.5">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </CardContent>
  </Card>
);

export default KPICard;
