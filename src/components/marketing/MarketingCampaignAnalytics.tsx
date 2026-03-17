import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart3, DollarSign, Users, TrendingUp, Loader2 } from 'lucide-react';
import { useMarketingCampaigns } from '@/hooks/useMarketingCampaigns';

const MarketingCampaignAnalytics: React.FC = () => {
  const { campaigns, isLoading } = useMarketingCampaigns();

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const totalBudget = campaigns.reduce((s, c) => s + (c.budget || 0), 0);
  const totalSpent = campaigns.reduce((s, c) => s + (c.spent || 0), 0);
  const totalLeads = campaigns.reduce((s, c) => s + (c.leads_generated || 0), 0);
  const totalDeals = campaigns.reduce((s, c) => s + (c.deals_converted || 0), 0);
  const avgCPL = totalLeads > 0 ? Math.round(totalSpent / totalLeads) : 0;
  const overallConvRate = totalLeads > 0 ? ((totalDeals / totalLeads) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Budget', value: `₹${totalBudget.toLocaleString()}`, icon: DollarSign },
          { label: 'Total Spent', value: `₹${totalSpent.toLocaleString()}`, icon: DollarSign },
          { label: 'Leads Generated', value: totalLeads, icon: Users },
          { label: 'Deals Converted', value: totalDeals, icon: TrendingUp },
          { label: 'Avg CPL', value: `₹${avgCPL}`, icon: BarChart3 },
          { label: 'Conv. Rate', value: `${overallConvRate}%`, icon: TrendingUp },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="p-3 text-center">
              <s.icon className="w-4 h-4 mx-auto mb-1 text-primary" />
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-lg font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Campaign Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="w-4 h-4 text-primary" /> Campaign Performance Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Budget</TableHead>
                <TableHead className="text-right">Spent</TableHead>
                <TableHead className="text-center">Leads</TableHead>
                <TableHead className="text-center">Deals</TableHead>
                <TableHead className="text-right">CPL</TableHead>
                <TableHead className="text-right">Conv %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No campaigns to analyze yet.
                  </TableCell>
                </TableRow>
              ) : (
                campaigns.map(c => {
                  const cpl = c.leads_generated > 0 ? Math.round(c.spent / c.leads_generated) : 0;
                  const conv = c.leads_generated > 0 ? ((c.deals_converted / c.leads_generated) * 100).toFixed(1) : '0';
                  return (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.campaign_name}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs capitalize">{c.channel.replace('_', ' ')}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className="text-xs capitalize">{c.status}</Badge></TableCell>
                      <TableCell className="text-right">₹{(c.budget || 0).toLocaleString()}</TableCell>
                      <TableCell className="text-right">₹{(c.spent || 0).toLocaleString()}</TableCell>
                      <TableCell className="text-center">{c.leads_generated}</TableCell>
                      <TableCell className="text-center">{c.deals_converted}</TableCell>
                      <TableCell className="text-right">₹{cpl}</TableCell>
                      <TableCell className="text-right">{conv}%</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default MarketingCampaignAnalytics;
