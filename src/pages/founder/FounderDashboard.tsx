import React from 'react';
import FounderLayout from '@/components/layout/FounderLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useClosures } from '@/hooks/useClosures';
import { useTeamManagement } from '@/hooks/useTeamManagement';
import { useDeliverySla } from '@/hooks/useDeliverySla';
import { formatCurrency } from '@/lib/formatters';
import { AIInsightsCard } from '@/components/dashboard/AIInsightsCard';
import FounderHotLeadsCard from '@/components/dashboard/FounderHotLeadsCard';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  DollarSign, 
  Users, 
  TrendingUp, 
  AlertTriangle, 
  Target,
  ArrowUpRight,
  Briefcase,
  Clock,
  CheckCircle
} from 'lucide-react';
import { startOfMonth, format } from 'date-fns';

const FounderDashboard: React.FC = () => {
  const { closures, isLoading: closuresLoading } = useClosures();
  const { teamMembers, isLoading: teamLoading } = useTeamManagement();
  const { slaItems, isLoading: slaLoading } = useDeliverySla();

  const isLoading = closuresLoading || teamLoading || slaLoading;

  // Calculate current month metrics with safe defaults
  const currentMonth = startOfMonth(new Date());
  const currentMonthClosures = (closures || []).filter(c => 
    c?.created_at && new Date(c.created_at) >= currentMonth
  );

  // Total Revenue = All deals this month (regardless of payment status)
  const totalRevenue = currentMonthClosures.reduce((sum, c) => sum + (c?.amount || 0), 0);
  
  // Cash Collected = Only paid/partial payments
  const cashCollected = currentMonthClosures
    .filter(c => c?.payment_status === 'paid' || c?.payment_status === 'partial')
    .reduce((sum, c) => sum + (c?.amount || 0), 0);

  // Salary calculation with safe defaults
  const totalSalary = (teamMembers || []).reduce((sum, m) => sum + (m?.salary || 0), 0);
  const salaryPercentage = totalRevenue > 0 ? (totalSalary / totalRevenue) * 100 : 0;

  // Team stats with null-safe checks
  const activeTeam = (teamMembers || []).filter(m => 
    m?.employee_status === 'active' || m?.employee_status === null
  ).length;
  
  const redAlerts = (teamMembers || []).filter(m => 
    m?.employee_status === 'pip' || m?.employee_status === 'exit'
  ).length;
  
  // Pod stats - count members with pod set, others go to "unassigned"
  const indiaTeam = (teamMembers || []).filter(m => m?.pod === 'india').length;
  const globalTeam = (teamMembers || []).filter(m => m?.pod === 'global').length;
  const unassignedTeam = (teamMembers || []).filter(m => !m?.pod).length;

  // SLA stats - handle different status values
  const pendingSla = (slaItems || []).filter(s => 
    !s?.website_live_time && s?.sla_status !== 'on_time' && s?.sla_status !== 'delayed'
  ).length;
  const delayedSla = (slaItems || []).filter(s => s?.sla_status === 'delayed').length;
  const onTimeSla = (slaItems || []).filter(s => s?.sla_status === 'on_time').length;
  const totalSlaComplete = onTimeSla + delayedSla;

  // SLA compliance rate
  const slaComplianceRate = totalSlaComplete > 0 
    ? ((onTimeSla / totalSlaComplete) * 100).toFixed(0) 
    : '100';

  // Founder focus item - prioritized alerts
  const founderFocus = (() => {
    if (redAlerts > 0) {
      return `${redAlerts} team member(s) on PIP/Exit - Review required`;
    }
    if (delayedSla > 0) {
      return `${delayedSla} SLA breach(es) - Delivery review needed`;
    }
    if (salaryPercentage > 40 && totalRevenue > 0) {
      return `Salary at ${salaryPercentage.toFixed(0)}% of revenue - Cost optimization needed`;
    }
    if (totalRevenue === 0) {
      return 'No revenue this month - Focus on sales pipeline';
    }
    return 'All metrics healthy - Focus on growth';
  })();

  // Calculate India vs Global revenue split
  const indiaRevenue = currentMonthClosures.reduce((sum, c) => {
    // If we had pod on closure, we'd use it - for now, count all as unassigned
    return sum + (c?.amount || 0);
  }, 0);

  if (isLoading) {
    return (
      <FounderLayout>
        <div className="mb-6">
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-16 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </FounderLayout>
    );
  }

  return (
    <FounderLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Founder Dashboard</h1>
        <p className="text-muted-foreground">Business control center for {format(new Date(), 'MMMM yyyy')}</p>
      </div>

      {/* Founder Focus Banner */}
      <Card className="mb-6 bg-primary/5 border-primary/20">
        <CardContent className="py-4">
          <div className="flex items-center gap-3">
            <Target className="w-6 h-6 text-primary" />
            <div>
              <p className="text-sm font-medium text-primary">Founder Focus This Week</p>
              <p className="text-lg font-semibold">{founderFocus}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold">{formatCurrency(totalRevenue)}</p>
              </div>
              <div className="p-3 bg-green-500/10 rounded-full">
                <DollarSign className="w-6 h-6 text-green-500" />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-green-600">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              <span>{currentMonthClosures.length} deals this month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Cash Collected</p>
                <p className="text-2xl font-bold">{formatCurrency(cashCollected)}</p>
              </div>
              <div className="p-3 bg-blue-500/10 rounded-full">
                <TrendingUp className="w-6 h-6 text-blue-500" />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-muted-foreground">
              <span>{totalRevenue > 0 ? ((cashCollected / totalRevenue) * 100).toFixed(0) : 0}% of revenue collected</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Salary % of Revenue</p>
                <p className="text-2xl font-bold">
                  {totalRevenue > 0 ? salaryPercentage.toFixed(1) : '0.0'}%
                </p>
              </div>
              <div className={`p-3 rounded-full ${salaryPercentage > 40 && totalRevenue > 0 ? 'bg-amber-500/10' : 'bg-green-500/10'}`}>
                <Users className={`w-6 h-6 ${salaryPercentage > 40 && totalRevenue > 0 ? 'text-amber-500' : 'text-green-500'}`} />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-muted-foreground">
              <span>{formatCurrency(totalSalary)} total salary cost</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">RED Alerts</p>
                <p className="text-2xl font-bold">{redAlerts + delayedSla}</p>
              </div>
              <div className={`p-3 rounded-full ${(redAlerts + delayedSla) > 0 ? 'bg-red-500/10' : 'bg-green-500/10'}`}>
                <AlertTriangle className={`w-6 h-6 ${(redAlerts + delayedSla) > 0 ? 'text-red-500' : 'text-green-500'}`} />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-muted-foreground">
              <span>{redAlerts} people, {delayedSla} SLA breaches</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pod Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg">India Pod</CardTitle>
            <Badge variant="outline">{indiaTeam} members</Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Assigned Members</span>
                <span className="font-medium">{indiaTeam}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Closures (This Month)</span>
                <span className="font-medium">{currentMonthClosures.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Revenue</span>
                <span className="font-semibold text-green-600">{formatCurrency(totalRevenue)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg">Global Pod</CardTitle>
            <Badge variant="outline">{globalTeam} members</Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Assigned Members</span>
                <span className="font-medium">{globalTeam}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Closures (This Month)</span>
                <span className="font-medium">0</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Revenue</span>
                <span className="font-semibold text-green-600">{formatCurrency(0)}</span>
              </div>
            </div>
            {unassignedTeam > 0 && (
              <div className="mt-3 pt-3 border-t">
                <p className="text-xs text-muted-foreground">
                  {unassignedTeam} team member(s) not assigned to any pod
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-muted/50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Briefcase className="w-5 h-5 text-primary" />
              <div>
                <p className="text-xl font-bold">{currentMonthClosures.length}</p>
                <p className="text-xs text-muted-foreground">Deals This Month</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-muted/50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-xl font-bold">{activeTeam}</p>
                <p className="text-xs text-muted-foreground">Active Team</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-muted/50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-xl font-bold">{slaComplianceRate}%</p>
                <p className="text-xs text-muted-foreground">SLA Compliance</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`${delayedSla > 0 ? 'bg-red-500/10' : 'bg-muted/50'}`}>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Clock className={`w-5 h-5 ${delayedSla > 0 ? 'text-red-500' : 'text-muted-foreground'}`} />
              <div>
                <p className="text-xl font-bold">{delayedSla}</p>
                <p className="text-xs text-muted-foreground">Delayed SLAs</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* HOT Lead Intelligence Section */}
      <div className="mt-6">
        <FounderHotLeadsCard />
      </div>

      {/* AI Insights Section */}
      <div className="mt-6">
        <AIInsightsCard />
      </div>
    </FounderLayout>
  );
};

export default FounderDashboard;