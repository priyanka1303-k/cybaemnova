import React from 'react';
import CompanyProfilePanel from '@/components/settings/CompanyProfilePanel';

const OrganizationSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Organization Settings</h2>
      <p className="text-sm text-muted-foreground">Company profile, branches, tax details & branding</p>
    </div>
    <CompanyProfilePanel />
  </div>
);

export default OrganizationSection;
