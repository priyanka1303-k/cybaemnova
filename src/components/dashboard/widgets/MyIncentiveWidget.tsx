import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Gift } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { formatCurrency } from '@/lib/formatters';

const MyIncentiveWidget: React.FC = () => {
  const { user } = useAuth();

  // Refresh when payment status changes or new incentive calc lands
  useRealtimeSync([
    { table: 'closures', queryKeys: [['my_incentives']], events: ['UPDATE'] },
    { table: 'incentive_calculations', queryKeys: [['my_incentives']] },
    { table: 'user_incentive_tracking', queryKeys: [['my_incentives']] },
  ]);

  const { data: incentives } = useQuery({
    queryKey: ['my_incentives', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('incentive_calculations')
        .select('total_incentive, status')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const totalEarned = incentives?.reduce((sum, i) => sum + (i.total_incentive || 0), 0) || 0;
  const pending = incentives?.filter(i => i.status === 'pending').length || 0;

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">My Incentives</p>
            <p className="text-xl font-bold mt-0.5">{formatCurrency(totalEarned)}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {pending > 0 ? `${pending} pending` : 'All cleared'}
            </p>
          </div>
          <div className="w-8 h-8 rounded-md bg-warning/10 flex items-center justify-center shrink-0">
            <Gift className="h-4 w-4 text-warning" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MyIncentiveWidget;
