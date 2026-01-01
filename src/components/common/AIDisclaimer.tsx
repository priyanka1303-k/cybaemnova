import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface AIDisclaimerProps {
  variant?: 'inline' | 'banner';
  showIcon?: boolean;
}

export const AIDisclaimer: React.FC<AIDisclaimerProps> = ({ 
  variant = 'inline',
  showIcon = true 
}) => {
  if (variant === 'banner') {
    return (
      <Alert variant="default" className="mb-4 border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
        {showIcon && <Info className="h-4 w-4 text-amber-600" />}
        <AlertTitle className="text-amber-800 dark:text-amber-200">AI Advisory Notice</AlertTitle>
        <AlertDescription className="text-amber-700 dark:text-amber-300">
          AI suggestions are advisory only. Final decisions require human approval.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 px-3 py-2 rounded-md">
      {showIcon && <AlertTriangle className="h-3 w-3 text-amber-500" />}
      <span>AI suggestions are advisory only. Final decisions require human approval.</span>
    </div>
  );
};

interface ConfidenceBadgeProps {
  confidence: number;
  showLabel?: boolean;
}

export const ConfidenceBadge: React.FC<ConfidenceBadgeProps> = ({ 
  confidence, 
  showLabel = true 
}) => {
  const isLowConfidence = confidence < 60;
  
  return (
    <div className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
      isLowConfidence 
        ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' 
        : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    }`}>
      {isLowConfidence && <AlertTriangle className="h-3 w-3" />}
      {showLabel && <span>{isLowConfidence ? 'Low Confidence' : 'High Confidence'}:</span>}
      <span>{confidence}%</span>
    </div>
  );
};

interface ExplainabilityPanelProps {
  factors: { name: string; weight: number; value: string }[];
  lastUpdated: string;
}

export const ExplainabilityPanel: React.FC<ExplainabilityPanelProps> = ({ 
  factors, 
  lastUpdated 
}) => {
  return (
    <div className="border rounded-lg p-3 bg-muted/30">
      <div className="text-sm font-medium mb-2 flex items-center gap-2">
        <Info className="h-4 w-4 text-blue-500" />
        AI Decision Factors
      </div>
      <div className="space-y-2">
        {factors.map((factor, index) => (
          <div key={index} className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{factor.name}</span>
            <div className="flex items-center gap-2">
              <span className="font-medium">{factor.value}</span>
              <span className="text-muted-foreground">({factor.weight}% weight)</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 pt-2 border-t text-xs text-muted-foreground">
        Last updated: {new Date(lastUpdated).toLocaleString()}
      </div>
    </div>
  );
};
