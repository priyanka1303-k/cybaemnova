import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Briefcase } from 'lucide-react';
import { useClosures } from '@/hooks/useClosures';
import { useAuth } from '@/contexts/AuthContext';
import { isFinanceRole } from '@/types/crm';
import { formatCurrency } from '@/lib/formatters';
import { isEligibleClosure, getEligibleRevenue } from '@/lib/dealEligibility';

const TotalDealsWidget: React.FC = () => {
  const { closures } = useClosures();
  const { role } = useAuth();
  const eligible = closures.filter(isEligibleClosure);
  const eligibleRevenue = eligible.reduce((s, c) => s + getEligibleRevenue(c), 0);

  return (
    <Card className="h-full border-border/60">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Total Deals</p>
            <p className="text-xl font-bold mt-0.5">{closures.length}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{eligible.length} paid · {closures.length - eligible.length} pending</p>
            {isFinanceRole(role) && (
              <p className="text-[10px] text-success mt-0.5">{formatCurrency(eligibleRevenue)} received</p>
            )}
          </div>
          <div className="w-8 h-8 rounded-md bg-success/10 flex items-center justify-center shrink-0">
            <Briefcase className="h-4 w-4 text-success" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default TotalDealsWidget;
