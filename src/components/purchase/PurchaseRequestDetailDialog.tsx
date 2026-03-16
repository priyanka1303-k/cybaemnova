import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
  PurchaseRequest, PR_STATUS_LABELS, PR_STATUS_COLORS, PR_PRIORITY_LABELS,
  PR_ALLOWED_TRANSITIONS, usePurchaseRequests,
} from '@/hooks/usePurchaseRequests';
import { usePurchaseActivities, PURCHASE_ACTIVITY_STATUS_LABELS, PURCHASE_ACTIVITY_STATUS_COLORS, PurchaseActivity } from '@/hooks/usePurchaseActivities';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import { useAuth } from '@/contexts/AuthContext';
import AssignedUsersSection from '@/components/shared/AssignedUsersSection';
import {
  FileText, CheckCircle2, Clock, AlertTriangle, User, Calendar,
  ShoppingCart, ArrowRight, MessageSquare, Timer, Package, Store, Pencil,
} from 'lucide-react';
import EditPurchaseRequestDialog from './EditPurchaseRequestDialog';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  request: PurchaseRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const PurchaseRequestDetailDialog: React.FC<Props> = ({ request, open, onOpenChange }) => {
  const { user, role } = useAuth();
  const { approvalAction, useApprovalHistory } = usePurchaseRequests();
  const { activities } = usePurchaseActivities();
  const { data: approvalHistory = [], isLoading: historyLoading } = useApprovalHistory(request.id);
  const [comments, setComments] = useState('');
  const [tab, setTab] = useState('details');
  const [showEdit, setShowEdit] = useState(false);

  const isManager = role === 'admin' || role === 'tenant_admin' || role === 'founder' || role === 'purchase_manager';
  const isRequester = user?.id === request.requested_by;

  // Determine if edit is possible
  const canEdit = (() => {
    if (['draft', 'requested', 'rejected'].includes(request.status)) return isRequester || isManager;
    if (request.status === 'under_review') return isManager;
    if (['approved', 'ordered'].includes(request.status)) return isManager;
    return false;
  })();
  const allowedTransitions = PR_ALLOWED_TRANSITIONS[request.status] || [];

  // Filter tasks linked to this PR
  const linkedTasks = activities.filter(a => a.purchase_request_id === request.id);
  const completedTasks = linkedTasks.filter(t => t.status === 'completed').length;
  const totalMins = linkedTasks.reduce((s, t) => s + (t.time_spent_minutes || 0), 0);

  const handleAction = (toStatus: string) => {
    const actionLabels: Record<string, string> = {
      requested: 'resubmitted',
      under_review: 'reviewed',
      approved: 'approved',
      rejected: 'rejected',
      ordered: 'ordered',
      delivered: 'delivered',
      closed: 'closed',
    };
    approvalAction.mutate({
      id: request.id,
      action: actionLabels[toStatus] || toStatus,
      toStatus,
      comments: comments || undefined,
    }, {
      onSuccess: () => {
        setComments('');
        onOpenChange(false);
      },
    });
  };

  const actionLabels: Record<string, { label: string; variant: 'default' | 'destructive' | 'outline' }> = {
    requested: { label: 'Resubmit', variant: 'outline' },
    under_review: { label: 'Start Review', variant: 'default' },
    approved: { label: 'Approve', variant: 'default' },
    rejected: { label: 'Reject', variant: 'destructive' },
    ordered: { label: 'Mark Ordered', variant: 'default' },
    delivered: { label: 'Mark Delivered', variant: 'default' },
    closed: { label: 'Close', variant: 'outline' },
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] p-0 gap-0">
        {/* Header */}
        <div className="px-6 pt-5 pb-3 border-b">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <ShoppingCart className="w-5 h-5 text-primary" />
              </div>
                <div className="flex-1">
                <DialogTitle className="text-base">PR-{request.request_number}: {request.item_name}</DialogTitle>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge className={cn('text-[10px]', PR_STATUS_COLORS[request.status])}>{PR_STATUS_LABELS[request.status]}</Badge>
                  <Badge variant="outline" className="text-[10px]">{PR_PRIORITY_LABELS[request.priority]}</Badge>
                  {request.department && <Badge variant="secondary" className="text-[10px]">{request.department}</Badge>}
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground">{completedTasks}/{linkedTasks.length} tasks done</span>
                  {totalMins > 0 && <span className="text-xs text-muted-foreground">• {Math.floor(totalMins/60)}h {totalMins%60}m logged</span>}
                </div>
              </div>
              {canEdit && (
                <Button variant="outline" size="sm" onClick={() => setShowEdit(true)} className="shrink-0">
                  <Pencil className="w-3.5 h-3.5 mr-1" />Edit
                </Button>
              )}
            </div>
          </DialogHeader>
        </div>

        <ScrollArea className="max-h-[calc(85vh-120px)]">
          <div className="px-6 py-4">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="details" className="text-xs"><FileText className="w-3.5 h-3.5 mr-1" />Details</TabsTrigger>
                <TabsTrigger value="approval" className="text-xs"><CheckCircle2 className="w-3.5 h-3.5 mr-1" />Approval</TabsTrigger>
                <TabsTrigger value="tasks" className="text-xs"><Clock className="w-3.5 h-3.5 mr-1" />Tasks ({linkedTasks.length})</TabsTrigger>
                <TabsTrigger value="time" className="text-xs"><Timer className="w-3.5 h-3.5 mr-1" />Time Log</TabsTrigger>
              </TabsList>

              {/* DETAILS TAB */}
              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <InfoField label="Item Name" value={request.item_name} />
                  <InfoField label="Quantity" value={String(request.quantity)} />
                  <InfoField label="Estimated Budget" value={`₹${Number(request.estimated_budget).toLocaleString()}`} />
                  <InfoField label="Currency" value={request.currency || 'INR'} />
                  <InfoField label="Department" value={request.department || '—'} />
                  <InfoField label="Priority" value={PR_PRIORITY_LABELS[request.priority] || request.priority} />
                  <InfoField label="Required Date" value={request.required_date ? format(new Date(request.required_date), 'dd MMM yyyy') : '—'} />
                  <InfoField label="Created" value={format(new Date(request.created_at), 'dd MMM yyyy, h:mm a')} />
                  <InfoField label="Requested By" value={(request as any).requester?.full_name || '—'} />
                  {request.approved_by && <InfoField label="Approved By" value={(request as any).approver?.full_name || '—'} />}
                </div>
                {request.item_description && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Description</p>
                    <p className="text-sm bg-muted/30 p-3 rounded-lg">{request.item_description}</p>
                  </div>
                )}
                {request.reason && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Reason / Justification</p>
                    <p className="text-sm bg-muted/30 p-3 rounded-lg">{request.reason}</p>
                  </div>
                )}
                {request.rejection_reason && (
                  <div>
                    <p className="text-xs font-medium text-destructive mb-1">Rejection Reason</p>
                    <p className="text-sm bg-destructive/5 p-3 rounded-lg border border-destructive/20">{request.rejection_reason}</p>
                  </div>
                )}
                {request.vendor && (
                  <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-lg">
                    <Store className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Vendor: {(request as any).vendor?.vendor_name}</span>
                  </div>
                )}
                <AssignedUsersSection entityType="purchase_request" entityId={request.id} />
              </TabsContent>

              {/* APPROVAL TAB */}
              <TabsContent value="approval" className="space-y-4">
                {/* Approval actions */}
                {isManager && allowedTransitions.length > 0 && (
                  <Card className="border border-border/50">
                    <CardHeader className="pb-2"><CardTitle className="text-sm">Take Action</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      <Textarea
                        value={comments}
                        onChange={e => setComments(e.target.value)}
                        placeholder="Add comments (optional)..."
                        rows={2}
                      />
                      <div className="flex gap-2 flex-wrap">
                        {allowedTransitions.map(status => {
                          const cfg = actionLabels[status];
                          if (!cfg) return null;
                          return (
                            <Button
                              key={status}
                              variant={cfg.variant}
                              size="sm"
                              disabled={approvalAction.isPending}
                              onClick={() => handleAction(status)}
                            >
                              {cfg.label}
                            </Button>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Approval Timeline */}
                <Card className="border border-border/50">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Approval History</CardTitle></CardHeader>
                  <CardContent>
                    {historyLoading ? (
                      <p className="text-sm text-muted-foreground">Loading...</p>
                    ) : approvalHistory.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No approval history yet</p>
                    ) : (
                      <div className="space-y-0">
                        {approvalHistory.map((entry, idx) => (
                          <div key={entry.id} className="flex gap-3">
                            <div className="flex flex-col items-center">
                              <div className={cn(
                                'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0',
                                entry.action === 'rejected' ? 'bg-destructive/10 text-destructive' :
                                entry.action === 'approved' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                                'bg-primary/10 text-primary'
                              )}>
                                {idx + 1}
                              </div>
                              {idx < approvalHistory.length - 1 && <div className="w-px h-full bg-border min-h-[24px]" />}
                            </div>
                            <div className="pb-4 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-medium capitalize">{entry.action}</span>
                                <ArrowRight className="w-3 h-3 text-muted-foreground" />
                                <Badge className={cn('text-[10px]', PR_STATUS_COLORS[entry.to_status])}>{PR_STATUS_LABELS[entry.to_status]}</Badge>
                              </div>
                              <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                                <User className="w-3 h-3" />
                                <span>{(entry as any).performer?.full_name || 'System'}</span>
                                <span>•</span>
                                <Calendar className="w-3 h-3" />
                                <span>{format(new Date(entry.created_at), 'dd MMM yyyy, h:mm a')}</span>
                              </div>
                              {entry.comments && (
                                <div className="mt-1.5 flex items-start gap-1.5 text-xs">
                                  <MessageSquare className="w-3 h-3 text-muted-foreground mt-0.5 shrink-0" />
                                  <span className="text-foreground">{entry.comments}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Status Flow */}
                <Card className="border border-border/50">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Workflow Progress</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-1 flex-wrap">
                      {['requested', 'under_review', 'approved', 'ordered', 'delivered', 'closed'].map((s, i, arr) => {
                        const isCurrent = request.status === s;
                        const isPast = arr.indexOf(request.status) > i;
                        const isRejected = request.status === 'rejected';
                        return (
                          <React.Fragment key={s}>
                            <div className={cn(
                              'px-2.5 py-1 rounded-full text-[10px] font-medium border',
                              isCurrent ? 'bg-primary text-primary-foreground border-primary' :
                              isPast ? 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800' :
                              'bg-muted text-muted-foreground border-border'
                            )}>
                              {PR_STATUS_LABELS[s]}
                            </div>
                            {i < arr.length - 1 && <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />}
                          </React.Fragment>
                        );
                      })}
                    </div>
                    {request.status === 'rejected' && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
                        <span className="text-xs text-destructive font-medium">Request was rejected</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* TASKS TAB */}
              <TabsContent value="tasks" className="space-y-3">
                {linkedTasks.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No tasks linked to this request</p>
                ) : linkedTasks.map((task, idx) => (
                  <Card key={task.id} className="border border-border/50">
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-xs font-mono text-muted-foreground">Step {idx + 1}</span>
                            <h4 className="text-sm font-medium truncate">{task.title.split(':')[0]}</h4>
                            <Badge className={cn('text-[10px]', PURCHASE_ACTIVITY_STATUS_COLORS[task.status])}>
                              {PURCHASE_ACTIVITY_STATUS_LABELS[task.status]}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            {task.assigned_user && (
                              <span className="flex items-center gap-1">
                                <Avatar className="h-4 w-4"><AvatarFallback className="text-[7px] bg-primary/10 text-primary">{getInitials(task.assigned_user.full_name)}</AvatarFallback></Avatar>
                                {task.assigned_user.full_name}
                              </span>
                            )}
                            <span>SLA: {task.sla_hours}h</span>
                            {task.time_spent_minutes > 0 && <span>{Math.floor(task.time_spent_minutes/60)}h {task.time_spent_minutes%60}m logged</span>}
                          </div>
                        </div>
                        <EntityTimeTracker entityType="purchase_task" entityId={task.id} entityName={task.title} compact />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* TIME LOG TAB */}
              <TabsContent value="time" className="space-y-3">
                <EntityTimeTracker
                  entityType="purchase_task"
                  entityId={request.id}
                  entityName={`PR-${request.request_number}: ${request.item_name}`}
                />
                <Card className="border border-border/50">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Task Time Summary</CardTitle></CardHeader>
                  <CardContent>
                    {linkedTasks.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No tasks linked</p>
                    ) : (
                      <div className="space-y-2">
                        {linkedTasks.map(task => (
                          <div key={task.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium truncate">{task.title.split(':')[0]}</p>
                              <p className="text-[10px] text-muted-foreground">{task.assigned_user?.full_name || 'Unassigned'}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge className={cn('text-[10px]', PURCHASE_ACTIVITY_STATUS_COLORS[task.status])}>
                                {PURCHASE_ACTIVITY_STATUS_LABELS[task.status]}
                              </Badge>
                              <span className="text-xs font-mono tabular-nums">
                                {task.time_spent_minutes > 0 ? `${Math.floor(task.time_spent_minutes/60)}h ${task.time_spent_minutes%60}m` : '0m'}
                              </span>
                            </div>
                          </div>
                        ))}
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">Total Time</span>
                          <span className="text-sm font-bold tabular-nums">{Math.floor(totalMins/60)}h {totalMins%60}m</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </ScrollArea>

        <EditPurchaseRequestDialog
          request={request}
          open={showEdit}
          onOpenChange={(v) => {
            setShowEdit(v);
            if (!v) {
              // Close and reopen detail to refresh data
              onOpenChange(false);
            }
          }}
        />
      </DialogContent>
    </Dialog>
  );
};

const InfoField: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-[11px] font-medium text-muted-foreground mb-0.5">{label}</p>
    <p className="text-sm text-foreground">{value}</p>
  </div>
);

export default PurchaseRequestDetailDialog;
