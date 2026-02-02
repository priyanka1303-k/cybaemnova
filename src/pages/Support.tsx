import { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  useServiceWorkItems, 
  useWorkItemComments,
  ServiceWorkItem, 
  WorkItemType, 
  WorkItemStatus, 
  WorkItemPriority,
  WORK_ITEM_TYPE_LABELS,
  WORK_ITEM_STATUS_LABELS,
} from '@/hooks/useServiceWorkItems';
import { useClients } from '@/hooks/useClients';
import { useUsers } from '@/hooks/useUsers';
import { useServices } from '@/hooks/useServices';
import { ItilSeverity, SEVERITY_LABELS, useItilGovernance } from '@/hooks/useItilGovernance';
import { SeveritySelector, SeverityBadge } from '@/components/support/SeveritySelector';
import { RcaForm } from '@/components/support/RcaForm';
import { CsatSurveyWidget, CsatAnalyticsCard } from '@/components/support/CsatSurveyWidget';
import { ItilDashboardStats, SeverityDistributionCard } from '@/components/support/ItilDashboardStats';
import { EscalationMatrixConfig } from '@/components/support/EscalationMatrixConfig';
import { RenewalBlocksCard } from '@/components/support/RenewalBlocksCard';
import { 
  Plus, Search, MessageSquare, Clock, AlertCircle, CheckCircle2, Send,
  AlertTriangle, Zap, ListTodo, Briefcase, Headphones, CalendarClock,
  ArrowUpRight, User, Building2, Timer, Flag, Settings2, FileWarning
} from 'lucide-react';
import { format, formatDistanceToNow, differenceInHours } from 'date-fns';

const Support = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [statusFilter, setStatusFilter] = useState<WorkItemStatus[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<WorkItemPriority[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ServiceWorkItem | null>(null);
  const [newComment, setNewComment] = useState('');
  const [newItem, setNewItem] = useState({
    title: '',
    description: '',
    work_item_type: 'support_issue' as WorkItemType,
    linked_client_id: '',
    service_id: '',
    priority: 'medium' as WorkItemPriority,
    assigned_to: '',
    sla_hours: 24,
    severity: 'sev_4' as ItilSeverity,
  });
  
  const { getSlaForSeverity } = useItilGovernance();

  // Determine types filter based on tab
  const getTypesForTab = (): WorkItemType[] | undefined => {
    switch (activeTab) {
      case 'support': return ['support_issue', 'client_request'];
      case 'delivery': return ['delivery_task', 'sla_milestone'];
      case 'escalated': return undefined; // Will filter by is_escalated
      case 'sla_risk': return undefined; // Will filter by sla_risk
      default: return undefined;
    }
  };

  const { workItems, isLoading, stats, createWorkItem, updateWorkItem, resolveWorkItem, escalateWorkItem } = useServiceWorkItems({
    types: getTypesForTab(),
    statuses: statusFilter.length > 0 ? statusFilter : 
              activeTab === 'escalated' ? ['escalated'] :
              undefined,
    priorities: priorityFilter.length > 0 ? priorityFilter : undefined,
    slaRisk: activeTab === 'sla_risk' ? ['at_risk', 'breached'] : undefined,
    searchQuery,
  });
  
  const { clients = [] } = useClients();
  const { users } = useUsers();
  const { services } = useServices();
  const { comments, addComment } = useWorkItemComments(selectedItem?.id || '');

  const handleCreateItem = () => {
    createWorkItem.mutate({
      ...newItem,
      sla_hours: getSlaForSeverity(newItem.severity),
    } as any, {
      onSuccess: () => {
        setIsCreateOpen(false);
        setNewItem({
          title: '',
          description: '',
          work_item_type: 'support_issue',
          linked_client_id: '',
          service_id: '',
          priority: 'medium',
          assigned_to: '',
          sla_hours: 24,
          severity: 'sev_4',
        });
      },
    });
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    addComment.mutate({ content: newComment }, {
      onSuccess: () => setNewComment(''),
    });
  };

  const getPriorityColor = (priority: WorkItemPriority) => {
    switch (priority) {
      case 'critical': return 'destructive';
      case 'high': return 'default';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
    }
  };

  const getStatusIcon = (status: WorkItemStatus, isEscalated?: boolean) => {
    if (isEscalated) return <AlertTriangle className="h-4 w-4 text-red-500" />;
    switch (status) {
      case 'completed': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'in_progress': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'waiting': return <MessageSquare className="h-4 w-4 text-yellow-500" />;
      case 'escalated': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default: return <ListTodo className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getTypeIcon = (type: WorkItemType) => {
    switch (type) {
      case 'support_issue': return <Headphones className="h-4 w-4" />;
      case 'delivery_task': return <Briefcase className="h-4 w-4" />;
      case 'sla_milestone': return <CalendarClock className="h-4 w-4" />;
      case 'client_request': return <User className="h-4 w-4" />;
      case 'internal_followup': return <ArrowUpRight className="h-4 w-4" />;
    }
  };

  const getSlaTimeRemaining = (deadline?: string) => {
    if (!deadline) return null;
    const deadlineDate = new Date(deadline);
    const now = new Date();
    const hoursRemaining = differenceInHours(deadlineDate, now);
    
    if (hoursRemaining < 0) return { text: 'Breached', color: 'text-red-500', percent: 0 };
    if (hoursRemaining <= 4) return { text: `${hoursRemaining}h left`, color: 'text-red-500', percent: 10 };
    if (hoursRemaining <= 12) return { text: `${hoursRemaining}h left`, color: 'text-amber-500', percent: 30 };
    return { text: `${hoursRemaining}h left`, color: 'text-green-500', percent: Math.min(100, hoursRemaining * 4) };
  };

  // Calculate SLA compliance percentage
  const slaCompliance = stats.total > 0 
    ? Math.round(((stats.total - stats.breached) / stats.total) * 100) 
    : 100;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Service Execution</h1>
            <p className="text-muted-foreground">Unified support, tasks, and delivery management</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" /> New Work Item
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Work Item</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Type</Label>
                  <Select
                    value={newItem.work_item_type}
                    onValueChange={(v) => setNewItem({ ...newItem, work_item_type: v as WorkItemType })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="support_issue">Support Issue</SelectItem>
                      <SelectItem value="delivery_task">Delivery Task</SelectItem>
                      <SelectItem value="client_request">Client Request</SelectItem>
                      <SelectItem value="internal_followup">Internal Follow-up</SelectItem>
                      <SelectItem value="sla_milestone">SLA Milestone</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Title</Label>
                  <Input
                    value={newItem.title}
                    onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
                    placeholder="Brief description of the work item"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={newItem.description}
                    onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                    placeholder="Detailed explanation"
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Client</Label>
                    <Select
                      value={newItem.linked_client_id}
                      onValueChange={(v) => setNewItem({ ...newItem, linked_client_id: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select client" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map((client) => (
                          <SelectItem key={client.id} value={client.id}>
                            {client.business_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Service</Label>
                    <Select
                      value={newItem.service_id}
                      onValueChange={(v) => setNewItem({ ...newItem, service_id: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select service" />
                      </SelectTrigger>
                      <SelectContent>
                        {services.map((service) => (
                          <SelectItem key={service.id} value={service.id}>
                            {service.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {/* ITIL Severity */}
                <div>
                  <Label>Severity (ITIL)</Label>
                  <SeveritySelector
                    value={newItem.severity}
                    onChange={(v) => setNewItem({ 
                      ...newItem, 
                      severity: v,
                      sla_hours: getSlaForSeverity(v)
                    })}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    SLA: {getSlaForSeverity(newItem.severity)} hours
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Priority</Label>
                    <Select
                      value={newItem.priority}
                      onValueChange={(v) => setNewItem({ ...newItem, priority: v as WorkItemPriority })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Assign To</Label>
                    <Select
                      value={newItem.assigned_to}
                      onValueChange={(v) => setNewItem({ ...newItem, assigned_to: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button 
                  onClick={handleCreateItem} 
                  disabled={!newItem.title || createWorkItem.isPending}
                  className="w-full"
                >
                  Create Work Item
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* ITIL Dashboard Stats */}
        <ItilDashboardStats />

        {/* Main Tabbed Interface */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <TabsList>
              <TabsTrigger value="all" className="gap-1.5">
                <ListTodo className="h-3.5 w-3.5" />
                All Items
              </TabsTrigger>
              <TabsTrigger value="support" className="gap-1.5">
                <Headphones className="h-3.5 w-3.5" />
                Support
              </TabsTrigger>
              <TabsTrigger value="delivery" className="gap-1.5">
                <Briefcase className="h-3.5 w-3.5" />
                Delivery
              </TabsTrigger>
              <TabsTrigger value="sla_risk" className="gap-1.5">
                <Timer className="h-3.5 w-3.5" />
                SLA At Risk
                {stats.atRisk > 0 && (
                  <Badge variant="destructive" className="ml-1 h-5 text-[10px]">{stats.atRisk}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="escalated" className="gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Escalated
                {stats.escalated > 0 && (
                  <Badge variant="destructive" className="ml-1 h-5 text-[10px]">{stats.escalated}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="analytics" className="gap-1.5">
                <Settings2 className="h-3.5 w-3.5" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="config" className="gap-1.5">
                <FileWarning className="h-3.5 w-3.5" />
                Config
              </TabsTrigger>
            </TabsList>

            {/* Filters */}
            <div className="flex gap-2 items-center">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-48"
                />
              </div>
              <Select
                value={statusFilter[0] || 'all'}
                onValueChange={(v) => setStatusFilter(v === 'all' ? [] : [v as WorkItemStatus])}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="waiting">Waiting</SelectItem>
                  <SelectItem value="escalated">Escalated</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={priorityFilter[0] || 'all'}
                onValueChange={(v) => setPriorityFilter(v === 'all' ? [] : [v as WorkItemPriority])}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Work Items List - for main tabs */}
          {(activeTab !== 'analytics' && activeTab !== 'config') && (
            <Card>
              <CardContent className="pt-6">
                {isLoading ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Clock className="h-8 w-8 mx-auto mb-2 animate-spin" />
                    Loading work items...
                  </div>
                ) : workItems.length === 0 ? (
                  <div className="text-center py-12">
                    <ListTodo className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                    <p className="text-muted-foreground">No work items found</p>
                    <p className="text-sm text-muted-foreground mt-1">Create a new work item to get started</p>
                    <Button variant="outline" className="mt-4" onClick={() => setIsCreateOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" /> Create Work Item
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {workItems.map((item) => {
                      const slaInfo = getSlaTimeRemaining(item.sla_deadline);
                      const itemSeverity = (item as any).severity as ItilSeverity | undefined;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                          onClick={() => setSelectedItem(item)}
                        >
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className="shrink-0">
                              {getStatusIcon(item.status, item.is_escalated)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-mono text-muted-foreground">{item.work_item_number}</span>
                                {itemSeverity && <SeverityBadge severity={itemSeverity} />}
                                <Badge variant="outline" className="text-[10px] gap-1">
                                  {getTypeIcon(item.work_item_type)}
                                  {WORK_ITEM_TYPE_LABELS[item.work_item_type]}
                                </Badge>
                                <h3 className="font-medium truncate">{item.title}</h3>
                              </div>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <Badge variant={getPriorityColor(item.priority)} className="text-[10px]">
                                  {item.priority}
                                </Badge>
                                {item.sla_breached && (
                                  <Badge variant="destructive" className="text-[10px]">SLA Breached</Badge>
                                )}
                                {item.sla_risk === 'at_risk' && !item.sla_breached && (
                                  <Badge variant="secondary" className="text-[10px]">At Risk</Badge>
                                )}
                                {(item as any).requires_rca && !(item as any).rca_completed && (
                                  <Badge variant="outline" className="text-[10px] gap-1">
                                    <FileWarning className="h-3 w-3" /> RCA Required
                                  </Badge>
                                )}
                                {item.client && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Building2 className="h-3 w-3" />
                                    {item.client.business_name}
                                  </span>
                                )}
                                {item.service && (
                                  <span className="text-xs text-muted-foreground">• {item.service.name}</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0 ml-4">
                            {slaInfo && (
                              <p className={`text-sm font-medium ${slaInfo.color}`}>{slaInfo.text}</p>
                            )}
                            <p className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Analytics Tab */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <CsatAnalyticsCard />
                <SeverityDistributionCard />
              </div>
              <RenewalBlocksCard />
            </div>
          )}

          {/* Config Tab */}
          {activeTab === 'config' && (
            <EscalationMatrixConfig />
          )}
        </Tabs>
      </div>

      {/* Work Item Detail Sheet */}
      <Sheet open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <SheetContent className="w-[500px] sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <span className="font-mono text-muted-foreground text-sm">{selectedItem?.work_item_number}</span>
              <Badge variant="outline" className="text-xs gap-1">
                {selectedItem && getTypeIcon(selectedItem.work_item_type)}
                {selectedItem && WORK_ITEM_TYPE_LABELS[selectedItem.work_item_type]}
              </Badge>
            </SheetTitle>
          </SheetHeader>
          {selectedItem && (
            <ScrollArea className="h-[calc(100vh-120px)] pr-4">
              <div className="mt-6 space-y-6">
                <div>
                  <h2 className="text-lg font-semibold">{selectedItem.title}</h2>
                  {selectedItem.description && (
                    <p className="text-muted-foreground mt-2 text-sm">{selectedItem.description}</p>
                  )}
                </div>

                <div className="flex gap-2 flex-wrap">
                  {(selectedItem as any).severity && (
                    <SeverityBadge severity={(selectedItem as any).severity} />
                  )}
                  <Badge variant={getPriorityColor(selectedItem.priority)}>{selectedItem.priority}</Badge>
                  <Badge variant="outline">{WORK_ITEM_STATUS_LABELS[selectedItem.status]}</Badge>
                  {selectedItem.sla_breached && <Badge variant="destructive">SLA Breached</Badge>}
                  {selectedItem.is_escalated && <Badge variant="destructive">Escalated</Badge>}
                </div>

                {/* SLA Progress */}
                {selectedItem.sla_deadline && (
                  <Card className="bg-muted/30">
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">SLA Deadline</span>
                        <span className="text-sm">{format(new Date(selectedItem.sla_deadline), 'MMM d, h:mm a')}</span>
                      </div>
                      <Progress 
                        value={getSlaTimeRemaining(selectedItem.sla_deadline)?.percent || 0} 
                        className="h-2"
                      />
                    </CardContent>
                  </Card>
                )}

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Client</p>
                    <p className="font-medium">{selectedItem.client?.business_name || '-'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Service</p>
                    <p className="font-medium">{selectedItem.service?.name || '-'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">SLA Hours</p>
                    <p className="font-medium">{selectedItem.sla_hours}h</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Created</p>
                    <p className="font-medium">{format(new Date(selectedItem.created_at), 'MMM d, yyyy')}</p>
                  </div>
                </div>

                <Separator />

              {/* Status Update */}
              <div className="space-y-3">
                <Label>Update Status</Label>
                <Select
                  value={selectedItem.status}
                  onValueChange={(v) => {
                    updateWorkItem.mutate({ id: selectedItem.id, status: v as WorkItemStatus });
                    setSelectedItem({ ...selectedItem, status: v as WorkItemStatus });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="waiting">Waiting</SelectItem>
                    <SelectItem value="escalated">Escalated</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => escalateWorkItem.mutate({ id: selectedItem.id, reason: 'Manual escalation' })}
                    disabled={selectedItem.is_escalated}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                    Escalate
                  </Button>
                  <Button 
                    size="sm" 
                    className="flex-1"
                    onClick={() => resolveWorkItem.mutate({ id: selectedItem.id })}
                    disabled={selectedItem.status === 'completed'}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                    Resolve
                  </Button>
                </div>
              </div>

              <Separator />

              {/* RCA Form for Sev 1/2 issues */}
              {((selectedItem as any).requires_rca || (selectedItem as any).severity === 'sev_1' || (selectedItem as any).severity === 'sev_2') && (
                <RcaForm
                  workItemId={selectedItem.id}
                  severity={(selectedItem as any).severity || 'sev_4'}
                  requiresRca={(selectedItem as any).requires_rca || false}
                  rcaCompleted={(selectedItem as any).rca_completed || false}
                />
              )}

              {/* CSAT Survey Widget */}
              {(selectedItem as any).csat_sent && (
                <CsatSurveyWidget
                  workItemId={selectedItem.id}
                  csatSent={(selectedItem as any).csat_sent}
                />
              )}

              <Separator />

              {/* Comments */}
              <div>
                <Label>Activity & Comments</Label>
                <div className="h-40 border rounded-md p-3 mt-2 overflow-y-auto">
                  {comments.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No comments yet</p>
                  ) : (
                    <div className="space-y-3">
                      {comments.map((comment) => (
                        <div key={comment.id} className="text-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{comment.author?.full_name || 'User'}</span>
                            {comment.is_internal && (
                              <Badge variant="outline" className="text-[10px]">Internal</Badge>
                            )}
                          </div>
                          <p className="text-muted-foreground">{comment.content}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 mt-2">
                  <Input
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                  />
                  <Button size="icon" onClick={handleAddComment} disabled={!newComment.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              </div>
            </ScrollArea>
          )}
        </SheetContent>
      </Sheet>
    </MainLayout>
  );
};

export default Support;
