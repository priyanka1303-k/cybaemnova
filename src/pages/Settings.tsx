import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, Settings2, Briefcase, Phone, Award, Brain, FormInput, Users, Shield, Palette, Chrome, Sparkles, Linkedin, Database, Search, FileText, Zap, UserCog, Mail } from 'lucide-react';
import CompanyProfilePanel from '@/components/settings/CompanyProfilePanel';
import { OrganizationSettingsTab } from '@/components/settings/OrganizationSettingsTab';
import { ServicesSettingsTab } from '@/components/settings/ServicesSettingsTab';
import { IndustriesSettingsTab } from '@/components/settings/IndustriesSettingsTab';
import { CallingSettingsTab } from '@/components/settings/CallingSettingsTab';
import { IncentivesSettingsTab } from '@/components/settings/IncentivesSettingsTab';
import AISettingsTab from '@/components/settings/AISettingsTab';
import AIAccessControlTab from '@/components/settings/AIAccessControlTab';
import CustomFieldsSettingsTab from '@/components/settings/CustomFieldsSettingsTab';
import AccessControlTab from '@/components/settings/AccessControlTab';
import UserManagementTab from '@/components/settings/UserManagementTab';
import AppearanceSettingsTab from '@/components/settings/AppearanceSettingsTab';
import ExtensionSettingsTab from '@/components/settings/ExtensionSettingsTab';
import LinkedInSettingsTab from '@/components/settings/LinkedInSettingsTab';
import DataManagementTab from '@/components/settings/DataManagementTab';
import { SearchAnalyticsTab } from '@/components/settings/SearchAnalyticsTab';
import QuotationSettingsTab from '@/components/settings/QuotationSettingsTab';
import AutoDiscoverySettingsTab from '@/components/settings/AutoDiscoverySettingsTab';
import DataExportTab from '@/components/settings/DataExportTab';
import DeletedRecordsRecovery from '@/components/settings/DeletedRecordsRecovery';
import AccountDeletionCard from '@/components/settings/AccountDeletionCard';
import AICreditsUsageCard from '@/components/settings/AICreditsUsageCard';
import SessionSecurityCard from '@/components/settings/SessionSecurityCard';
import SessionManagementPanel from '@/components/security/SessionManagementPanel';
import IPControlPanel from '@/components/security/IPControlPanel';
import ComplianceReportPanel from '@/components/security/ComplianceReportPanel';
import WelcomeEmailCard from '@/components/settings/WelcomeEmailCard';
import AdminNotificationManager from '@/components/settings/AdminNotificationManager';
import EmailTemplateManager from '@/components/settings/EmailTemplateManager';
import EmailSignatureDesigner from '@/components/email/EmailSignatureDesigner';
import EmailBrandingSettings from '@/components/email/EmailBrandingSettings';
import UnifiedEmailAccountsPanel from '@/components/email/UnifiedEmailAccountsPanel';

// Unified Users & Access Control panel (Users + Access Control + AI Access Control)
const UsersAndAccessPanel: React.FC = () => (
  <Tabs defaultValue="users" className="space-y-4">
    <TabsList className="bg-muted/50 border">
      <TabsTrigger value="users" className="flex items-center gap-2">
        <Users className="h-4 w-4" />
        Users
      </TabsTrigger>
      <TabsTrigger value="access" className="flex items-center gap-2">
        <Shield className="h-4 w-4" />
        Access Control
      </TabsTrigger>
      <TabsTrigger value="ai-access" className="flex items-center gap-2">
        <Sparkles className="h-4 w-4" />
        AI Access Control
      </TabsTrigger>
    </TabsList>

    <TabsContent value="users">
      <UserManagementTab />
    </TabsContent>

    <TabsContent value="access">
      <AccessControlTab />
    </TabsContent>

    <TabsContent value="ai-access">
      <AIAccessControlTab />
    </TabsContent>
  </Tabs>
);

const Settings = () => {
  return (
    <MainLayout allowedRoles={['admin']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">
            Manage organization, services, and system configuration
          </p>
        </div>

        <Tabs defaultValue="organization" className="space-y-4">
          <div className="overflow-x-auto -mx-1 px-1">
            <TabsList className="inline-flex h-auto gap-1 min-w-max">
            <TabsTrigger value="organization" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Organization
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="services" className="flex items-center gap-2">
              <Settings2 className="h-4 w-4" />
              Services
            </TabsTrigger>
            <TabsTrigger value="industries" className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Client Categories
            </TabsTrigger>
            <TabsTrigger value="calling" className="flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Calling & Telephony
            </TabsTrigger>
            <TabsTrigger value="incentives" className="flex items-center gap-2">
              <Award className="h-4 w-4" />
              Incentives & Gamification
            </TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Brain className="h-4 w-4" />
              AI Configuration
            </TabsTrigger>
            <TabsTrigger value="extension" className="flex items-center gap-2">
              <Chrome className="h-4 w-4" />
              Chrome Extension
            </TabsTrigger>
            <TabsTrigger value="linkedin" className="flex items-center gap-2">
              <Linkedin className="h-4 w-4" />
              LinkedIn
            </TabsTrigger>
            <TabsTrigger value="custom-fields" className="flex items-center gap-2">
              <FormInput className="h-4 w-4" />
              Custom Fields
            </TabsTrigger>
            {/* Combined Users & Access tab (replaces Users, Access Control, AI Access Control) */}
            <TabsTrigger value="users-access" className="flex items-center gap-2">
              <UserCog className="h-4 w-4" />
              Users & Access
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Security
            </TabsTrigger>
            <TabsTrigger value="data-management" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              Data Management
            </TabsTrigger>
            <TabsTrigger value="search-analytics" className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              Search Analytics
            </TabsTrigger>
            <TabsTrigger value="quotations" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Quotations
            </TabsTrigger>
            <TabsTrigger value="auto-discovery" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              AI Auto Discovery
            </TabsTrigger>
            <TabsTrigger value="email-tools" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Email & Notifications
            </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="organization">
            <CompanyProfilePanel />
          </TabsContent>

          <TabsContent value="appearance">
            <AppearanceSettingsTab />
          </TabsContent>

          <TabsContent value="services">
            <ServicesSettingsTab />
          </TabsContent>

          <TabsContent value="industries">
            <IndustriesSettingsTab />
          </TabsContent>

          <TabsContent value="calling">
            <CallingSettingsTab />
          </TabsContent>

          <TabsContent value="incentives">
            <IncentivesSettingsTab />
          </TabsContent>

          <TabsContent value="ai">
            <AISettingsTab />
          </TabsContent>

          <TabsContent value="extension">
            <ExtensionSettingsTab />
          </TabsContent>

          <TabsContent value="linkedin">
            <LinkedInSettingsTab />
          </TabsContent>

          <TabsContent value="custom-fields">
            <CustomFieldsSettingsTab />
          </TabsContent>

          {/* Unified Users & Access Control panel */}
          <TabsContent value="users-access">
            <UsersAndAccessPanel />
          </TabsContent>

          <TabsContent value="security">
            <div className="space-y-6">
              <SessionManagementPanel />
              <IPControlPanel />
              <SessionSecurityCard />
              <ComplianceReportPanel />
            </div>
          </TabsContent>

          <TabsContent value="data-management">
            <div className="space-y-6">
              <DataManagementTab />
              <DeletedRecordsRecovery />
              <DataExportTab />
              <AICreditsUsageCard />
              <SessionSecurityCard />
              <AccountDeletionCard />
            </div>
          </TabsContent>

          <TabsContent value="search-analytics">
            <SearchAnalyticsTab />
          </TabsContent>

          <TabsContent value="quotations">
            <QuotationSettingsTab />
          </TabsContent>

          <TabsContent value="auto-discovery">
            <AutoDiscoverySettingsTab />
          </TabsContent>

          <TabsContent value="email-tools">
            <div className="space-y-6">
              <UnifiedEmailAccountsPanel />
              <EmailSignatureDesigner />
              <EmailBrandingSettings />
              <EmailTemplateManager />
              <AdminNotificationManager />
              <WelcomeEmailCard />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Settings;

