import React, { useState } from 'react';
import logoIcon from '@/assets/logo-icon.png';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Handshake, Clock, TrendingUp, Award, Target,
  LogOut, Globe, MessageSquare, Plug, BarChart3, Building2, FileText, RefreshCw,
  Settings, PhoneCall, Link2, ClipboardList, UserCircle, CheckSquare,
  FolderOpen, Headphones, Brain, Zap, CreditCard, FolderKanban, Timer,
  ChevronDown, ChevronRight, Menu, X, Shield, Megaphone, UserPlus, Briefcase, ClipboardCheck, Contact,
  ShoppingCart, Package, Store, Workflow, Bell, PieChart, Server, Wifi, HardDrive, Activity, QrCode,
  Layers, Cog, CalendarDays as CalendarIcon, CalendarCheck, NotebookPen, Share2, Inbox, Radar, Receipt, Wallet, BookOpen,
  Search, Trophy, Crosshair, Mail, LineChart, MapPin, Archive, Send, ShieldCheck, Flame, type LucideIcon
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useUnifiedAccess } from '@/hooks/useUnifiedAccess';
import { useAIAccessControl } from '@/hooks/useAIAccessControl';
import { useAccessControl } from '@/hooks/useAccessControl';
import { getAddonForSidebarGroup, isCoreGroup } from '@/lib/addonDefinitions';
import { cn } from '@/lib/utils';
import ModeSwitcher from './ModeSwitcher';
import { useAppraisalAccess, APPRAISAL_ROUTE_ACTIONS } from '@/lib/appraisal/permissions';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslation } from 'react-i18next';
import { useWorkspace, useCurrentWorkspaceDef } from '@/contexts/WorkspaceContext';
import { LayoutGrid, Sparkles, Image as ImageIcon, Palette } from 'lucide-react';

interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  moduleKey?: string;
}

interface NavGroup {
  label: string;
  icon: LucideIcon;
  section?: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Workspace',
    icon: Crosshair,
    section: 'sales',
    items: [
      { path: '/leads', label: 'Leads', icon: Users, moduleKey: 'leads' },
      { path: '/prospect-intelligence', label: 'Prospects', icon: Crosshair, moduleKey: 'calling_tracker' },
      { path: '/closures', label: 'Deals', icon: Handshake, moduleKey: 'deals' },
      { path: '/clients', label: 'Clients', icon: UserCircle, moduleKey: 'clients' },
      { path: '/contacts', label: 'Relationship Hub (contacts)', icon: Contact, moduleKey: 'clients' },
    ],
  },
  {
    label: 'Activities',
    icon: PhoneCall,
    section: 'sales',
    items: [
      { path: '/calling', label: 'Calls', icon: PhoneCall, moduleKey: 'calling_tracker' },
      { path: '/calls', label: 'Cloud Telephony', icon: PhoneCall, moduleKey: 'calling_tracker' },
      { path: '/calls/recordings', label: 'Call Recordings', icon: PhoneCall, moduleKey: 'calling_tracker' },
      { path: '/calls/monitor', label: 'Contact Center', icon: PhoneCall, moduleKey: 'calling_tracker' },
      { path: '/calls/intelligence', label: 'Voice Intelligence', icon: Brain, moduleKey: 'calling_tracker' },
      { path: '/meetings', label: 'Meetings', icon: CalendarIcon, moduleKey: 'leads' },
      { path: '/sales/tasks', label: 'Tasks', icon: CheckSquare, moduleKey: 'leads' },
      { path: '/sales/drip-sequences', label: 'Sequences', icon: MessageSquare, moduleKey: 'leads' },
    ],
  },
  {
    label: 'Sales Operations',
    icon: FileText,
    section: 'sales',
    items: [
      { path: '/sales/quotation-workflow', label: 'Quotations', icon: FileText, moduleKey: 'leads' },
      { path: '/sales/proposal-builder', label: 'Proposals', icon: FileText, moduleKey: 'leads' },
      { path: '/sales/pricing-engine', label: 'Smart CPQ Workspace', icon: TrendingUp, moduleKey: 'leads' },
      { path: '/lead-funnel', label: 'Funnel & Pipeline', icon: TrendingUp, moduleKey: 'leads' },
      { path: '/documentation', label: 'Documentation', icon: FolderOpen, moduleKey: 'leads' },
      { path: '/data-capture', label: 'Smart Data Capture', icon: FileText, moduleKey: 'leads' },
    ],
  },
  {
    label: 'SmartQuote',
    icon: Sparkles,
    section: 'sales',
    items: [
      { path: '/smartquote', label: 'SmartQuote Workspace', icon: Sparkles, moduleKey: 'leads' },
      { path: '/sales/pricing-engine', label: 'Smart CPQ Engine', icon: TrendingUp, moduleKey: 'leads' },
      { path: '/sales/quotation-workflow', label: 'Quotation Workflow', icon: FileText, moduleKey: 'leads' },
      { path: '/sales/proposal-builder', label: 'Proposal Builder', icon: FileText, moduleKey: 'leads' },
    ],
  },
  {
    label: 'Finance & Billing',
    icon: CreditCard,
    section: 'sales',
    items: [
      { path: '/finance', label: 'Dashboard', icon: LayoutDashboard, moduleKey: 'finance' },
      { path: '/finance/quotations', label: 'Quotations', icon: FileText, moduleKey: 'finance' },
      { path: '/finance/proforma', label: 'Proforma', icon: FileText, moduleKey: 'finance' },
      { path: '/finance/sales-orders', label: 'Sales Orders', icon: ShoppingCart, moduleKey: 'finance' },
      { path: '/finance/invoices', label: 'Invoices', icon: Receipt, moduleKey: 'finance' },
      { path: '/finance/recurring', label: 'Recurring', icon: RefreshCw, moduleKey: 'finance' },
      { path: '/finance/subscriptions', label: 'Subscriptions', icon: RefreshCw, moduleKey: 'finance' },
      { path: '/finance/credit-notes', label: 'Credit Notes', icon: FileText, moduleKey: 'finance' },
      { path: '/finance/payments', label: 'Payments', icon: Wallet, moduleKey: 'finance' },
      { path: '/finance/expenses', label: 'Expenses', icon: CreditCard, moduleKey: 'finance' },
      { path: '/finance/ledger', label: 'Customer Ledger', icon: BookOpen, moduleKey: 'finance' },
      { path: '/finance/reports', label: 'Reports', icon: BarChart3, moduleKey: 'finance' },
      { path: '/finance/tax', label: 'Tax Center', icon: BarChart3, moduleKey: 'finance' },
      { path: '/finance/templates', label: 'Document Templates', icon: FileText, moduleKey: 'finance' },
      { path: '/finance/brands', label: 'Brand Settings', icon: FileText, moduleKey: 'finance' },
      { path: '/finance/portal', label: 'Customer Portal', icon: Users, moduleKey: 'finance' },
    ],
  },
  {
    label: 'Performance',
    icon: Trophy,
    section: 'sales',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, moduleKey: 'dashboard' },
      { path: '/targets', label: 'Targets', icon: Target, moduleKey: 'targets' },
      { path: '/performance', label: 'Leaderboard', icon: Trophy, moduleKey: 'targets' },
      { path: '/incentives', label: 'Incentives', icon: Award, moduleKey: 'incentives' },
    ],
  },
  {
    label: 'Analytics',
    icon: LineChart,
    section: 'sales',
    items: [
      { path: '/sales/email-performance', label: 'Email Performance', icon: Mail, moduleKey: 'leads' },
      { path: '/sales/forecasting', label: 'Forecasting', icon: TrendingUp, moduleKey: 'leads' },
      { path: '/reports', label: 'Reports', icon: BarChart3, moduleKey: 'reports' },
    ],
  },
  {
    label: 'Marketing',
    icon: Megaphone,
    section: 'core',
    items: [
      { path: '/marketing', label: 'Dashboard', icon: BarChart3, moduleKey: 'marketing' },
      { path: '/marketing/campaigns', label: 'Campaigns', icon: FolderKanban, moduleKey: 'marketing' },
      { path: '/marketing/google-ads', label: '  Google Ads', icon: Zap, moduleKey: 'marketing' },
      { path: '/marketing/meta-ads', label: '  Meta Ads', icon: Zap, moduleKey: 'marketing' },
      { path: '/marketing/linkedin-ads', label: '  LinkedIn Ads', icon: Zap, moduleKey: 'marketing' },
      { path: '/marketing/microsoft-ads', label: '  Microsoft Ads', icon: Zap, moduleKey: 'marketing' },
      { path: '/marketing/whatsapp-campaigns', label: '  WhatsApp Campaigns', icon: MessageSquare, moduleKey: 'marketing' },
      { path: '/marketing/leads', label: 'Lead Management', icon: Users, moduleKey: 'marketing' },
      { path: '/marketing/landing-pages', label: 'Landing Pages', icon: LayoutDashboard, moduleKey: 'marketing' },
      { path: '/marketing/lead-forms', label: 'Forms', icon: ClipboardList, moduleKey: 'marketing' },
      { path: '/marketing/audiences', label: 'Audiences', icon: Users, moduleKey: 'marketing' },
      { path: '/marketing/conversion-tracking', label: 'Conversion Tracking', icon: TrendingUp, moduleKey: 'marketing' },
      { path: '/marketing/budget-spend', label: 'Budget & Spend', icon: PieChart, moduleKey: 'marketing' },
      { path: '/marketing/analytics', label: 'Analytics', icon: PieChart, moduleKey: 'marketing' },
      { path: '/marketing/keywords', label: 'Keywords', icon: Zap, moduleKey: 'marketing' },
      { path: '/marketing/ad-creatives', label: 'Ad Creatives', icon: ImageIcon, moduleKey: 'marketing' },
      { path: '/marketing/ai-campaign-generator', label: 'AI Campaign Generator', icon: Brain, moduleKey: 'marketing' },
      { path: '/marketing/ads-integrations', label: 'Integrations', icon: Link2, moduleKey: 'marketing' },
      { path: '/marketing/tasks', label: 'Tasks', icon: ClipboardList, moduleKey: 'marketing' },
      { path: '/marketing/calendar', label: 'Calendar', icon: FolderKanban, moduleKey: 'marketing' },
      { path: '/marketing/time-tracking', label: 'Time Tracking', icon: Clock, moduleKey: 'marketing' },
      { path: '/marketing/reports', label: 'Reports', icon: BarChart3, moduleKey: 'marketing' },
    ],
  },

  {
    label: 'Communication Hub',
    icon: Send,
    section: 'core',
    items: [
      { path: '/comms', label: 'Dashboard', icon: LayoutDashboard, moduleKey: 'marketing' },
      { path: '/comms/email-marketing', label: 'Email Marketing', icon: Mail, moduleKey: 'marketing' },
      { path: '/comms/cold-outreach', label: 'Cold Outreach', icon: Send, moduleKey: 'marketing' },
      { path: '/comms/campaigns', label: 'Campaigns', icon: Layers, moduleKey: 'marketing' },
      { path: '/comms/sequences', label: 'Sequences', icon: ClipboardList, moduleKey: 'marketing' },
      { path: '/comms/lists', label: 'Lists', icon: Users, moduleKey: 'marketing' },
      { path: '/comms/segments', label: 'Segments', icon: Layers, moduleKey: 'marketing' },
      { path: '/comms/templates', label: 'Templates', icon: FileText, moduleKey: 'marketing' },
      { path: '/comms/landing-pages', label: 'Landing Pages', icon: Globe, moduleKey: 'marketing' },
      { path: '/comms/forms', label: 'Forms', icon: ClipboardList, moduleKey: 'marketing' },
      { path: '/comms/smtp', label: 'SMTP Accounts', icon: Server, moduleKey: 'marketing' },
      { path: '/comms/mailboxes', label: 'Mailbox Manager', icon: Inbox, moduleKey: 'marketing' },
      { path: '/comms/domains', label: 'Domains', icon: ShieldCheck, moduleKey: 'marketing' },
      { path: '/comms/warmup', label: 'Email Warmup', icon: Flame, moduleKey: 'marketing' },
      { path: '/comms/rotation', label: 'Inbox Rotation', icon: RefreshCw, moduleKey: 'marketing' },
      { path: '/comms/deliverability', label: 'Deliverability', icon: Activity, moduleKey: 'marketing' },
      { path: '/comms/whatsapp', label: 'WhatsApp', icon: MessageSquare, moduleKey: 'marketing' },
      { path: '/comms/sms', label: 'SMS', icon: MessageSquare, moduleKey: 'marketing' },
      { path: '/comms/push', label: 'Push Notifications', icon: Bell, moduleKey: 'marketing' },
      { path: '/comms/automation', label: 'Automation', icon: Workflow, moduleKey: 'marketing' },
      { path: '/comms/calendar', label: 'Calendar', icon: CalendarIcon, moduleKey: 'marketing' },
      { path: '/comms/tasks', label: 'Tasks', icon: CheckSquare, moduleKey: 'marketing' },
      { path: '/comms/reports', label: 'Reports', icon: BarChart3, moduleKey: 'marketing' },
      { path: '/comms/analytics', label: 'Analytics', icon: PieChart, moduleKey: 'marketing' },
      { path: '/comms/ai', label: 'AI Assistant', icon: Brain, moduleKey: 'marketing' },
      { path: '/comms/settings', label: 'Settings', icon: Settings, moduleKey: 'marketing' },
    ],
  },



  {
    label: 'Projects',
    icon: FolderKanban,
    section: 'projects',
    items: [
      { path: '/delivery-management?view=overview', label: 'Overview', icon: LayoutDashboard, moduleKey: 'delivery' },
      { path: '/projects', label: 'Active Projects', icon: FolderKanban, moduleKey: 'delivery' },
      { path: '/tasks', label: 'Tasks', icon: CheckSquare, moduleKey: 'delivery' },
      { path: '/team-workload', label: 'Team Workload', icon: Users, moduleKey: 'delivery' },
      { path: '/delivery-management?view=delivery', label: 'Delivery', icon: ClipboardList, moduleKey: 'delivery' },
      { path: '/delivery-management?view=utilization', label: 'Resources', icon: Users, moduleKey: 'delivery' },
      { path: '/delivery-management?view=discussions', label: 'Collaboration', icon: MessageSquare, moduleKey: 'delivery' },
      { path: '/delivery-management?view=health', label: 'Analytics', icon: PieChart, moduleKey: 'delivery' },
    ],
  },
  {
    label: 'Field Operations',
    icon: CalendarCheck,
    section: 'operations',
    items: [
      { path: '/my-visits', label: 'My Visits', icon: MapPin },
      { path: '/visit-management', label: 'All Visits', icon: CalendarCheck },
    ],
  },
  {
    label: 'Purchase',
    icon: ShoppingCart,
    section: 'operations',
    items: [
      { path: '/purchase', label: 'Dashboard', icon: BarChart3, moduleKey: 'purchase' },
      { path: '/purchase/requests', label: 'Requests', icon: FileText, moduleKey: 'purchase' },
      { path: '/purchase/orders', label: 'Purchase Orders', icon: Package, moduleKey: 'purchase' },
      { path: '/purchase/vendors', label: 'Vendors', icon: Store, moduleKey: 'purchase' },
      { path: '/purchase/tasks', label: 'Tasks', icon: CheckSquare, moduleKey: 'purchase' },
      { path: '/purchase/time-tracking', label: 'Time Tracking', icon: Clock, moduleKey: 'purchase' },
    ],
  },
  {
    label: 'Support Desk',
    icon: Headphones,
    section: 'operations',
    items: [
      { path: '/itsm/support/dashboard', label: 'Dashboard', icon: Activity, moduleKey: 'it_assets' },
      { path: '/itsm/support/tickets', label: 'Tickets', icon: ClipboardList, moduleKey: 'it_assets' },
      { path: '/itsm/support/sla', label: 'SLA & Escalations', icon: Shield, moduleKey: 'it_assets' },
      { path: '/itsm/field/my-visits', label: 'My Visits (Field)', icon: MapPin, moduleKey: 'it_assets' },
      { path: '/itsm/support/knowledge-base', label: 'Knowledge Base', icon: FileText, moduleKey: 'it_assets' },
      { path: '/itsm/support/announcements', label: 'Announcements', icon: Megaphone, moduleKey: 'it_assets' },
    ],
  },
  {
    label: 'Asset Management',
    icon: Package,
    section: 'operations',
    items: [
      { path: '/assets', label: 'Assets', icon: Package, moduleKey: 'it_assets' },
      { path: '/itsm/assets/allocation', label: 'Allocation', icon: Layers, moduleKey: 'it_assets' },
      { path: '/amc', label: 'Warranty & AMC', icon: FileText, moduleKey: 'it_assets' },
      { path: '/itsm/assets/inventory', label: 'Inventory', icon: HardDrive, moduleKey: 'it_assets' },
      { path: '/itsm/assets/procurement', label: 'Procurement Requests', icon: ShoppingCart, moduleKey: 'it_assets' },
    ],
  },
  {
    label: 'Monitoring & Ops',
    icon: Server,
    section: 'operations',
    items: [
      { path: '/it-operations', label: 'Infra Monitoring', icon: Server, moduleKey: 'it_assets' },
      { path: '/itsm/monitoring/alerts', label: 'Alerts', icon: Bell, moduleKey: 'it_assets' },
      { path: '/itsm/monitoring/incidents', label: 'Incident Logs', icon: ClipboardList, moduleKey: 'it_assets' },
      { path: '/itsm/monitoring/server-health', label: 'Server Health', icon: HardDrive, moduleKey: 'it_assets' },
    ],
  },
  {
    label: 'Service Management',
    icon: Workflow,
    section: 'operations',
    items: [
      { path: '/itsm/service/catalog', label: 'Service Catalog', icon: Workflow, moduleKey: 'it_assets' },
      { path: '/itsm/service/changes', label: 'Change Requests', icon: RefreshCw, moduleKey: 'it_assets' },
      { path: '/itsm/service/problems', label: 'Problem Management', icon: Brain, moduleKey: 'it_assets' },
      { path: '/itsm/known-errors', label: 'Known Errors (KEDB)', icon: Brain, moduleKey: 'it_assets' },
      { path: '/itsm/service/change-calendar', label: 'Change Calendar', icon: CalendarIcon, moduleKey: 'it_assets' },
      { path: '/itsm/releases', label: 'Releases', icon: RefreshCw, moduleKey: 'it_assets' },
      { path: '/itsm/service/maintenance', label: 'Maintenance Schedule', icon: CalendarIcon, moduleKey: 'it_assets' },
    ],
  },
  {
    label: 'ITSM Analytics',
    icon: PieChart,
    section: 'operations',
    items: [
      { path: '/itsm/reports', label: 'Reports Hub', icon: BarChart3, moduleKey: 'it_assets' },
      { path: '/itsm/analytics/tickets', label: 'Ticket Reports', icon: BarChart3, moduleKey: 'it_assets' },
      { path: '/itsm/analytics/sla', label: 'SLA Performance', icon: Shield, moduleKey: 'it_assets' },
      { path: '/itsm/analytics/engineers', label: 'Engineer Productivity', icon: Users, moduleKey: 'it_assets' },
      { path: '/itsm/analytics/attendance', label: 'Technician Attendance', icon: Clock, moduleKey: 'it_assets' },
      { path: '/itsm/analytics/assets', label: 'Asset Reports', icon: Package, moduleKey: 'it_assets' },
      { path: '/itsm/analytics/categories', label: 'Category Analytics', icon: BarChart3, moduleKey: 'it_assets' },
      { path: '/itsm/reports/change-problem', label: 'Change · Problem · Release', icon: BarChart3, moduleKey: 'it_assets' },
      { path: '/itsm/admin/categories', label: 'Manage Categories', icon: Layers, moduleKey: 'it_assets' },
      { path: '/itsm/admin/companies', label: 'Customer Companies', icon: Building2, moduleKey: 'it_assets' },
      { path: '/itsm/admin/branding', label: 'White-Label Branding', icon: Layers, moduleKey: 'it_assets' },
      { path: '/itsm/admin/notifications', label: 'Notification Center', icon: Layers, moduleKey: 'it_assets' },
      { path: '/itsm/known-errors', label: 'Known Errors', icon: Shield, moduleKey: 'it_assets' },
      { path: '/itsm/service/change-calendar', label: 'Change Calendar', icon: Clock, moduleKey: 'it_assets' },
      { path: '/itsm/releases', label: 'Releases', icon: Package, moduleKey: 'it_assets' },
    ],
  },
  {
    label: 'HR & People',
    icon: UserPlus,
    section: 'people',
    items: [
      { path: '/hr/operations', label: 'HR Operations', icon: BarChart3, moduleKey: 'hr' },
      { path: '/hr/recruitment', label: 'Recruitment', icon: Briefcase, moduleKey: 'hr' },
      { path: '/hr/appraisals', label: 'Performance Appraisals', icon: ClipboardCheck, moduleKey: 'hr' },
      { path: '/hr/appraisals/analytics', label: 'Appraisal Analytics', icon: BarChart3, moduleKey: 'hr' },
      { path: '/hr/succession', label: 'Succession Planning', icon: TrendingUp, moduleKey: 'hr' },
      { path: '/hr/analytics', label: 'Workforce Analytics', icon: TrendingUp, moduleKey: 'hr' },
      { path: '/hr/employees', label: 'Employee Directory', icon: Contact, moduleKey: 'hr' },
      { path: '/hr/candidates', label: 'Candidates', icon: Users, moduleKey: 'hr' },
      { path: '/hr/interviews', label: 'Interviews', icon: Clock, moduleKey: 'hr' },
      { path: '/hr/onboarding', label: 'Onboarding', icon: ClipboardCheck, moduleKey: 'hr' },
      { path: '/hr/activities', label: 'HR Tasks', icon: CheckSquare, moduleKey: 'hr' },


    ],
  },
  {
    label: 'My Tasks',
    icon: CheckSquare,
    section: 'people',
    items: [
      { path: '/my-tasks', label: 'My Tasks', icon: CheckSquare, moduleKey: 'dashboard' },
      { path: '/my-appraisals', label: 'My Appraisal', icon: ClipboardCheck, moduleKey: 'dashboard' },
      { path: '/team-appraisals', label: 'Team Appraisals', icon: Users, moduleKey: 'dashboard' },
      { path: '/notifications', label: 'Notifications', icon: Bell, moduleKey: 'dashboard' },
    ],
  },
  {
    label: 'Notes',
    icon: NotebookPen,
    section: 'people',
    items: [
      { path: '/notes/mine', label: 'My Notes', icon: NotebookPen, moduleKey: 'dashboard' },
      { path: '/notes/shared_with_me', label: 'Shared with Me', icon: Inbox, moduleKey: 'dashboard' },
      { path: '/notes/shared_by_me', label: 'Shared by Me', icon: Share2, moduleKey: 'dashboard' },
    ],
  },
  {
    label: 'Time Tracker',
    icon: Timer,
    section: 'people',
    items: [
      { path: '/my-time-tracker', label: 'My Time', icon: Clock, moduleKey: 'dashboard' },
      { path: '/time-tracking', label: 'Master Tracker', icon: Timer, moduleKey: 'dashboard' },
    ],
  },
  {
    label: 'Intelligence',
    icon: Brain,
    section: 'intelligence',
    items: [
      { path: '/ai-research', label: 'AI Research', icon: Brain, moduleKey: 'ai_insights' },
      { path: '/ai-prospects', label: 'AI Prospects', icon: TrendingUp, moduleKey: 'ai_insights' },
      { path: '/reports', label: 'Reports & Analytics', icon: BarChart3, moduleKey: 'reports' },
      { path: '/investor', label: 'Investor View', icon: BarChart3, moduleKey: 'board_dashboard' },
    ],
  },
  {
    label: 'Legal & Compliance',
    icon: Shield,
    section: 'admin',
    items: [
      { path: '/agreements', label: 'Dashboard', icon: BarChart3, moduleKey: 'agreements' },
      { path: '/agreements/list', label: 'All Agreements', icon: FileText, moduleKey: 'agreements' },
    ],
  },
  {
    label: 'Administration',
    icon: Cog,
    section: 'admin',
    items: [
      { path: '/team-directory', label: 'Team Directory', icon: Users, moduleKey: 'dashboard' },
      { path: '/branches', label: 'Branches', icon: Building2, moduleKey: 'settings' },
      { path: '/templates', label: 'Templates', icon: MessageSquare, moduleKey: 'settings' },
      { path: '/integration-center', label: 'Integrations', icon: Plug, moduleKey: 'integrations' },
      { path: '/automations', label: 'Automations', icon: Zap, moduleKey: 'settings' },
      { path: '/access-governance', label: 'Access Governance', icon: Shield, moduleKey: 'settings' },
      { path: '/audit-logs', label: 'Audit Logs', icon: FileText, moduleKey: 'audit_logs' },
      { path: '/support', label: 'Support', icon: Headphones, moduleKey: 'settings' },
      { path: '/settings', label: 'Settings', icon: Settings, moduleKey: 'settings' },
      { path: '/settings/telephony', label: 'Telephony (PBX)', icon: PhoneCall, moduleKey: 'settings' },
      { path: '/billing', label: 'Billing', icon: CreditCard, moduleKey: 'settings' },
      { path: '/billing/addons', label: 'Add-ons', icon: Package, moduleKey: 'settings' },
      { path: '/billing/recurring', label: 'Recurring Billing', icon: RefreshCw, moduleKey: 'settings' },
    ],
  },
];

const sectionLabels: Record<string, string> = {
  sales: 'SALES',
  projects: 'PROJECTS',
  core: 'CORE',
  operations: 'OPERATIONS',
  people: 'PEOPLE',
  intelligence: 'INTELLIGENCE',
  admin: 'ADMIN',
};

const allNavItems: NavItem[] = navGroups.flatMap(g => g.items);

const defaultNavByRole: Record<string, string[]> = {
  admin: ['/dashboard', '/my-tasks', '/my-time-tracker', ...allNavItems.map(i => i.path), '/hr', '/hr/openings', '/hr/candidates', '/hr/interviews', '/hr/offers', '/hr/onboarding', '/hr/employees', '/hr/pipeline'],
  branch_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/prospect-intelligence', '/calling', '/calls', '/leads', '/closures', '/delivery', '/projects', '/tasks', '/team-workload', '/time-tracking', '/reports/utilization', '/performance', '/incentives', '/team-directory'],
  delivery: ['/dashboard', '/my-tasks', '/my-time-tracker', '/delivery', '/delivery-management', '/projects', '/tasks', '/time-tracking', '/reports/utilization', '/team-directory'],
  delivery_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/delivery', '/delivery-management', '/projects', '/tasks', '/team-workload', '/time-tracking', '/reports/utilization', '/team-directory', '/documents'],
  sales_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/prospect-intelligence', '/calling', '/calls', '/leads', '/closures', '/sales/tasks', '/sales/quotation-workflow', '/sales/proposal-builder', '/tasks', '/time-tracking', '/team-directory', '/incentives', '/performance', '/documentation', '/visit-management'],
  sales_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/prospect-intelligence', '/calling', '/calls', '/leads', '/closures', '/sales/tasks', '/sales/quotation-workflow', '/sales/proposal-builder', '/sales/forecasting', '/tasks', '/time-tracking', '/reports/utilization', '/performance', '/incentives', '/team-directory', '/documentation'],
  client: ['/dashboard'],
  lead_partner: ['/dashboard', '/leads'],
  project_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/team-workload', '/time-tracking', '/delivery', '/delivery-management', '/reports/utilization', '/clients', '/contacts', '/team-directory', '/documents', '/support'],
  technical_engineer: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/time-tracking', '/delivery', '/delivery-management', '/reports/utilization', '/team-directory', '/support', '/assets', '/amc', '/it-operations', '/visit-management', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/sla', '/itsm/support/knowledge-base', '/itsm/support/announcements', '/itsm/assets/allocation', '/itsm/assets/inventory', '/itsm/assets/procurement', '/itsm/monitoring/alerts', '/itsm/monitoring/incidents', '/itsm/monitoring/server-health', '/itsm/service/catalog', '/itsm/service/changes', '/itsm/service/problems', '/itsm/service/maintenance', '/itsm/reports', '/itsm/analytics/tickets', '/itsm/analytics/sla', '/itsm/analytics/engineers', '/itsm/analytics/assets', '/itsm/analytics/categories', '/itsm/admin/categories', '/itsm/admin/notifications', '/itsm/admin/branding', '/itsm/known-errors', '/itsm/service/change-calendar', '/itsm/releases', '/itsm/reports/change-problem', '/itsm/field/my-visits'],
  finance: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/contacts', '/reports', '/team-directory', '/billing', '/sales/quotation-workflow', '/finance', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/quotations', '/finance/proforma', '/finance/recurring', '/finance/subscriptions', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/templates', '/finance/brands', '/finance/portal'],
  finance_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/contacts', '/reports', '/team-directory', '/billing', '/sales/quotation-workflow', '/finance', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/quotations', '/finance/proforma', '/finance/recurring', '/finance/subscriptions', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/templates', '/finance/brands', '/finance/portal'],
  accounts_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/closures', '/incentives', '/clients', '/contacts', '/team-directory', '/billing', '/sales/quotation-workflow', '/finance', '/finance/sales-orders', '/finance/invoices', '/finance/payments', '/finance/reports', '/finance/ledger', '/finance/quotations', '/finance/proforma', '/finance/recurring', '/finance/subscriptions', '/finance/credit-notes', '/finance/expenses', '/finance/tax', '/finance/templates', '/finance/brands', '/finance/portal'],
  digital_marketing: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/marketing', '/marketing/dm-dashboard', '/marketing/campaigns', '/marketing/studio', '/marketing/studio/library', '/marketing/studio/brand-kits', '/marketing/content-creator', '/marketing/content-calendar', '/marketing/post-publisher', '/marketing/leads', '/marketing/lead-forms', '/marketing/lead-scoring', '/marketing/lead-nurturing', '/marketing/lead-sources', '/marketing/google-ads', '/marketing/analytics', '/marketing/reports', '/marketing/trends', '/marketing/tasks', '/marketing/calendar', '/marketing/time-tracking', '/marketing/social-accounts', '/reports', '/team-directory', '/ai-prospects', '/documentation'],
  marketing_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/leads', '/prospect-intelligence', '/marketing', '/marketing/dm-dashboard', '/marketing/campaigns', '/marketing/studio', '/marketing/studio/library', '/marketing/studio/brand-kits', '/marketing/content-creator', '/marketing/content-calendar', '/marketing/post-publisher', '/marketing/leads', '/marketing/lead-forms', '/marketing/lead-scoring', '/marketing/lead-nurturing', '/marketing/lead-sources', '/marketing/google-ads', '/marketing/analytics', '/marketing/reports', '/marketing/trends', '/marketing/tasks', '/marketing/calendar', '/marketing/time-tracking', '/marketing/social-accounts', '/reports', '/team-directory', '/ai-prospects', '/documentation'],
  support_itsm: ['/dashboard', '/my-tasks', '/my-time-tracker', '/support', '/tasks', '/clients', '/contacts', '/delivery', '/delivery-management', '/projects', '/team-directory', '/assets', '/amc', '/it-operations', '/visit-management', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/sla', '/itsm/support/knowledge-base', '/itsm/support/announcements', '/itsm/assets/allocation', '/itsm/assets/inventory', '/itsm/assets/procurement', '/itsm/monitoring/alerts', '/itsm/monitoring/incidents', '/itsm/monitoring/server-health', '/itsm/service/catalog', '/itsm/service/changes', '/itsm/service/problems', '/itsm/service/maintenance', '/itsm/reports', '/itsm/analytics/tickets', '/itsm/analytics/sla', '/itsm/analytics/engineers', '/itsm/analytics/assets', '/itsm/analytics/categories', '/itsm/admin/categories', '/itsm/admin/notifications', '/itsm/admin/branding', '/itsm/known-errors', '/itsm/service/change-calendar', '/itsm/releases', '/itsm/reports/change-problem', '/itsm/field/my-visits'],
  hr_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/hr', '/hr/openings', '/hr/candidates', '/hr/interviews', '/hr/offers', '/hr/onboarding', '/hr/employees', '/hr/pipeline', '/hr/activities', '/time-tracking', '/team-directory'],
  purchase_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/purchase', '/purchase/requests', '/purchase/orders', '/purchase/vendors', '/purchase/tasks', '/purchase/time-tracking', '/time-tracking', '/team-directory'],
  purchase_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/purchase', '/purchase/requests', '/purchase/orders', '/purchase/vendors', '/purchase/tasks', '/purchase/time-tracking', '/time-tracking', '/team-directory'],
  operations_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/projects', '/tasks', '/team-workload', '/time-tracking', '/delivery', '/delivery-management', '/team-directory', '/assets', '/amc', '/it-operations', '/visit-management', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/sla', '/itsm/support/knowledge-base', '/itsm/support/announcements', '/itsm/assets/allocation', '/itsm/assets/inventory', '/itsm/assets/procurement', '/itsm/monitoring/alerts', '/itsm/monitoring/incidents', '/itsm/monitoring/server-health', '/itsm/service/catalog', '/itsm/service/changes', '/itsm/service/problems', '/itsm/service/maintenance', '/itsm/reports', '/itsm/analytics/tickets', '/itsm/analytics/sla', '/itsm/analytics/engineers', '/itsm/analytics/assets', '/itsm/analytics/categories', '/itsm/admin/categories', '/itsm/admin/notifications', '/itsm/admin/branding', '/itsm/known-errors', '/itsm/service/change-calendar', '/itsm/releases', '/itsm/reports/change-problem', '/itsm/field/my-visits'],
  operations_executive: ['/dashboard', '/my-tasks', '/my-time-tracker', '/tasks', '/time-tracking', '/delivery-management', '/team-directory'],
  // IT Manager — FULL ITSM access (all support, assets, monitoring, service, analytics, admin including Customer Companies)
  it_manager: ['/dashboard', '/my-tasks', '/my-time-tracker', '/team-directory', '/clients', '/contacts', '/assets', '/amc', '/it-operations', '/visit-management', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/sla', '/itsm/support/knowledge-base', '/itsm/support/announcements', '/itsm/assets/allocation', '/itsm/assets/inventory', '/itsm/assets/procurement', '/itsm/monitoring/alerts', '/itsm/monitoring/incidents', '/itsm/monitoring/server-health', '/itsm/service/catalog', '/itsm/service/changes', '/itsm/service/problems', '/itsm/service/maintenance', '/itsm/reports', '/itsm/analytics/tickets', '/itsm/analytics/sla', '/itsm/analytics/engineers', '/itsm/analytics/assets', '/itsm/analytics/categories', '/itsm/admin/categories', '/itsm/admin/companies', '/itsm/admin/branding', '/itsm/admin/notifications', '/itsm/known-errors', '/itsm/service/change-calendar', '/itsm/releases', '/itsm/reports/change-problem', '/itsm/field/my-visits'],
  // Team Lead — can edit/update/assign tickets and manage Customer Companies (subset of IT Manager, excludes destructive admin surfaces)
  itsm_team_lead: ['/dashboard', '/my-tasks', '/my-time-tracker', '/team-directory', '/clients', '/contacts', '/assets', '/amc', '/it-operations', '/visit-management', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/sla', '/itsm/support/knowledge-base', '/itsm/support/announcements', '/itsm/assets/allocation', '/itsm/assets/inventory', '/itsm/assets/procurement', '/itsm/monitoring/alerts', '/itsm/monitoring/incidents', '/itsm/service/catalog', '/itsm/service/changes', '/itsm/service/problems', '/itsm/service/maintenance', '/itsm/reports', '/itsm/analytics/tickets', '/itsm/analytics/sla', '/itsm/analytics/engineers', '/itsm/analytics/assets', '/itsm/analytics/categories', '/itsm/admin/categories', '/itsm/admin/companies', '/itsm/known-errors', '/itsm/service/change-calendar', '/itsm/field/my-visits'],
  support_engineer: ['/dashboard', '/my-tasks', '/my-time-tracker', '/itsm/engineer/dashboard', '/itsm/support/dashboard', '/itsm/support/tickets', '/itsm/support/knowledge-base', '/itsm/field/my-visits', '/visit-management', '/assets', '/team-directory'],
  field_engineer: ['/dashboard', '/my-tasks', '/my-time-tracker', '/itsm/field/my-visits', '/visit-management', '/itsm/support/tickets', '/itsm/support/knowledge-base', '/assets', '/team-directory'],
  data_uploader: ['/dashboard', '/data-capture', '/profile'],
};

// Relationship Hub (/contacts) & Meetings (/meetings) — accessible to ALL sales roles within tenant
['sales_executive', 'sales_manager', 'branch_manager'].forEach((roleKey) => {
  if (defaultNavByRole[roleKey]) {
    if (!defaultNavByRole[roleKey].includes('/contacts')) {
      defaultNavByRole[roleKey].push('/contacts');
    }
    if (!defaultNavByRole[roleKey].includes('/meetings')) {
      defaultNavByRole[roleKey].push('/meetings');
    }
  }
});

// Field Operations is a centralized, cross-module feature — every internal role
// (except external clients/partners) should be able to reach the unified workspace.
Object.keys(defaultNavByRole).forEach((roleKey) => {
  if (roleKey === 'client' || roleKey === 'lead_partner') return;
  if (!defaultNavByRole[roleKey].includes('/visit-management')) {
    defaultNavByRole[roleKey].push('/visit-management');
  }
  if (!defaultNavByRole[roleKey].includes('/my-visits')) {
    defaultNavByRole[roleKey].push('/my-visits');
  }
});

const Sidebar: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { role, roles: authRoles, signOut, user } = useAuth();
  const { roles, moduleAccess, hasModuleAccess, isLoading } = useAccessControl();
  const { hasAIProspectingAccess, hasAIResearchAccess, isLoading: aiAccessLoading } = useAIAccessControl();
  const { hasPlanModuleAccess, hasAddon } = useUnifiedAccess();
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('sidebar.collapsed') === '1'; } catch { return false; }
  });
  const [search, setSearch] = useState('');
  const { setLauncherOpen } = useWorkspace();
  const currentWorkspace = useCurrentWorkspaceDef();

  // Translation map for nav labels
  const tLabel = (label: string): string => {
    const map: Record<string, string> = {
      'Sales': t('sidebar.sales'),
      'Marketing': t('sidebar.marketing'),
      'Delivery': t('sidebar.delivery'),
      'Purchase': 'Purchase',
      'IT & Assets': t('sidebar.itOperations'),
      'Support Desk': 'Support Desk',
      'Asset Management': 'Asset Management',
      'Monitoring & Ops': 'Monitoring & Ops',
      'Service Management': 'Service Management',
      'ITSM Analytics': 'ITSM Analytics',
      'HR & People': t('sidebar.hr'),
      'My Tasks': t('sidebar.tasks'),
      'Time Tracker': t('sidebar.timeTracking'),
      'Intelligence': 'Intelligence',
      'Administration': 'Administration',
      'Prospects Hub': t('sidebar.prospectsHub'),
      'Prospects': 'Prospects',
      'Calling Tracker': t('sidebar.callingTracker'),
      'Leads': t('sidebar.leads'),
      'Deals': t('sidebar.deals'),
      'Clients': t('sidebar.clients'),
      'Sales Tasks': t('sidebar.salesTasks'),
      'Quotation Workflow': t('sidebar.quotationWorkflow'),
      'Sales Forecasting': t('sidebar.salesForecasting'),
      'Proposal Builder': t('sidebar.proposalBuilder'),
      'Drip Sequences': t('sidebar.dripSequences'),
      'Documentation': t('sidebar.documentation'),
      'Leaderboard': t('sidebar.leaderboard'),
      'Incentives': t('sidebar.incentives'),
      'Dashboard': t('nav.dashboard'),
      'Campaigns': t('sidebar.campaigns'),
      'Marketing Leads': t('sidebar.marketingLeads'),
      'Lead Scoring': t('sidebar.leadScoring'),
      'Lead Nurturing': t('sidebar.leadNurturing'),
      'Lead Sources': t('sidebar.leadSources'),
      'Tasks': t('sidebar.tasks'),
      'Time Tracking': t('sidebar.timeTracking'),
      'Analytics': t('sidebar.analytics'),
      'Reports': t('sidebar.reports'),
      'Project Management': t('sidebar.deliveryManagement'),
      'All Projects': t('sidebar.projects'),
      'SLA Tracking': t('sidebar.delivery') + ' SLA',
      'Documents': t('sidebar.documentation'),
      'My Profile': t('sidebar.myProfile'),
      'Sign Out': t('auth.signOut'),
      'Profile': t('nav.profile'),
      'Notifications': t('sidebar.notifications'),
      'Team Directory': t('sidebar.teamDirectory'),
      'Branches': t('sidebar.branches'),
      'Integrations': t('sidebar.integrations'),
      'Settings': t('nav.settings'),
      'Billing': t('sidebar.billing'),
      'Support': t('sidebar.support'),
    };
    return map[label] || label;
  };

  const isActive = (path: string) => path === '/marketing'
    ? location.pathname === path
    : location.pathname === path || (path !== '/hr' && location.pathname.startsWith(path + '/')) || (path.startsWith('/hr') && location.pathname === path);

  const hasAnyRole = (...checkRoles: string[]) => {
    const allUserRoles = authRoles.length > 0 ? authRoles : (role ? [role] : []);
    return checkRoles.some(r => allUserRoles.includes(r as any));
  };

  const isHRRole = hasAnyRole('admin', 'tenant_admin', 'founder', 'hr_executive');
  const appraisalAccess = useAppraisalAccess();
  const isPurchaseRole = hasAnyRole('purchase_manager', 'purchase_executive', 'admin', 'tenant_admin', 'founder');
  const isMarketingRole = hasAnyRole('digital_marketing', 'marketing_manager', 'admin', 'tenant_admin', 'founder');
  const isSalesRole = hasAnyRole('admin', 'tenant_admin', 'founder', 'sales_executive', 'sales_manager', 'branch_manager', 'lead_partner');
  const isITRole = hasAnyRole('admin', 'tenant_admin', 'founder', 'super_admin', 'support_itsm', 'support_engineer', 'technical_engineer', 'field_engineer', 'it_manager', 'operations_manager', 'itsm_team_lead', 'itsm_system_admin');

  const isItemVisible = (item: NavItem): boolean => {
    // Admins see everything
    if (hasAnyRole('admin', 'tenant_admin', 'founder')) return true;

    // Data Uploader role: strict whitelist — only Smart Data Capture
    if (hasAnyRole('data_uploader' as any) && !hasAnyRole('sales_executive', 'sales_manager', 'branch_manager', 'admin', 'tenant_admin', 'founder')) {
      return item.path === '/data-capture' || item.path === '/dashboard' || item.path === '/profile';
    }

    // While access control data is still loading, show all items to prevent flash-hiding
    if (isLoading) return true;

    // Items without a moduleKey (e.g. profile, my-tasks) are always visible
    if (!item.moduleKey) return true;

    // Relationship Hub: visible to ALL sales users (incl. lead generators) within tenant
    if (item.path === '/contacts') {
      return hasAnyRole('sales_executive', 'sales_manager', 'branch_manager', 'lead_partner', 'n', 'admin', 'tenant_admin', 'founder', 'super_admin');
    }

    // Lead partner: strict whitelist
    if (hasAnyRole('lead_partner') && !hasAnyRole('sales_executive', 'sales_manager', 'branch_manager', 'admin', 'tenant_admin', 'founder', 'super_admin')) {
      return ['/dashboard', '/leads'].includes(item.path);
    }

    // --- Department-specific gates FIRST (these are role-restricted regardless of plan) ---
    // Appraisal-specific gating — uses the Self-Appraisal permission matrix
    const apprAction = APPRAISAL_ROUTE_ACTIONS[item.path];
    if (apprAction) return appraisalAccess.can(apprAction);

    if (item.moduleKey === 'hr') return isHRRole;
    if (item.moduleKey === 'purchase') return isPurchaseRole;
    if (item.moduleKey === 'marketing') return isMarketingRole;
    if (item.moduleKey === 'it_assets') {
      if (!isITRole) return false;
      // IT Manager and Team Lead: restrict to their allowed ITSM routes only.
      // Full admins already returned true above; other IT roles fall through
      // to their existing whitelist behavior.
      const restrictRoles = ['it_manager', 'itsm_team_lead'];
      const activeRestrict = restrictRoles.filter(r => hasAnyRole(r as any));
      if (activeRestrict.length > 0) {
        const allowed = new Set<string>();
        activeRestrict.forEach(r => (defaultNavByRole[r] || []).forEach(p => allowed.add(p)));
        return allowed.has(item.path);
      }
      return true;
    }
    if (item.moduleKey === 'finance') return hasAnyRole('finance', 'finance_manager', 'accounts_executive', 'sales_manager', 'admin', 'tenant_admin', 'founder');
    // Agreements module: strict — Admin / Founder / Tenant Admin / Legal only
    if (item.moduleKey === 'agreements') return hasAnyRole('admin', 'tenant_admin', 'founder', 'super_admin', 'legal');

    // Intelligence module restrictions
    if (item.moduleKey === 'reports') return false;
    if (item.moduleKey === 'board_dashboard') return false;
    if (item.path === '/ai-research') return !aiAccessLoading && hasAIResearchAccess();
    if (item.path === '/ai-prospects') return !aiAccessLoading && hasAIProspectingAccess();

    // Sales modules - sales roles + cross-department access
    if (['leads', 'deals', 'calling_tracker', 'targets', 'incentives', 'clients'].includes(item.moduleKey)) {
      if ((item.moduleKey === 'clients' || item.moduleKey === 'deals') && hasAnyRole('finance', 'finance_manager', 'accounts_executive')) return true;
      if (item.moduleKey === 'clients' && hasAnyRole('support_itsm', 'project_manager')) return true;
      return isSalesRole;
    }

    // Delivery modules - delivery/project roles
    if (item.moduleKey === 'delivery') {
      return hasAnyRole('delivery_executive', 'delivery_manager', 'project_manager', 'sales_manager', 'branch_manager');
    }

    // --- For addon/premium modules, check plan-level and RBAC access ---
    if (hasPlanModuleAccess(item.moduleKey)) return true;
    if (hasModuleAccess(item.moduleKey)) return true;

    // Fallback: use defaultNavByRole as last resort
    const allUserRoles = authRoles.length > 0 ? authRoles : (role ? [role] : ['sales_executive']);
    const mergedPaths = new Set<string>();
    allUserRoles.forEach(r => {
      const paths = defaultNavByRole[r] || [];
      paths.forEach(p => mergedPaths.add(p));
    });
    return mergedPaths.has(item.path);
  };

  const getGroupsWithActiveRoute = () => {
    const active = new Set<string>();
    navGroups.forEach(g => {
      if (g.items.some(i => isActive(i.path))) active.add(g.label);
    });
    return active;
  };

  const activeGroups = getGroupsWithActiveRoute();
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('sidebar.openGroups');
      if (stored) {
        const arr = JSON.parse(stored) as string[];
        const set = new Set(arr);
        activeGroups.forEach(g => set.add(g));
        // Always keep Field Operations expanded so the Visit link is one click away
        set.add('Field Operations');
        return set;
      }
    } catch {}
    const initial = new Set(activeGroups);
    if (initial.size === 0) initial.add('Workspace');
    initial.add('Field Operations');
    return initial;
  });

  const toggleGroup = (label: string) => {
    setOpenGroups(prev => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      try { localStorage.setItem('sidebar.openGroups', JSON.stringify(Array.from(next))); } catch {}
      return next;
    });
  };

  const handleNavClick = () => {
    if (isMobile) setMobileOpen(false);
  };

  // Check if a nav group has at least one visible item for the current user
  const isGroupAccessible = (group: NavGroup): boolean => {
    // Admin-level roles always see all groups
    if (hasAnyRole('admin', 'tenant_admin', 'founder', 'super_admin')) return true;

    // Let item-level role/plan/addon rules decide visibility for everyone else
    return group.items.some(isItemVisible);
  };

  // Filter to only the active workspace's groups (+ always include personal groups)
  // Field Operations is cross-workspace — always show it for internal users so
  // visit tracking is reachable from any workspace (CRM, Admin, Personal, etc.)
  const personalGroupLabels = ['My Tasks', 'Notes', 'Time Tracker', 'Field Operations'];
  const isSearchingMenu = search.trim().length > 0;
  const workspaceGroupLabels = new Set<string>([
    ...currentWorkspace.groupLabels,
    ...personalGroupLabels,
  ]);

  const sections = Object.entries(sectionLabels).map(([key, label]) => ({
    key,
    label,
    groups: navGroups.filter(g =>
      g.section === key &&
      (isSearchingMenu || workspaceGroupLabels.has(g.label)) &&
      isGroupAccessible(g)
    ),
  })).filter(s => s.groups.some(g => g.items.some(isItemVisible)));

  const WorkspaceIcon = currentWorkspace.icon;

  const sidebarContent = (
    <div className="flex flex-col h-full" style={{ ['--ws-current' as any]: currentWorkspace.accent }}>

      {/* Brand */}
      <div className="flex-shrink-0 px-4 pt-5 pb-3">
        <Link to="/" className="flex items-center gap-3">
          <img src={logoIcon} alt="Armando Rodriguez" className="w-9 h-9 object-contain" />
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <h1 className="text-sm font-bold text-sidebar-foreground leading-none tracking-tight">Armando Rodriguez</h1>
              <p className="text-[10px] text-sidebar-foreground/40 mt-0.5 font-medium">Business OS</p>
            </div>
          )}
        </Link>
        {!collapsed && role === 'admin' && (
          <div className="mt-3">
            <ModeSwitcher />
          </div>
        )}
      </div>

      {/* Active workspace switcher */}
      <div className="px-3 pb-3">
        <button
          onClick={() => setLauncherOpen(true)}
          className={cn(
            'w-full flex items-center gap-2.5 rounded-lg border transition-all group',
            'border-sidebar-border/60 bg-sidebar-accent/30 hover:bg-sidebar-accent/60',
            collapsed ? 'p-2 justify-center' : 'px-3 py-2.5'
          )}
          style={{ boxShadow: `inset 3px 0 0 0 ${currentWorkspace.accent}` }}
          title={`${currentWorkspace.name} Workspace — switch app`}
        >
          <div
            className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
            style={{
              backgroundColor: `color-mix(in hsl, ${currentWorkspace.accent} 18%, transparent)`,
              color: currentWorkspace.accent,
            }}
          >
            <WorkspaceIcon className="w-4 h-4" />
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-[11px] font-bold text-sidebar-foreground leading-tight truncate">{currentWorkspace.name} Workspace</p>
                <p className="text-[10px] text-sidebar-foreground/50 leading-tight truncate">Click to switch app</p>
              </div>
              <LayoutGrid className="w-3.5 h-3.5 text-sidebar-foreground/40 group-hover:text-sidebar-foreground/70 flex-shrink-0" />
            </>
          )}
        </button>
      </div>


      {/* Dashboard */}
      <div className="px-3 pb-1">
        <Link
          to="/dashboard"
          onClick={handleNavClick}
          className={cn(
            'sidebar-link',
            isActive('/dashboard') && 'sidebar-link-active'
          )}
        >
          <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
           {!collapsed && <span>{t('nav.dashboard')}</span>}
        </Link>
      </div>

      {/* Sidebar Search */}
      {!collapsed && (
        <div className="px-3 pb-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-sidebar-foreground/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search menu..."
              className="w-full h-8 pl-7 pr-2 text-xs rounded-md bg-sidebar-accent/30 border border-sidebar-border/50 text-sidebar-foreground placeholder:text-sidebar-foreground/40 focus:outline-none focus:ring-1 focus:ring-sidebar-primary/50"
            />
          </div>
        </div>
      )}

      {/* Scrollable Navigation */}
      <ScrollArea className="flex-1 px-3">
        <nav className="py-1 space-y-4">
          {sections.map(section => {
            const matchesSearch = (item: NavItem) => !search.trim() || tLabel(item.label).toLowerCase().includes(search.trim().toLowerCase());
            const visibleGroups = section.groups.filter(g => g.items.some(i => isItemVisible(i) && matchesSearch(i)));
            if (visibleGroups.length === 0) return null;

            return (
              <div key={section.key}>
                {/* Section label */}
                {!collapsed && (
                  <div className="px-3 mb-1">
                    <span className="text-[10px] font-bold text-sidebar-foreground/30 uppercase tracking-[0.12em]">
                      {section.label}
                    </span>
                  </div>
                )}
                {collapsed && <div className="h-px bg-sidebar-border mx-2 my-1" />}

                <div className="space-y-0.5">
                  {visibleGroups.map(group => {
                    const visibleItems = group.items.filter(i => isItemVisible(i) && matchesSearch(i));
                    if (visibleItems.length === 0) return null;
                    const isOpen = !!search.trim() || openGroups.has(group.label);
                    const hasActiveChild = visibleItems.some(i => isActive(i.path));

                    if (collapsed) {
                      return (
                        <TooltipProvider key={group.label} delayDuration={0}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                onClick={() => toggleGroup(group.label)}
                                className={cn(
                                  'w-full flex items-center justify-center py-2 rounded-lg transition-colors',
                                  hasActiveChild ? 'text-sidebar-primary bg-sidebar-primary/10' : 'text-sidebar-foreground/40 hover:text-sidebar-foreground/70 hover:bg-sidebar-accent/40'
                                )}
                              >
                                <group.icon className="w-4 h-4" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent side="right" className="font-medium">
                             {tLabel(group.label)}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      );
                    }

                    return (
                      <Collapsible key={group.label} open={isOpen} onOpenChange={() => toggleGroup(group.label)}>
                        <CollapsibleTrigger className={cn(
                          'sidebar-group-trigger',
                          hasActiveChild ? 'text-sidebar-primary' : 'text-sidebar-foreground/40 hover:text-sidebar-foreground/60'
                        )}>
                          <div className="flex items-center gap-2">
                            <group.icon className="w-3.5 h-3.5" />
                            <span>{tLabel(group.label)}</span>
                          </div>
                          <ChevronRight className={cn('w-3 h-3 transition-transform duration-200', isOpen && 'rotate-90')} />
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-0.5 mt-0.5">
                          {visibleItems.map(item => (
                            <Link
                              key={item.path}
                              to={item.path}
                              onClick={handleNavClick}
                              className={cn(
                                'sidebar-link pl-9 py-1.5',
                                isActive(item.path) && 'sidebar-link-active'
                              )}
                            >
                              <item.icon className="w-3.5 h-3.5 flex-shrink-0" />
                              <span className="truncate">{tLabel(item.label)}</span>
                            </Link>
                          ))}
                        </CollapsibleContent>
                      </Collapsible>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </ScrollArea>

      {/* Footer */}
      <div className="flex-shrink-0 px-3 py-3 border-t border-sidebar-border/50">
        {!collapsed ? (
          <>
            <Link
              to="/profile"
              onClick={handleNavClick}
              className={cn('sidebar-link mb-1', isActive('/profile') && 'sidebar-link-active')}
            >
              <UserCircle className="w-4 h-4 flex-shrink-0" />
              <span>{t('sidebar.myProfile')}</span>
            </Link>
            <div className="px-3 mb-2">
              <p className="text-[11px] text-sidebar-foreground/40 truncate">{user?.email}</p>
              <p className="text-[11px] text-sidebar-primary/80 capitalize font-medium">{role?.replace('_', ' ')}</p>
            </div>
            <button onClick={signOut} className="sidebar-link w-full text-sidebar-foreground/40 hover:text-destructive">
              <LogOut className="w-4 h-4 flex-shrink-0" />
              <span>{t('auth.signOut')}</span>
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <TooltipProvider delayDuration={0}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link to="/profile" className="p-2 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/40">
                    <UserCircle className="w-4 h-4" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">{t('nav.profile')}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider delayDuration={0}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={signOut} className="p-2 rounded-lg text-sidebar-foreground/40 hover:text-destructive hover:bg-sidebar-accent/40">
                    <LogOut className="w-4 h-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">{t('auth.signOut')}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        )}
      </div>
    </div>
  );

  // Mobile: Sheet
  if (isMobile) {
    return (
      <>
        <Button
          variant="ghost"
          size="icon"
          className="fixed top-3 left-3 z-50 h-10 w-10 md:hidden bg-background/90 backdrop-blur-sm shadow-sm border border-border/50 rounded-xl"
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </Button>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-[280px] p-0 bg-sidebar text-sidebar-foreground border-sidebar-border">
            {sidebarContent}
          </SheetContent>
        </Sheet>
      </>
    );
  }

  // Desktop: Fixed sidebar with collapse
  return (
    <aside className={cn(
      'sidebar-container fixed left-0 top-0 h-screen bg-sidebar flex flex-col z-50 transition-all duration-300 border-r border-sidebar-border/30',
      collapsed ? 'w-16' : 'w-[260px]'
    )}>
      {/* Collapse toggle */}
      <button
        onClick={() => { const next = !collapsed; setCollapsed(next); try { localStorage.setItem('sidebar.collapsed', next ? '1' : '0'); } catch {} window.dispatchEvent(new CustomEvent('sidebar:collapsed', { detail: next })); }}
        className="absolute -right-3 top-7 z-50 w-6 h-6 rounded-full bg-card border border-border shadow-sm flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-all"
      >
        <ChevronRight className={cn('w-3 h-3 transition-transform', collapsed ? '' : 'rotate-180')} />
      </button>
      {sidebarContent}
    </aside>
  );
};

export default Sidebar;
