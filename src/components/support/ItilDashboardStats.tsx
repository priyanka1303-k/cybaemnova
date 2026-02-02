import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, 
  Clock, 
  CheckCircle, 
  TrendingUp, 
  FileWarning,
  Shield,
  BarChart3
} from 'lucide-react';
import { useServiceWorkItems } from '@/hooks/useServiceWorkItems';
import { useItilGovernance } from '@/hooks/useItilGovernance';
import { useWorkItemSatisfaction } from '@/hooks/useItilGovernance';

export const ItilDashboardStats = () => {
  const { workItems, stats } = useServiceWorkItems();
  const { renewalBlocks } = useItilGovernance();
  const { analytics } = useWorkItemSatisfaction();

  // Calculate severity distribution
  const bySeverity = {
    sev_1: workItems.filter(w => (w as any).severity === 'sev_1' && w.status !== 'completed').length,
    sev_2: workItems.filter(w => (w as any).severity === 'sev_2' && w.status !== 'completed').length,
    sev_3: workItems.filter(w => (w as any).severity === 'sev_3' && w.status !== 'completed').length,
    sev_4: workItems.filter(w => (w as any).severity === 'sev_4' && w.status !== 'completed').length,
  };

  // Calculate SLA compliance
  const completedItems = workItems.filter(w => w.status === 'completed');
  const breachedItems = workItems.filter(w => w.sla_breached);
  const slaCompliance = completedItems.length > 0
    ? Math.round(((completedItems.length - breachedItems.filter(b => b.status === 'completed').length) / completedItems.length) * 100)
    : 100;

  // RCA completion rate
  const rcaRequired = workItems.filter(w => (w as any).requires_rca).length;
  const rcaCompleted = workItems.filter(w => (w as any).rca_completed).length;
  const rcaCompletionRate = rcaRequired > 0 ? Math.round((rcaCompleted / rcaRequired) * 100) : 100;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {/* Critical Issues */}
      <Card className={bySeverity.sev_1 > 0 ? 'border-destructive' : ''}>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            Critical (Sev 1)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-destructive">{bySeverity.sev_1}</div>
          <p className="text-xs text-muted-foreground">Active issues</p>
        </CardContent>
      </Card>

      {/* High Priority */}
      <Card className={bySeverity.sev_2 > 0 ? 'border-orange-500' : ''}>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Clock className="h-4 w-4 text-orange-500" />
            High (Sev 2)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-500">{bySeverity.sev_2}</div>
          <p className="text-xs text-muted-foreground">Active issues</p>
        </CardContent>
      </Card>

      {/* SLA Compliance */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Shield className="h-4 w-4" />
            SLA Compliance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${slaCompliance >= 90 ? 'text-green-500' : slaCompliance >= 70 ? 'text-yellow-500' : 'text-destructive'}`}>
            {slaCompliance}%
          </div>
          <Progress value={slaCompliance} className="mt-2 h-2" />
        </CardContent>
      </Card>

      {/* Escalated */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Escalated
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.escalated}</div>
          <p className="text-xs text-muted-foreground">Need attention</p>
        </CardContent>
      </Card>

      {/* RCA Completion */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <FileWarning className="h-4 w-4" />
            RCA Complete
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${rcaCompletionRate >= 80 ? 'text-green-500' : 'text-yellow-500'}`}>
            {rcaCompletionRate}%
          </div>
          <p className="text-xs text-muted-foreground">{rcaCompleted}/{rcaRequired} completed</p>
        </CardContent>
      </Card>

      {/* Renewal Blocks */}
      <Card className={renewalBlocks.length > 0 ? 'border-destructive' : ''}>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Renewal Blocks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${renewalBlocks.length > 0 ? 'text-destructive' : 'text-green-500'}`}>
            {renewalBlocks.length}
          </div>
          <p className="text-xs text-muted-foreground">
            {renewalBlocks.length > 0 ? 'Require approval' : 'All clear'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

// Severity distribution chart component
export const SeverityDistributionCard = () => {
  const { workItems } = useServiceWorkItems();

  const openItems = workItems.filter(w => w.status !== 'completed' && w.status !== 'cancelled');
  const severityData = [
    { severity: 'Sev 1', count: openItems.filter(w => (w as any).severity === 'sev_1').length, color: 'bg-red-500' },
    { severity: 'Sev 2', count: openItems.filter(w => (w as any).severity === 'sev_2').length, color: 'bg-orange-500' },
    { severity: 'Sev 3', count: openItems.filter(w => (w as any).severity === 'sev_3').length, color: 'bg-yellow-500' },
    { severity: 'Sev 4', count: openItems.filter(w => (w as any).severity === 'sev_4' || !(w as any).severity).length, color: 'bg-blue-500' },
  ];

  const total = severityData.reduce((sum, d) => sum + d.count, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Open Issues by Severity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {severityData.map((item) => (
            <div key={item.severity} className="flex items-center gap-3">
              <span className="w-12 text-sm font-medium">{item.severity}</span>
              <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full ${item.color} transition-all`}
                  style={{ width: `${total > 0 ? (item.count / total) * 100 : 0}%` }}
                />
              </div>
              <Badge variant="secondary" className="min-w-[40px] justify-center">
                {item.count}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
