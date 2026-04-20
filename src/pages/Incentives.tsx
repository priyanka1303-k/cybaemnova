import React, { lazy, Suspense } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { LayoutDashboard, Wallet, Settings2, ShieldCheck } from 'lucide-react';

const OverviewTab = lazy(() => import('@/components/incentives/v2/OverviewTab'));
const MyIncentivesTab = lazy(() => import('@/components/incentives/v2/MyIncentivesTab'));
const RulesTab = lazy(() => import('@/components/incentives/v2/RulesTab'));
const ApprovalsTab = lazy(() => import('@/components/incentives/v2/ApprovalsTab'));

const TabSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-8 w-64" />
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
    </div>
    <Skeleton className="h-64" />
  </div>
);

const Incentives: React.FC = () => {
  const { role } = useAuth();
  const isAdminOrManager = role === 'admin' || role === 'branch_manager' || (role as string) === 'sales_manager';
  const [tab, setTab] = React.useState(isAdminOrManager ? 'overview' : 'my');

  return (
    <MainLayout>
      <div className="container mx-auto p-4 md:p-6 max-w-7xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Incentives & Rewards</h1>
          <p className="text-sm text-muted-foreground">Aligned with closed-won deals, targets, and slabs</p>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid w-full md:w-auto grid-cols-4 gap-1">
            <TabsTrigger value="overview" className="gap-2">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="my" className="gap-2">
              <Wallet className="h-4 w-4" />
              <span className="hidden sm:inline">My Incentives</span>
            </TabsTrigger>
            <TabsTrigger value="rules" className="gap-2" disabled={!isAdminOrManager}>
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Compensation Rules</span>
            </TabsTrigger>
            <TabsTrigger value="approvals" className="gap-2" disabled={!isAdminOrManager}>
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Approvals & Payouts</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6">
            <Suspense fallback={<TabSkeleton />}><OverviewTab /></Suspense>
          </TabsContent>
          <TabsContent value="my" className="mt-6">
            <Suspense fallback={<TabSkeleton />}><MyIncentivesTab /></Suspense>
          </TabsContent>
          <TabsContent value="rules" className="mt-6">
            <Suspense fallback={<TabSkeleton />}><RulesTab /></Suspense>
          </TabsContent>
          <TabsContent value="approvals" className="mt-6">
            <Suspense fallback={<TabSkeleton />}><ApprovalsTab /></Suspense>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Incentives;
