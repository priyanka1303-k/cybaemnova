import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LayoutDashboard, Target as TargetIcon, Trophy, Activity } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import PerformanceOverview from '@/components/performance/PerformanceOverview';
import TeamPerformanceTable from '@/components/performance/TeamPerformanceTable';
import PerformanceTargets from '@/components/performance/PerformanceTargets';
import PerformanceLeaderboard from '@/components/performance/PerformanceLeaderboard';
import PerformanceForecast from '@/components/performance/PerformanceForecast';

const TABS = ['overview', 'targets', 'leaderboard', 'forecast'] as const;
type Tab = typeof TABS[number];

const Performance: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.includes(params.get('tab') as Tab) ? params.get('tab') : 'overview') as Tab;

  return (
    <MainLayout allowedRoles={['admin', 'sales_executive', 'branch_manager', 'tenant_admin', 'founder']}>
      <div className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight">Performance</h1>
        <p className="text-sm text-muted-foreground">
          Unified view of targets, deals, leaderboard & forecasting — one engine, one source of truth.
        </p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })} className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview" className="gap-1.5"><LayoutDashboard className="h-3.5 w-3.5" />Overview</TabsTrigger>
          <TabsTrigger value="targets" className="gap-1.5"><TargetIcon className="h-3.5 w-3.5" />Targets</TabsTrigger>
          <TabsTrigger value="leaderboard" className="gap-1.5"><Trophy className="h-3.5 w-3.5" />Leaderboard</TabsTrigger>
          <TabsTrigger value="forecast" className="gap-1.5"><Activity className="h-3.5 w-3.5" />Forecast</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <PerformanceOverview />
          <TeamPerformanceTable />
        </TabsContent>
        <TabsContent value="targets"><PerformanceTargets /></TabsContent>
        <TabsContent value="leaderboard"><PerformanceLeaderboard /></TabsContent>
        <TabsContent value="forecast"><PerformanceForecast /></TabsContent>
      </Tabs>
    </MainLayout>
  );
};

export default Performance;
