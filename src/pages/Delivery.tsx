import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useDeliveryWorkspace, DELIVERY_STATUS_OPTIONS } from '@/hooks/useDeliveryWorkspace';
import { useAuth } from '@/contexts/AuthContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime, formatTimeRemaining, getTimeRemaining, formatPhone, formatDate } from '@/lib/formatters';
import { SLA_STATUS_LABELS } from '@/types/crm';
import { Loader2, CheckCircle, Eye, MessageSquare, Building2, Phone, Mail, MapPin, Briefcase, Activity, ClipboardList, Zap, TrendingUp, BarChart3, Shield, AlertTriangle } from 'lucide-react';
import DeliveryOverview from '@/components/delivery/DeliveryOverview';
import VelocityChart from '@/components/delivery/VelocityChart';
import DeliveryKPIBadge from '@/components/delivery/DeliveryKPIBadge';
import UtilizationReport from '@/components/delivery/UtilizationReport';
import ProjectProfitabilityCard from '@/components/delivery/ProjectProfitabilityCard';
import { useDeliveryRisk } from '@/hooks/useDeliveryRisk';
import { useSprints } from '@/hooks/useSprints';
import { useSprintVelocity } from '@/hooks/useSprintVelocity';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';

const Delivery: React.FC = () => {
  const { deliveryItems, isLoading, updateDeliveryStatus, updateDeliveryNotes, markDetailsReceived, markWebsiteLive } = useDeliveryWorkspace();
  const { role } = useAuth();
  const navigate = useNavigate();
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesValue, setNotesValue] = useState('');

  const isDeliveryRole = role === 'delivery';
  const isManagerRole = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager', 'delivery_manager'].includes(role || '');

  // Agile data for cross-project views
  const { sprints } = useSprints();
  const { risks } = useDeliveryRisk();
  const { velocityData, avgVelocity } = useSprintVelocity();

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
          <Button size="sm" variant="ghost" title="View Client Details"><Eye className="w-4 h-4" /></Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Building2 className="w-5 h-5" />Client Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg space-y-3">
              <div><p className="text-sm text-muted-foreground">Business Name</p><p className="font-medium">{client?.business_name || closure?.business_name}</p></div>
              {client?.contact_person && (<div><p className="text-sm text-muted-foreground">Contact Person</p><p className="font-medium">{client.contact_person}</p></div>)}
              <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-muted-foreground" /><p className="font-medium">{formatPhone(client?.mobile || closure?.mobile)}</p></div>
              {(client?.email || closure?.client_email) && (<div className="flex items-center gap-2"><Mail className="w-4 h-4 text-muted-foreground" /><p className="font-medium">{client?.email || closure?.client_email}</p></div>)}
              {client?.city && (<div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-muted-foreground" /><p className="font-medium">{client.city}</p></div>)}
              {industry?.name && (<div className="flex items-center gap-2"><Briefcase className="w-4 h-4 text-muted-foreground" /><p className="font-medium">{industry.name}</p></div>)}
            </div>
            {closure?.selected_services && closure.selected_services.length > 0 && (
              <div className="space-y-2"><p className="text-sm font-medium">Services</p><div className="flex flex-wrap gap-1">{closure.selected_services.map((service: string, idx: number) => (<StatusBadge key={idx} status={service} variant="muted" />))}</div></div>
            )}
            {closure?.website_url && (<div className="space-y-2"><p className="text-sm font-medium">Website URL</p><a href={closure.website_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline text-sm">{closure.website_url}</a></div>)}
            {sla.delivery_notes && (<div className="space-y-2"><p className="text-sm font-medium">Delivery Notes</p><p className="text-sm text-muted-foreground p-2 bg-muted rounded">{sla.delivery_notes}</p></div>)}
            {closure?.remarks && (<div className="space-y-2"><p className="text-sm font-medium">Remarks</p><p className="text-sm text-muted-foreground">{closure.remarks}</p></div>)}
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  const slaContent = (
    <>
      {isDeliveryRole && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Pending Tasks</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{deliveryItems.filter(d => d.delivery_status === 'pending' || !d.delivery_status).length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">In Progress</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-primary">{deliveryItems.filter(d => d.delivery_status === 'in_progress').length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{deliveryItems.filter(d => d.delivery_status === 'completed' || d.website_live_time).length}</p></CardContent></Card>
        </div>
      )}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="table-header">Deal</TableHead>
                <TableHead className="table-header">Client</TableHead>
                {!isDeliveryRole && <TableHead className="table-header">Payment</TableHead>}
                <TableHead className="table-header">Details</TableHead>
                <TableHead className="table-header">Deadline</TableHead>
                <TableHead className="table-header">Status</TableHead>
                <TableHead className="table-header">Delivery Status</TableHead>
                <TableHead className="table-header">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveryItems.map((sla: any) => (
                <TableRow key={sla.id}>
                  <TableCell className="font-medium">#{sla.closures?.deal_number}</TableCell>
                  <TableCell>
                    <div className="font-medium">{sla.closures?.clients?.business_name || sla.closures?.business_name}</div>
                    <div className="text-xs text-muted-foreground">{formatPhone(sla.closures?.mobile)}</div>
                  </TableCell>
                  {!isDeliveryRole && (<TableCell><StatusBadge status={sla.payment_received ? 'Received' : 'Pending'} variant={sla.payment_received ? 'success' : 'warning'} /></TableCell>)}
                  <TableCell><StatusBadge status={sla.details_received ? 'Received' : 'Pending'} variant={sla.details_received ? 'success' : 'warning'} /></TableCell>
                  <TableCell>
                    {sla.deadline && !sla.website_live_time && (<span className={getTimeRemaining(sla.deadline).isOverdue ? 'text-destructive font-medium' : ''}>{formatTimeRemaining(sla.deadline)}</span>)}
                    {sla.website_live_time && formatDateTime(sla.deadline)}
                    {!sla.deadline && (sla.expected_delivery_date ? formatDate(sla.expected_delivery_date) : '-')}
                  </TableCell>
                  <TableCell><StatusBadge status={SLA_STATUS_LABELS[sla.sla_status as keyof typeof SLA_STATUS_LABELS]} variant={getStatusVariant(sla.sla_status)} /></TableCell>
                  <TableCell>
                    {isDeliveryRole ? (
                      <Select value={sla.delivery_status || 'pending'} onValueChange={(value) => updateDeliveryStatus.mutate({ id: sla.id, status: value })}>
                        <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
                        <SelectContent>{DELIVERY_STATUS_OPTIONS.map(opt => (<SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>))}</SelectContent>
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
                          <DialogTrigger asChild><Button size="sm" variant="ghost" title="Add Notes"><MessageSquare className="w-4 h-4" /></Button></DialogTrigger>
                          <DialogContent>
                            <DialogHeader><DialogTitle>Delivery Notes</DialogTitle></DialogHeader>
                            <div className="space-y-4">
                              <Textarea value={notesValue} onChange={(e) => setNotesValue(e.target.value)} placeholder="Add your delivery notes..." className="min-h-[100px]" />
                              <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEditingNotes(null)}>Cancel</Button><Button onClick={() => handleSaveNotes(sla.id)} disabled={updateDeliveryNotes.isPending}>Save Notes</Button></div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                      {sla.payment_received && !sla.details_received && (<Button size="sm" variant="outline" onClick={() => markDetailsReceived.mutate(sla.id)} disabled={markDetailsReceived.isPending}>Mark Details Received</Button>)}
                      {sla.start_time && !sla.website_live_time && (<Button size="sm" onClick={() => markWebsiteLive.mutate(sla.id)} disabled={markWebsiteLive.isPending}><CheckCircle className="w-4 h-4 mr-1" />Mark Live</Button>)}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {deliveryItems.length === 0 && (
                <TableRow><TableCell colSpan={isDeliveryRole ? 7 : 8} className="text-center py-8 text-muted-foreground">{isDeliveryRole ? 'No tasks assigned to you yet.' : 'No SLA items yet.'}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );

  // Agile Sprint Summary content
  const sprintContent = (
    <div className="space-y-5">
      {/* Active Sprints Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-primary">{activeSprints.length}</div>
            <p className="text-[11px] text-muted-foreground">Active Sprints</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold">{sprints.filter(s => s.sprint_status === 'planned').length}</div>
            <p className="text-[11px] text-muted-foreground">Planned Sprints</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-green-600">{sprints.filter(s => s.sprint_status === 'completed').length}</div>
            <p className="text-[11px] text-muted-foreground">Completed Sprints</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold">{avgVelocity}</div>
            <p className="text-[11px] text-muted-foreground">Avg Velocity</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Sprints List */}
      {activeSprints.length > 0 ? (
        <Card>
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm flex items-center gap-1.5"><Zap className="h-4 w-4 text-primary" />Active Sprints</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2">
              {activeSprints.map(sprint => (
                <div
                  key={sprint.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => navigate(`/projects/${sprint.project_id}`)}
                >
                  <div>
                    <p className="font-medium text-sm">{sprint.sprint_name}</p>
                    <p className="text-xs text-muted-foreground">{sprint.project?.project_name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {format(new Date(sprint.start_date), 'MMM d')} – {format(new Date(sprint.end_date), 'MMM d')}
                    </Badge>
                    <Badge variant="default" className="text-[10px]">Active</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card><CardContent className="py-8 text-center text-muted-foreground text-sm">No active sprints. Create sprints from individual project pages.</CardContent></Card>
      )}

      {/* Velocity Chart (cross-project) */}
      <VelocityChart />
    </div>
  );

  // Risk Dashboard content
  const riskContent = (
    <div className="space-y-5">
      {/* Risk Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-green-500/30">
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-green-600">{risks.filter(r => r.risk_level === 'green').length}</div>
            <p className="text-[11px] text-muted-foreground">Healthy Projects</p>
          </CardContent>
        </Card>
        <Card className="border-yellow-500/30">
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-yellow-600">{warningProjects.length}</div>
            <p className="text-[11px] text-muted-foreground">Needs Attention</p>
          </CardContent>
        </Card>
        <Card className="border-destructive/30">
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-destructive">{atRiskProjects.length}</div>
            <p className="text-[11px] text-muted-foreground">At Risk</p>
          </CardContent>
        </Card>
      </div>

      {/* Risk Details */}
      {risks.length > 0 ? (
        <Card>
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm flex items-center gap-1.5"><Shield className="h-4 w-4" />Project Risk Matrix</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2">
              {risks.map(risk => {
                const riskColor = risk.risk_level === 'red' ? 'text-destructive' : risk.risk_level === 'yellow' ? 'text-yellow-600' : 'text-green-600';
                const riskBadge = risk.risk_level === 'red' ? 'destructive' : risk.risk_level === 'yellow' ? 'secondary' : 'outline';
                return (
                  <div
                    key={risk.project_id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                    onClick={() => navigate(`/projects/${risk.project_id}`)}
                  >
                    <div>
                      <p className="font-medium text-sm">{risk.project_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {risk.overdue_percent}% overdue • Margin: {risk.profit_margin_percent}%
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={riskBadge as any} className={`text-[10px] gap-1 ${riskColor}`}>
                        {risk.risk_level === 'red' && <AlertTriangle className="h-3 w-3" />}
                        {risk.risk_level === 'red' ? 'At Risk' : risk.risk_level === 'yellow' ? 'Warning' : 'Healthy'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card><CardContent className="py-8 text-center text-muted-foreground text-sm">No project risk data available yet.</CardContent></Card>
      )}
    </div>
  );

  return (
    <MainLayout allowedRoles={['admin', 'delivery', 'branch_manager', 'sales_executive', 'founder', 'tenant_admin', 'sales_manager']}>
      <div className="mb-5">
        <h1 className="page-header">Delivery</h1>
        <p className="page-subtitle">Project delivery, Agile sprints & SLA management</p>
      </div>

      {isDeliveryRole ? (
        /* Delivery users see simplified tabs */
        <Tabs defaultValue="sla">
          <TabsList className="h-9 mb-4 flex-wrap">
            <TabsTrigger value="sla" className="text-xs"><ClipboardList className="h-3.5 w-3.5 mr-1" />My Tasks</TabsTrigger>
            <TabsTrigger value="sprints" className="text-xs"><Zap className="h-3.5 w-3.5 mr-1" />Sprints</TabsTrigger>
          </TabsList>
          <TabsContent value="sla" className="mt-0">{slaContent}</TabsContent>
          <TabsContent value="sprints" className="mt-0">{sprintContent}</TabsContent>
        </Tabs>
      ) : (
        /* Manager/Admin see full tabs */
        <Tabs defaultValue="overview">
          <TabsList className="h-9 mb-4 flex-wrap">
            <TabsTrigger value="overview" className="text-xs"><Activity className="h-3.5 w-3.5 mr-1" />Overview</TabsTrigger>
            <TabsTrigger value="sprints" className="text-xs"><Zap className="h-3.5 w-3.5 mr-1" />Sprints</TabsTrigger>
            <TabsTrigger value="risk" className="text-xs"><Shield className="h-3.5 w-3.5 mr-1" />Risk</TabsTrigger>
            <TabsTrigger value="utilization" className="text-xs"><BarChart3 className="h-3.5 w-3.5 mr-1" />Utilization</TabsTrigger>
            <TabsTrigger value="sla" className="text-xs"><ClipboardList className="h-3.5 w-3.5 mr-1" />SLA Tracker</TabsTrigger>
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