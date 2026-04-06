import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Shield, Sparkles } from 'lucide-react';
import UserManagementTab from '@/components/settings/UserManagementTab';
import AccessControlTab from '@/components/settings/AccessControlTab';
import AIAccessControlTab from '@/components/settings/AIAccessControlTab';

const UsersAccessSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Users & Access</h2>
      <p className="text-sm text-muted-foreground">Manage users, roles, permissions & access governance</p>
    </div>
    <Tabs defaultValue="users" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="bg-muted/50 border inline-flex">
          <TabsTrigger value="users" className="gap-2"><Users className="h-3.5 w-3.5" />Users</TabsTrigger>
          <TabsTrigger value="access" className="gap-2"><Shield className="h-3.5 w-3.5" />Roles & Permissions</TabsTrigger>
          <TabsTrigger value="ai-access" className="gap-2"><Sparkles className="h-3.5 w-3.5" />AI Access Control</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="users"><UserManagementTab /></TabsContent>
      <TabsContent value="access"><AccessControlTab /></TabsContent>
      <TabsContent value="ai-access"><AIAccessControlTab /></TabsContent>
    </Tabs>
  </div>
);

export default UsersAccessSection;
