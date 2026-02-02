import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Database, 
  Download, 
  Upload, 
  Trash2, 
  Clock, 
  Shield, 
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  Calendar,
  HardDrive,
  RefreshCw,
  FileArchive,
  History,
} from 'lucide-react';
import { useBackupManagement, BackupJob } from '@/hooks/useBackupManagement';
import { format, formatDistanceToNow } from 'date-fns';
import ClearDataDialog from './ClearDataDialog';
import RestoreDataDialog from './RestoreDataDialog';
import CreateBackupDialog from './CreateBackupDialog';

const formatBytes = (bytes: number | null): string => {
  if (!bytes) return 'N/A';
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
};

const StatusBadge = ({ status }: { status: BackupJob['status'] }) => {
  const variants: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ReactNode }> = {
    pending: { variant: 'secondary', icon: <Clock className="h-3 w-3" /> },
    in_progress: { variant: 'default', icon: <Loader2 className="h-3 w-3 animate-spin" /> },
    completed: { variant: 'outline', icon: <CheckCircle2 className="h-3 w-3 text-green-500" /> },
    failed: { variant: 'destructive', icon: <XCircle className="h-3 w-3" /> },
  };

  const config = variants[status] || variants.pending;

  return (
    <Badge variant={config.variant} className="gap-1">
      {config.icon}
      {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
    </Badge>
  );
};

export default function DataManagementTab() {
  const {
    backupJobs,
    backupSchedule,
    clearLogs,
    restoreLogs,
    dataCounts,
    isLoading,
    BACKUP_MODULES,
    createBackup,
    updateSchedule,
    deleteBackup,
  } = useBackupManagement();

  const [showCreateBackup, setShowCreateBackup] = useState(false);
  const [showClearData, setShowClearData] = useState(false);
  const [showRestore, setShowRestore] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<BackupJob | null>(null);

  const handleRestoreClick = (backup: BackupJob) => {
    setSelectedBackup(backup);
    setShowRestore(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Alert */}
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertTitle>Enterprise Data Management</AlertTitle>
        <AlertDescription>
          Backup, restore, and manage your organization's data. All operations are logged for audit compliance.
        </AlertDescription>
      </Alert>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <FileArchive className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{backupJobs.length}</p>
                <p className="text-xs text-muted-foreground">Total Backups</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {backupJobs.filter(b => b.status === 'completed').length}
                </p>
                <p className="text-xs text-muted-foreground">Successful</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <History className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{restoreLogs.length}</p>
                <p className="text-xs text-muted-foreground">Restores</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <Trash2 className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{clearLogs.length}</p>
                <p className="text-xs text-muted-foreground">Data Clears</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="backups" className="space-y-4">
        <TabsList>
          <TabsTrigger value="backups" className="gap-2">
            <Database className="h-4 w-4" />
            Backups
          </TabsTrigger>
          <TabsTrigger value="schedule" className="gap-2">
            <Calendar className="h-4 w-4" />
            Schedule
          </TabsTrigger>
          <TabsTrigger value="clear" className="gap-2">
            <Trash2 className="h-4 w-4" />
            Clear Data
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-2">
            <History className="h-4 w-4" />
            Audit Log
          </TabsTrigger>
        </TabsList>

        {/* Backups Tab */}
        <TabsContent value="backups" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Backup Management</h3>
              <p className="text-sm text-muted-foreground">
                Create, download, and restore from backups
              </p>
            </div>
            <Button onClick={() => setShowCreateBackup(true)}>
              <Download className="h-4 w-4 mr-2" />
              Create Backup
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {backupJobs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No backups yet. Create your first backup to protect your data.
                      </TableCell>
                    </TableRow>
                  ) : (
                    backupJobs.map((backup) => (
                      <TableRow key={backup.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">
                              {format(new Date(backup.created_at), 'MMM d, yyyy')}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(backup.created_at), 'h:mm a')}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={backup.backup_type === 'manual' ? 'outline' : 'secondary'}>
                            {backup.backup_type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={backup.status} />
                        </TableCell>
                        <TableCell>{formatBytes(backup.file_size_bytes)}</TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {backup.profiles?.full_name || 'System'}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {backup.status === 'completed' && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleRestoreClick(backup)}
                                >
                                  <Upload className="h-4 w-4" />
                                </Button>
                                {backup.file_url && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    asChild
                                  >
                                    <a href={backup.file_url} download>
                                      <Download className="h-4 w-4" />
                                    </a>
                                  </Button>
                                )}
                              </>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => {
                                if (confirm('Delete this backup permanently?')) {
                                  deleteBackup.mutate(backup.id);
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Schedule Tab */}
        <TabsContent value="schedule" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Automated Backup Schedule
              </CardTitle>
              <CardDescription>
                Configure automatic backups to run on a schedule
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Scheduled Backups</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically create backups based on your schedule
                  </p>
                </div>
                <Switch
                  checked={backupSchedule?.is_enabled ?? false}
                  onCheckedChange={(checked) => 
                    updateSchedule.mutate({ is_enabled: checked })
                  }
                />
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select
                    value={backupSchedule?.schedule_type ?? 'weekly'}
                    onValueChange={(value) => 
                      updateSchedule.mutate({ schedule_type: value as 'daily' | 'weekly' | 'monthly' })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Retention (days)</Label>
                  <Select
                    value={String(backupSchedule?.retention_days ?? 30)}
                    onValueChange={(value) => 
                      updateSchedule.mutate({ retention_days: parseInt(value) })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7">7 days</SelectItem>
                      <SelectItem value="14">14 days</SelectItem>
                      <SelectItem value="30">30 days</SelectItem>
                      <SelectItem value="60">60 days</SelectItem>
                      <SelectItem value="90">90 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Include Audit Logs</Label>
                  <p className="text-sm text-muted-foreground">
                    Include audit trails in scheduled backups
                  </p>
                </div>
                <Switch
                  checked={backupSchedule?.include_audit_logs ?? false}
                  onCheckedChange={(checked) => 
                    updateSchedule.mutate({ include_audit_logs: checked })
                  }
                />
              </div>

              {backupSchedule?.last_run_at && (
                <div className="rounded-lg border p-4 bg-muted/50">
                  <div className="grid gap-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Last backup:</span>
                      <span>{formatDistanceToNow(new Date(backupSchedule.last_run_at))} ago</span>
                    </div>
                    {backupSchedule.next_run_at && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Next backup:</span>
                        <span>in {formatDistanceToNow(new Date(backupSchedule.next_run_at))}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Clear Data Tab */}
        <TabsContent value="clear" className="space-y-4">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Danger Zone</AlertTitle>
            <AlertDescription>
              Clearing data is irreversible. Always create a backup before proceeding.
            </AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <Trash2 className="h-5 w-5" />
                Clear / Reset Data
              </CardTitle>
              <CardDescription>
                Remove transactional data or perform a full tenant reset
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border p-4 space-y-3">
                <h4 className="font-medium">Current Data Summary</h4>
                <div className="grid gap-2 text-sm">
                  {Object.entries(dataCounts).map(([table, count]) => (
                    <div key={table} className="flex justify-between">
                      <span className="text-muted-foreground capitalize">
                        {table.replace('_', ' ')}
                      </span>
                      <span className="font-medium">{count} records</span>
                    </div>
                  ))}
                </div>
              </div>

              <Button 
                variant="destructive" 
                className="w-full"
                onClick={() => setShowClearData(true)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Clear Data...
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit Log Tab */}
        <TabsContent value="audit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Data Operations Audit Log
              </CardTitle>
              <CardDescription>
                Complete history of backup, restore, and clear operations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {/* Clear Logs */}
                  {clearLogs.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border bg-destructive/5">
                      <div className="p-2 rounded-full bg-destructive/10">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-medium">Data Cleared</p>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(log.created_at), 'MMM d, yyyy h:mm a')}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {log.clear_scope === 'full_reset' ? 'Full tenant reset' : 'Transactional data cleared'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          By: {log.profiles?.full_name || 'Unknown'}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Restore Logs */}
                  {restoreLogs.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border bg-blue-500/5">
                      <div className="p-2 rounded-full bg-blue-500/10">
                        <RefreshCw className="h-4 w-4 text-blue-500" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-medium">Data Restored</p>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(log.created_at), 'MMM d, yyyy h:mm a')}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {log.restore_mode === 'full' ? 'Full restore' : 'Partial restore'}
                          {' '}- Status: {log.status}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          By: {log.profiles?.full_name || 'Unknown'}
                        </p>
                      </div>
                    </div>
                  ))}

                  {clearLogs.length === 0 && restoreLogs.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No data operations recorded yet.
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <CreateBackupDialog
        open={showCreateBackup}
        onOpenChange={setShowCreateBackup}
      />
      <ClearDataDialog
        open={showClearData}
        onOpenChange={setShowClearData}
      />
      <RestoreDataDialog
        open={showRestore}
        onOpenChange={setShowRestore}
        backup={selectedBackup}
      />
    </div>
  );
}
