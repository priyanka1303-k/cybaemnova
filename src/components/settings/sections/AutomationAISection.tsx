import React, { lazy, Suspense } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Zap, CreditCard, Mail } from 'lucide-react';
import AISettingsTab from '@/components/settings/AISettingsTab';
import AutoDiscoverySettingsTab from '@/components/settings/AutoDiscoverySettingsTab';
import AICreditsUsageCard from '@/components/settings/AICreditsUsageCard';
import { Loader2 } from 'lucide-react';

const ProspectAutomationSettings = lazy(() => import('@/components/settings/ProspectAutomationSettings'));

const AutomationAISection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Automation & AI</h2>
      <p className="text-sm text-muted-foreground">Workflow automation, AI configuration & credit usage</p>
    </div>
    <Tabs defaultValue="ai-config" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="bg-muted/50 border inline-flex">
          <TabsTrigger value="ai-config" className="gap-2"><Brain className="h-3.5 w-3.5" />AI Configuration</TabsTrigger>
          <TabsTrigger value="auto-discovery" className="gap-2"><Zap className="h-3.5 w-3.5" />Auto Discovery</TabsTrigger>
          <TabsTrigger value="prospect-automation" className="gap-2"><Mail className="h-3.5 w-3.5" />Prospect Automation</TabsTrigger>
          <TabsTrigger value="credits" className="gap-2"><CreditCard className="h-3.5 w-3.5" />AI Credits</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="ai-config"><AISettingsTab /></TabsContent>
      <TabsContent value="auto-discovery"><AutoDiscoverySettingsTab /></TabsContent>
      <TabsContent value="prospect-automation">
        <Suspense fallback={<div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}>
          <ProspectAutomationSettings />
        </Suspense>
      </TabsContent>
      <TabsContent value="credits"><AICreditsUsageCard /></TabsContent>
    </Tabs>
  </div>
);

export default AutomationAISection;
