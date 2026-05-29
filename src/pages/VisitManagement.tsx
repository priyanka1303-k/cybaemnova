import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import ITVisitsTab from '@/components/it-operations/ITVisitsTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  LayoutDashboard, ListChecks, ClipboardCheck, BarChart3,
  CalendarDays, Activity, MapPinned, Sparkles, GitBranch, Smartphone, Workflow, Trophy, Bot, Inbox, ShieldAlert, Route, Star, Coins, ShieldCheck, Repeat,
} from 'lucide-react';
import ModuleFilterBar, { ModuleType } from '@/components/field-ops/ModuleFilterBar';
import EnterpriseVisitDashboard from '@/components/field-ops/EnterpriseVisitDashboard';
import VisitApprovalsTab from '@/components/field-ops/VisitApprovalsTab';
import VisitAnalyticsTab from '@/components/field-ops/VisitAnalyticsTab';
import VisitScopeBar, { VisitScope } from '@/components/field-ops/VisitScopeBar';
import CreateVisitButton from '@/components/field-ops/CreateVisitButton';
import EnterpriseVisitDrawer from '@/components/field-ops/EnterpriseVisitDrawer';
import VisitCalendar from '@/components/field-ops/VisitCalendar';
import VisitTimeline from '@/components/field-ops/VisitTimeline';
import MobileVisitConsole from '@/components/field-ops/MobileVisitConsole';
import VisitWorkflowEngine from '@/components/field-ops/VisitWorkflowEngine';
import VisitTeamPerformance from '@/components/field-ops/VisitTeamPerformance';
import VisitAIAssistant from '@/components/field-ops/VisitAIAssistant';
import VisitInbox from '@/components/field-ops/VisitInbox';
import VisitSLACenter from '@/components/field-ops/VisitSLACenter';
import VisitRoutePlanner from '@/components/field-ops/VisitRoutePlanner';
import VisitCSATCenter from '@/components/field-ops/VisitCSATCenter';
import VisitCostCenter from '@/components/field-ops/VisitCostCenter';
import VisitComplianceCenter from '@/components/field-ops/VisitComplianceCenter';
import VisitRecurrenceCenter from '@/components/field-ops/VisitRecurrenceCenter';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole, isFinanceRole } from '@/types/crm';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const VisitManagement: React.FC = () => {
  const { user, role, roles } = useAuth();
  const effectiveRoles = (roles?.length ? roles : (role ? [role] : [])) as string[];
  const isAdminRole = effectiveRoles.some(r => ['admin', 'tenant_admin', 'founder', 'super_admin'].includes(r));
  const isManager = effectiveRoles.some(r => isManagerRole(r));
  const canSeeFinance = effectiveRoles.some(r => isFinanceRole(r));

  // Role → allowed visit module types (restricts what visits a user can browse/filter)
  const allowedModules = React.useMemo<ModuleType[]>(() => {
    if (isAdminRole) return ['all','crm','itsm','amc','project','hr','vendor','audit'];
    const set = new Set<ModuleType>();
    const has = (...r: string[]) => r.some(x => effectiveRoles.includes(x));
    if (has('sales_executive','sales_manager','branch_manager','lead_partner','lead_generator')) set.add('crm');
    if (has('support_itsm','support_engineer','field_engineer','it_manager','operations_manager','technical_engineer','itsm_team_lead','itsm_system_admin')) { set.add('itsm'); set.add('amc'); }
    if (has('project_manager','delivery','delivery_manager','delivery_executive')) set.add('project');
    if (has('hr_executive')) set.add('hr');
    if (has('purchase_manager','purchase_executive')) set.add('vendor');
    if (has('legal','finance','finance_manager','accounts_executive')) set.add('audit');
    if (set.size === 0) set.add('crm'); // safe fallback for unknown roles
    const arr = Array.from(set);
    return arr.length > 1 ? (['all', ...arr] as ModuleType[]) : arr;
  }, [effectiveRoles, isAdminRole]);

  const defaultModule: ModuleType = allowedModules.includes('all') ? 'all' : allowedModules[0];
  const [moduleFilter, setModuleFilter] = useState<ModuleType>(defaultModule);
  // Force-correct selection if role changes / disallowed value persisted
  React.useEffect(() => {
    if (!allowedModules.includes(moduleFilter)) setModuleFilter(defaultModule);
  }, [allowedModules, moduleFilter, defaultModule]);

  const [scope, setScope] = useState<VisitScope>('mine');
  const [tab, setTab] = useState('dashboard');
  const [selected, setSelected] = useState<FieldServiceVisit | null>(null);
  const { visits } = useFieldService();
  // Enforce scope for non-managers
  const effectiveScope: VisitScope = isManager ? scope : 'mine';
  const pendingCount = visits.filter(v => v.approval_status === 'pending').length;


  return (
    <MainLayout>
      <div className="space-y-4">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-xl border border-border/60 bg-gradient-to-br from-primary/5 via-background to-violet-500/5 p-5">
          <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center shadow-sm">
                  <MapPinned className="h-4 w-4 text-primary-foreground" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight">Visit Management</h1>
                <Badge variant="outline" className="gap-1 text-[10px] border-primary/30 bg-primary/5">
                  <Sparkles className="h-3 w-3" /> Enterprise
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground max-w-2xl">
                Centralized operations workspace — sales, service, HR, vendor, project & audit visits with
                approvals, GPS check-in, MOM, follow-ups and cross-module timelines.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <VisitScopeBar value={scope} onChange={setScope} />
              <CreateVisitButton moduleType="general" variant="default" size="sm" label="New Visit" />
            </div>
          </div>
        </div>

        {/* Module filter row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ModuleFilterBar value={moduleFilter} onChange={setModuleFilter} allowed={allowedModules} />
          <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <Activity className="h-3 w-3" />
            Scope: <span className="font-medium text-foreground capitalize">{effectiveScope}</span>
            {moduleFilter !== 'all' && (
              <>
                <span>·</span> Module: <span className="font-medium text-foreground capitalize">{moduleFilter}</span>
              </>
            )}
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <div className="overflow-x-auto -mx-1 px-1 pb-1 [scrollbar-width:thin]">
            <TabsList className="bg-muted/50 h-auto p-1 inline-flex w-max gap-0.5">
            <TabsTrigger value="dashboard" className="text-xs gap-1.5">
              <LayoutDashboard className="h-3.5 w-3.5" /> Overview
            </TabsTrigger>
            <TabsTrigger value="inbox" className="text-xs gap-1.5">
              <Inbox className="h-3.5 w-3.5" /> Inbox
            </TabsTrigger>
            <TabsTrigger value="calendar" className="text-xs gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" /> Calendar
            </TabsTrigger>
            <TabsTrigger value="timeline" className="text-xs gap-1.5">
              <GitBranch className="h-3.5 w-3.5" /> Timeline
            </TabsTrigger>
            <TabsTrigger value="route" className="text-xs gap-1.5">
              <Route className="h-3.5 w-3.5" /> Route
            </TabsTrigger>
            <TabsTrigger value="mobile" className="text-xs gap-1.5">
              <Smartphone className="h-3.5 w-3.5" /> Field Console
            </TabsTrigger>
            <TabsTrigger value="visits" className="text-xs gap-1.5">
              <ListChecks className="h-3.5 w-3.5" /> All Visits
            </TabsTrigger>
            {isManager && (
              <TabsTrigger value="approvals" className="text-xs gap-1.5 relative">
                <ClipboardCheck className="h-3.5 w-3.5" /> Approvals
                {pendingCount > 0 && (
                  <Badge variant="destructive" className="ml-1 h-4 min-w-4 px-1 text-[9px]">{pendingCount}</Badge>
                )}
              </TabsTrigger>
            )}
            {isManager && (
              <TabsTrigger value="workflows" className="text-xs gap-1.5">
                <Workflow className="h-3.5 w-3.5" /> Workflows
              </TabsTrigger>
            )}
            {isManager && (
              <TabsTrigger value="sla" className="text-xs gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5" /> SLA
              </TabsTrigger>
            )}
            <TabsTrigger value="csat" className="text-xs gap-1.5">
              <Star className="h-3.5 w-3.5" /> CSAT
            </TabsTrigger>
            {canSeeFinance && (
              <TabsTrigger value="cost" className="text-xs gap-1.5">
                <Coins className="h-3.5 w-3.5" /> Cost & P&L
              </TabsTrigger>
            )}
            {isManager && (
              <TabsTrigger value="compliance" className="text-xs gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> Compliance
              </TabsTrigger>
            )}
            {isManager && (
              <TabsTrigger value="recurrence" className="text-xs gap-1.5">
                <Repeat className="h-3.5 w-3.5" /> Recurrence
              </TabsTrigger>
            )}
            {isManager && (
              <TabsTrigger value="team" className="text-xs gap-1.5">
                <Trophy className="h-3.5 w-3.5" /> Team
              </TabsTrigger>
            )}
            {isManager && (
              <TabsTrigger value="analytics" className="text-xs gap-1.5">
                <BarChart3 className="h-3.5 w-3.5" /> Analytics
              </TabsTrigger>
            )}
            <TabsTrigger value="copilot" className="text-xs gap-1.5">
              <Bot className="h-3.5 w-3.5" /> AI Copilot
            </TabsTrigger>
          </TabsList>

          </div>

          <TabsContent value="dashboard" className="mt-4">
            <EnterpriseVisitDashboard
              moduleFilter={moduleFilter}
              scope={effectiveScope}
              currentUserId={user?.id}
              onOpenVisit={setSelected}
            />
          </TabsContent>

          <TabsContent value="inbox" className="mt-4">
            <VisitInbox onOpenVisit={setSelected} />
          </TabsContent>

          <TabsContent value="calendar" className="mt-4">
            <VisitCalendar onOpenVisit={setSelected} />
          </TabsContent>

          <TabsContent value="timeline" className="mt-4">
            <VisitTimeline onOpenVisit={setSelected} />
          </TabsContent>

          <TabsContent value="route" className="mt-4">
            <VisitRoutePlanner onOpenVisit={setSelected} />
          </TabsContent>

          <TabsContent value="mobile" className="mt-4">
            <MobileVisitConsole onOpenVisit={setSelected} />
          </TabsContent>

          <TabsContent value="visits" className="mt-4">
            <ITVisitsTab />
          </TabsContent>

          {isManager && (
            <TabsContent value="approvals" className="mt-4">
              <VisitApprovalsTab moduleFilter={moduleFilter} />
            </TabsContent>
          )}

          {isManager && (
            <TabsContent value="workflows" className="mt-4">
              <VisitWorkflowEngine />
            </TabsContent>
          )}

          {isManager && (
            <TabsContent value="sla" className="mt-4">
              <VisitSLACenter onOpenVisit={setSelected} />
            </TabsContent>
          )}

          <TabsContent value="csat" className="mt-4">
            <VisitCSATCenter onOpenVisit={setSelected} />
          </TabsContent>

          {canSeeFinance && (
            <TabsContent value="cost" className="mt-4">
              <VisitCostCenter onOpenVisit={setSelected} />
            </TabsContent>
          )}

          {isManager && (
            <TabsContent value="compliance" className="mt-4">
              <VisitComplianceCenter onOpenVisit={setSelected} />
            </TabsContent>
          )}

          {isManager && (
            <TabsContent value="recurrence" className="mt-4">
              <VisitRecurrenceCenter onOpenVisit={setSelected} />
            </TabsContent>
          )}

          {isManager && (
            <TabsContent value="team" className="mt-4">
              <VisitTeamPerformance onOpenVisit={setSelected} />
            </TabsContent>
          )}

          {isManager && (
            <TabsContent value="analytics" className="mt-4">
              <VisitAnalyticsTab moduleFilter={moduleFilter} />
            </TabsContent>
          )}


          <TabsContent value="copilot" className="mt-4">
            <VisitAIAssistant />
          </TabsContent>
        </Tabs>

        <EnterpriseVisitDrawer
          visit={selected}
          open={!!selected}
          onClose={() => setSelected(null)}
        />
      </div>
    </MainLayout>
  );
};

export default VisitManagement;
