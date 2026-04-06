import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Palette, FormInput } from 'lucide-react';
import AppearanceSettingsTab from '@/components/settings/AppearanceSettingsTab';
import CustomFieldsSettingsTab from '@/components/settings/CustomFieldsSettingsTab';

const SystemConfigSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">System Configuration</h2>
      <p className="text-sm text-muted-foreground">Theme, custom fields, numbering formats</p>
    </div>
    <Tabs defaultValue="appearance" className="space-y-4">
      <TabsList className="bg-muted/50 border">
        <TabsTrigger value="appearance" className="gap-2"><Palette className="h-3.5 w-3.5" />UI Theme</TabsTrigger>
        <TabsTrigger value="custom-fields" className="gap-2"><FormInput className="h-3.5 w-3.5" />Custom Fields</TabsTrigger>
      </TabsList>
      <TabsContent value="appearance"><AppearanceSettingsTab /></TabsContent>
      <TabsContent value="custom-fields"><CustomFieldsSettingsTab /></TabsContent>
    </Tabs>
  </div>
);

export default SystemConfigSection;
