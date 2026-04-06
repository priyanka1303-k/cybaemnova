import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Palette, FormInput, Hash, Calendar } from 'lucide-react';
import AppearanceSettingsTab from '@/components/settings/AppearanceSettingsTab';
import CustomFieldsSettingsTab from '@/components/settings/CustomFieldsSettingsTab';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

const NumberingSystemTab = () => (
  <div className="space-y-4">
    <Card className="rounded-xl shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Auto-Numbering Prefixes</CardTitle>
        <p className="text-xs text-muted-foreground">Configure ID formats for each module</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {[
          { label: 'Lead ID', prefix: 'LEAD', example: 'LEAD-001' },
          { label: 'Deal ID', prefix: 'DEAL', example: 'DEAL-001' },
          { label: 'Purchase Order', prefix: 'PO', example: 'PO-001' },
          { label: 'Invoice', prefix: 'INV', example: 'INV-001' },
          { label: 'Quotation', prefix: 'QT', example: 'QT-001' },
          { label: 'Ticket', prefix: 'TKT', example: 'TKT-001' },
        ].map((item) => (
          <div key={item.prefix} className="flex items-center gap-4">
            <Label className="w-36 text-sm shrink-0">{item.label}</Label>
            <Input defaultValue={item.prefix} className="w-28" />
            <span className="text-xs text-muted-foreground">Preview: <span className="font-mono">{item.example}</span></span>
          </div>
        ))}
        <Button size="sm" className="mt-2">Save Numbering</Button>
      </CardContent>
    </Card>
  </div>
);

const DateTimeTab = () => (
  <div className="space-y-4">
    <Card className="rounded-xl shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Regional Preferences</CardTitle>
        <p className="text-xs text-muted-foreground">Timezone and display formats</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-sm">Timezone</Label>
            <Select defaultValue="ist">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ist">IST (Asia/Kolkata)</SelectItem>
                <SelectItem value="utc">UTC</SelectItem>
                <SelectItem value="est">EST (US/Eastern)</SelectItem>
                <SelectItem value="pst">PST (US/Pacific)</SelectItem>
                <SelectItem value="gst">GST (Asia/Dubai)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm">Date Format</Label>
            <Select defaultValue="dd-mm-yyyy">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="dd-mm-yyyy">DD-MM-YYYY</SelectItem>
                <SelectItem value="mm-dd-yyyy">MM-DD-YYYY</SelectItem>
                <SelectItem value="yyyy-mm-dd">YYYY-MM-DD</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm">Time Format</Label>
            <Select defaultValue="12h">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="12h">12-hour (AM/PM)</SelectItem>
                <SelectItem value="24h">24-hour</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm">Currency</Label>
            <Select defaultValue="inr">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="inr">₹ INR</SelectItem>
                <SelectItem value="usd">$ USD</SelectItem>
                <SelectItem value="eur">€ EUR</SelectItem>
                <SelectItem value="aed">د.إ AED</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button size="sm" className="mt-2">Save Preferences</Button>
      </CardContent>
    </Card>
  </div>
);

const SystemConfigSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">System Configuration</h2>
      <p className="text-sm text-muted-foreground">Theme, custom fields, numbering & date formats</p>
    </div>
    <Tabs defaultValue="appearance" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="bg-muted/50 border inline-flex">
          <TabsTrigger value="appearance" className="gap-2"><Palette className="h-3.5 w-3.5" />UI Theme</TabsTrigger>
          <TabsTrigger value="custom-fields" className="gap-2"><FormInput className="h-3.5 w-3.5" />Custom Fields</TabsTrigger>
          <TabsTrigger value="numbering" className="gap-2"><Hash className="h-3.5 w-3.5" />Numbering</TabsTrigger>
          <TabsTrigger value="datetime" className="gap-2"><Calendar className="h-3.5 w-3.5" />Date & Time</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="appearance"><AppearanceSettingsTab /></TabsContent>
      <TabsContent value="custom-fields"><CustomFieldsSettingsTab /></TabsContent>
      <TabsContent value="numbering"><NumberingSystemTab /></TabsContent>
      <TabsContent value="datetime"><DateTimeTab /></TabsContent>
    </Tabs>
  </div>
);

export default SystemConfigSection;
