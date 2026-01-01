import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Flame, TrendingDown } from 'lucide-react';
import { useHeatmapData } from '@/hooks/useHeatmapData';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const HeatCell: React.FC<{
  label: string;
  value: string | number;
  heatLevel: 'fast' | 'medium' | 'slow' | 'low' | 'high';
  tooltip?: string;
}> = ({ label, value, heatLevel, tooltip }) => {
  const getHeatColor = () => {
    switch (heatLevel) {
      case 'fast':
      case 'low':
        return 'bg-green-500/20 border-green-500 text-green-700 dark:text-green-300';
      case 'medium':
        return 'bg-yellow-500/20 border-yellow-500 text-yellow-700 dark:text-yellow-300';
      case 'slow':
      case 'high':
        return 'bg-red-500/20 border-red-500 text-red-700 dark:text-red-300';
      default:
        return 'bg-muted border-muted-foreground/20';
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={cn(
              'p-3 rounded-lg border-2 cursor-pointer transition-all hover:scale-105',
              getHeatColor()
            )}
          >
            <div className="text-xs font-medium truncate">{label}</div>
            <div className="text-lg font-bold">{value}</div>
          </div>
        </TooltipTrigger>
        {tooltip && (
          <TooltipContent>
            <p>{tooltip}</p>
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
};

export const SalesHeatmap: React.FC = () => {
  const { salesHeatmapData, isLoading } = useHeatmapData();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flame className="h-5 w-5" />
            Sales Speed Heatmap
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-orange-500" />
          Sales Speed Heatmap
        </CardTitle>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-green-500" /> Fast (&lt;24h)
          </span>
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-yellow-500" /> Medium (24-72h)
          </span>
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-red-500" /> Slow (&gt;72h)
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {salesHeatmapData.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {salesHeatmapData.map((data) => (
              <HeatCell
                key={data.userId}
                label={data.userName}
                value={data.leadToClosureHours > 24 
                  ? `${Math.round(data.leadToClosureHours / 24)}d` 
                  : `${data.leadToClosureHours}h`
                }
                heatLevel={data.heatLevel}
                tooltip={`${data.dealsCount} deals, Avg ${data.leadToClosureHours}h to close`}
              />
            ))}
          </div>
        ) : (
          <p className="text-center py-8 text-muted-foreground">No sales data available</p>
        )}
      </CardContent>
    </Card>
  );
};

export const DeliveryHeatmap: React.FC = () => {
  const { deliveryHeatmapData, isLoading } = useHeatmapData();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5" />
            Delivery Speed Heatmap
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingDown className="h-5 w-5 text-blue-500" />
          Delivery Speed Heatmap
        </CardTitle>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-green-500" /> Fast (&lt;4h)
          </span>
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-yellow-500" /> Medium (4-6h)
          </span>
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-red-500" /> Slow (&gt;6h)
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {deliveryHeatmapData.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {deliveryHeatmapData.map((data) => (
              <HeatCell
                key={data.userId}
                label={data.userName}
                value={`${data.avgDeliveryHours}h`}
                heatLevel={data.heatLevel}
                tooltip={`${data.totalProjects} projects, ${data.delayedCount} delayed`}
              />
            ))}
          </div>
        ) : (
          <p className="text-center py-8 text-muted-foreground">No delivery data available</p>
        )}
      </CardContent>
    </Card>
  );
};

export const ServiceDelayHeatmap: React.FC = () => {
  const { serviceDelayData, isLoading } = useHeatmapData();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flame className="h-5 w-5" />
            Service Delay Heatmap
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-red-500" />
          Service Delay Frequency
        </CardTitle>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-green-500" /> Low (&lt;15%)
          </span>
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-yellow-500" /> Medium (15-30%)
          </span>
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-red-500" /> High (&gt;30%)
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {serviceDelayData.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {serviceDelayData.map((data) => (
              <HeatCell
                key={data.serviceId}
                label={data.serviceName}
                value={`${data.delayPercent}%`}
                heatLevel={data.heatLevel}
                tooltip={`${data.delayedCount}/${data.totalCount} delayed`}
              />
            ))}
          </div>
        ) : (
          <p className="text-center py-8 text-muted-foreground">No service data available</p>
        )}
      </CardContent>
    </Card>
  );
};
