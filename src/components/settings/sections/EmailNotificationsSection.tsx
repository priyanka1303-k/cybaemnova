import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, PenLine, Palette, Bell, Mail, Globe, Server, Activity, IdCard, Crown, LifeBuoy } from 'lucide-react';
import EmailTemplateManager from '@/components/settings/EmailTemplateManager';
import EmailSignatureDesigner from '@/components/email/EmailSignatureDesigner';
import EmailBrandingSettings from '@/components/email/EmailBrandingSettings';
import AdminNotificationManager from '@/components/settings/AdminNotificationManager';
import WelcomeEmailCard from '@/components/settings/WelcomeEmailCard';
import DomainAuthenticationSetup from '@/components/settings/DomainAuthenticationSetup';
import UnifiedEmailAccountsPanel from '@/components/email/UnifiedEmailAccountsPanel';
import DomainHealthDashboard from '@/components/settings/DomainHealthDashboard';
import DomainEmailIdentityManager from '@/components/email/DomainEmailIdentityManager';
import MasterSenderSettings from '@/components/settings/MasterSenderSettings';
import ItsmSenderSettings from '@/components/settings/ItsmSenderSettings';


const EmailNotificationsSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Email & Communication</h2>
      <p className="text-sm text-muted-foreground">Email accounts, templates, signatures, branding, domain setup & notifications</p>
    </div>
    <Tabs defaultValue="master" className="space-y-4">
      <div className="overflow-x-auto -mx-1 px-1 pb-1">
        <TabsList className="bg-muted/50 border inline-flex min-w-max">
          <TabsTrigger value="master" className="gap-2 text-xs"><Crown className="h-3.5 w-3.5" />Master Sender</TabsTrigger>
          <TabsTrigger value="itsm" className="gap-2 text-xs"><LifeBuoy className="h-3.5 w-3.5" />ITSM Sender</TabsTrigger>
          <TabsTrigger value="accounts" className="gap-2 text-xs"><Server className="h-3.5 w-3.5" />Accounts</TabsTrigger>
          <TabsTrigger value="identities" className="gap-2 text-xs"><IdCard className="h-3.5 w-3.5" />Identities</TabsTrigger>
          <TabsTrigger value="templates" className="gap-2 text-xs"><FileText className="h-3.5 w-3.5" />Templates</TabsTrigger>
          <TabsTrigger value="signature" className="gap-2 text-xs"><PenLine className="h-3.5 w-3.5" />Signature</TabsTrigger>
          <TabsTrigger value="branding" className="gap-2 text-xs"><Palette className="h-3.5 w-3.5" />Branding</TabsTrigger>
          <TabsTrigger value="domain" className="gap-2 text-xs"><Globe className="h-3.5 w-3.5" />Domain</TabsTrigger>
          <TabsTrigger value="health" className="gap-2 text-xs"><Activity className="h-3.5 w-3.5" />Health</TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2 text-xs"><Bell className="h-3.5 w-3.5" />Notifications & Welcome</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="master"><MasterSenderSettings /></TabsContent>
      <TabsContent value="itsm"><ItsmSenderSettings /></TabsContent>
      <TabsContent value="accounts"><UnifiedEmailAccountsPanel /></TabsContent>
      <TabsContent value="identities"><DomainEmailIdentityManager /></TabsContent>
      <TabsContent value="templates"><EmailTemplateManager /></TabsContent>
      <TabsContent value="signature"><EmailSignatureDesigner /></TabsContent>
      <TabsContent value="branding"><EmailBrandingSettings /></TabsContent>
      <TabsContent value="domain"><DomainAuthenticationSetup /></TabsContent>
      <TabsContent value="health"><DomainHealthDashboard /></TabsContent>
      <TabsContent value="notifications">
        <div className="space-y-6">
          <AdminNotificationManager />
          <WelcomeEmailCard />
        </div>
      </TabsContent>
    </Tabs>

  </div>
);

export default EmailNotificationsSection;
