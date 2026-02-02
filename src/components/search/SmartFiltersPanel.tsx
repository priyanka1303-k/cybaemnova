import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Sparkles, ChevronDown, ChevronUp, Loader2, Info, AlertCircle, CheckCircle } from 'lucide-react';
import { useAISmartFilters, SmartFilterResult } from '@/hooks/useAISmartFilters';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface SmartFiltersPanelProps {
  module: 'leads' | 'deals' | 'prospects';
  onApplyFilter?: (result: SmartFilterResult) => void;
}

const ConfidenceBadge: React.FC<{ confidence: 'low' | 'medium' | 'high' }> = ({ confidence }) => {
  const config = {
    low: { icon: AlertCircle, className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    medium: { icon: Info, className: 'bg-blue-100 text-blue-800 border-blue-200' },
    high: { icon: CheckCircle, className: 'bg-green-100 text-green-800 border-green-200' },
  };

  const { icon: Icon, className } = config[confidence];

  return (
    <Badge variant="outline" className={`text-xs ${className}`}>
      <Icon className="h-3 w-3 mr-1" />
      {confidence.charAt(0).toUpperCase() + confidence.slice(1)} Confidence
    </Badge>
  );
};

export const SmartFiltersPanel: React.FC<SmartFiltersPanelProps> = ({
  module,
  onApplyFilter,
}) => {
  const { smartFilters, isLoadingFilters, applySmartFilter, isApplying, trackFilterUsage } = useAISmartFilters(module);
  const [isOpen, setIsOpen] = useState(true);
  const [activeResult, setActiveResult] = useState<SmartFilterResult | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);

  const handleApplyFilter = async (filterId: string) => {
    setApplyingId(filterId);
    try {
      const result = await applySmartFilter(filterId);
      setActiveResult(result);
      await trackFilterUsage(filterId, result.matchCount);
      onApplyFilter?.(result);
    } catch (error) {
      console.error('Failed to apply smart filter:', error);
    } finally {
      setApplyingId(null);
    }
  };

  if (isLoadingFilters || !smartFilters?.length) {
    return null;
  }

  return (
    <Card className="border-primary/20 bg-primary/5">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CardHeader className="py-3">
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="w-full justify-between p-0 h-auto hover:bg-transparent">
              <CardTitle className="text-sm flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                AI Smart Filters
              </CardTitle>
              {isOpen ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
          </CollapsibleTrigger>
        </CardHeader>

        <CollapsibleContent>
          <CardContent className="pt-0 space-y-3">
            {/* Smart Filter Buttons */}
            <div className="flex flex-wrap gap-2">
              {smartFilters.map(filter => (
                <TooltipProvider key={filter.id}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant={activeResult?.filterId === filter.id ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handleApplyFilter(filter.id)}
                        disabled={isApplying}
                        className="text-xs"
                      >
                        {applyingId === filter.id ? (
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        ) : (
                          <Sparkles className="h-3 w-3 mr-1" />
                        )}
                        {filter.filter_name}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{filter.description}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ))}
            </div>

            {/* Active Filter Result */}
            {activeResult && (
              <div className="p-3 bg-background rounded-lg border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{activeResult.filterName}</span>
                  <ConfidenceBadge confidence={activeResult.confidence} />
                </div>
                
                <p className="text-xs text-muted-foreground">
                  {activeResult.description}
                </p>

                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="secondary">
                    {activeResult.matchCount} matches
                  </Badge>
                </div>

                {activeResult.matchReasons.length > 0 && (
                  <div className="text-xs text-muted-foreground">
                    <strong>Why included:</strong> {activeResult.matchReasons.join(' • ')}
                  </div>
                )}

                {activeResult.records.length > 0 && (
                  <div className="max-h-32 overflow-y-auto space-y-1 mt-2">
                    {activeResult.records.slice(0, 5).map(record => (
                      <div
                        key={record.id}
                        className="text-xs p-2 bg-muted/50 rounded flex justify-between items-center"
                      >
                        <span className="font-medium">{record.name}</span>
                        {record.score && (
                          <Badge variant="outline" className="text-xs">
                            {typeof record.score === 'number' && record.score > 100
                              ? `₹${record.score.toLocaleString()}`
                              : record.score}
                          </Badge>
                        )}
                      </div>
                    ))}
                    {activeResult.records.length > 5 && (
                      <p className="text-xs text-muted-foreground text-center py-1">
                        +{activeResult.records.length - 5} more
                      </p>
                    )}
                  </div>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveResult(null)}
                  className="w-full mt-2 text-xs"
                >
                  Clear Filter
                </Button>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};
