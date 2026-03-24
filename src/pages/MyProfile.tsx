import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { User, Shield, Bell, History, Palette } from 'lucide-react';
import ProfileOverview from '@/components/profile/ProfileOverview';
import ProfileSecurityTab from '@/components/profile/ProfileSecurityTab';
import ProfileNotificationsTab from '@/components/profile/ProfileNotificationsTab';
import ProfileActivityTab from '@/components/profile/ProfileActivityTab';
import ProfileAppearanceTab from '@/components/profile/ProfileAppearanceTab';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const MyProfile = () => {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your personal information, appearance, and account settings
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <ScrollArea className="w-full">
            <TabsList className="inline-flex h-10 w-auto bg-muted/50 border p-1">
              <TabsTrigger value="overview" className="flex items-center gap-2 px-4">
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Profile</span>
              </TabsTrigger>
              <TabsTrigger value="appearance" className="flex items-center gap-2 px-4">
                <Palette className="h-4 w-4" />
                <span className="hidden sm:inline">Appearance</span>
              </TabsTrigger>
              <TabsTrigger value="security" className="flex items-center gap-2 px-4">
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">Security</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="flex items-center gap-2 px-4">
                <Bell className="h-4 w-4" />
                <span className="hidden sm:inline">Notifications</span>
              </TabsTrigger>
              <TabsTrigger value="activity" className="flex items-center gap-2 px-4">
                <History className="h-4 w-4" />
                <span className="hidden sm:inline">Activity</span>
              </TabsTrigger>
            </TabsList>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>

          <TabsContent value="overview" className="space-y-6 mt-0">
            <ProfileOverview />
          </TabsContent>

          <TabsContent value="appearance" className="space-y-6 mt-0">
            <ProfileAppearanceTab />
          </TabsContent>

          <TabsContent value="security" className="space-y-6 mt-0">
            <ProfileSecurityTab />
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6 mt-0">
            <ProfileNotificationsTab />
          </TabsContent>

          <TabsContent value="activity" className="space-y-6 mt-0">
            <ProfileActivityTab />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default MyProfile;
