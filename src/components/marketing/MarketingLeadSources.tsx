import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Globe, Loader2 } from 'lucide-react';
import { useMarketingLeads, LEAD_SOURCE_OPTIONS } from '@/hooks/useMarketingLeads';

const MarketingLeadSources: React.FC = () => {
  const { leads, isLoading } = useMarketingLeads();

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const sourceStats = LEAD_SOURCE_OPTIONS.map(source => {
    const sourceLeads = leads.filter(l => l.lead_source === source.value);
    const total = sourceLeads.length;
    const converted = sourceLeads.filter(l => l.status === 'converted').length;
    const sql = sourceLeads.filter(l => l.status === 'sql').length;
    const mql = sourceLeads.filter(l => l.status === 'mql').length;
    const avgScore = total > 0 ? Math.round(sourceLeads.reduce((sum, l) => sum + l.lead_score, 0) / total) : 0;
    const conversionRate = total > 0 ? Math.round((converted / total) * 100) : 0;

    return { ...source, total, converted, sql, mql, avgScore, conversionRate };
  }).sort((a, b) => b.total - a.total);

  const totalLeads = leads.length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="w-4 h-4 text-primary" /> Lead Source Performance
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Source</TableHead>
                <TableHead className="text-center">Total Leads</TableHead>
                <TableHead className="text-center">% Share</TableHead>
                <TableHead className="text-center">MQL</TableHead>
                <TableHead className="text-center">SQL</TableHead>
                <TableHead className="text-center">Converted</TableHead>
                <TableHead className="text-center">Avg Score</TableHead>
                <TableHead className="text-center">Conv. Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sourceStats.filter(s => s.total > 0).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No lead source data available yet.
                  </TableCell>
                </TableRow>
              ) : (
                sourceStats.filter(s => s.total > 0).map(source => (
                  <TableRow key={source.value}>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{source.label}</Badge>
                    </TableCell>
                    <TableCell className="text-center font-medium">{source.total}</TableCell>
                    <TableCell className="text-center text-muted-foreground">
                      {totalLeads > 0 ? Math.round((source.total / totalLeads) * 100) : 0}%
                    </TableCell>
                    <TableCell className="text-center text-amber-600 font-medium">{source.mql}</TableCell>
                    <TableCell className="text-center text-green-600 font-medium">{source.sql}</TableCell>
                    <TableCell className="text-center text-primary font-medium">{source.converted}</TableCell>
                    <TableCell className="text-center">{source.avgScore}</TableCell>
                    <TableCell className="text-center">
                      <Badge className={source.conversionRate >= 20 ? 'bg-green-500/10 text-green-600' : 'bg-muted text-muted-foreground'}>
                        {source.conversionRate}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default MarketingLeadSources;
