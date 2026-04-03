import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import ITVisitsTab from '@/components/it-operations/ITVisitsTab';

const VisitManagement: React.FC = () => {
  return (
    <MainLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Visit Management</h1>
          <p className="text-sm text-muted-foreground">Schedule, track, and manage field service visits and AMC maintenance</p>
        </div>
        <ITVisitsTab />
      </div>
    </MainLayout>
  );
};

export default VisitManagement;
