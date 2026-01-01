import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useMyPerformance } from '@/hooks/usePerformance';
import { useLeads } from '@/hooks/useLeads';
import { useClosures } from '@/hooks/useClosures';
import StatCard from '@/components/common/StatCard';
import { formatCurrency } from '@/lib/formatters';
import { Briefcase, IndianRupee, Target, TrendingUp, Users, Clock } from 'lucide-react';
import { DAILY_TARGET } from '@/types/crm';

const Dashboard: React.FC = () => {
  const { role } = useAuth();
  const { myPerformance, isLoading: perfLoading } = useMyPerformance();
  const { leads } = useLeads();
  const { closures } = useClosures();

  const todayLeads = leads.filter(l => new Date(l.created_at).toDateString() === new Date().toDateString()).length;
  const todayClosures = closures.filter(c => new Date(c.created_at).toDateString() === new Date().toDateString()).length;

  return (
    <MainLayout>
      <div className="mb-8">
        <h1 className="page-header">Dashboard</h1>
        <p className="page-subtitle">Welcome back! Here's your performance overview.</p>
      </div>

      {role === 'sales_executive' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            label="Today's Deals"
            value={myPerformance?.dealsToday || 0}
            icon={Briefcase}
            variant="primary"
          />
          <StatCard
            label="Today's Revenue"
            value={formatCurrency(myPerformance?.revenueToday || 0)}
            icon={IndianRupee}
            variant="success"
          />
          <StatCard
            label={`Target (${DAILY_TARGET} deals)`}
            value={myPerformance?.targetMet ? 'Met ✓' : 'Not Yet'}
            icon={Target}
            variant={myPerformance?.targetMet ? 'success' : 'warning'}
          />
          <StatCard
            label="Monthly Incentive"
            value={formatCurrency(myPerformance?.monthlyIncentive || 0)}
            icon={TrendingUp}
          />
        </div>
      )}

      {role === 'admin' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard label="Today's Leads" value={todayLeads} icon={Users} variant="primary" />
          <StatCard label="Today's Closures" value={todayClosures} icon={Briefcase} variant="success" />
          <StatCard label="Total Leads" value={leads.length} icon={Users} />
          <StatCard label="Total Closures" value={closures.length} icon={Briefcase} />
        </div>
      )}

      {role === 'delivery' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <StatCard label="Pending Deliveries" value={closures.filter(c => c.payment_status === 'received').length} icon={Clock} variant="warning" />
          <StatCard label="Total Processed" value={closures.length} icon={Briefcase} variant="success" />
        </div>
      )}

      <div className="bg-card border rounded-xl p-6">
        <h2 className="text-lg font-semibold mb-2">Quick Start</h2>
        <p className="text-muted-foreground">Use the sidebar to navigate to Leads, Closures, or Delivery SLA based on your role.</p>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
