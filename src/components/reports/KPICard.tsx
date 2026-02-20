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
  <Card className="bg-card border border-border/60 hover:border-primary/30 hover:shadow-lg transition-all duration-200 group overflow-hidden relative">
    <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    <CardContent className="pt-3.5 pb-3.5 px-3.5 relative">
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 rounded-xl bg-primary/10 group-hover:bg-primary/15 transition-colors duration-200 ring-1 ring-primary/10">
          <Icon className="h-3.5 w-3.5 text-primary" />
        </div>
        {change && (
          <span className={cn(
            'text-[10px] font-semibold flex items-center gap-0.5 px-1.5 py-0.5 rounded-full',
            positive
              ? 'text-success bg-success/10'
              : 'text-destructive bg-destructive/10'
          )}>
            {positive ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
            {change}
          </span>
        )}
      </div>
      <div className="text-lg font-bold text-foreground leading-none mb-1 tracking-tight">{value}</div>
      <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">{label}</div>
    </CardContent>
  </Card>
);

export default KPICard;
