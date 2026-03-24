import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FileText, Download, Loader2, Shield, Calendar } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { logDPDPAction } from '@/lib/dpdpAudit';

const REPORT_TYPES = [
  { value: 'audit_logs', label: 'Audit Log Report', description: 'Complete audit trail of all system events' },
  { value: 'privacy', label: 'Data Privacy Report', description: 'DPDP consent status and privacy actions' },
  { value: 'security', label: 'Security Events Report', description: 'Login attempts, violations, and access events' },
];

const ComplianceReportExport = () => {
  const { user, role } = useAuth();
  const { toast } = useToast();
  const [reportType, setReportType] = useState('audit_logs');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [generating, setGenerating] = useState(false);

  const isAdmin = ['super_admin', 'admin', 'tenant_admin'].includes(role || '');

  const generateCSVReport = async () => {
    if (!user) return;
    setGenerating(true);

    try {
      const params: Record<string, any> = { p_limit: 1000, p_offset: 0 };
      if (reportType === 'security') params.p_category = 'login';
      if (reportType === 'privacy') params.p_category = 'consent';
      if (fromDate) params.p_from_date = new Date(fromDate).toISOString();
      if (toDate) params.p_to_date = new Date(toDate + 'T23:59:59').toISOString();

      const { data, error } = await supabase.rpc('get_compliance_audit_logs' as any, params);
      if (error) throw error;

      const logs = (data || []) as any[];
      if (logs.length === 0) {
        toast({ title: 'No Data', description: 'No records found for the selected criteria.' });
        setGenerating(false);
        return;
      }

      // Build CSV
      const headers = ['Date', 'Category', 'Action', 'Description', 'User', 'Email'];
      const rows = logs.map((log: any) => [
        format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss'),
        log.action_category,
        log.action_type,
        `"${(log.description || '').replace(/"/g, '""')}"`,
        log.user_name || '',
        log.user_email || '',
      ]);

      const csv = [headers.join(','), ...rows.map((r: string[]) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compliance-${reportType}-${format(new Date(), 'yyyyMMdd')}.csv`;
      a.click();
      URL.revokeObjectURL(url);

      logDPDPAction('export', 'compliance_report', `Generated ${reportType} report`, { reportType, fromDate, toDate, count: logs.length });
      toast({ title: 'Report Generated', description: `${logs.length} records exported.` });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            Compliance Report Generator
          </CardTitle>
          <CardDescription className="text-xs">Generate downloadable compliance reports for audits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Report Type</label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_TYPES.map((rt) => (
                    <SelectItem key={rt.value} value={rt.value} className="text-xs">{rt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">From Date</label>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-9 text-xs" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">To Date</label>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-9 text-xs" />
            </div>
          </div>

          <div className="p-3 rounded-lg border bg-muted/30">
            <p className="text-xs font-medium">{REPORT_TYPES.find((r) => r.value === reportType)?.label}</p>
            <p className="text-[11px] text-muted-foreground">{REPORT_TYPES.find((r) => r.value === reportType)?.description}</p>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={generateCSVReport} disabled={generating} className="gap-1.5">
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              {generating ? 'Generating...' : 'Export CSV Report'}
            </Button>
            {!isAdmin && (
              <p className="text-[10px] text-muted-foreground">
                <Shield className="w-3 h-3 inline mr-0.5" />
                Report scope limited to your access level
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Report Templates */}
      <div className="grid gap-3 sm:grid-cols-3">
        {REPORT_TYPES.map((rt) => (
          <Card key={rt.value} className="hover:border-primary/30 transition-colors cursor-pointer" onClick={() => setReportType(rt.value)}>
            <CardContent className="p-4 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <FileText className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-xs font-medium">{rt.label}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{rt.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ComplianceReportExport;
