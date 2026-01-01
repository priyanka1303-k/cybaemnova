import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Award } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { INCENTIVE_PER_DEAL } from '@/types/crm';

const Incentives: React.FC = () => {
  return (
    <MainLayout allowedRoles={['admin']}>
      <div className="mb-6">
        <h1 className="page-header">Incentives</h1>
        <p className="page-subtitle">Sales incentive management</p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="w-5 h-5 text-primary" />
              Incentive Structure
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-success/5 border border-success/20 rounded-lg">
                <p className="text-lg font-semibold text-success">₹{INCENTIVE_PER_DEAL} per closed deal</p>
                <p className="text-sm text-muted-foreground mt-1">Auto-calculated based on payment received deals</p>
              </div>
              <p className="text-sm text-muted-foreground">
                Incentives are calculated monthly and displayed in the Performance page per sales executive.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default Incentives;

export { formatCurrency };
