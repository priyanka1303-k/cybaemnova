import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/formatters';
import { Users, Loader2 } from 'lucide-react';

interface Distribution {
  id: string;
  closure_id: string | null;
  user_id: string;
  role_level: string;
  split_percentage: number;
  deal_amount: number;
  attributed_amount: number;
  incentive_amount: number;
  status: string;
  created_at: string;
}

export const IncentiveDistributionView: React.FC = () => {
  const { data: distributions = [], isLoading } = useQuery({
    queryKey: ['incentive-distributions'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('incentive_distribution')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as Distribution[];
    },
    staleTime: 2 * 60_000,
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

  const ROLE_LABELS: Record<string, string> = {
    executive: 'Sales Executive',
    manager: 'Manager',
    branch: 'Branch',
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Multi-Level Distribution
        </CardTitle>
        <CardDescription>
          Role-based incentive splits per deal (Executive → Manager → Branch)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Role</TableHead>
              <TableHead>Deal Amount</TableHead>
              <TableHead>Split %</TableHead>
              <TableHead>Attributed</TableHead>
              <TableHead>Incentive</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {distributions.map(d => (
              <TableRow key={d.id}>
                <TableCell>
                  <Badge variant="outline" className="capitalize">
                    {ROLE_LABELS[d.role_level] || d.role_level}
                  </Badge>
                </TableCell>
                <TableCell>{formatCurrency(d.deal_amount)}</TableCell>
                <TableCell>{d.split_percentage}%</TableCell>
                <TableCell>{formatCurrency(d.attributed_amount)}</TableCell>
                <TableCell className="font-medium text-success">
                  {formatCurrency(d.incentive_amount)}
                </TableCell>
                <TableCell>
                  <Badge variant={d.status === 'paid' ? 'default' : d.status === 'approved' ? 'secondary' : 'outline'}>
                    {d.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
            {distributions.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No distribution records yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default IncentiveDistributionView;
