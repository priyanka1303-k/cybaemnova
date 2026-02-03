import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, ArrowRight, Calendar } from 'lucide-react';
import { useQuotationVersions, QuotationVersion } from '@/hooks/useQuotationGovernance';
import { formatCurrency, formatDate } from '@/lib/formatters';

interface QuotationVersionHistoryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotationId: string | null;
}

const QuotationVersionHistory: React.FC<QuotationVersionHistoryProps> = ({
  open,
  onOpenChange,
  quotationId,
}) => {
  const { versions, isLoading } = useQuotationVersions(quotationId || undefined);

  if (!quotationId) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Version History
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[60vh]">
          <div className="space-y-4 pr-4">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading versions...
              </div>
            ) : versions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <History className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No version history available</p>
                <p className="text-sm">Versions are created when pricing or items change</p>
              </div>
            ) : (
              versions.map((version, index) => (
                <VersionCard 
                  key={version.id} 
                  version={version}
                  previousVersion={versions[index + 1]}
                  isLatest={index === 0}
                />
              ))
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

interface VersionCardProps {
  version: QuotationVersion;
  previousVersion?: QuotationVersion;
  isLatest: boolean;
}

const VersionCard: React.FC<VersionCardProps> = ({ version, previousVersion, isLatest }) => {
  const snapshot = version.snapshot_data;
  const prevSnapshot = previousVersion?.snapshot_data;

  const hasAmountChange = prevSnapshot && prevSnapshot.amount !== snapshot.amount;
  const hasDiscountChange = prevSnapshot && prevSnapshot.discount_amount !== snapshot.discount_amount;
  const hasTotalChange = prevSnapshot && prevSnapshot.total_amount !== snapshot.total_amount;

  return (
    <Card className={isLatest ? 'border-primary' : ''}>
      <CardHeader className="py-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            Version {version.version_number}
            {isLatest && (
              <Badge className="bg-primary text-primary-foreground">Current</Badge>
            )}
          </CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="w-4 h-4" />
            {formatDate(version.created_at)}
          </div>
        </div>
        {version.change_summary && (
          <p className="text-sm text-muted-foreground">{version.change_summary}</p>
        )}
      </CardHeader>
      <CardContent className="py-3">
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Amount</p>
            <div className="flex items-center gap-2">
              {hasAmountChange && (
                <>
                  <span className="line-through text-muted-foreground">
                    {formatCurrency(prevSnapshot.amount)}
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </>
              )}
              <span className={hasAmountChange ? 'font-medium text-primary' : ''}>
                {formatCurrency(snapshot.amount)}
              </span>
            </div>
          </div>
          <div>
            <p className="text-muted-foreground">Discount</p>
            <div className="flex items-center gap-2">
              {hasDiscountChange && (
                <>
                  <span className="line-through text-muted-foreground">
                    {formatCurrency(prevSnapshot.discount_amount)}
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </>
              )}
              <span className={hasDiscountChange ? 'font-medium text-amber-600' : ''}>
                {formatCurrency(snapshot.discount_amount || 0)}
              </span>
            </div>
          </div>
          <div>
            <p className="text-muted-foreground">Total</p>
            <div className="flex items-center gap-2">
              {hasTotalChange && (
                <>
                  <span className="line-through text-muted-foreground">
                    {formatCurrency(prevSnapshot.total_amount)}
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </>
              )}
              <span className={hasTotalChange ? 'font-medium text-green-600' : 'font-medium'}>
                {formatCurrency(snapshot.total_amount)}
              </span>
            </div>
          </div>
        </div>
        
        {version.creator && (
          <p className="text-xs text-muted-foreground mt-3">
            By {version.creator.full_name || version.creator.email}
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default QuotationVersionHistory;