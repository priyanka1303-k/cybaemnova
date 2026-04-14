import React from 'react';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';
import { useProspectAutomation } from '@/hooks/useProspectAutomation';

const ProspectAutomationToggle: React.FC = () => {
  const { settings, upsertSettings, isSaving } = useProspectAutomation();

  const handleToggle = (checked: boolean) => {
    upsertSettings({ is_enabled: checked });
  };

  return (
    <div className="flex items-center gap-2">
      <Zap className="h-4 w-4 text-primary" />
      <span className="text-sm font-medium">Automation</span>
      <Badge variant={settings.is_enabled ? 'default' : 'secondary'} className="text-xs">
        {settings.is_enabled ? 'ON' : 'OFF'}
      </Badge>
      <Switch
        checked={settings.is_enabled ?? false}
        onCheckedChange={handleToggle}
        disabled={isSaving}
      />
    </div>
  );
};

export default ProspectAutomationToggle;
