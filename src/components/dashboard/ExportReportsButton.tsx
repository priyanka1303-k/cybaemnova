import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { useEfficiencyScores } from '@/hooks/useEfficiencyScores';
import { useServiceSlaAnalytics } from '@/hooks/useServiceSlaAnalytics';
import { useToast } from '@/hooks/use-toast';

export const ExportReportsButton: React.FC = () => {
  const { salesEfficiencyScores, deliveryEfficiencyScores } = useEfficiencyScores();
  const { serviceSlaData } = useServiceSlaAnalytics();
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);

  const generateCSV = (data: any[], headers: string[], filename: string) => {
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(h => {
          const key = h.toLowerCase().replace(/ /g, '_').replace(/%/g, 'percent');
          const value = row[key] ?? row[h] ?? '';
          return typeof value === 'string' && value.includes(',') 
            ? `"${value}"` 
            : value;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportSalesPerformance = (format: 'excel' | 'pdf') => {
    setIsExporting(true);
    
    try {
      const data = salesEfficiencyScores.map(s => ({
        name: s.userName,
        efficiency_score: s.efficiencyScore,
        conversion_rate: `${s.conversionRate}%`,
        avg_closure_time: `${s.avgClosureTimeHours}h`,
        revenue: `₹${s.revenueGenerated.toLocaleString()}`,
        rank: s.rank,
      }));

      if (format === 'excel') {
        generateCSV(
          data,
          ['name', 'efficiency_score', 'conversion_rate', 'avg_closure_time', 'revenue', 'rank'],
          'sales_performance'
        );
        toast({ title: 'Sales performance report exported' });
      } else {
        // For PDF, create a simple HTML and print
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>Sales Performance Report</title>
                <style>
                  body { font-family: Arial, sans-serif; padding: 20px; }
                  h1 { color: #333; }
                  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                  th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
                  th { background-color: #f5f5f5; }
                  .header { display: flex; justify-content: space-between; align-items: center; }
                  .date { color: #666; }
                </style>
              </head>
              <body>
                <div class="header">
                  <h1>Sales Performance Report</h1>
                  <span class="date">${new Date().toLocaleDateString()}</span>
                </div>
                <table>
                  <tr>
                    <th>Name</th>
                    <th>Efficiency Score</th>
                    <th>Conversion Rate</th>
                    <th>Avg Closure Time</th>
                    <th>Revenue</th>
                    <th>Rank</th>
                  </tr>
                  ${data.map(row => `
                    <tr>
                      <td>${row.name}</td>
                      <td>${row.efficiency_score}</td>
                      <td>${row.conversion_rate}</td>
                      <td>${row.avg_closure_time}</td>
                      <td>${row.revenue}</td>
                      <td>${row.rank}</td>
                    </tr>
                  `).join('')}
                </table>
              </body>
            </html>
          `);
          printWindow.document.close();
          printWindow.print();
        }
        toast({ title: 'Sales performance report ready for printing' });
      }
    } catch (error) {
      toast({ title: 'Export failed', variant: 'destructive' });
    } finally {
      setIsExporting(false);
    }
  };

  const exportDeliveryPerformance = (format: 'excel' | 'pdf') => {
    setIsExporting(true);
    
    try {
      const data = deliveryEfficiencyScores.map(s => ({
        name: s.userName,
        efficiency_score: s.efficiencyScore,
        sla_compliance: `${s.slaCompliancePercent}%`,
        avg_delivery_time: `${s.avgDeliveryTimeHours}h`,
        delayed_count: s.delayedCount,
        rank: s.rank,
      }));

      if (format === 'excel') {
        generateCSV(
          data,
          ['name', 'efficiency_score', 'sla_compliance', 'avg_delivery_time', 'delayed_count', 'rank'],
          'delivery_performance'
        );
        toast({ title: 'Delivery performance report exported' });
      } else {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>Delivery Performance Report</title>
                <style>
                  body { font-family: Arial, sans-serif; padding: 20px; }
                  h1 { color: #333; }
                  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                  th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
                  th { background-color: #f5f5f5; }
                </style>
              </head>
              <body>
                <h1>Delivery Performance Report - ${new Date().toLocaleDateString()}</h1>
                <table>
                  <tr>
                    <th>Name</th>
                    <th>Efficiency Score</th>
                    <th>SLA Compliance</th>
                    <th>Avg Delivery Time</th>
                    <th>Delayed Count</th>
                    <th>Rank</th>
                  </tr>
                  ${data.map(row => `
                    <tr>
                      <td>${row.name}</td>
                      <td>${row.efficiency_score}</td>
                      <td>${row.sla_compliance}</td>
                      <td>${row.avg_delivery_time}</td>
                      <td>${row.delayed_count}</td>
                      <td>${row.rank}</td>
                    </tr>
                  `).join('')}
                </table>
              </body>
            </html>
          `);
          printWindow.document.close();
          printWindow.print();
        }
        toast({ title: 'Delivery performance report ready for printing' });
      }
    } catch (error) {
      toast({ title: 'Export failed', variant: 'destructive' });
    } finally {
      setIsExporting(false);
    }
  };

  const exportSlaReport = (format: 'excel' | 'pdf') => {
    setIsExporting(true);
    
    try {
      const data = serviceSlaData.map(s => ({
        service: s.serviceName,
        default_sla: `${s.defaultSlaHours}h`,
        actual_avg: `${s.avgActualDeliveryHours}h`,
        total_deliveries: s.totalDeliveries,
        on_time: s.onTimeCount,
        delayed: s.delayedCount,
        compliance: `${s.slaOnTimePercent}%`,
      }));

      if (format === 'excel') {
        generateCSV(
          data,
          ['service', 'default_sla', 'actual_avg', 'total_deliveries', 'on_time', 'delayed', 'compliance'],
          'sla_report'
        );
        toast({ title: 'SLA report exported' });
      } else {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>SLA Report</title>
                <style>
                  body { font-family: Arial, sans-serif; padding: 20px; }
                  h1 { color: #333; }
                  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                  th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
                  th { background-color: #f5f5f5; }
                </style>
              </head>
              <body>
                <h1>Service-wise SLA Report - ${new Date().toLocaleDateString()}</h1>
                <table>
                  <tr>
                    <th>Service</th>
                    <th>Default SLA</th>
                    <th>Actual Avg</th>
                    <th>Total Deliveries</th>
                    <th>On-Time</th>
                    <th>Delayed</th>
                    <th>Compliance %</th>
                  </tr>
                  ${data.map(row => `
                    <tr>
                      <td>${row.service}</td>
                      <td>${row.default_sla}</td>
                      <td>${row.actual_avg}</td>
                      <td>${row.total_deliveries}</td>
                      <td>${row.on_time}</td>
                      <td>${row.delayed}</td>
                      <td>${row.compliance}</td>
                    </tr>
                  `).join('')}
                </table>
              </body>
            </html>
          `);
          printWindow.document.close();
          printWindow.print();
        }
        toast({ title: 'SLA report ready for printing' });
      }
    } catch (error) {
      toast({ title: 'Export failed', variant: 'destructive' });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={isExporting}>
          {isExporting ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Download className="h-4 w-4 mr-2" />
          )}
          Export Reports
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={() => exportSalesPerformance('excel')}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Sales Performance (Excel)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => exportSalesPerformance('pdf')}>
          <FileText className="h-4 w-4 mr-2" />
          Sales Performance (PDF)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => exportDeliveryPerformance('excel')}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Delivery Performance (Excel)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => exportDeliveryPerformance('pdf')}>
          <FileText className="h-4 w-4 mr-2" />
          Delivery Performance (PDF)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => exportSlaReport('excel')}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          SLA Report (Excel)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => exportSlaReport('pdf')}>
          <FileText className="h-4 w-4 mr-2" />
          SLA Report (PDF)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
