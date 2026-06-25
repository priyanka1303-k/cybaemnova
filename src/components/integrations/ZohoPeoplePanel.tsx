import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Link2, CheckCircle2, AlertCircle, Download, Upload, RefreshCw, Unplug, ExternalLink } from 'lucide-react';
import { useZohoPeopleSync, ZohoDataCenter } from '@/hooks/useZohoPeopleSync';
import { formatDistanceToNow } from 'date-fns';

const DC_OPTIONS: { value: ZohoDataCenter; label: string }[] = [
  { value: 'com', label: 'United States (.com)' },
  { value: 'in', label: 'India (.in)' },
  { value: 'eu', label: 'Europe (.eu)' },
  { value: 'com.au', label: 'Australia (.com.au)' },
];

export const ZohoPeoplePanel: React.FC = () => {
  const { connection, isLoading, logs, saveCredentials, startOAuth, testConnection, runSync, updateSettings, disconnect } = useZohoPeopleSync();

  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [dataCenter, setDataCenter] = useState<ZohoDataCenter>('com');

  useEffect(() => {
    if (connection) {
      setClientId(connection.client_id || '');
      setClientSecret(connection.client_secret || '');
      setDataCenter(connection.data_center);
    }
  }, [connection]);

  const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
  const redirectUri = `${supabaseUrl}/functions/v1/zoho-people-oauth-callback`;
  const isConnected = !!connection?.refresh_token && connection?.connection_status === 'connected';

  if (isLoading) return <div className="flex items-center justify-center p-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-4">
      {/* Connection card */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                Zoho People Connection
                {isConnected ? (
                  <Badge variant="default" className="gap-1"><CheckCircle2 className="h-3 w-3" /> Connected</Badge>
                ) : (
                  <Badge variant="secondary">Not connected</Badge>
                )}
              </CardTitle>
              <CardDescription>Two-way sync of employees and attendance with Zoho People</CardDescription>
            </div>
            {isConnected && (
              <Button variant="outline" size="sm" onClick={() => connection && disconnect.mutate(connection.id)}>
                <Unplug className="h-3.5 w-3.5 mr-1" /> Disconnect
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Create an OAuth client in <a className="underline" href="https://api-console.zoho.in" target="_blank" rel="noreferrer">Zoho API Console (India) <ExternalLink className="inline h-3 w-3" /></a> (Server-based Apps).
              Use this Redirect URI: <code className="bg-muted px-1 rounded text-[11px]">{redirectUri}</code>
            </AlertDescription>
          </Alert>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Client ID</Label>
              <Input value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="1000.XXXXXXXX" />
            </div>
            <div>
              <Label>Client Secret</Label>
              <Input type="password" value={clientSecret} onChange={(e) => setClientSecret(e.target.value)} placeholder="••••••••" />
            </div>
            <div>
              <Label>Data Center</Label>
              <Select value={dataCenter} onValueChange={(v) => setDataCenter(v as ZohoDataCenter)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DC_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={async () => {
                const id = await saveCredentials.mutateAsync({ client_id: clientId, client_secret: clientSecret, data_center: dataCenter });
                if (id && clientId) startOAuth(id, dataCenter, clientId);
              }}
              disabled={!clientId || !clientSecret || saveCredentials.isPending}
            >
              {saveCredentials.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Link2 className="h-4 w-4 mr-1" />}
              {isConnected ? 'Reconnect' : 'Save & Connect'}
            </Button>
            {connection && (
              <Button variant="outline" onClick={() => testConnection.mutate(connection.id)} disabled={testConnection.isPending || !connection.refresh_token}>
                {testConnection.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />}
                Test Connection
              </Button>
            )}
          </div>

          {connection?.last_error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">{connection.last_error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Sync controls — only if connected */}
      {isConnected && connection && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sync Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Auto-sync Employees</Label>
                  <p className="text-xs text-muted-foreground">Periodically pull employee changes from Zoho</p>
                </div>
                <Switch checked={connection.auto_sync_employees} onCheckedChange={(v) => updateSettings.mutate({ auto_sync_employees: v })} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <Label>Auto-sync Attendance</Label>
                  <p className="text-xs text-muted-foreground">Pull daily attendance records</p>
                </div>
                <Switch checked={connection.auto_sync_attendance} onCheckedChange={(v) => updateSettings.mutate({ auto_sync_attendance: v })} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Manual Sync</CardTitle>
              <CardDescription className="text-xs">
                {connection.last_employee_sync_at && <>Last employee sync: {formatDistanceToNow(new Date(connection.last_employee_sync_at), { addSuffix: true })} • </>}
                {connection.last_attendance_sync_at && <>Last attendance sync: {formatDistanceToNow(new Date(connection.last_attendance_sync_at), { addSuffix: true })}</>}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => runSync.mutate({ connectionId: connection.id, mode: 'employees', direction: 'pull' })} disabled={runSync.isPending}>
                <Download className="h-3.5 w-3.5 mr-1" /> Pull Employees
              </Button>
              <Button size="sm" variant="outline" onClick={() => runSync.mutate({ connectionId: connection.id, mode: 'employees', direction: 'push' })} disabled={runSync.isPending}>
                <Upload className="h-3.5 w-3.5 mr-1" /> Push Employees
              </Button>
              <Button size="sm" variant="outline" onClick={() => runSync.mutate({ connectionId: connection.id, mode: 'attendance', direction: 'pull', sinceDays: 7 })} disabled={runSync.isPending}>
                <Download className="h-3.5 w-3.5 mr-1" /> Pull Attendance (7d)
              </Button>
              <Button size="sm" variant="outline" onClick={() => runSync.mutate({ connectionId: connection.id, mode: 'leave_types', direction: 'pull' })} disabled={runSync.isPending}>
                <Download className="h-3.5 w-3.5 mr-1" /> Pull Leave Types
              </Button>
              <Button size="sm" variant="outline" onClick={() => runSync.mutate({ connectionId: connection.id, mode: 'leave', direction: 'pull' })} disabled={runSync.isPending}>
                <Download className="h-3.5 w-3.5 mr-1" /> Pull Leave Requests
              </Button>
              <Button size="sm" variant="outline" onClick={() => runSync.mutate({ connectionId: connection.id, mode: 'leave', direction: 'push' })} disabled={runSync.isPending}>
                <Upload className="h-3.5 w-3.5 mr-1" /> Push Approved Leave
              </Button>
              <Button size="sm" variant="outline" onClick={() => runSync.mutate({ connectionId: connection.id, mode: 'shifts', direction: 'pull' })} disabled={runSync.isPending}>
                <Download className="h-3.5 w-3.5 mr-1" /> Pull Shifts
              </Button>
              <Button size="sm" variant="outline" onClick={() => runSync.mutate({ connectionId: connection.id, mode: 'holidays', direction: 'pull' })} disabled={runSync.isPending}>
                <Download className="h-3.5 w-3.5 mr-1" /> Pull Holidays
              </Button>
              <Button size="sm" onClick={() => runSync.mutate({ connectionId: connection.id, mode: 'all', direction: 'both' })} disabled={runSync.isPending}>
                {runSync.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 mr-1" />} Sync Everything
              </Button>
            </CardContent>
          </Card>


          <Card>
            <CardHeader><CardTitle className="text-base">Recent Sync Activity</CardTitle></CardHeader>
            <CardContent className="p-0">
              {logs.length === 0 ? (
                <p className="text-sm text-muted-foreground p-6 text-center">No sync runs yet</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>When</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Direction</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Processed</TableHead>
                      <TableHead className="text-right">Created</TableHead>
                      <TableHead className="text-right">Updated</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map(l => (
                      <TableRow key={l.id}>
                        <TableCell className="text-xs">{formatDistanceToNow(new Date(l.started_at), { addSuffix: true })}</TableCell>
                        <TableCell className="capitalize text-xs">{l.entity_type}</TableCell>
                        <TableCell className="capitalize text-xs">{l.direction}</TableCell>
                        <TableCell>
                          <Badge variant={l.status === 'success' ? 'default' : 'destructive'} className="text-[10px]">{l.status}</Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs">{l.records_processed}</TableCell>
                        <TableCell className="text-right text-xs">{l.records_created}</TableCell>
                        <TableCell className="text-right text-xs">{l.records_updated}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default ZohoPeoplePanel;
