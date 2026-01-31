import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useUsageAnalytics } from '@/hooks/useUsageAnalytics';
import { Users, Activity, Cpu, BarChart3 } from 'lucide-react';

const UsageAnalyticsTab = () => {
  const { stats, isLoading } = useUsageAnalytics();

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.activeUsers || 0}</p>
                <p className="text-sm text-muted-foreground">Active Users (30d)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                <Activity className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.totalLogins || 0}</p>
                <p className="text-sm text-muted-foreground">Total Logins (30d)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <Cpu className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats?.aiUsage?.reduce((sum, a) => sum + a.count, 0) || 0}
                </p>
                <p className="text-sm text-muted-foreground">AI Requests (30d)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-lg">
                <BarChart3 className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats?.featureUsage?.reduce((sum, f) => sum + f.count, 0) || 0}
                </p>
                <p className="text-sm text-muted-foreground">Feature Uses (30d)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Module Adoption */}
      <Card>
        <CardHeader>
          <CardTitle>Module Adoption</CardTitle>
          <CardDescription>Usage distribution across platform modules</CardDescription>
        </CardHeader>
        <CardContent>
          {!stats?.moduleAdoption?.length ? (
            <p className="text-center py-4 text-muted-foreground">No module data available</p>
          ) : (
            <div className="space-y-4">
              {stats.moduleAdoption.slice(0, 10).map((module) => (
                <div key={module.module} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{module.module.replace('_', ' ')}</span>
                    <span className="text-muted-foreground">{module.percentage}%</span>
                  </div>
                  <Progress value={module.percentage} className="h-2" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Feature Usage */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Features</CardTitle>
            <CardDescription>Most used features in the last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            {!stats?.featureUsage?.length ? (
              <p className="text-center py-4 text-muted-foreground">No feature data available</p>
            ) : (
              <div className="space-y-3">
                {stats.featureUsage.slice(0, 8).map((feature, index) => (
                  <div key={feature.feature} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 flex items-center justify-center bg-muted rounded-full text-xs font-medium">
                        {index + 1}
                      </span>
                      <span className="capitalize">{feature.feature.replace(/_/g, ' ')}</span>
                    </div>
                    <span className="font-medium">{feature.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AI Usage</CardTitle>
            <CardDescription>AI feature utilization breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            {!stats?.aiUsage?.length ? (
              <p className="text-center py-4 text-muted-foreground">No AI usage data available</p>
            ) : (
              <div className="space-y-3">
                {stats.aiUsage.slice(0, 8).map((ai) => (
                  <div key={ai.feature} className="flex items-center justify-between">
                    <span className="capitalize">{ai.feature.replace(/_/g, ' ')}</span>
                    <span className="font-medium">{ai.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UsageAnalyticsTab;
