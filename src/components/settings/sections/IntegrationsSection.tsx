import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mail, Phone, Linkedin, Chrome, Webhook, Users } from 'lucide-react';
import UnifiedEmailAccountsPanel from '@/components/email/UnifiedEmailAccountsPanel';
import { CallingSettingsTab } from '@/components/settings/CallingSettingsTab';
import LinkedInSettingsTab from '@/components/settings/LinkedInSettingsTab';
import ExtensionSettingsTab from '@/components/settings/ExtensionSettingsTab';
import ApiWebhooksTab from '@/components/settings/ApiWebhooksTab';
import ZohoPeoplePanel from '@/components/integrations/ZohoPeoplePanel';

const IntegrationsSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Integrations</h2>
      <p className="text-sm text-muted-foreground">Connect email, telephony, LinkedIn, and external services</p>
    </div>
    <Tabs defaultValue="email" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="bg-muted/50 border inline-flex">
          <TabsTrigger value="email" className="gap-2"><Mail className="h-3.5 w-3.5" />Email OAuth</TabsTrigger>
          <TabsTrigger value="telephony" className="gap-2"><Phone className="h-3.5 w-3.5" />Telephony</TabsTrigger>
          <TabsTrigger value="linkedin" className="gap-2"><Linkedin className="h-3.5 w-3.5" />LinkedIn</TabsTrigger>
          <TabsTrigger value="zoho-people" className="gap-2"><Users className="h-3.5 w-3.5" />Zoho People</TabsTrigger>
          <TabsTrigger value="extension" className="gap-2"><Chrome className="h-3.5 w-3.5" />Chrome Extension</TabsTrigger>
          <TabsTrigger value="api" className="gap-2"><Webhook className="h-3.5 w-3.5" />API & Webhooks</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="email"><UnifiedEmailAccountsPanel /></TabsContent>
      <TabsContent value="telephony"><CallingSettingsTab /></TabsContent>
      <TabsContent value="linkedin"><LinkedInSettingsTab /></TabsContent>
      <TabsContent value="zoho-people"><ZohoPeoplePanel /></TabsContent>
      <TabsContent value="extension"><ExtensionSettingsTab /></TabsContent>
      <TabsContent value="api"><ApiWebhooksTab /></TabsContent>
    </Tabs>
  </div>
);

export default IntegrationsSection;
