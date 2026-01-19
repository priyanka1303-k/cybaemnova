import React from 'react';
import FounderLayout from '@/components/layout/FounderLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useClosures } from '@/hooks/useClosures';
import { useTeamManagement } from '@/hooks/useTeamManagement';
import { useDeliverySla } from '@/hooks/useDeliverySla';
import { formatCurrency } from '@/lib/formatters';
import { AIInsightsCard } from '@/components/dashboard/AIInsightsCard';
import { 
  DollarSign, 
  Users, 
  TrendingUp, 
  AlertTriangle, 
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Briefcase
} from 'lucide-react';
import { startOfMonth, format } from 'date-fns';

const FounderDashboard: React.FC = () => {
  const { closures } = useClosures();
  const { teamMembers } = useTeamManagement();
  const { slaItems } = useDeliverySla();

  // Calculate current month metrics
  const currentMonth = startOfMonth(new Date());
  const currentMonthClosures = closures.filter(c => 
    new Date(c.created_at) >= currentMonth
  );

  const totalRevenue = currentMonthClosures.reduce((sum, c) => sum + c.amount, 0);
  const cashCollected = currentMonthClosures
    .filter(c => c.payment_status === 'received')
    .reduce((sum, c) => sum + c.amount, 0);

  const totalSalary = teamMembers.reduce((sum, m) => sum + (m.salary || 0), 0);
  const salaryPercentage = totalRevenue > 0 ? (totalSalary / totalRevenue) * 100 : 0;

  // Team stats
  const activeTeam = teamMembers.filter(m => m.employee_status === 'active').length;
  const redAlerts = teamMembers.filter(m => m.employee_status === 'pip' || m.employee_status === 'exit').length;
  const indiaTeam = teamMembers.filter(m => m.pod === 'india').length;
  const globalTeam = teamMembers.filter(m => m.pod === 'global').length;

  // SLA stats
  const pendingSla = slaItems.filter(s => s.sla_status === 'pending').length;
  const delayedSla = slaItems.filter(s => s.sla_status === 'delayed').length;

  // Founder focus item
  const founderFocus = redAlerts > 0 
    ? `${redAlerts} team member(s) on PIP/Exit - Review required`
    : delayedSla > 0
    ? `${delayedSla} SLA breach(es) - Delivery review needed`
    : salaryPercentage > 40
    ? `Salary at ${salaryPercentage.toFixed(0)}% of revenue - Cost optimization needed`
    : 'All metrics healthy - Focus on growth';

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
            <div className="mt-2 flex items-center text-xs text-success">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              <span>Current month</span>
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
              <span>{totalRevenue > 0 ? ((cashCollected / totalRevenue) * 100).toFixed(0) : 0}% of revenue</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Salary % of Revenue</p>
                <p className="text-2xl font-bold">{salaryPercentage.toFixed(1)}%</p>
              </div>
              <div className={`p-3 rounded-full ${salaryPercentage > 40 ? 'bg-warning/10' : 'bg-success/10'}`}>
                <Users className={`w-6 h-6 ${salaryPercentage > 40 ? 'text-warning' : 'text-success'}`} />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-muted-foreground">
              <span>{formatCurrency(totalSalary)} total salary</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">RED Alerts</p>
                <p className="text-2xl font-bold">{redAlerts}</p>
              </div>
              <div className={`p-3 rounded-full ${redAlerts > 0 ? 'bg-destructive/10' : 'bg-success/10'}`}>
                <AlertTriangle className={`w-6 h-6 ${redAlerts > 0 ? 'text-destructive' : 'text-success'}`} />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-muted-foreground">
              <span>People & services</span>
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
                <span className="text-sm text-muted-foreground">Team Size</span>
                <span className="font-medium">{indiaTeam}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Closures (This Month)</span>
                <span className="font-medium">
                  {currentMonthClosures.length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Revenue</span>
                <span className="font-semibold text-success">{formatCurrency(totalRevenue)}</span>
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
                <span className="text-sm text-muted-foreground">Team Size</span>
                <span className="font-medium">{globalTeam}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Closures (This Month)</span>
                <span className="font-medium">0</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Revenue</span>
                <span className="font-semibold text-success">{formatCurrency(0)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
              <Target className="w-5 h-5 text-warning" />
              <div>
                <p className="text-xl font-bold">{pendingSla}</p>
                <p className="text-xs text-muted-foreground">Pending SLAs</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`${delayedSla > 0 ? 'bg-destructive/10' : 'bg-muted/50'}`}>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className={`w-5 h-5 ${delayedSla > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
              <div>
                <p className="text-xl font-bold">{delayedSla}</p>
                <p className="text-xs text-muted-foreground">Delayed SLAs</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Insights Section */}
      <div className="mt-6">
        <AIInsightsCard />
      </div>
    </FounderLayout>
  );
};

export default FounderDashboard;
