import React, { useState, useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useNotifications } from '@/hooks/useNotifications';
import { formatDistanceToNow, format } from 'date-fns';
import { Bell, Check, CheckCheck, Filter, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNavigate } from 'react-router-dom';

const MODULE_FILTERS = [
  { value: 'all', label: 'All Modules' },
  { value: 'sales', label: 'Sales' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'hr', label: 'HR' },
  { value: 'purchase', label: 'Purchase' },
  { value: 'general', label: 'General' },
];

const TYPE_FILTERS = [
  { value: 'all', label: 'All Types' },
  { value: 'task_assigned', label: 'Task Assigned' },
  { value: 'task_updated', label: 'Task Updated' },
  { value: 'task_overdue', label: 'Task Overdue' },
  { value: 'task_deadline', label: 'Deadline' },
  { value: 'lead_assigned', label: 'Lead Assigned' },
  { value: 'deal_updated', label: 'Deal Updated' },
  { value: 'deal_closed', label: 'Deal Closed' },
  { value: 'purchase_approved', label: 'Purchase' },
  { value: 'hr_update', label: 'HR Update' },
  { value: 'sla_warning', label: 'SLA Warning' },
  { value: 'sla_breach', label: 'SLA Breach' },
  { value: 'reminder', label: 'Reminder' },
];

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'task_assigned': return '📋';
    case 'task_updated': return '🔄';
    case 'task_overdue': return '⏰';
    case 'task_deadline': return '⚡';
    case 'task_comment': return '💬';
    case 'lead_assigned': return '👤';
    case 'deal_updated': return '📊';
    case 'deal_closed': return '🎉';
    case 'purchase_approved': return '🛒';
    case 'hr_update': return '👥';
    case 'invoice_update': return '💰';
    case 'sla_warning': return '⚠️';
    case 'sla_breach': return '🚨';
    case 'wrong_commitment': return '❌';
    case 'target_met': return '🎯';
    case 'reminder': return '🔔';
    default: return '📢';
  }
};

const getModuleBadgeVariant = (module: string) => {
  switch (module) {
    case 'sales': return 'default';
    case 'delivery': return 'secondary';
    case 'hr': return 'outline';
    case 'purchase': return 'destructive';
    default: return 'outline';
  }
};

const getEntityRoute = (entityType: string | null, entityId: string | null): string | null => {
  if (!entityType || !entityId) return null;
  switch (entityType) {
    case 'task': return `/tasks/${entityId}`;
    case 'lead': return `/leads`;
    case 'closure': return `/closures`;
    case 'purchase_request': return `/purchase/requests`;
    case 'purchase_activity': return `/purchase/tasks`;
    case 'hr_activity': return `/hr/activities`;
    case 'delivery_sla': return `/delivery`;
    default: return null;
  }
};

const NotificationCenter = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [tab, setTab] = useState('all');

  const filtered = useMemo(() => {
    let items = [...notifications];

    if (tab === 'unread') items = items.filter(n => !n.is_read);
    if (tab === 'high') items = items.filter(n => (n as any).priority === 'high');

    if (moduleFilter !== 'all') {
      items = items.filter(n => (n as any).module_source === moduleFilter);
    }
    if (typeFilter !== 'all') {
      items = items.filter(n => n.notification_type === typeFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(n =>
        n.title?.toLowerCase().includes(q) || n.message?.toLowerCase().includes(q)
      );
    }
    return items;
  }, [notifications, tab, moduleFilter, typeFilter, searchQuery]);

  const handleClick = (notif: any) => {
    if (!notif.is_read) markAsRead.mutate(notif.id);
    const route = getEntityRoute(notif.related_entity_type, notif.related_entity_id);
    if (route) navigate(route);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Bell className="h-7 w-7" /> Notification Center
            </h1>
            <p className="text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread notifications` : 'All caught up!'}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" onClick={() => markAllAsRead.mutate()}>
              <CheckCheck className="h-4 w-4 mr-2" /> Mark All Read
            </Button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={moduleFilter} onValueChange={setModuleFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Module" />
            </SelectTrigger>
            <SelectContent>
              {MODULE_FILTERS.map(f => (
                <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              {TYPE_FILTERS.map(f => (
                <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="all">All ({notifications.length})</TabsTrigger>
            <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
            <TabsTrigger value="high">High Priority</TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="mt-4">
            <Card>
              <CardContent className="p-0">
                <ScrollArea className="h-[calc(100vh-340px)]">
                  {filtered.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground">
                      <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>No notifications found</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {filtered.map(notif => {
                        const n = notif as any;
                        return (
                          <div
                            key={n.id}
                            className={`flex items-start gap-3 p-4 cursor-pointer transition-colors hover:bg-muted/50 ${
                              !n.is_read ? 'bg-primary/5' : ''
                            }`}
                            onClick={() => handleClick(n)}
                          >
                            <span className="text-xl mt-0.5">{getNotificationIcon(n.notification_type)}</span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="font-medium text-sm">{n.title}</span>
                                {!n.is_read && <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0" />}
                                {n.priority === 'high' && (
                                  <Badge variant="destructive" className="text-[10px] px-1 py-0">High</Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground line-clamp-2">{n.message}</p>
                              <div className="flex items-center gap-2 mt-1">
                                {n.module_source && n.module_source !== 'general' && (
                                  <Badge variant={getModuleBadgeVariant(n.module_source) as any} className="text-[10px] px-1.5 py-0 capitalize">
                                    {n.module_source}
                                  </Badge>
                                )}
                                <span className="text-xs text-muted-foreground">
                                  {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                                </span>
                              </div>
                            </div>
                            {!n.is_read && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 flex-shrink-0"
                                onClick={e => {
                                  e.stopPropagation();
                                  markAsRead.mutate(n.id);
                                }}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default NotificationCenter;
