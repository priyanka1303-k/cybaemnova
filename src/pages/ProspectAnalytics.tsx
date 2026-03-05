import React, { useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from 'recharts';
import {
  Brain, Users, Flame, TrendingUp, Snowflake, BarChart3,
  Globe, Building2, Server, ArrowLeft, CheckCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useIntelligenceProspects } from '@/hooks/useIntelligenceProspects';
import { getProspectTier } from '@/components/intelligence/ProspectTierBadge';

const COLORS = [
  'hsl(var(--primary))',
  'hsl(0, 84%, 60%)',
  'hsl(25, 95%, 53%)',
  'hsl(217, 91%, 60%)',
  'hsl(142, 71%, 45%)',
  'hsl(270, 70%, 60%)',
  'hsl(340, 80%, 55%)',
  'hsl(180, 70%, 45%)',
];

const ProspectAnalytics: React.FC = () => {
  const navigate = useNavigate();
  const { prospects, stats, isLoading } = useIntelligenceProspects({});

  const industryData = useMemo(() => {
    const map: Record<string, number> = {};
    prospects.forEach(p => {
      const key = p.industry || 'Unknown';
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [prospects]);

  const countryData = useMemo(() => {
    const map: Record<string, number> = {};
    prospects.forEach(p => {
      const key = p.country || 'Unknown';
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [prospects]);

  const techData = useMemo(() => {
    const map: Record<string, number> = {};
    prospects.forEach(p => {
      (p.tech_stack || []).forEach(t => {
        map[t] = (map[t] || 0) + 1;
      });
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 12);
  }, [prospects]);

  const intentDistribution = useMemo(() => [
    { name: 'HOT', value: stats.hot, fill: 'hsl(0, 84%, 60%)' },
    { name: 'WARM', value: stats.warm, fill: 'hsl(25, 95%, 53%)' },
    { name: 'COLD', value: stats.cold, fill: 'hsl(217, 91%, 60%)' },
  ], [stats]);

  const tierDistribution = useMemo(() => {
    const tiers = { 'Tier 1': 0, 'Tier 2': 0, 'Tier 3': 0 };
    prospects.forEach(p => {
      const tier = getProspectTier(p.intent_score);
      tiers[tier.label as keyof typeof tiers]++;
    });
    return Object.entries(tiers).map(([name, value]) => ({ name, value }));
  }, [prospects]);

  const conversionRate = stats.total > 0
    ? ((stats.converted / stats.total) * 100).toFixed(1)
    : '0';

  const enrichmentData = useMemo(() => {
    const map: Record<string, number> = {};
    prospects.forEach(p => {
      const key = p.enrichment_status || 'pending';
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [prospects]);

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/prospect-intelligence')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-primary" />
                Prospect Analytics
              </h1>
              <p className="text-sm text-muted-foreground">Intelligence-driven prospect analysis</p>
            </div>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total', value: stats.total, icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
            { label: 'HOT', value: stats.hot, icon: Flame, color: 'text-red-500', bg: 'bg-red-500/10' },
            { label: 'WARM', value: stats.warm, icon: TrendingUp, color: 'text-orange-500', bg: 'bg-orange-500/10' },
            { label: 'COLD', value: stats.cold, icon: Snowflake, color: 'text-blue-500', bg: 'bg-blue-500/10' },
            { label: 'Converted', value: stats.converted, icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-500/10' },
            { label: 'Conversion', value: `${conversionRate}%`, icon: BarChart3, color: 'text-purple-500', bg: 'bg-purple-500/10' },
          ].map(item => (
            <Card key={item.label}>
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${item.bg}`}>
                    <item.icon className={`w-4 h-4 ${item.color}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className="text-xl font-bold">{item.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Intent Distribution */}
          <Card>
            <CardHeader><CardTitle className="text-sm">Intent Level Distribution</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={intentDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {intentDistribution.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Tier Distribution */}
          <Card>
            <CardHeader><CardTitle className="text-sm">Priority Tier Distribution</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={tierDistribution}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Industry Distribution */}
          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Building2 className="w-4 h-4" /> Industry Distribution</CardTitle></CardHeader>
            <CardContent>
              {industryData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={industryData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" className="text-xs" />
                    <YAxis dataKey="name" type="category" width={120} className="text-xs" />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground italic text-center py-8">No data available</p>
              )}
            </CardContent>
          </Card>

          {/* Country Distribution */}
          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Globe className="w-4 h-4" /> Country Distribution</CardTitle></CardHeader>
            <CardContent>
              {countryData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={countryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                      {countryData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground italic text-center py-8">No data available</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 3 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Tech Stack Distribution */}
          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Server className="w-4 h-4" /> Tech Stack Distribution</CardTitle></CardHeader>
            <CardContent>
              {techData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={techData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" className="text-xs" />
                    <YAxis dataKey="name" type="category" width={100} className="text-xs" />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(270, 70%, 60%)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground italic text-center py-8">No data available</p>
              )}
            </CardContent>
          </Card>

          {/* Enrichment Status */}
          <Card>
            <CardHeader><CardTitle className="text-sm">Enrichment Status</CardTitle></CardHeader>
            <CardContent>
              {enrichmentData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={enrichmentData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                      {enrichmentData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground italic text-center py-8">No data available</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default ProspectAnalytics;
