import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Package } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';

const SupportPortalAssets: React.FC = () => {
  const { invoke, slug } = usePortal();
  const { data, isLoading } = useQuery({
    queryKey: ['portal-assets', slug],
    queryFn: () => invoke('dashboard'),
  });
  const assets = data?.assets || [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Assets</h1>
        <p className="text-sm text-muted-foreground">Devices and equipment assigned to your company.</p>
      </div>
      {isLoading ? <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
      : assets.length === 0 ? (
        <Card className="p-12 text-center text-sm text-muted-foreground border-dashed">
          <Package className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
          No assets currently assigned.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {assets.map((a: any) => {
            const daysToExpiry = a.warranty_expiry ? differenceInDays(new Date(a.warranty_expiry), new Date()) : null;
            return (
              <Card key={a.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold">{a.brand} {a.model}</div>
                    <div className="text-xs text-muted-foreground">{a.asset_tag}</div>
                  </div>
                  <Badge variant="outline" className="capitalize">{a.status}</Badge>
                </div>
                <div className="mt-3 text-xs text-muted-foreground space-y-1">
                  <div>Type: <span className="text-foreground capitalize">{a.asset_type}</span></div>
                  {a.warranty_expiry && (
                    <div>Warranty: <span className={`text-foreground ${daysToExpiry !== null && daysToExpiry < 30 ? 'text-rose-600' : ''}`}>
                      {format(new Date(a.warranty_expiry), 'dd MMM yyyy')}
                      {daysToExpiry !== null && daysToExpiry < 0 && ' (expired)'}
                    </span></div>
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

export default SupportPortalAssets;
