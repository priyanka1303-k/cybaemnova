import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useMyPerformance } from '@/hooks/usePerformance';
import { useLeads } from '@/hooks/useLeads';
import { useClosures } from '@/hooks/useClosures';
import { useDeliverySla } from '@/hooks/useDeliverySla';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/formatters';
import { SalesPerformanceTable } from '@/components/dashboard/SalesPerformanceTable';
import { DeliveryPerformanceTable } from '@/components/dashboard/DeliveryPerformanceTable';
import { EfficiencyScoresCard } from '@/components/dashboard/EfficiencyScoresCard';
import { ServiceSlaComparisonCard } from '@/components/dashboard/ServiceSlaComparisonCard';
import { SalesHeatmap, DeliveryHeatmap, ServiceDelayHeatmap } from '@/components/dashboard/HeatmapCards';
import { ExportReportsButton } from '@/components/dashboard/ExportReportsButton';
import { AIPredictionCard } from '@/components/dashboard/AIPredictionCard';
import { AICoachingCard } from '@/components/dashboard/AICoachingCard';
import { SlaAlertsCard } from '@/components/dashboard/SlaAlertsCard';
import { CommissionSummaryCard, CSATNPSSummaryCard } from '@/components/dashboard/CommissionAndCSATCards';
import ProfileCompletionWidget from '@/components/dashboard/ProfileCompletionWidget';
import { FocusTodayWidget } from '@/components/dashboard/FocusTodayWidget';
import { RevenueGuardianWidget } from '@/components/dashboard/RevenueGuardianWidget';
import { 
  Briefcase, 
  IndianRupee, 
  Target, 
  TrendingUp, 
  Users, 
  Clock,
  CheckCircle2,
  AlertTriangle,
  Zap
} from 'lucide-react';
import { DAILY_TARGET } from '@/types/crm';

const Dashboard: React.FC = () => {
  const { role, user } = useAuth();
  const { myPerformance } = useMyPerformance();
  const { leads } = useLeads();
  const { closures } = useClosures();
  const { slaItems } = useDeliverySla();

  const today = new Date().toDateString();
  const todayLeads = leads.filter(l => new Date(l.created_at).toDateString() === today).length;
  const todayClosuresList = closures.filter(c => new Date(c.created_at).toDateString() === today);
  const todayClosures = todayClosuresList.length;
  // Calculate actual revenue from closure amounts
  const todayRevenue = todayClosuresList.reduce((sum, c) => sum + (c.amount || 0), 0);
  
  const pendingSla = slaItems.filter(s => s.sla_status === 'pending' && !s.website_live_time).length;
  const onTimeSla = slaItems.filter(s => s.sla_status === 'on_time').length;
  const delayedSla = slaItems.filter(s => s.sla_status === 'delayed').length;

  return (
    <MainLayout>
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back! Here is your performance overview.</p>
          </div>
          <Badge variant="outline" className="text-sm">
            <Zap className="h-3 w-3 mr-1" />
            Cybaem Tech CRM
          </Badge>
        </div>
      </div>

      {/* Focus Today - AI Smart Widget */}
      <div className="mb-6">
        <FocusTodayWidget />
      </div>

      {/* Revenue Guardian - AI Revenue Risk Monitor */}
      <div className="mb-6">
        <RevenueGuardianWidget />
      </div>

      {/* Profile Completion Widget - shows for all users if incomplete */}
      <div className="mb-6">
        <ProfileCompletionWidget />
      </div>

      {role === 'sales_executive' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium opacity-90 flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  Today's Deals
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{myPerformance?.dealsToday || 0}</div>
                <p className="text-xs opacity-75 mt-1">Target: {DAILY_TARGET} deals</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-success to-success/80 text-success-foreground">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium opacity-90 flex items-center gap-2">
                  <IndianRupee className="h-4 w-4" />
                  Today's Revenue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{formatCurrency(myPerformance?.revenueToday || 0)}</div>
                <p className="text-xs opacity-75 mt-1">From {myPerformance?.dealsToday || 0} deals</p>
              </CardContent>
            </Card>

            <Card className={myPerformance?.targetMet ? 'border-success' : 'border-warning'}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Daily Target
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <span className="text-3xl font-bold">
                    {myPerformance?.targetMet ? 'Met' : 'Pending'}
                  </span>
                  {myPerformance?.targetMet && <CheckCircle2 className="h-6 w-6 text-success" />}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {myPerformance?.dealsToday || 0}/{DAILY_TARGET} completed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Monthly Incentive
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{formatCurrency(myPerformance?.monthlyIncentive || 0)}</div>
                <p className="text-xs text-muted-foreground mt-1">₹500 per deal</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground">
              Navigate to <span className="font-medium text-foreground">Leads</span> to manage your pipeline or <span className="font-medium text-foreground">Closures</span> to record new deals.
            </CardContent>
          </Card>
        </>
      )}

      {role === 'admin' && (
        <>
          <div className="flex justify-end mb-4">
            <ExportReportsButton />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium opacity-90 flex items-center gap-2">
                  <IndianRupee className="h-4 w-4" />
                  Today's Revenue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{formatCurrency(todayRevenue)}</div>
                <p className="text-xs opacity-75 mt-1">{todayClosures} deals closed</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Today's Leads
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{todayLeads}</div>
                <p className="text-xs text-muted-foreground mt-1">{leads.length} total leads</p>
              </CardContent>
            </Card>

            <Card className={pendingSla > 0 ? 'border-warning' : undefined}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Pending SLAs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{pendingSla}</div>
                <p className="text-xs text-muted-foreground mt-1">Awaiting delivery</p>
              </CardContent>
            </Card>

            <Card className={delayedSla > 0 ? 'border-destructive' : 'border-success'}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  {delayedSla > 0 ? <AlertTriangle className="h-4 w-4 text-destructive" /> : <CheckCircle2 className="h-4 w-4 text-success" />}
                  SLA Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Badge className="bg-success/10 text-success">{onTimeSla} On-time</Badge>
                  <Badge className="bg-destructive/10 text-destructive">{delayedSla} Delayed</Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Efficiency Scores */}
          <div className="mb-6">
            <EfficiencyScoresCard />
          </div>

          {/* Service SLA Comparison */}
          <div className="mb-6">
            <ServiceSlaComparisonCard />
          </div>

          {/* Heatmaps */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <SalesHeatmap />
            <DeliveryHeatmap />
          </div>
          
          <div className="mb-6">
            <ServiceDelayHeatmap />
          </div>

          {/* Performance Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SalesPerformanceTable />
            <DeliveryPerformanceTable />
          </div>
        </>
      )}

      {role === 'delivery' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className={pendingSla > 0 ? 'bg-gradient-to-br from-warning to-warning/80 text-warning-foreground' : undefined}>
              <CardHeader className="pb-2">
                <CardTitle className={`text-sm font-medium flex items-center gap-2 ${pendingSla > 0 ? 'opacity-90' : 'text-muted-foreground'}`}>
                  <Clock className="h-4 w-4" />
                  Pending Deliveries
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{pendingSla}</div>
                <p className={`text-xs mt-1 ${pendingSla > 0 ? 'opacity-75' : 'text-muted-foreground'}`}>Websites to deliver</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-success to-success/80 text-success-foreground">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium opacity-90 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  On-Time Deliveries
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{onTimeSla}</div>
                <p className="text-xs opacity-75 mt-1">On-time deliveries</p>
              </CardContent>
            </Card>

            <Card className={delayedSla > 0 ? 'border-destructive' : undefined}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Delayed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-destructive">{delayedSla}</div>
                <p className="text-xs text-muted-foreground mt-1">SLA breached</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  Total Processed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{slaItems.length}</div>
                <p className="text-xs text-muted-foreground mt-1">All time</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Delivery Queue</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground">
              Go to <span className="font-medium text-foreground">Delivery SLA</span> to manage pending deliveries and mark websites as live.
            </CardContent>
          </Card>
        </>
      )}
    </MainLayout>
  );
};

export default Dashboard;
