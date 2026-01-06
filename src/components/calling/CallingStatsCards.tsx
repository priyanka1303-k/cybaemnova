import React from 'react';
import { Phone, Star, Users, Handshake, Timer } from 'lucide-react';
import StatCard from '@/components/common/StatCard';

interface CallingStatsCardsProps {
  stats: {
    totalCallsToday: number;
    interestedCalls: number;
    leadsCreated: number;
    dealsCreated: number;
    totalDurationMinutes?: number;
  };
}

export const CallingStatsCards: React.FC<CallingStatsCardsProps> = ({ stats }) => {
  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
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
      <StatCard
        label="Total Duration"
        value={formatDuration(stats.totalDurationMinutes || 0)}
        icon={Timer}
        variant="default"
      />
    </div>
  );
};
