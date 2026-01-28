import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus, DollarSign, Calendar, BarChart3 } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';

interface CLVCardProps {
  clvActual: number;
  clvTrend: 'up' | 'stable' | 'down';
  totalRevenue: number;
  avgDealSize: number;
  dealsCount: number;
  clientAgeMonths: number;
  purchaseFrequency: number;
  currency?: string;
  compact?: boolean;
}

export const CLVCard: React.FC<CLVCardProps> = ({
  clvActual,
  clvTrend,
  totalRevenue,
  avgDealSize,
  dealsCount,
  clientAgeMonths,
  purchaseFrequency,
  currency = 'INR',
  compact = false,
}) => {
  const getTrendIcon = () => {
    switch (clvTrend) {
      case 'up':
        return <TrendingUp className="w-5 h-5 text-green-500" />;
      case 'down':
        return <TrendingDown className="w-5 h-5 text-red-500" />;
      default:
        return <Minus className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getTrendBadge = () => {
    switch (clvTrend) {
      case 'up':
        return <Badge variant="default" className="bg-green-500">Trending Up</Badge>;
      case 'down':
        return <Badge variant="destructive">Trending Down</Badge>;
      default:
        return <Badge variant="secondary">Stable</Badge>;
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
        <DollarSign className="w-8 h-8 text-primary" />
        <div>
          <p className="text-sm text-muted-foreground">Lifetime Value</p>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold">{formatCurrency(clvActual)}</span>
            {getTrendIcon()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Client Lifetime Value</CardTitle>
          {getTrendBadge()}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Main CLV */}
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-full bg-primary/10">
            <DollarSign className="w-8 h-8 text-primary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Projected 3-Year CLV</p>
            <div className="flex items-center gap-2">
              <span className="text-3xl font-bold">{formatCurrency(clvActual)}</span>
              {getTrendIcon()}
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
          <div>
            <p className="text-sm text-muted-foreground">Total Revenue</p>
            <p className="text-lg font-semibold">{formatCurrency(totalRevenue)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Avg Deal Size</p>
            <p className="text-lg font-semibold">{formatCurrency(avgDealSize)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <BarChart3 className="w-3 h-3" /> Deals Closed
            </p>
            <p className="text-lg font-semibold">{dealsCount}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Client Age
            </p>
            <p className="text-lg font-semibold">
              {clientAgeMonths > 12 
                ? `${Math.floor(clientAgeMonths / 12)}y ${clientAgeMonths % 12}m`
                : `${clientAgeMonths} months`
              }
            </p>
          </div>
        </div>

        {/* Purchase Frequency */}
        <div className="p-3 rounded-lg bg-muted/50">
          <p className="text-sm text-muted-foreground">Purchase Frequency</p>
          <p className="text-lg font-semibold">{purchaseFrequency.toFixed(1)} deals/year</p>
        </div>
      </CardContent>
    </Card>
  );
};
