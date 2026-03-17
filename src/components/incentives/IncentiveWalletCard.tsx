import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { Wallet, TrendingUp, Clock, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';

interface WalletData {
  total_earned: number;
  total_pending: number;
  total_approved: number;
  total_paid: number;
  total_deductions: number;
}

export const IncentiveWalletCard: React.FC = () => {
  const { user } = useAuth();

  const { data: wallet, isLoading } = useQuery({
    queryKey: ['incentive-wallet', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await (supabase as any)
        .from('incentive_wallet')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data as WalletData | null;
    },
    enabled: !!user?.id,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const netEarnings = (wallet?.total_earned || 0) - (wallet?.total_deductions || 0);

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Wallet className="h-5 w-5 text-primary" />
          Incentive Wallet
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold mb-4">{formatCurrency(netEarnings)}</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-1.5 mb-1">
              <TrendingUp className="h-3.5 w-3.5 text-success" />
              <span className="text-xs text-muted-foreground">Earned</span>
            </div>
            <p className="text-sm font-semibold">{formatCurrency(wallet?.total_earned || 0)}</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-1.5 mb-1">
              <Clock className="h-3.5 w-3.5 text-warning" />
              <span className="text-xs text-muted-foreground">Pending</span>
            </div>
            <p className="text-sm font-semibold">{formatCurrency(wallet?.total_pending || 0)}</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-1.5 mb-1">
              <CheckCircle className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs text-muted-foreground">Paid</span>
            </div>
            <p className="text-sm font-semibold">{formatCurrency(wallet?.total_paid || 0)}</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-1.5 mb-1">
              <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
              <span className="text-xs text-muted-foreground">Deductions</span>
            </div>
            <p className="text-sm font-semibold">{formatCurrency(wallet?.total_deductions || 0)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default IncentiveWalletCard;
