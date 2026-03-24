import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, FileText, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import ComplianceAuditLogs from '@/components/compliance/ComplianceAuditLogs';
import SOC2ReadinessPanel from '@/components/compliance/SOC2ReadinessPanel';
import ComplianceReportExport from '@/components/compliance/ComplianceReportExport';

const ComplianceDashboard = () => {
  return (
    <div className="min-h-screen bg-background p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="w-6 h-6 text-primary" />
        <div>
          <h1 className="text-xl font-bold">Enterprise Compliance</h1>
          <p className="text-sm text-muted-foreground">Audit logs, compliance reports & SOC2/ISO readiness</p>
        </div>
        <Badge variant="outline" className="ml-auto text-[10px]">DPDP Act 2023</Badge>
      </div>

      <Tabs defaultValue="audit" className="space-y-4">
        <TabsList>
          <TabsTrigger value="audit" className="gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Audit Logs
          </TabsTrigger>
          <TabsTrigger value="reports" className="gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Reports
          </TabsTrigger>
          <TabsTrigger value="readiness" className="gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> SOC2 / ISO
          </TabsTrigger>
        </TabsList>

        <TabsContent value="audit">
          <ComplianceAuditLogs />
        </TabsContent>
        <TabsContent value="reports">
          <ComplianceReportExport />
        </TabsContent>
        <TabsContent value="readiness">
          <SOC2ReadinessPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ComplianceDashboard;
