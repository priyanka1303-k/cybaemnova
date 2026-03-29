import { useState } from 'react';
import { useComplianceReports } from '@/hooks/useComplianceReports';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Download, FileSpreadsheet, Search } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const ACTION_COLORS: Record<string, string> = {
  INSERT: 'bg-green-500/10 text-green-700 border-green-200',
  UPDATE: 'bg-blue-500/10 text-blue-700 border-blue-200',
  DELETE: 'bg-red-500/10 text-red-700 border-red-200',
  LOGIN: 'bg-purple-500/10 text-purple-700 border-purple-200',
};

const ComplianceReportPanel = () => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [actionType, setActionType] = useState('');
  const [entityType, setEntityType] = useState('');

  const { auditLogs, isLoading, exportToCSV, exportToPDF } = useComplianceReports({
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    actionType: actionType || undefined,
    entityType: entityType || undefined,
  });

  // Unique entity types from logs
  const entityTypes = [...new Set(auditLogs.map(l => l.entity_type))].sort();

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm">
            <FileText className="h-4 w-4" />
            Compliance Audit Report
            <Badge variant="secondary">{auditLogs.length} records</Badge>
          </CardTitle>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={exportToCSV} disabled={auditLogs.length === 0}>
              <FileSpreadsheet className="h-3 w-3 mr-1" /> CSV
            </Button>
            <Button size="sm" variant="outline" onClick={exportToPDF} disabled={auditLogs.length === 0}>
              <Download className="h-3 w-3 mr-1" /> PDF
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-[150px]"
            placeholder="From"
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-[150px]"
            placeholder="To"
          />
          <Select value={actionType} onValueChange={setActionType}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Action type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="INSERT">Insert</SelectItem>
              <SelectItem value="UPDATE">Update</SelectItem>
              <SelectItem value="DELETE">Delete</SelectItem>
            </SelectContent>
          </Select>
          <Select value={entityType} onValueChange={setEntityType}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Entity type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Entities</SelectItem>
              {entityTypes.map(et => (
                <SelectItem key={et} value={et}>{et}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Log table */}
        {isLoading ? (
          <div className="text-center text-muted-foreground py-4 text-sm">Loading audit logs...</div>
        ) : auditLogs.length === 0 ? (
          <div className="text-center text-muted-foreground py-8 text-sm">No audit logs found for the selected filters</div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-2 font-medium text-muted-foreground">Time</th>
                  <th className="text-left p-2 font-medium text-muted-foreground">Action</th>
                  <th className="text-left p-2 font-medium text-muted-foreground">Entity</th>
                  <th className="text-left p-2 font-medium text-muted-foreground">User</th>
                  <th className="text-left p-2 font-medium text-muted-foreground">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {auditLogs.slice(0, 50).map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30">
                    <td className="p-2 text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                    </td>
                    <td className="p-2">
                      <Badge variant="outline" className={ACTION_COLORS[log.action_type] || ''}>
                        {log.action_type}
                      </Badge>
                    </td>
                    <td className="p-2 text-foreground">{log.entity_type}</td>
                    <td className="p-2 text-foreground">{log.performer_name}</td>
                    <td className="p-2 text-xs text-muted-foreground font-mono">{log.ip_address || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ComplianceReportPanel;
