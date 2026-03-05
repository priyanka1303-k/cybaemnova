import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Zap, TrendingUp, Eye } from 'lucide-react';

interface ProspectTierBadgeProps {
  score: number;
  showLabel?: boolean;
}

export const getProspectTier = (score: number) => {
  if (score >= 80) return { tier: 1, label: 'Tier 1', action: 'Immediate Outreach', color: 'bg-red-500/15 text-red-600 border-red-200 dark:bg-red-500/20 dark:text-red-400 dark:border-red-800', icon: Zap };
  if (score >= 50) return { tier: 2, label: 'Tier 2', action: 'Marketing Nurture', color: 'bg-amber-500/15 text-amber-600 border-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-800', icon: TrendingUp };
  return { tier: 3, label: 'Tier 3', action: 'Monitor Only', color: 'bg-blue-500/15 text-blue-600 border-blue-200 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-800', icon: Eye };
};

export const ProspectTierBadge: React.FC<ProspectTierBadgeProps> = ({ score, showLabel = true }) => {
  const tier = getProspectTier(score);
  const Icon = tier.icon;

  return (
    <Badge variant="outline" className={`text-xs px-1.5 py-0.5 font-semibold ${tier.color}`}>
      <Icon className="w-3 h-3 mr-1" />
      {tier.label}
      {showLabel && <span className="ml-1 font-normal opacity-75">· {tier.action}</span>}
    </Badge>
  );
};
