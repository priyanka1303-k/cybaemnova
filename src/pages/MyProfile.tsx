import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { User, Shield, Bell, History, Palette } from 'lucide-react';
import ProfileOverview from '@/components/profile/ProfileOverview';
import ProfileSecurityTab from '@/components/profile/ProfileSecurityTab';
import ProfileNotificationsTab from '@/components/profile/ProfileNotificationsTab';
import ProfileActivityTab from '@/components/profile/ProfileActivityTab';
import ProfileAppearanceTab from '@/components/profile/ProfileAppearanceTab';

const MyProfile = () => {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="text-muted-foreground">
            Manage your personal information and account settings
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full max-w-lg grid-cols-5">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">Theme</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Security</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">Activity</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <ProfileOverview />
          </TabsContent>

          <TabsContent value="appearance" className="space-y-6">
            <ProfileAppearanceTab />
          </TabsContent>

          <TabsContent value="security" className="space-y-6">
            <ProfileSecurityTab />
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            <ProfileNotificationsTab />
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <ProfileActivityTab />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default MyProfile;
