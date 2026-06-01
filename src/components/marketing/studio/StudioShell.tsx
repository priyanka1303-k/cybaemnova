import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import StudioGenerator from './StudioGenerator';
import StudioLibrary from './StudioLibrary';
import StudioBrandKits from './StudioBrandKits';
import StudioApprovals from './StudioApprovals';
import { useAuth } from '@/contexts/AuthContext';
import { isAdminRole } from '@/types/crm';
import { useMarketingApprovals } from './useStudioData';

const BASE_TABS = [
  { value: 'generate', label: 'Generate', path: '/marketing/studio' },
  { value: 'library', label: 'Library', path: '/marketing/studio/library' },
  { value: 'brand-kits', label: 'Brand Kits', path: '/marketing/studio/brand-kits' },
];

const StudioShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { role, roles } = useAuth();
  const effectiveRoles = (roles?.length ? roles : (role ? [role] : [])) as string[];
  const canApprove = effectiveRoles.some(r => isAdminRole(r));
  const { data: pending = [] } = useMarketingApprovals();

  const tabs = canApprove
    ? [...BASE_TABS, { value: 'approvals', label: 'Approvals', path: '/marketing/studio/approvals' }]
    : BASE_TABS;

  const active = tabs.find(t => t.path === location.pathname)?.value ?? 'generate';

  return (
    <div className="space-y-4">
      <Tabs value={active} onValueChange={(v) => {
        const t = tabs.find(x => x.value === v);
        if (t) navigate(t.path);
      }}>
        <TabsList>
          {tabs.map(t => (
            <TabsTrigger key={t.value} value={t.value}>
              <span className="flex items-center gap-2">
                {t.label}
                {t.value === 'approvals' && pending.length > 0 && (
                  <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">{pending.length}</Badge>
                )}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {active === 'generate' && <StudioGenerator />}
      {active === 'library' && <StudioLibrary />}
      {active === 'brand-kits' && <StudioBrandKits />}
      {active === 'approvals' && <StudioApprovals />}
    </div>
  );
};

export default StudioShell;
