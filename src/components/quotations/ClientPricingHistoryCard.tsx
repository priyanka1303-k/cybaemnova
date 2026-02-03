import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  History,
  CheckCircle,
  XCircle,
  DollarSign,
} from 'lucide-react';
import { useClientPricingHistory } from '@/hooks/useClientPricingHistory';
import { formatDate } from '@/lib/formatters';

interface ClientPricingHistoryCardProps {
  clientId: string | null;
  serviceName?: string;
  currentPrice?: number;
  currency?: string;
}

const ClientPricingHistoryCard: React.FC<ClientPricingHistoryCardProps> = ({
  clientId,
  serviceName,
  currentPrice,
  currency = 'INR',
}) => {
  const {
    pricingHistory,
    isLoading,
    getLastPriceForService,
    getPriceVariance,
    getAveragePrice,
    getWinRate,
  } = useClientPricingHistory(clientId);

  if (!clientId) return null;

  const lastPrice = serviceName ? getLastPriceForService(serviceName) : null;
  const variance = serviceName && currentPrice ? getPriceVariance(serviceName, currentPrice) : null;
  const avgPrice = serviceName ? getAveragePrice(serviceName) : null;
  const winRate = serviceName ? getWinRate(serviceName) : null;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-4 text-center text-muted-foreground">
          Loading pricing history...
        </CardContent>
      </Card>
    );
  }

  if (pricingHistory.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <History className="w-4 h-4" />
            Client Pricing History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No previous pricing data for this client
          </p>
        </CardContent>
      </Card>
    );
  }

  const formatPrice = (amount: number, curr: string) => {
    const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED ' };
    return `${symbols[curr] || curr + ' '}${new Intl.NumberFormat('en-IN').format(amount)}`;
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <History className="w-4 h-4" />
          Client Pricing History
          {serviceName && (
            <Badge variant="outline" className="ml-2">
              {serviceName}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {lastPrice && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Last Quoted</p>
              <p className="text-lg font-semibold">
                {formatPrice(lastPrice.quoted_price, lastPrice.currency)}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDate(lastPrice.quoted_at)}
              </p>
            </div>

            {variance && currentPrice && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Price Variance</p>
                <div className="flex items-center gap-2">
                  {variance.variance > 0 ? (
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                  ) : variance.variance < 0 ? (
                    <TrendingDown className="w-4 h-4 text-destructive" />
                  ) : (
                    <Minus className="w-4 h-4 text-muted-foreground" />
                  )}
                  <span
                    className={`text-lg font-semibold ${
                      variance.variance > 0
                        ? 'text-emerald-600'
                        : variance.variance < 0
                        ? 'text-destructive'
                        : ''
                    }`}
                  >
                    {variance.variance > 0 ? '+' : ''}
                    {variance.variance.toFixed(1)}%
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  vs last: {formatPrice(variance.lastPrice, currency)}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 pt-2 border-t">
          {avgPrice !== null && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="space-y-1 cursor-help">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      Avg. Price
                    </p>
                    <p className="font-medium">{formatPrice(avgPrice, currency)}</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Average quoted price for this service to this client</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          {winRate !== null && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="space-y-1 cursor-help">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Win Rate
                    </p>
                    <p className="font-medium">{winRate.toFixed(0)}%</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Percentage of quotes that converted to deals</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        {pricingHistory.length > 0 && (
          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground mb-2">Recent History</p>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {pricingHistory.slice(0, 5).map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between text-sm py-1 border-b last:border-0"
                >
                  <div className="flex items-center gap-2">
                    <span className="truncate max-w-[120px]">{record.service_name}</span>
                    {record.deal_won === true ? (
                      <CheckCircle className="w-3 h-3 text-emerald-500" />
                    ) : record.deal_won === false ? (
                      <XCircle className="w-3 h-3 text-destructive" />
                    ) : null}
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      {formatPrice(record.quoted_price, record.currency)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(record.quoted_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ClientPricingHistoryCard;
