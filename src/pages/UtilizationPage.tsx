import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import UtilizationReport from '@/components/delivery/UtilizationReport';

const UtilizationPage: React.FC = () => {
  return (
    <MainLayout allowedRoles={['admin', 'delivery', 'branch_manager', 'founder', 'tenant_admin', 'sales_manager']}>
      <div className="mb-5">
        <h1 className="page-header">Utilization Report</h1>
        <p className="page-subtitle">Team capacity, workload distribution & resource utilization</p>
      </div>
      <UtilizationReport />
    </MainLayout>
  );
};

export default UtilizationPage;