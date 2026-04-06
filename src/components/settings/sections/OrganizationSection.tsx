import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, MapPin, FileText, Palette } from 'lucide-react';
import CompanyProfilePanel from '@/components/settings/CompanyProfilePanel';

const OrganizationSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Organization Settings</h2>
      <p className="text-sm text-muted-foreground">Company profile, branches, and branding</p>
    </div>
    <Tabs defaultValue="profile" className="space-y-4">
      <TabsList className="bg-muted/50 border">
        <TabsTrigger value="profile" className="gap-2"><Building2 className="h-3.5 w-3.5" />Company Profile</TabsTrigger>
        <TabsTrigger value="branding" className="gap-2"><Palette className="h-3.5 w-3.5" />Branding</TabsTrigger>
      </TabsList>
      <TabsContent value="profile"><CompanyProfilePanel /></TabsContent>
      <TabsContent value="branding">
        <div className="rounded-lg border bg-card p-6 text-center text-muted-foreground">
          <Palette className="h-8 w-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">Branding settings are managed in the Company Profile above.</p>
        </div>
      </TabsContent>
    </Tabs>
  </div>
);

export default OrganizationSection;
