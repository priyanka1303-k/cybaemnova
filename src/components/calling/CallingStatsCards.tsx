import React from 'react';
import { Phone, Star, Users, Handshake } from 'lucide-react';
import StatCard from '@/components/common/StatCard';

interface CallingStatsCardsProps {
  stats: {
    totalCallsToday: number;
    interestedCalls: number;
    leadsCreated: number;
    dealsCreated: number;
  };
}

export const CallingStatsCards: React.FC<CallingStatsCardsProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Total Calls Today"
        value={stats.totalCallsToday}
        icon={Phone}
        variant="default"
      />
      <StatCard
        label="Interested Calls"
        value={stats.interestedCalls}
        icon={Star}
        variant="success"
      />
      <StatCard
        label="Leads Created"
        value={stats.leadsCreated}
        icon={Users}
        variant="warning"
      />
      <StatCard
        label="Deals Created"
        value={stats.dealsCreated}
        icon={Handshake}
        variant="success"
      />
    </div>
  );
};
