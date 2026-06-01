import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import StudioGenerator from './StudioGenerator';
import StudioLibrary from './StudioLibrary';
import StudioBrandKits from './StudioBrandKits';

const TABS = [
  { value: 'generate', label: 'Generate', path: '/marketing/studio' },
  { value: 'library', label: 'Library', path: '/marketing/studio/library' },
  { value: 'brand-kits', label: 'Brand Kits', path: '/marketing/studio/brand-kits' },
];

const StudioShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const active = TABS.find(t => t.path === location.pathname)?.value ?? 'generate';

  return (
    <div className="space-y-4">
      <Tabs value={active} onValueChange={(v) => {
        const t = TABS.find(x => x.value === v);
        if (t) navigate(t.path);
      }}>
        <TabsList>
          {TABS.map(t => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}
        </TabsList>
      </Tabs>
      {active === 'generate' && <StudioGenerator />}
      {active === 'library' && <StudioLibrary />}
      {active === 'brand-kits' && <StudioBrandKits />}
    </div>
  );
};

export default StudioShell;
