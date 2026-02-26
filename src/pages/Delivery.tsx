import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useDeliveryWorkspace, DELIVERY_STATUS_OPTIONS } from '@/hooks/useDeliveryWorkspace';
import { useAuth } from '@/contexts/AuthContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import StatusBadge from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { formatDateTime, formatTimeRemaining, getTimeRemaining, formatPhone, formatDate } from '@/lib/formatters';
import { SLA_STATUS_LABELS } from '@/types/crm';
import { Loader2, CheckCircle, Eye, MessageSquare, Building2, Phone, Mail, MapPin, Briefcase, Activity, ClipboardList, Zap, TrendingUp, BarChart3, Shield, AlertTriangle, Layers } from 'lucide-react';
import DeliveryOverview from '@/components/delivery/DeliveryOverview';
import VelocityChart from '@/components/delivery/VelocityChart';
import UtilizationReport from '@/components/delivery/UtilizationReport';
import { useDeliveryRisk } from '@/hooks/useDeliveryRisk';
import { useSprints } from '@/hooks/useSprints';
import { useSprintVelocity } from '@/hooks/useSprintVelocity';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const Delivery: React.FC = () => {
  const { deliveryItems, isLoading, updateDeliveryStatus, updateDeliveryNotes, markDetailsReceived, markWebsiteLive } = useDeliveryWorkspace();
  const { role } = useAuth();
  const navigate = useNavigate();
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesValue, setNotesValue] = useState('');

  const isDeliveryRole = role === 'delivery';
  const isManagerRole = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager', 'delivery_manager'].includes(role || '');

  const { sprints } = useSprints();
  const { risks } = useDeliveryRisk();
  const { avgVelocity } = useSprintVelocity();

  const activeSprints = sprints.filter(s => s.sprint_status === 'active');
  const atRiskProjects = risks.filter(r => r.risk_level === 'red');
  const warningProjects = risks.filter(r => r.risk_level === 'yellow');

  const getStatusVariant = (status: string): 'success' | 'destructive' | 'warning' | 'muted' | 'primary' => {
    switch (status) {
      case 'on_time': case 'completed': return 'success';
      case 'delayed': return 'destructive';
      case 'in_progress': return 'primary';
      case 'on_hold': return 'muted';
      default: return 'warning';
    }
  };

  const handleSaveNotes = async (id: string) => {
    await updateDeliveryNotes.mutateAsync({ id, notes: notesValue });
    setEditingNotes(null);
  };

  const ClientDetailsDialog = ({ sla }: { sla: any }) => {
    const closure = sla.closures;
    const client = closure?.clients;
    const industry = closure?.industries;
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0"><Eye className="w-3.5 h-3.5" /></Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Building2 className="w-4 h-4" />Client Details</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-muted/50 rounded-lg space-y-3">
              <div><p className="text-[11px] text-muted-foreground">Business Name</p><p className="text-sm font-medium">{client?.business_name || closure?.business_name}</p></div>
              {client?.contact_person && <div><p className="text-[11px] text-muted-foreground">Contact</p><p className="text-sm font-medium">{client.contact_person}</p></div>}
              <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-muted-foreground" /><p className="text-sm">{formatPhone(client?.mobile || closure?.mobile)}</p></div>
              {(client?.email || closure?.client_email) && <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-muted-foreground" /><p className="text-sm">{client?.email || closure?.client_email}</p></div>}
              {client?.city && <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-muted-foreground" /><p className="text-sm">{client.city}</p></div>}
              {industry?.name && <div className="flex items-center gap-2"><Briefcase className="w-3.5 h-3.5 text-muted-foreground" /><p className="text-sm">{industry.name}</p></div>}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  const slaContent = (
    <>
      {isDeliveryRole && (
        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { label: 'Pending', value: deliveryItems.filter(d => d.delivery_status === 'pending' || !d.delivery_status).length },
            { label: 'In Progress', value: deliveryItems.filter(d => d.delivery_status === 'in_progress').length, className: 'text-primary' },
            { label: 'Completed', value: deliveryItems.filter(d => d.delivery_status === 'completed' || d.website_live_time).length, className: 'text-success' },
          ].map(s => (
            <div key={s.label} className="bg-card border rounded-lg p-3">
              <p className={cn('text-lg font-bold tabular-nums', s.className)}>{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      )}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
      ) : deliveryItems.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No delivery items" description={isDeliveryRole ? 'No tasks assigned to you yet.' : 'No SLA items yet.'} />
      ) : (
        <div className="bg-card border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Deal</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Client</TableHead>
                {!isDeliveryRole && <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Payment</TableHead>}
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Details</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Deadline</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Status</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Delivery</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveryItems.map((sla: any) => (
                <TableRow key={sla.id} className="hover:bg-muted/40">
                  <TableCell className="text-sm font-medium">#{sla.closures?.deal_number}</TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">{sla.closures?.clients?.business_name || sla.closures?.business_name}</p>
                    <p className="text-[11px] text-muted-foreground">{formatPhone(sla.closures?.mobile)}</p>
                  </TableCell>
                  {!isDeliveryRole && <TableCell><StatusBadge status={sla.payment_received ? 'Received' : 'Pending'} variant={sla.payment_received ? 'success' : 'warning'} /></TableCell>}
                  <TableCell><StatusBadge status={sla.details_received ? 'Received' : 'Pending'} variant={sla.details_received ? 'success' : 'warning'} /></TableCell>
                  <TableCell className="text-sm">
                    {sla.deadline && !sla.website_live_time && <span className={getTimeRemaining(sla.deadline).isOverdue ? 'text-destructive font-medium' : ''}>{formatTimeRemaining(sla.deadline)}</span>}
                    {sla.website_live_time && formatDateTime(sla.deadline)}
                    {!sla.deadline && (sla.expected_delivery_date ? formatDate(sla.expected_delivery_date) : '—')}
                  </TableCell>
                  <TableCell><StatusBadge status={SLA_STATUS_LABELS[sla.sla_status as keyof typeof SLA_STATUS_LABELS]} variant={getStatusVariant(sla.sla_status)} /></TableCell>
                  <TableCell>
                    {isDeliveryRole ? (
                      <Select value={sla.delivery_status || 'pending'} onValueChange={(value) => updateDeliveryStatus.mutate({ id: sla.id, status: value })}>
                        <SelectTrigger className="w-[120px] h-7 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{DELIVERY_STATUS_OPTIONS.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}</SelectContent>
                      </Select>
                    ) : (
                      <StatusBadge status={DELIVERY_STATUS_OPTIONS.find(o => o.value === (sla.delivery_status || 'pending'))?.label || 'Pending'} variant={getStatusVariant(sla.delivery_status || 'pending')} />
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <ClientDetailsDialog sla={sla} />
                      {isDeliveryRole && (
                        <Dialog open={editingNotes === sla.id} onOpenChange={(open) => { if (open) { setEditingNotes(sla.id); setNotesValue(sla.delivery_notes || ''); } else { setEditingNotes(null); } }}>
                          <DialogTrigger asChild><Button size="sm" variant="ghost" className="h-7 w-7 p-0"><MessageSquare className="w-3.5 h-3.5" /></Button></DialogTrigger>
                          <DialogContent>
                            <DialogHeader><DialogTitle>Delivery Notes</DialogTitle></DialogHeader>
                            <div className="space-y-4">
                              <Textarea value={notesValue} onChange={(e) => setNotesValue(e.target.value)} placeholder="Add delivery notes..." className="min-h-[100px]" />
                              <div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => setEditingNotes(null)}>Cancel</Button><Button size="sm" onClick={() => handleSaveNotes(sla.id)} disabled={updateDeliveryNotes.isPending}>Save</Button></div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                      {sla.payment_received && !sla.details_received && <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => markDetailsReceived.mutate(sla.id)}>Details ✓</Button>}
                      {sla.start_time && !sla.website_live_time && <Button size="sm" className="h-7 text-xs" onClick={() => markWebsiteLive.mutate(sla.id)}><CheckCircle className="w-3 h-3 mr-1" />Live</Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );

  const sprintContent = (
    <div className="space-y-4">
      {/* Sprint stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Active Sprints', value: activeSprints.length, className: 'text-primary' },
          { label: 'Planned', value: sprints.filter(s => s.sprint_status === 'planned').length },
          { label: 'Completed', value: sprints.filter(s => s.sprint_status === 'completed').length, className: 'text-success' },
          { label: 'Avg Velocity', value: avgVelocity },
        ].map(s => (
          <div key={s.label} className="bg-card border rounded-lg p-3">
            <p className={cn('text-lg font-bold tabular-nums', s.className)}>{s.value}</p>
            <p className="text-[10px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {activeSprints.length > 0 ? (
        <div className="bg-card border rounded-lg">
          <div className="px-4 py-3 border-b border-border/50">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-primary" />Active Sprints</h3>
          </div>
          <div className="p-2 space-y-1">
            {activeSprints.map(sprint => (
              <div
                key={sprint.id}
                className="flex items-center justify-between px-3 py-2.5 rounded-md hover:bg-muted/40 cursor-pointer transition-colors"
                onClick={() => navigate(`/projects/${sprint.project_id}`)}
              >
                <div>
                  <p className="text-sm font-medium">{sprint.sprint_name}</p>
                  <p className="text-[11px] text-muted-foreground">{sprint.project?.project_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    {format(new Date(sprint.start_date), 'MMM d')} – {format(new Date(sprint.end_date), 'MMM d')}
                  </span>
                  <Badge variant="default" className="text-[10px]">Active</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState icon={Layers} title="No active sprints" description="Create sprints from individual project pages." />
      )}

      <VelocityChart />
    </div>
  );

  const riskContent = (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Healthy', value: risks.filter(r => r.risk_level === 'green').length, className: 'text-success' },
          { label: 'Attention', value: warningProjects.length, className: 'text-warning' },
          { label: 'At Risk', value: atRiskProjects.length, className: 'text-destructive' },
        ].map(s => (
          <div key={s.label} className="bg-card border rounded-lg p-3">
            <p className={cn('text-lg font-bold tabular-nums', s.className)}>{s.value}</p>
            <p className="text-[10px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {risks.length > 0 ? (
        <div className="bg-card border rounded-lg">
          <div className="px-4 py-3 border-b border-border/50">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><Shield className="h-3.5 w-3.5" />Project Risk</h3>
          </div>
          <div className="p-2 space-y-1">
            {risks.map(risk => (
              <div
                key={risk.project_id}
                className="flex items-center justify-between px-3 py-2.5 rounded-md hover:bg-muted/40 cursor-pointer transition-colors"
                onClick={() => navigate(`/projects/${risk.project_id}`)}
              >
                <div>
                  <p className="text-sm font-medium">{risk.project_name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {risk.overdue_percent}% overdue • Margin: {risk.profit_margin_percent}%
                  </p>
                </div>
                <span className={cn(
                  'text-[10px] font-medium flex items-center gap-1 px-2 py-0.5 rounded-full',
                  risk.risk_level === 'red' ? 'bg-destructive/10 text-destructive' :
                  risk.risk_level === 'yellow' ? 'bg-warning/10 text-warning' :
                  'bg-success/10 text-success'
                )}>
                  {risk.risk_level === 'red' && <AlertTriangle className="h-3 w-3" />}
                  {risk.risk_level === 'red' ? 'At Risk' : risk.risk_level === 'yellow' ? 'Warning' : 'Healthy'}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState icon={Shield} title="No risk data" description="Risk data becomes available after projects have sprints and time entries." />
      )}
    </div>
  );

  return (
    <MainLayout allowedRoles={['admin', 'delivery', 'branch_manager', 'sales_executive', 'founder', 'tenant_admin', 'sales_manager']}>
      <div className="mb-5">
        <h1 className="page-header">Delivery</h1>
        <p className="page-subtitle">Agile sprints, SLA management & project delivery</p>
      </div>

      {isDeliveryRole ? (
        <Tabs defaultValue="sla">
          <TabsList className="h-9 mb-4">
            <TabsTrigger value="sla" className="text-xs"><ClipboardList className="h-3.5 w-3.5 mr-1" />My Tasks</TabsTrigger>
            <TabsTrigger value="sprints" className="text-xs"><Zap className="h-3.5 w-3.5 mr-1" />Sprints</TabsTrigger>
          </TabsList>
          <TabsContent value="sla" className="mt-0">{slaContent}</TabsContent>
          <TabsContent value="sprints" className="mt-0">{sprintContent}</TabsContent>
        </Tabs>
      ) : (
        <Tabs defaultValue="overview">
          <TabsList className="h-9 mb-4">
            <TabsTrigger value="overview" className="text-xs"><Activity className="h-3.5 w-3.5 mr-1" />Overview</TabsTrigger>
            <TabsTrigger value="sprints" className="text-xs"><Zap className="h-3.5 w-3.5 mr-1" />Sprints</TabsTrigger>
            <TabsTrigger value="risk" className="text-xs"><Shield className="h-3.5 w-3.5 mr-1" />Risk</TabsTrigger>
            <TabsTrigger value="utilization" className="text-xs"><BarChart3 className="h-3.5 w-3.5 mr-1" />Utilization</TabsTrigger>
            <TabsTrigger value="sla" className="text-xs"><ClipboardList className="h-3.5 w-3.5 mr-1" />SLA</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="mt-0"><DeliveryOverview /></TabsContent>
          <TabsContent value="sprints" className="mt-0">{sprintContent}</TabsContent>
          <TabsContent value="risk" className="mt-0">{riskContent}</TabsContent>
          <TabsContent value="utilization" className="mt-0"><UtilizationReport /></TabsContent>
          <TabsContent value="sla" className="mt-0">{slaContent}</TabsContent>
        </Tabs>
      )}
    </MainLayout>
  );
};

export default Delivery;
