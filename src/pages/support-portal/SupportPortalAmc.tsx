import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, FileText, AlertTriangle } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';

const SupportPortalAmc: React.FC = () => {
  const { invoke, slug } = usePortal();
  const { data, isLoading } = useQuery({
    queryKey: ['portal-amc', slug],
    queryFn: () => invoke('dashboard'),
  });
  const amc = data?.amc || [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AMC Contracts</h1>
        <p className="text-sm text-muted-foreground">Annual maintenance contracts for your account.</p>
      </div>
      {isLoading ? <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
      : amc.length === 0 ? (
        <Card className="p-12 text-center text-sm text-muted-foreground border-dashed">
          <FileText className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
          No active AMC contracts.
        </Card>
      ) : (
        <div className="space-y-3">
          {amc.map((c: any) => {
            const daysLeft = differenceInDays(new Date(c.end_date), new Date());
            const expiringSoon = daysLeft <= 30 && daysLeft > 0;
            const expired = daysLeft <= 0;
            return (
              <Card key={c.id} className="p-4 flex items-start justify-between flex-wrap gap-3">
                <div>
                  <div className="font-semibold">{c.title}</div>
                  <div className="text-xs text-muted-foreground font-mono">{c.contract_number}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {format(new Date(c.start_date), 'dd MMM yyyy')} → {format(new Date(c.end_date), 'dd MMM yyyy')}
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <Badge className={expired ? 'bg-rose-100 text-rose-700' : expiringSoon ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}>
                    {expired ? 'Expired' : expiringSoon ? `${daysLeft} days left` : c.status}
                  </Badge>
                  {(expired || expiringSoon) && (
                    <div className="text-xs text-muted-foreground flex items-center gap-1 justify-end">
                      <AlertTriangle className="h-3 w-3" />Renewal recommended
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SupportPortalAmc;
