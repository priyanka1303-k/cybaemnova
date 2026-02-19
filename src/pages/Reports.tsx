import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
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

const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState('executive');
  const [showFilters, setShowFilters] = useState(false);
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
    // Export functionality stub
    console.log(`Exporting as ${format}`, filters);
  };

  return (
    <MainLayout allowedRoles={['admin', 'branch_manager', 'sales_executive', 'delivery']}>
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            Reports & Analytics
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">Full-spectrum business intelligence across all modules</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => setShowFilters(v => !v)} className="h-8 text-xs">
            <Filter className="h-3.5 w-3.5 mr-1" />
            Filters
            {Object.values(filters).some(v => v && v !== '30d') && (
              <Badge className="ml-1 h-4 px-1 text-[10px]">Active</Badge>
            )}
          </Button>
          <Select onValueChange={handleExport}>
            <SelectTrigger className="h-8 w-[110px] text-xs">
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
          <Button variant="outline" size="sm" className="h-8 text-xs">
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Refresh
          </Button>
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
        <TabsList className="flex flex-wrap h-auto gap-1 p-1 mb-4 bg-muted/50 rounded-xl">
          {tabs.map(tab => (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className="h-7 px-2.5 text-xs flex items-center gap-1 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg"
            >
              <tab.icon className="h-3 w-3" />
              <span className="hidden md:inline">{tab.label}</span>
              <span className="md:hidden">{tab.shortLabel}</span>
            </TabsTrigger>
          ))}
        </TabsList>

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
      </Tabs>
    </MainLayout>
  );
};

export default Reports;
