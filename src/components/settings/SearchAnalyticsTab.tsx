import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Search, 
  Users, 
  TrendingUp, 
  AlertCircle, 
  Filter, 
  RefreshCw,
  BarChart3,
  Sparkles
} from 'lucide-react';
import { useSearchAnalytics } from '@/hooks/useSearchAnalytics';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  description?: string;
}> = ({ title, value, icon, description }) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">{icon}</div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-muted-foreground">{title}</p>
          {description && (
            <p className="text-xs text-muted-foreground mt-1">{description}</p>
          )}
        </div>
      </div>
    </CardContent>
  </Card>
);

export const SearchAnalyticsTab: React.FC = () => {
  const { insights, isLoadingInsights, fetchInsights } = useSearchAnalytics();

  useEffect(() => {
    fetchInsights();
  }, []);

  if (isLoadingInsights) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!insights) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-medium mb-2">No Search Data Yet</h3>
          <p className="text-sm text-muted-foreground">
            Search analytics will appear here as users perform searches.
          </p>
          <Button onClick={() => fetchInsights()} className="mt-4">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Search Insights</h2>
          <p className="text-sm text-muted-foreground">
            Last 30 days of search behavior analytics
          </p>
        </div>
        <Button variant="outline" onClick={() => fetchInsights()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Searches"
          value={insights.totalSearches.toLocaleString()}
          icon={<Search className="h-5 w-5 text-primary" />}
        />
        <StatCard
          title="Unique Users"
          value={insights.uniqueUsers}
          icon={<Users className="h-5 w-5 text-primary" />}
        />
        <StatCard
          title="No Results"
          value={insights.noResultSearches.length}
          icon={<AlertCircle className="h-5 w-5 text-yellow-500" />}
          description="Terms with no matches"
        />
        <StatCard
          title="AI Smart Filters"
          value={insights.searchTypeBreakdown.find(t => t.type === 'ai_smart')?.count || 0}
          icon={<Sparkles className="h-5 w-5 text-primary" />}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Searches by Day */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Search Activity (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {insights.searchesByDay.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={insights.searchesByDay}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
                    className="text-xs"
                  />
                  <YAxis className="text-xs" />
                  <Tooltip
                    labelFormatter={(date) => new Date(date).toLocaleDateString()}
                    formatter={(value) => [value, 'Searches']}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">No data available</p>
            )}
          </CardContent>
        </Card>

        {/* Search Type Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Search Type Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {insights.searchTypeBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={insights.searchTypeBreakdown}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ type, percent }) => `${type} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {insights.searchTypeBreakdown.map((entry, index) => (
                      <Cell key={entry.type} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">No data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Lists Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Top Search Terms */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Search Terms</CardTitle>
            <CardDescription>Most frequently searched</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {insights.topSearchTerms.length > 0 ? (
                insights.topSearchTerms.slice(0, 8).map((item, i) => (
                  <div key={item.term} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground w-4">{i + 1}.</span>
                      <span className="text-sm truncate max-w-[150px]">{item.term}</span>
                    </div>
                    <Badge variant="secondary">{item.count}</Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No searches yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top Modules */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Most Searched Modules</CardTitle>
            <CardDescription>Where users search most</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {insights.topModules.length > 0 ? (
                insights.topModules.map((item, i) => (
                  <div key={item.module} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground w-4">{i + 1}.</span>
                      <span className="text-sm capitalize">{item.module}</span>
                    </div>
                    <Badge variant="secondary">{item.count}</Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No data yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* No Result Searches */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-500" />
              Failed Searches
            </CardTitle>
            <CardDescription>Terms with no results</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {insights.noResultSearches.length > 0 ? (
                insights.noResultSearches.slice(0, 8).map((item, i) => (
                  <div key={item.term} className="flex items-center justify-between">
                    <span className="text-sm truncate max-w-[150px] text-destructive">
                      {item.term}
                    </span>
                    <Badge variant="outline">{item.count}x</Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">All searches found results</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Most Used Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Most Used Filters
          </CardTitle>
          <CardDescription>Filters users apply most frequently</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {insights.mostUsedFilters.length > 0 ? (
              insights.mostUsedFilters.map(item => (
                <Badge key={item.filter} variant="secondary" className="text-sm">
                  {item.filter} ({item.count})
                </Badge>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No filters used yet</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
