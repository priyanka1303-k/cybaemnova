import React, { useState, useRef } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { 
  BarChart3, TrendingUp, Users, Zap, FolderKanban, Award, 
  Heart, CreditCard, Globe, Shield, Workflow, MessageSquare,
  Download, Calendar, Filter, Brain, AlertTriangle, ArrowUpRight,
  RefreshCw, FileText, Target, Clock, Activity, DollarSign,
  PhoneCall, Mail, Star, AlertCircle, CheckCircle2, XCircle,
  BarChart2, PieChart, LineChart, Layers, UserCheck, Building2
} from 'lucide-react';
import ExecutiveReports from '@/components/reports/ExecutiveReports';
import SalesReports from '@/components/reports/SalesReports';
import PipelineReports from '@/components/reports/PipelineReports';
import AIReports from '@/components/reports/AIReports';
import ProjectReports from '@/components/reports/ProjectReports';
import IncentiveReports from '@/components/reports/IncentiveReports';
import CustomerSuccessReports from '@/components/reports/CustomerSuccessReports';
import BillingReports from '@/components/reports/BillingReports';
import SystemReports from '@/components/reports/SystemReports';
import SecurityReports from '@/components/reports/SecurityReports';
import WorkflowReports from '@/components/reports/WorkflowReports';
import CommunicationReports from '@/components/reports/CommunicationReports';
import ReportFilters from '@/components/reports/ReportFilters';
import AIInsightBox from '@/components/reports/AIInsightBox';
import { useReportData } from '@/hooks/useReportData';
import { exportToCSV, exportToPDF, buildLeadsCSV, buildClosuresCSV } from '@/lib/exportUtils';

const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState('executive');
  const [showFilters, setShowFilters] = useState(false);
  const reportContentRef = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<Record<string, string>>({
    dateRange: '30d',
    startDate: '',
    endDate: '',
    userId: '',
    industry: '',
    country: '',
    pipeline: '',
    stage: '',
    dealValueMin: '',
    dealValueMax: '',
    clientId: '',
    projectId: '',
    planType: '',
    role: '',
  });

  const { leads, closures } = useReportData(filters);


  const tabs = [
    { id: 'executive', label: 'Executive', icon: BarChart3, shortLabel: 'Exec' },
    { id: 'sales', label: 'Sales', icon: TrendingUp, shortLabel: 'Sales' },
    { id: 'pipeline', label: 'Pipeline & Forecast', icon: LineChart, shortLabel: 'Pipeline' },
    { id: 'ai', label: 'AI Intelligence', icon: Brain, shortLabel: 'AI' },
    { id: 'projects', label: 'Projects & Delivery', icon: FolderKanban, shortLabel: 'Projects' },
    { id: 'incentives', label: 'Incentives', icon: Award, shortLabel: 'Incentives' },
    { id: 'customer', label: 'Customer Success', icon: Heart, shortLabel: 'CX' },
    { id: 'billing', label: 'Billing', icon: CreditCard, shortLabel: 'Billing' },
    { id: 'system', label: 'System & API', icon: Globe, shortLabel: 'System' },
    { id: 'security', label: 'Security & Audit', icon: Shield, shortLabel: 'Security' },
    { id: 'workflow', label: 'Workflow', icon: Workflow, shortLabel: 'Workflow' },
    { id: 'communication', label: 'Communication', icon: MessageSquare, shortLabel: 'Comms' },
  ];

  const handleExport = (format: string) => {
    const tabLabel = activeTab.charAt(0).toUpperCase() + activeTab.slice(1);
    const filename = `CRM_${tabLabel}_Report_${new Date().toISOString().slice(0, 10)}`;

    if (format === 'csv') {
      if (activeTab === 'sales' || activeTab === 'executive') {
        exportToCSV(buildLeadsCSV(leads), `${filename}_Leads`);
      } else if (activeTab === 'pipeline' || activeTab === 'billing') {
        exportToCSV(buildClosuresCSV(closures), `${filename}_Deals`);
      } else {
        exportToCSV(buildLeadsCSV(leads), filename);
      }
      toast.success('CSV export downloaded!');
    } else if (format === 'pdf' || format === 'excel') {
      exportToPDF('report-content', filename);
      toast.success('Print dialog opened — save as PDF.');
    } else if (format === 'email') {
      toast.info('Email scheduling can be configured in Settings → Notifications.');
    }
  };

  return (
    <MainLayout allowedRoles={['admin', 'branch_manager', 'sales_executive', 'delivery']}>
      {/* Premium Header */}
      <div className="mb-5 relative overflow-hidden rounded-xl bg-gradient-to-br from-primary/90 via-primary/70 to-primary/50 p-5 shadow-lg">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_hsl(var(--primary)/0.3)_0%,_transparent_60%)]" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full -translate-y-1/2 translate-x-1/4 blur-3xl" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-2 rounded-lg bg-white/15 backdrop-blur-sm">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-white tracking-tight">Reports & Analytics</h1>
            </div>
            <p className="text-xs text-white/70 ml-11">Full-spectrum business intelligence across all modules</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap ml-11 sm:ml-0">
            <Button variant="outline" size="sm" onClick={() => setShowFilters(v => !v)}
              className="h-8 text-xs bg-white/10 border-white/20 text-white hover:bg-white/20 backdrop-blur-sm">
              <Filter className="h-3.5 w-3.5 mr-1" />
              Filters
              {Object.values(filters).some(v => v && v !== '30d') && (
                <Badge className="ml-1 h-4 px-1 text-[10px] bg-white/30 text-white border-0">Active</Badge>
              )}
            </Button>
            <Select onValueChange={handleExport}>
              <SelectTrigger className="h-8 w-[110px] text-xs bg-white/10 border-white/20 text-white hover:bg-white/20 backdrop-blur-sm">
                <Download className="h-3.5 w-3.5 mr-1" />
                <SelectValue placeholder="Export" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="excel">Excel</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
                <SelectItem value="email">Schedule Email</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm"
              className="h-8 text-xs bg-white/10 border-white/20 text-white hover:bg-white/20 backdrop-blur-sm">
              <RefreshCw className="h-3.5 w-3.5 mr-1" />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Global Filters Panel */}
      {showFilters && (
        <div className="mb-4">
          <ReportFilters filters={filters} onChange={setFilters} />
        </div>
      )}

      {/* AI Insight Box */}
      <div className="mb-4">
        <AIInsightBox tab={activeTab} filters={filters} />
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex flex-wrap h-auto gap-1 p-1.5 mb-5 bg-muted/60 border border-border/50 rounded-2xl shadow-sm backdrop-blur-sm">
          {tabs.map(tab => (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className="h-8 px-3 text-xs flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-md data-[state=active]:text-primary data-[state=active]:font-semibold rounded-xl transition-all duration-200"
            >
              <tab.icon className="h-3 w-3" />
              <span className="hidden md:inline">{tab.label}</span>
              <span className="md:hidden">{tab.shortLabel}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <div id="report-content">
        <TabsContent value="executive" className="mt-0">
          <ExecutiveReports filters={filters} />
        </TabsContent>
        <TabsContent value="sales" className="mt-0">
          <SalesReports filters={filters} />
        </TabsContent>
        <TabsContent value="pipeline" className="mt-0">
          <PipelineReports filters={filters} />
        </TabsContent>
        <TabsContent value="ai" className="mt-0">
          <AIReports filters={filters} />
        </TabsContent>
        <TabsContent value="projects" className="mt-0">
          <ProjectReports filters={filters} />
        </TabsContent>
        <TabsContent value="incentives" className="mt-0">
          <IncentiveReports filters={filters} />
        </TabsContent>
        <TabsContent value="customer" className="mt-0">
          <CustomerSuccessReports filters={filters} />
        </TabsContent>
        <TabsContent value="billing" className="mt-0">
          <BillingReports filters={filters} />
        </TabsContent>
        <TabsContent value="system" className="mt-0">
          <SystemReports filters={filters} />
        </TabsContent>
        <TabsContent value="security" className="mt-0">
          <SecurityReports filters={filters} />
        </TabsContent>
        <TabsContent value="workflow" className="mt-0">
          <WorkflowReports filters={filters} />
        </TabsContent>
        <TabsContent value="communication" className="mt-0">
          <CommunicationReports filters={filters} />
        </TabsContent>
        </div>
      </Tabs>
    </MainLayout>
  );
};

export default Reports;
