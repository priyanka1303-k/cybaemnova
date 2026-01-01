import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, BarChart3 } from 'lucide-react';
import { useServiceSlaAnalytics } from '@/hooks/useServiceSlaAnalytics';
import { Progress } from '@/components/ui/progress';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

export const ServiceSlaComparisonCard: React.FC = () => {
  const { serviceSlaData, isLoading } = useServiceSlaAnalytics();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Service-wise SLA Comparison
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const chartData = serviceSlaData.map(s => ({
    name: s.serviceName.length > 15 ? s.serviceName.substring(0, 15) + '...' : s.serviceName,
    'Default SLA': s.defaultSlaHours,
    'Actual Avg': s.avgActualDeliveryHours,
    'Compliance %': s.slaOnTimePercent,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Service-wise SLA Comparison
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Chart */}
        {chartData.length > 0 && (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="name" 
                  fontSize={12} 
                  tickLine={false}
                  className="fill-muted-foreground"
                />
                <YAxis 
                  fontSize={12} 
                  tickLine={false}
                  className="fill-muted-foreground"
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Bar dataKey="Default SLA" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual Avg" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Table */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service</TableHead>
              <TableHead className="text-center">Default SLA</TableHead>
              <TableHead className="text-center">Actual Avg</TableHead>
              <TableHead className="text-center">Deliveries</TableHead>
              <TableHead className="text-center">Compliance %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {serviceSlaData.map((service) => (
              <TableRow key={service.serviceId}>
                <TableCell className="font-medium">{service.serviceName}</TableCell>
                <TableCell className="text-center">{service.defaultSlaHours}h</TableCell>
                <TableCell className="text-center">
                  <Badge 
                    variant={service.avgActualDeliveryHours <= service.defaultSlaHours ? 'default' : 'destructive'}
                  >
                    {service.avgActualDeliveryHours}h
                  </Badge>
                </TableCell>
                <TableCell className="text-center">{service.totalDeliveries}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2 justify-center">
                    <Progress 
                      value={service.slaOnTimePercent} 
                      className="w-16"
                    />
                    <span className="text-sm">{service.slaOnTimePercent}%</span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {serviceSlaData.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No service SLA data available
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
