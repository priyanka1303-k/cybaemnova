import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useDataExport } from '@/hooks/useDataExport';
import { Download, FileSpreadsheet, FileJson, Clock, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';

const DataExportTab = () => {
  const { exports, isLoading, exportLeads, exportClosures, exportPayments, exportChatLogs, isExporting } = useDataExport();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'json':
        return <FileJson className="h-4 w-4" />;
      default:
        return <FileSpreadsheet className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Export Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Data Export</CardTitle>
          <CardDescription>
            Export your data in various formats. Exports are processed in the background and available for download for 7 days.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="flex flex-col items-center text-center gap-3">
                <FileSpreadsheet className="h-10 w-10 text-green-600" />
                <div>
                  <h3 className="font-medium">Leads</h3>
                  <p className="text-sm text-muted-foreground">All lead data</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => exportLeads()}
                  disabled={isExporting}
                >
                  Export CSV
                </Button>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex flex-col items-center text-center gap-3">
                <FileSpreadsheet className="h-10 w-10 text-blue-600" />
                <div>
                  <h3 className="font-medium">Deals</h3>
                  <p className="text-sm text-muted-foreground">All closure data</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => exportClosures()}
                  disabled={isExporting}
                >
                  Export CSV
                </Button>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex flex-col items-center text-center gap-3">
                <FileSpreadsheet className="h-10 w-10 text-yellow-600" />
                <div>
                  <h3 className="font-medium">Payments</h3>
                  <p className="text-sm text-muted-foreground">Payment history</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => exportPayments()}
                  disabled={isExporting}
                >
                  Export CSV
                </Button>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex flex-col items-center text-center gap-3">
                <FileJson className="h-10 w-10 text-purple-600" />
                <div>
                  <h3 className="font-medium">Chat Logs</h3>
                  <p className="text-sm text-muted-foreground">Communication logs</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => exportChatLogs()}
                  disabled={isExporting}
                >
                  Export JSON
                </Button>
              </div>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Export History */}
      <Card>
        <CardHeader>
          <CardTitle>Export History</CardTitle>
          <CardDescription>Your recent data exports</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading exports...</div>
          ) : exports.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No exports yet</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Records</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exports.map((exp) => (
                  <TableRow key={exp.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getTypeIcon(exp.export_type)}
                        <span className="uppercase text-xs">{exp.export_type}</span>
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">{exp.entity_type.replace('_', ' ')}</TableCell>
                    <TableCell>{exp.record_count?.toLocaleString() || '-'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(exp.status)}
                        <Badge
                          variant={
                            exp.status === 'completed' ? 'default' :
                            exp.status === 'failed' ? 'destructive' :
                            'secondary'
                          }
                        >
                          {exp.status}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      {format(new Date(exp.started_at), 'MMM d, h:mm a')}
                    </TableCell>
                    <TableCell>
                      {exp.expires_at
                        ? format(new Date(exp.expires_at), 'MMM d, yyyy')
                        : '-'}
                    </TableCell>
                    <TableCell>
                      {exp.status === 'completed' && exp.file_url && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(exp.file_url, '_blank')}
                        >
                          <Download className="h-3 w-3 mr-1" /> Download
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DataExportTab;
