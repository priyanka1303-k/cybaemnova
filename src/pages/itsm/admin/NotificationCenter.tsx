import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Mail, Users, History, Eye } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

const ROLES = [
  'client', 'requester', 'company_admin', 'assigned_engineer', 'team_lead',
  'service_manager', 'account_manager', 'dept_head', 'approver', 'all_assignees',
] as const;

export default function NotificationCenter() {
  const [previewTpl, setPreviewTpl] = useState<any>(null);
  const qc = useQueryClient();

  const templates = useQuery({
    queryKey: ['itsm-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('itsm_email_templates')
        .select('*').order('event_key');
      if (error) throw error;
      return data || [];
    },
  });

  const routing = useQuery({
    queryKey: ['itsm-routing'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('itsm_notification_routing')
        .select('*').order('event_key');
      if (error) throw error;
      return data || [];
    },
  });

  const logs = useQuery({
    queryKey: ['itsm-notif-log'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('itsm_notification_log')
        .select('*').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return data || [];
    },
  });

  const toggleTpl = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase
        .from('itsm_email_templates').update({ enabled }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['itsm-templates'] }),
  });

  // Group routing by event
  const eventKeys = Array.from(new Set((routing.data || []).map(r => r.event_key))).sort();

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">ITSM Notification Center</h1>
        <p className="text-muted-foreground mt-1">
          Manage email templates, routing matrix, and view the audit log of every notification sent.
        </p>
      </div>

      <Tabs defaultValue="templates">
        <TabsList>
          <TabsTrigger value="templates"><Mail className="h-4 w-4 mr-2" />Templates</TabsTrigger>
          <TabsTrigger value="routing"><Users className="h-4 w-4 mr-2" />Routing Matrix</TabsTrigger>
          <TabsTrigger value="log"><History className="h-4 w-4 mr-2" />Audit Log</TabsTrigger>
        </TabsList>

        {/* Templates */}
        <TabsContent value="templates" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Email Templates ({templates.data?.length || 0})</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead className="w-24">Enabled</TableHead>
                  <TableHead className="w-24">Preview</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {(templates.data || []).map((t: any) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono text-xs">{t.event_key}</TableCell>
                      <TableCell>{t.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-md truncate">{t.subject}</TableCell>
                      <TableCell>
                        <Switch
                          checked={t.enabled}
                          onCheckedChange={(v) => toggleTpl.mutate({ id: t.id, enabled: v })}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => setPreviewTpl(t)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Routing Matrix */}
        <TabsContent value="routing" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Routing Matrix</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-auto">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Event</TableHead>
                    {ROLES.map(r => <TableHead key={r} className="text-center text-xs">{r}</TableHead>)}
                  </TableRow></TableHeader>
                  <TableBody>
                    {eventKeys.map(ek => (
                      <TableRow key={ek}>
                        <TableCell className="font-mono text-xs">{ek}</TableCell>
                        {ROLES.map(role => {
                          const rules = (routing.data || []).filter(r => r.event_key === ek && r.recipient_role === role);
                          return (
                            <TableCell key={role} className="text-center">
                              {rules.length === 0 ? <span className="text-muted-foreground">—</span> : (
                                <div className="flex flex-col gap-1 items-center">
                                  {rules.map(r => (
                                    <Badge key={r.id} variant={r.enabled ? 'default' : 'outline'} className="text-xs">
                                      {r.channel}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit log */}
        <TabsContent value="log" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Notification Audit Log (latest 200)</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {(logs.data || []).map((l: any) => (
                    <TableRow key={l.id}>
                      <TableCell className="text-xs">{new Date(l.created_at).toLocaleString()}</TableCell>
                      <TableCell className="font-mono text-xs">{l.event_key}</TableCell>
                      <TableCell><Badge variant="outline">{l.channel}</Badge></TableCell>
                      <TableCell className="text-sm">{l.recipient_email || l.recipient_user_id?.slice(0, 8) || '-'}</TableCell>
                      <TableCell className="text-xs">{l.recipient_role}</TableCell>
                      <TableCell>
                        <Badge variant={l.status === 'sent' ? 'default' : l.status === 'failed' ? 'destructive' : 'secondary'}>
                          {l.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Preview dialog */}
      <Dialog open={!!previewTpl} onOpenChange={(o) => !o && setPreviewTpl(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{previewTpl?.name}</DialogTitle>
          </DialogHeader>
          <div className="text-xs text-muted-foreground mb-2">Subject: {previewTpl?.subject}</div>
          <div
            className="border rounded p-4 bg-background"
            dangerouslySetInnerHTML={{ __html: previewTpl?.html_body || '' }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
