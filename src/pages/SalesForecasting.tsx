import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useSalesForecasts } from '@/hooks/useSalesForecasts';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Target, DollarSign, BarChart3, Loader2 } from 'lucide-react';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

const SalesForecasting: React.FC = () => {
  const [periodType, setPeriodType] = useState<'monthly' | 'quarterly'>('monthly');
  const { data: forecasts = [], isLoading } = useSalesForecasts(periodType, 6);

  const totalPipeline = forecasts.reduce((s, f) => s + f.pipelineValue, 0);
  const totalExpected = forecasts.reduce((s, f) => s + f.expectedRevenue, 0);
  const totalAchieved = forecasts.reduce((s, f) => s + f.achievementAmount, 0);
  const totalTarget = forecasts.reduce((s, f) => s + f.targetAmount, 0);
  const avgWinRate = forecasts.length > 0
    ? Math.round(forecasts.reduce((s, f) => s + (f.dealCount > 0 ? (f.wonCount / f.dealCount) * 100 : 0), 0) / forecasts.length)
    : 0;

  const formatCurrency = (v: number) => `₹${(v / 100000).toFixed(1)}L`;

  const pieData = [
    { name: 'Won', value: forecasts.reduce((s, f) => s + f.wonCount, 0) },
    { name: 'Lost', value: forecasts.reduce((s, f) => s + f.lostCount, 0) },
    { name: 'Open', value: forecasts.reduce((s, f) => s + f.dealCount - f.wonCount - f.lostCount, 0) },
  ].filter(d => d.value > 0);

  return (
    <MainLayout>
      <div className="p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BarChart3 className="h-6 w-6 text-primary" />
              Sales Forecasting
            </h1>
            <p className="text-muted-foreground text-sm">Pipeline analysis and revenue projections</p>
          </div>
          <Select value={periodType} onValueChange={(v: any) => setPeriodType(v)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                    <DollarSign className="h-3.5 w-3.5" /> Pipeline Value
                  </div>
                  <p className="text-xl font-bold">{formatCurrency(totalPipeline)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                    <TrendingUp className="h-3.5 w-3.5" /> Expected Revenue
                  </div>
                  <p className="text-xl font-bold text-primary">{formatCurrency(totalExpected)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                    <Target className="h-3.5 w-3.5" /> Achievement
                  </div>
                  <p className="text-xl font-bold text-green-600">{formatCurrency(totalAchieved)}</p>
                  {totalTarget > 0 && (
                    <p className="text-xs text-muted-foreground">{Math.round((totalAchieved / totalTarget) * 100)}% of target</p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                    Win Rate
                  </div>
                  <p className="text-xl font-bold">{avgWinRate}%</p>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="pipeline">
              <TabsList>
                <TabsTrigger value="pipeline">Pipeline & Revenue</TabsTrigger>
                <TabsTrigger value="target">Target vs Achievement</TabsTrigger>
                <TabsTrigger value="deals">Deal Breakdown</TabsTrigger>
              </TabsList>

              <TabsContent value="pipeline">
                <Card>
                  <CardHeader><CardTitle className="text-base">Pipeline Value & Expected Revenue</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={forecasts}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="period" className="text-xs" />
                        <YAxis tickFormatter={formatCurrency} className="text-xs" />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Legend />
                        <Bar dataKey="pipelineValue" name="Pipeline" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="expectedRevenue" name="Expected" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="target">
                <Card>
                  <CardHeader><CardTitle className="text-base">Target vs Achievement Trend</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={350}>
                      <LineChart data={forecasts}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="period" className="text-xs" />
                        <YAxis tickFormatter={formatCurrency} className="text-xs" />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Legend />
                        <Line type="monotone" dataKey="targetAmount" name="Target" stroke="hsl(var(--chart-3))" strokeWidth={2} />
                        <Line type="monotone" dataKey="achievementAmount" name="Achievement" stroke="hsl(var(--primary))" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="deals">
                <div className="grid md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader><CardTitle className="text-base">Deal Outcomes</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                            {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader><CardTitle className="text-base">Period Details</CardTitle></CardHeader>
                    <CardContent>
                      <div className="space-y-3 max-h-[250px] overflow-y-auto">
                        {forecasts.map(f => (
                          <div key={f.period} className="flex items-center justify-between p-2 rounded border border-border">
                            <div>
                              <p className="font-medium text-sm">{f.period}</p>
                              <p className="text-xs text-muted-foreground">{f.dealCount} deals • {f.avgProbability}% avg prob</p>
                            </div>
                            <div className="text-right">
                              <Badge variant="outline" className="text-green-600">{f.wonCount} Won</Badge>
                              <Badge variant="outline" className="text-destructive ml-1">{f.lostCount} Lost</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </MainLayout>
  );
};

export default SalesForecasting;
