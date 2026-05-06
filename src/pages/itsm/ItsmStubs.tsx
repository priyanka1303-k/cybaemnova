import React from 'react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { LifeBuoy, Ticket as TicketIcon, Shield, CalendarCheck, BookOpen, Megaphone, Boxes, Package, FileText, Warehouse, ShoppingCart, Activity, AlertTriangle, ClipboardList, Server, Wrench, Workflow, AlertCircle, Calendar, BarChart3, Gauge, Users, HardDrive } from 'lucide-react';

const icon = (Icon: any) => <Icon className="h-6 w-6 text-primary" />;

// Support Desk
export const SupportDeskDashboard = () => <ItsmPageShell title="Support Desk Dashboard" description="Overview of tickets, SLA breaches and engineer workload" icon={icon(LifeBuoy)} />;
export const TicketsPage = () => <ItsmPageShell title="Tickets" description="ITSM ticket queue with Kanban and list views" icon={icon(TicketIcon)} />;
export const SlaEscalationsPage = () => <ItsmPageShell title="SLA & Escalations" description="Configure SLA policies and escalation matrix" icon={icon(Shield)} />;
export const KnowledgeBasePage = () => <ItsmPageShell title="Knowledge Base" description="Articles, SOPs and troubleshooting guides" icon={icon(BookOpen)} />;
export const AnnouncementsPage = () => <ItsmPageShell title="Announcements" description="Broadcast IT notices to clients and engineers" icon={icon(Megaphone)} />;

// Asset Mgmt
export const AssetAllocationPage = () => <ItsmPageShell title="Asset Allocation" description="Allocate and track assets per employee or client" icon={icon(Boxes)} />;
export const InventoryPage = () => <ItsmPageShell title="Inventory" description="Stock levels and consumables" icon={icon(Warehouse)} />;
export const ProcurementRequestsPage = () => <ItsmPageShell title="Procurement Requests" description="Request new IT hardware and software" icon={icon(ShoppingCart)} />;

// Monitoring & Ops
export const InfraMonitoringPage = () => <ItsmPageShell title="Infrastructure Monitoring" description="Live network and server telemetry" icon={icon(Activity)} />;
export const AlertsPage = () => <ItsmPageShell title="Alerts" description="Triggered monitoring alerts" icon={icon(AlertTriangle)} />;
export const IncidentLogsPage = () => <ItsmPageShell title="Incident Logs" description="Major incident history and post-mortems" icon={icon(ClipboardList)} />;
export const ServerHealthPage = () => <ItsmPageShell title="Server Health" description="CPU, memory and uptime per server" icon={icon(HardDrive)} />;

// Service Mgmt
export const ServiceCatalogPage = () => <ItsmPageShell title="Service Catalog" description="Browseable list of IT services and request types" icon={icon(Workflow)} />;
export const ChangeRequestsPage = () => <ItsmPageShell title="Change Requests" description="Plan, approve and track IT changes" icon={icon(Wrench)} />;
export const ProblemManagementPage = () => <ItsmPageShell title="Problem Management" description="Root-cause investigations and known errors" icon={icon(AlertCircle)} />;
export const MaintenanceSchedulePage = () => <ItsmPageShell title="Maintenance Schedule" description="Planned maintenance windows and downtime" icon={icon(Calendar)} />;

// Analytics
export const TicketReportsPage = () => <ItsmPageShell title="Ticket Reports" description="Volume, status distribution and aging" icon={icon(BarChart3)} />;
export const SlaPerformancePage = () => <ItsmPageShell title="SLA Performance" description="Response/resolution compliance trends" icon={icon(Gauge)} />;
export const EngineerProductivityPage = () => <ItsmPageShell title="Engineer Productivity" description="Workload, MTTR and CSAT per engineer" icon={icon(Users)} />;
export const AssetReportsPage = () => <ItsmPageShell title="Asset Reports" description="Utilization, depreciation and warranty status" icon={icon(Package)} />;
