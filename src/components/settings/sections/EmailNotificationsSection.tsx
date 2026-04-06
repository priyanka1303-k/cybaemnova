import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, PenLine, Palette, Bell, Mail } from 'lucide-react';
import EmailTemplateManager from '@/components/settings/EmailTemplateManager';
import EmailSignatureDesigner from '@/components/email/EmailSignatureDesigner';
import EmailBrandingSettings from '@/components/email/EmailBrandingSettings';
import AdminNotificationManager from '@/components/settings/AdminNotificationManager';
import WelcomeEmailCard from '@/components/settings/WelcomeEmailCard';

const EmailNotificationsSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Email & Notifications</h2>
      <p className="text-sm text-muted-foreground">Templates, signatures, branding, and notification rules</p>
    </div>
    <Tabs defaultValue="templates" className="space-y-4">
      <TabsList className="bg-muted/50 border flex-wrap h-auto">
        <TabsTrigger value="templates" className="gap-2"><FileText className="h-3.5 w-3.5" />Templates</TabsTrigger>
        <TabsTrigger value="signature" className="gap-2"><PenLine className="h-3.5 w-3.5" />Signature</TabsTrigger>
        <TabsTrigger value="branding" className="gap-2"><Palette className="h-3.5 w-3.5" />Branding</TabsTrigger>
        <TabsTrigger value="notifications" className="gap-2"><Bell className="h-3.5 w-3.5" />Notifications</TabsTrigger>
        <TabsTrigger value="welcome" className="gap-2"><Mail className="h-3.5 w-3.5" />Welcome Email</TabsTrigger>
      </TabsList>
      <TabsContent value="templates"><EmailTemplateManager /></TabsContent>
      <TabsContent value="signature"><EmailSignatureDesigner /></TabsContent>
      <TabsContent value="branding"><EmailBrandingSettings /></TabsContent>
      <TabsContent value="notifications"><AdminNotificationManager /></TabsContent>
      <TabsContent value="welcome"><WelcomeEmailCard /></TabsContent>
    </Tabs>
  </div>
);

export default EmailNotificationsSection;
