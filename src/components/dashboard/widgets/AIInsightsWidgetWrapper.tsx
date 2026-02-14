import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AIPredictionCard } from '@/components/dashboard/AIPredictionCard';

const AIInsightsWidgetWrapper: React.FC = () => {
  const { user } = useAuth();
  if (!user) return null;
  return <AIPredictionCard userId={user.id} />;
};
export default AIInsightsWidgetWrapper;
