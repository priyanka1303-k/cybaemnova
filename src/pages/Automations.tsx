import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import AutomationBuilder from '@/components/automation/AutomationBuilder';

const Automations: React.FC = () => {
  return (
    <MainLayout>
      <AutomationBuilder />
    </MainLayout>
  );
};

export default Automations;
