import React, { useState, useMemo, Suspense, lazy } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';

import {
  Building2, Users, Settings2, Plug, Mail, Brain, Briefcase,
  BarChart3, Shield, ScrollText, CreditCard, HelpCircle,
  Search, ChevronRight, LucideIcon, Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Lazy-loaded section components
const OrganizationSection = lazy(() => import('@/components/settings/sections/OrganizationSection'));
const UsersAccessSection = lazy(() => import('@/components/settings/sections/UsersAccessSection'));
const SystemConfigSection = lazy(() => import('@/components/settings/sections/SystemConfigSection'));
const IntegrationsSection = lazy(() => import('@/components/settings/sections/IntegrationsSection'));
const EmailNotificationsSection = lazy(() => import('@/components/settings/sections/EmailNotificationsSection'));
const AutomationAISection = lazy(() => import('@/components/settings/sections/AutomationAISection'));
const BusinessModulesSection = lazy(() => import('@/components/settings/sections/BusinessModulesSection'));
const DataAnalyticsSection = lazy(() => import('@/components/settings/sections/DataAnalyticsSection'));
const SecuritySection = lazy(() => import('@/components/settings/sections/SecuritySection'));
const AuditLogsSection = lazy(() => import('@/components/settings/sections/AuditLogsSection'));
const BillingSection = lazy(() => import('@/components/settings/sections/BillingSection'));
const SupportSection = lazy(() => import('@/components/settings/sections/SupportSection'));
const MaintenanceSection = lazy(() => import('@/components/settings/sections/MaintenanceSection'));

interface SettingsGroup {
  key: string;
  label: string;
  description: string;
  icon: LucideIcon;
  color: string;
  component: React.LazyExoticComponent<React.ComponentType>;
  keywords: string[];
}

const SETTINGS_GROUPS: SettingsGroup[] = [
  {
    key: 'organization',
    label: 'Organization',
    description: 'Company profile, branches & branding',
    icon: Building2,
    color: 'text-muted-foreground',
    component: OrganizationSection,
    keywords: ['company', 'profile', 'branch', 'location', 'gst', 'tax', 'branding', 'logo', 'theme'],
  },
  {
    key: 'users-access',
    label: 'Users & Access',
    description: 'Users, roles, departments & teams',
    icon: Users,
    color: 'text-muted-foreground',
    component: UsersAccessSection,
    keywords: ['users', 'roles', 'permissions', 'rbac', 'departments', 'teams', 'access'],
  },
  {
    key: 'system-config',
    label: 'System Configuration',
    description: 'Theme, custom fields & formats',
    icon: Settings2,
    color: 'text-muted-foreground',
    component: SystemConfigSection,
    keywords: ['appearance', 'theme', 'custom fields', 'numbering', 'date', 'time', 'format'],
  },
  {
    key: 'integrations',
    label: 'Integrations',
    description: 'Email, telephony, LinkedIn & APIs',
    icon: Plug,
    color: 'text-muted-foreground',
    component: IntegrationsSection,
    keywords: ['email', 'oauth', 'gmail', 'outlook', 'telephony', 'calling', 'linkedin', 'chrome', 'extension', 'api', 'webhook'],
  },
  {
    key: 'email-notifications',
    label: 'Email & Notifications',
    description: 'Templates, signatures & notification rules',
    icon: Mail,
    color: 'text-muted-foreground',
    component: EmailNotificationsSection,
    keywords: ['email', 'template', 'signature', 'branding', 'notification', 'smtp', 'welcome'],
  },
  {
    key: 'automation-ai',
    label: 'Automation & AI',
    description: 'Workflows, AI config & lead scoring',
    icon: Brain,
    color: 'text-muted-foreground',
    component: AutomationAISection,
    keywords: ['automation', 'workflow', 'ai', 'suggestions', 'lead scoring', 'discovery', 'credits'],
  },
  {
    key: 'business-modules',
    label: 'Business Modules',
    description: 'Sales, HR, Procurement & IT Ops config',
    icon: Briefcase,
    color: 'text-muted-foreground',
    component: BusinessModulesSection,
    keywords: ['sales', 'pipeline', 'hr', 'recruitment', 'procurement', 'purchase', 'it', 'operations', 'services', 'industries', 'quotations', 'incentives'],
  },
  {
    key: 'data-analytics',
    label: 'Data & Analytics',
    description: 'Import, export, backup & reports',
    icon: BarChart3,
    color: 'text-muted-foreground',
    component: DataAnalyticsSection,
    keywords: ['data', 'import', 'export', 'backup', 'analytics', 'reports', 'search', 'deleted', 'recovery'],
  },
  {
    key: 'security',
    label: 'Security',
    description: 'Sessions, IP control & compliance',
    icon: Shield,
    color: 'text-muted-foreground',
    component: SecuritySection,
    keywords: ['security', 'password', '2fa', 'session', 'ip', 'compliance', 'audit'],
  },
  {
    key: 'audit-logs',
    label: 'Audit & Logs',
    description: 'Activity logs & system events',
    icon: ScrollText,
    color: 'text-muted-foreground',
    component: AuditLogsSection,
    keywords: ['audit', 'logs', 'activity', 'actions', 'system', 'events'],
  },
  {
    key: 'billing',
    label: 'Billing & Subscription',
    description: 'Plans, usage, add-ons & payments',
    icon: CreditCard,
    color: 'text-muted-foreground',
    component: BillingSection,
    keywords: ['billing', 'subscription', 'plan', 'usage', 'addon', 'payment', 'invoice'],
  },
  {
    key: 'support',
    label: 'Support',
    description: 'Help, tickets & system status',
    icon: HelpCircle,
    color: 'text-muted-foreground',
    component: SupportSection,
    keywords: ['support', 'help', 'tickets', 'status', 'helpdesk'],
  },
  {
    key: 'maintenance',
    label: 'Maintenance',
    description: 'Rebuild, cache & system health',
    icon: Wrench,
    color: 'text-muted-foreground',
    component: MaintenanceSection,
    keywords: ['maintenance', 'rebuild', 'cache', 'deploy', 'pull', 'health', 'system'],
  },
];

const SectionLoader = () => (
  <div className="flex items-center justify-center py-20">
    <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
  </div>
);

const Settings = () => {
  const [activeSection, setActiveSection] = useState('organization');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return SETTINGS_GROUPS;
    const q = searchQuery.toLowerCase();
    return SETTINGS_GROUPS.filter(g =>
      g.label.toLowerCase().includes(q) ||
      g.description.toLowerCase().includes(q) ||
      g.keywords.some(k => k.includes(q))
    );
  }, [searchQuery]);

  const activeGroup = SETTINGS_GROUPS.find(g => g.key === activeSection);
  const ActiveComponent = activeGroup?.component;

  // Breadcrumb
  const breadcrumb = ['Admin Control Panel', activeGroup?.label].filter(Boolean);

  return (
    <MainLayout allowedRoles={['admin']}>
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        {/* Header */}
        <div className="px-6 py-4 border-b bg-background shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                {breadcrumb.map((crumb, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <ChevronRight className="h-3 w-3" />}
                    <span className={i === breadcrumb.length - 1 ? 'text-foreground font-medium' : ''}>
                      {crumb}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              <h1 className="text-[22px] font-semibold tracking-tight text-foreground">Settings</h1>
              <p className="text-sm text-muted-foreground">
                Centralized administration and configuration hub
              </p>
            </div>
          </div>
        </div>

        {/* Main layout: sidebar + content */}
        <div className="flex flex-1 min-h-0">
          {/* Sidebar */}
          <div className="w-64 border-r bg-card/30 shrink-0 flex flex-col">
            {/* Search */}
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search settings..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs bg-background"
                />
              </div>
            </div>

            {/* Navigation */}
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-0.5">
                {filteredGroups.map((group) => {
                  const Icon = group.icon;
                  const isActive = activeSection === group.key;
                  return (
                    <button
                      key={group.key}
                      onClick={() => { setActiveSection(group.key); setSearchQuery(''); }}
                      className={cn(
                        'w-full flex items-start gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-150 group',
                        isActive
                          ? 'bg-primary/10 border border-primary/20'
                          : 'hover:bg-muted/60 border border-transparent'
                      )}
                    >
                      <div className={cn(
                        'mt-0.5 p-1.5 rounded-md shrink-0',
                        isActive ? 'bg-primary/15' : 'bg-muted group-hover:bg-muted-foreground/10'
                      )}>
                        <Icon className={cn(
                          'h-4 w-4',
                          isActive ? 'text-primary' : group.color
                        )} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={cn(
                          'text-sm font-medium truncate',
                          isActive ? 'text-primary' : 'text-foreground'
                        )}>
                          {group.label}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {group.description}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {filteredGroups.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Search className="h-5 w-5 mx-auto mb-2 opacity-40" />
                    <p className="text-xs">No settings found</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>

          {/* Content area */}
          <div className="flex-1 min-w-0">
            <ScrollArea className="h-full">
              <div className="p-6 max-w-5xl">
                {ActiveComponent && (
                  <Suspense fallback={<SectionLoader />}>
                    <ActiveComponent />
                  </Suspense>
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default Settings;
