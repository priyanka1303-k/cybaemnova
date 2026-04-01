import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bell, Mail, MessageSquare, Send, Search, Filter, Settings2, Users, Shield, TestTube } from 'lucide-react';
import { useAdminNotificationSettings, ADMIN_NOTIFICATION_CATALOG, ALL_ROLES } from '@/hooks/useAdminNotificationSettings';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

const MODULES = [...new Set(ADMIN_NOTIFICATION_CATALOG.map(n => n.module))];

const AdminNotificationManager: React.FC = () => {
  const { tenantId } = useAuth();
  const { settings, isLoading, getSetting, upsertSetting, sendTestNotification } = useAdminNotificationSettings(tenantId);
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rolesDialogOpen, setRolesDialogOpen] = useState(false);
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<typeof ADMIN_NOTIFICATION_CATALOG[0] | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [testUserId, setTestUserId] = useState('');

  // Fetch tenant users for the test dialog
  const { data: tenantUsers = [] } = useQuery({
    queryKey: ['tenant-users-for-test', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .order('full_name');
      return data || [];
    },
    enabled: !!tenantId,
  });

  const filteredCatalog = useMemo(() => {
    return ADMIN_NOTIFICATION_CATALOG.filter(n => {
      if (moduleFilter !== 'all' && n.module !== moduleFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return n.label.toLowerCase().includes(q) || n.description.toLowerCase().includes(q) || n.module.toLowerCase().includes(q);
      }
      return true;
    });
  }, [moduleFilter, searchQuery]);

  const groupedCatalog = useMemo(() => {
    const groups: Record<string, typeof ADMIN_NOTIFICATION_CATALOG> = {};
    filteredCatalog.forEach(n => {
      if (!groups[n.module]) groups[n.module] = [];
      groups[n.module].push(n);
    });
    return groups;
  }, [filteredCatalog]);

  const getEffectiveSetting = (eventKey: string) => {
    const dbSetting = getSetting(eventKey);
    const catalog = ADMIN_NOTIFICATION_CATALOG.find(c => c.key === eventKey);
    return {
      email_enabled: dbSetting?.email_enabled ?? true,
      in_app_enabled: dbSetting?.in_app_enabled ?? true,
      whatsapp_enabled: dbSetting?.whatsapp_enabled ?? false,
      is_mandatory: dbSetting?.is_mandatory ?? false,
      notify_all_users: dbSetting?.notify_all_users ?? false,
      notify_roles: dbSetting?.notify_roles ?? catalog?.defaultRoles ?? [],
    };
  };

  const handleToggle = (eventKey: string, field: string, value: boolean) => {
    const catalog = ADMIN_NOTIFICATION_CATALOG.find(c => c.key === eventKey);
    upsertSetting.mutate({
      event_type: eventKey,
      updates: {
        [field]: value,
        module: catalog?.module || 'system',
        description: catalog?.description,
      } as any,
    });
  };

  const openRolesDialog = (event: typeof ADMIN_NOTIFICATION_CATALOG[0]) => {
    setSelectedEvent(event);
    const effective = getEffectiveSetting(event.key);
    setSelectedRoles(effective.notify_roles);
    setRolesDialogOpen(true);
  };

  const saveRoles = () => {
    if (!selectedEvent) return;
    upsertSetting.mutate({
      event_type: selectedEvent.key,
      updates: {
        notify_roles: selectedRoles,
        module: selectedEvent.module,
        description: selectedEvent.description,
      } as any,
    });
    setRolesDialogOpen(false);
  };

  const openTestDialog = (event: typeof ADMIN_NOTIFICATION_CATALOG[0]) => {
    setSelectedEvent(event);
    setTestUserId('');
    setTestDialogOpen(true);
  };

  const handleSendTest = () => {
    if (!selectedEvent || !testUserId) return;
    const user = tenantUsers.find(u => u.id === testUserId);
    if (!user) return;
    sendTestNotification.mutate({
      event_type: selectedEvent.key,
      recipient_email: user.email || '',
      recipient_name: user.full_name || '',
      recipient_user_id: user.id,
      module: selectedEvent.module,
      title: selectedEvent.label,
    });
    setTestDialogOpen(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const moduleColorMap: Record<string, string> = {
    Sales: 'bg-blue-500/10 text-blue-700 border-blue-200',
    Prospects: 'bg-cyan-500/10 text-cyan-700 border-cyan-200',
    Tasks: 'bg-red-500/10 text-red-700 border-red-200',
    HR: 'bg-emerald-500/10 text-emerald-700 border-emerald-200',
    Marketing: 'bg-purple-500/10 text-purple-700 border-purple-200',
    Delivery: 'bg-teal-500/10 text-teal-700 border-teal-200',
    Purchase: 'bg-amber-500/10 text-amber-700 border-amber-200',
    'IT Operations': 'bg-orange-500/10 text-orange-700 border-orange-200',
    System: 'bg-slate-500/10 text-slate-700 border-slate-200',
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings2 className="h-5 w-5" />
                Email Notification Management
              </CardTitle>
              <CardDescription>
                Configure which notifications are sent, to which roles, and test them
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search notifications..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-[220px]"
                />
              </div>
              <Select value={moduleFilter} onValueChange={setModuleFilter}>
                <SelectTrigger className="w-[160px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Modules" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Modules</SelectItem>
                  {MODULES.map(m => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Table Header */}
          <div className="grid grid-cols-[1fr,80px,80px,80px,80px,100px,80px] gap-2 px-4 py-2.5 bg-muted rounded-t-md text-xs font-semibold text-muted-foreground">
            <span>Notification</span>
            <span className="text-center flex items-center justify-center gap-1"><Bell className="h-3.5 w-3.5" /> In-App</span>
            <span className="text-center flex items-center justify-center gap-1"><Mail className="h-3.5 w-3.5" /> Email</span>
            <span className="text-center flex items-center justify-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> WA</span>
            <span className="text-center flex items-center justify-center gap-1"><Shield className="h-3.5 w-3.5" /> Must</span>
            <span className="text-center flex items-center justify-center gap-1"><Users className="h-3.5 w-3.5" /> Roles</span>
            <span className="text-center flex items-center justify-center gap-1"><TestTube className="h-3.5 w-3.5" /> Test</span>
          </div>

          {/* Grouped Notifications */}
          <ScrollArea className="max-h-[600px]">
            {Object.entries(groupedCatalog).map(([module, items]) => (
              <div key={module}>
                <div className="px-4 py-2 bg-muted/40 border-b">
                  <Badge variant="outline" className={moduleColorMap[module] || 'bg-muted'}>
                    {module}
                  </Badge>
                </div>
                {items.map((item) => {
                  const effective = getEffectiveSetting(item.key);
                  return (
                    <div
                      key={item.key}
                      className="grid grid-cols-[1fr,80px,80px,80px,80px,100px,80px] gap-2 px-4 py-3 border-b items-center hover:bg-muted/20 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-medium">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                      </div>
                      <div className="flex justify-center">
                        <Switch
                          checked={effective.in_app_enabled}
                          onCheckedChange={(v) => handleToggle(item.key, 'in_app_enabled', v)}
                        />
                      </div>
                      <div className="flex justify-center">
                        <Switch
                          checked={effective.email_enabled}
                          onCheckedChange={(v) => handleToggle(item.key, 'email_enabled', v)}
                        />
                      </div>
                      <div className="flex justify-center">
                        <Switch
                          checked={effective.whatsapp_enabled}
                          onCheckedChange={(v) => handleToggle(item.key, 'whatsapp_enabled', v)}
                        />
                      </div>
                      <div className="flex justify-center">
                        <Switch
                          checked={effective.is_mandatory}
                          onCheckedChange={(v) => handleToggle(item.key, 'is_mandatory', v)}
                        />
                      </div>
                      <div className="flex justify-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs h-7 px-2"
                          onClick={() => openRolesDialog(item)}
                        >
                          {effective.notify_roles.length > 0 ? (
                            <Badge variant="secondary" className="text-[10px]">
                              {effective.notify_roles.length} roles
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">Set</span>
                          )}
                        </Button>
                      </div>
                      <div className="flex justify-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => openTestDialog(item)}
                          title="Send test notification"
                        >
                          <Send className="h-3.5 w-3.5 text-primary" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Roles Selection Dialog */}
      <Dialog open={rolesDialogOpen} onOpenChange={setRolesDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Notify Roles — {selectedEvent?.label}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground mb-3">
            Select which roles should receive this notification:
          </p>
          <ScrollArea className="max-h-[350px] pr-4">
            <div className="space-y-2">
              {ALL_ROLES.map(role => (
                <label
                  key={role.key}
                  className="flex items-center gap-3 p-2 rounded-md hover:bg-muted cursor-pointer"
                >
                  <Checkbox
                    checked={selectedRoles.includes(role.key)}
                    onCheckedChange={(v) => {
                      setSelectedRoles(prev =>
                        v ? [...prev, role.key] : prev.filter(r => r !== role.key)
                      );
                    }}
                  />
                  <span className="text-sm">{role.label}</span>
                </label>
              ))}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRolesDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveRoles} disabled={upsertSetting.isPending}>
              {upsertSetting.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Roles
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test Notification Dialog */}
      <Dialog open={testDialogOpen} onOpenChange={setTestDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TestTube className="h-5 w-5 text-primary" />
              Test Notification — {selectedEvent?.label}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Send test to</Label>
              <Select value={testUserId} onValueChange={setTestUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a user..." />
                </SelectTrigger>
                <SelectContent>
                  {tenantUsers.map(u => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.full_name || u.email} {u.email ? `(${u.email})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              A test email and in-app notification will be sent to the selected user with a [TEST] prefix.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTestDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSendTest} disabled={!testUserId || sendTestNotification.isPending}>
              {sendTestNotification.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              Send Test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminNotificationManager;
