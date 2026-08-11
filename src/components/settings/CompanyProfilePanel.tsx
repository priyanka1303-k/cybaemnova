import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Building2, MapPin, Receipt, Palette, Zap, BarChart3, ClipboardList, Scale } from 'lucide-react';
import { useOrganizationProfile, OrgProfile, OrgSettings } from '@/hooks/useOrganizationProfile';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { OrgCompanyInfoSection } from './organization/OrgCompanyInfoSection';
import { OrgContactSection } from './organization/OrgContactSection';
import { OrgTaxSection } from './organization/OrgTaxSection';
import { OrgLegalSignatorySection } from './organization/OrgLegalSignatorySection';
import { OrgBrandingSection } from './organization/OrgBrandingSection';
import { OrgFeatureTogglesSection } from './organization/OrgFeatureTogglesSection';
import { OrgUsageSummarySection } from './organization/OrgUsageSummarySection';
import { OrgAuditLogSection } from './organization/OrgAuditLogSection';

const CompanyProfilePanel: React.FC = () => {
  const { user } = useAuth();
  const { tenant, isTrial, trialDaysLeft } = useTenant();
  const {
    orgProfile, orgSettings, changeLogs,
    profileLoading, settingsLoading,
    saveProfile, saveSettings, uploadLogo,
  } = useOrganizationProfile();

  // Local draft state for profile
  const [profileDraft, setProfileDraft] = useState<Partial<OrgProfile>>({});
  // Local draft state for settings
  const [settingsDraft, setSettingsDraft] = useState<Partial<OrgSettings>>({});
  // Active users count
  const [activeUsers, setActiveUsers] = useState(0);
  // Current user role
  const [isAdmin, setIsAdmin] = useState(false);

  // Sync drafts when data loads
  useEffect(() => {
    if (orgProfile) setProfileDraft({ ...orgProfile });
  }, [orgProfile]);

  useEffect(() => {
    if (orgSettings) setSettingsDraft({ ...orgSettings });
  }, [orgSettings]);

  // Fetch role
  useEffect(() => {
    if (!user) return;
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.role) setIsAdmin(['admin', 'super_admin'].includes(data.role));
      });
  }, [user]);

  // Fetch active user count for tenant
  useEffect(() => {
    if (!tenant?.id) return;
    supabase
      .from('tenant_memberships')
      .select('id', { count: 'exact', head: false })
      .eq('tenant_id', tenant.id)
      .eq('is_active', true)
      .then(({ count }) => setActiveUsers(count ?? 0));
  }, [tenant?.id]);

  const plan = (tenant?.plan || 'starter').toLowerCase();

  const handleSaveProfile = () =>
    saveProfile.mutate(profileDraft);

  const handleSaveSettings = () =>
    saveSettings.mutate(settingsDraft);

  if (profileLoading || settingsLoading) {
    return (
      <div className="flex justify-center items-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Tabs defaultValue="company" className="space-y-4">
      <TabsList className="flex-wrap h-auto gap-1 bg-muted/50 border">
        <TabsTrigger value="company" className="flex items-center gap-1.5 text-xs">
          <Building2 className="h-3.5 w-3.5" /> Company Info
        </TabsTrigger>
        <TabsTrigger value="contact" className="flex items-center gap-1.5 text-xs">
          <MapPin className="h-3.5 w-3.5" /> Contact & Address
        </TabsTrigger>
        <TabsTrigger value="tax" className="flex items-center gap-1.5 text-xs">
          <Receipt className="h-3.5 w-3.5" /> Tax & Billing
        </TabsTrigger>
        <TabsTrigger value="legal" className="flex items-center gap-1.5 text-xs">
          <Scale className="h-3.5 w-3.5" /> Legal & Signatory
        </TabsTrigger>
        <TabsTrigger value="branding" className="flex items-center gap-1.5 text-xs">
          <Palette className="h-3.5 w-3.5" /> Branding
        </TabsTrigger>
        <TabsTrigger value="features" className="flex items-center gap-1.5 text-xs">
          <Zap className="h-3.5 w-3.5" /> Features
        </TabsTrigger>
        <TabsTrigger value="usage" className="flex items-center gap-1.5 text-xs">
          <BarChart3 className="h-3.5 w-3.5" /> Usage & Plan
        </TabsTrigger>
        {isAdmin && (
          <TabsTrigger value="audit" className="flex items-center gap-1.5 text-xs">
            <ClipboardList className="h-3.5 w-3.5" /> Audit Log
          </TabsTrigger>
        )}
      </TabsList>

      <TabsContent value="company">
        <OrgCompanyInfoSection
          profile={profileDraft}
          onChange={d => setProfileDraft(p => ({ ...p, ...d }))}
          onSave={handleSaveProfile}
          isSaving={saveProfile.isPending}
          onLogoUpload={uploadLogo}
          isAdmin={isAdmin}
        />
      </TabsContent>

      <TabsContent value="contact">
        <OrgContactSection
          profile={profileDraft}
          onChange={d => setProfileDraft(p => ({ ...p, ...d }))}
          onSave={handleSaveProfile}
          isSaving={saveProfile.isPending}
          isAdmin={isAdmin}
        />
      </TabsContent>

      <TabsContent value="tax">
        <OrgTaxSection
          profile={profileDraft}
          settings={settingsDraft}
          onProfileChange={d => setProfileDraft(p => ({ ...p, ...d }))}
          onSettingsChange={d => setSettingsDraft(s => ({ ...s, ...d } as Partial<OrgSettings>))}
          onSaveProfile={handleSaveProfile}
          onSaveSettings={handleSaveSettings}
          isSaving={saveProfile.isPending || saveSettings.isPending}
          isAdmin={isAdmin}
        />
      </TabsContent>

      <TabsContent value="legal">
        <OrgLegalSignatorySection
          profile={profileDraft}
          onChange={d => setProfileDraft(p => ({ ...p, ...d }))}
          onSave={handleSaveProfile}
          isSaving={saveProfile.isPending}
          isAdmin={isAdmin}
          tenantId={tenant?.id}
        />
      </TabsContent>

      <TabsContent value="branding">
        <OrgBrandingSection
          profile={profileDraft}
          onChange={d => setProfileDraft(p => ({ ...p, ...d }))}
          onSave={handleSaveProfile}
          isSaving={saveProfile.isPending}
          isAdmin={isAdmin}
          plan={plan}
        />
      </TabsContent>

      <TabsContent value="features">
        <OrgFeatureTogglesSection
          settings={settingsDraft}
          onChange={d => setSettingsDraft(s => ({ ...s, ...d } as Partial<OrgSettings>))}
          onSave={handleSaveSettings}
          isSaving={saveSettings.isPending}
          isAdmin={isAdmin}
          plan={plan}
        />
      </TabsContent>

      <TabsContent value="usage">
        <OrgUsageSummarySection
          settings={settingsDraft}
          activeUsers={activeUsers}
          plan={isTrial ? 'trial' : plan}
          trialDaysLeft={trialDaysLeft}
          isTrial={isTrial}
        />
      </TabsContent>

      {isAdmin && (
        <TabsContent value="audit">
          <OrgAuditLogSection logs={changeLogs} />
        </TabsContent>
      )}
    </Tabs>
  );
};

export default CompanyProfilePanel;
