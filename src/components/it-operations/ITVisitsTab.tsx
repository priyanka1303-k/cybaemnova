import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { useFieldService, type FieldServiceVisit, type VisitType, type VisitPriority } from '@/hooks/useFieldService';
import { useGPSLocation } from '@/hooks/useGPSLocation';
import { sendVisitWhatsApp } from '@/hooks/useVisitNotifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { downloadServiceReportPdf } from '@/lib/serviceReportPdf';
import {
  Plus, MapPin, Clock, CheckCircle, FileText, Calendar as CalendarIcon, List, Users,
  Navigation, Loader2, AlertTriangle, Play, Square, X,
  Building2, Wrench, Eye, ChevronLeft, ChevronRight, Filter, Download, RefreshCw,
  Search, BarChart3, Send, TrendingUp, Shield
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths, isToday, isBefore } from 'date-fns';
import { toast } from 'sonner';

const VISIT_TYPES: { value: VisitType; label: string }[] = [
  { value: 'installation', label: 'Installation' },
  { value: 'support', label: 'Support' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'demo', label: 'Demo' },
  { value: 'inspection', label: 'Inspection' },
];

const PRIORITIES: { value: VisitPriority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
  { value: 'high', label: 'High', color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' },
  { value: 'critical', label: 'Critical', color: 'bg-red-500 text-white' },
];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  scheduled: { label: 'Scheduled', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  assigned: { label: 'Assigned', color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400' },
  in_transit: { label: 'In Transit', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' },
  on_site: { label: 'On Site', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
  completed: { label: 'Completed', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  cancelled: { label: 'Cancelled', color: 'bg-muted text-muted-foreground' },
  rescheduled: { label: 'Rescheduled', color: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400' },
};

const priorityBadge = (p: string) => {
  const cfg = PRIORITIES.find(pr => pr.value === p) || PRIORITIES[1];
  return <Badge className={`text-[10px] ${cfg.color}`}>{cfg.label}</Badge>;
};

const statusBadge = (s: string) => {
  const cfg = STATUS_CONFIG[s] || STATUS_CONFIG.scheduled;
  return <Badge className={`text-[10px] ${cfg.color}`}>{cfg.label}</Badge>;
};

const typeBadge = (t: string) => {
  const icons: Record<string, React.ReactNode> = {
    installation: <Wrench className="h-3 w-3" />,
    support: <Building2 className="h-3 w-3" />,
    maintenance: <Wrench className="h-3 w-3" />,
    demo: <Eye className="h-3 w-3" />,
    inspection: <Eye className="h-3 w-3" />,
  };
  return (
    <Badge variant="outline" className="text-[10px] gap-1">
      {icons[t] || null}
      {t}
    </Badge>
  );
};

interface CreateForm {
  visit_title: string;
  visit_type: string;
  priority: string;
  client_id: string;
  deal_id: string;
  amc_contract_id: string;
  assigned_user_id: string;
  visit_date: string;
  scheduled_time: string;
  expected_duration: string;
  location: string;
  problem_description: string;
  instructions: string;
  asset_id: string;
}

const emptyForm: CreateForm = {
  visit_title: '', visit_type: 'support', priority: 'medium', client_id: '',
  deal_id: '', amc_contract_id: '', assigned_user_id: '', visit_date: '',
  scheduled_time: '', expected_duration: '', location: '', problem_description: '',
  instructions: '', asset_id: '',
};

const ITVisitsTab: React.FC = () => {
  const { visits, createVisit, updateVisit } = useFieldService();
  const { getCurrentLocation, calculateDistance } = useGPSLocation();
  const { tenant } = useTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [mainTab, setMainTab] = useState<'visits' | 'amc-dashboard'>('visits');
  const [view, setView] = useState<'list' | 'calendar' | 'engineer'>('list');
  const [showCreate, setShowCreate] = useState(false);
  const [showDetail, setShowDetail] = useState<FieldServiceVisit | null>(null);
  const [showReport, setShowReport] = useState<FieldServiceVisit | null>(null);
  const [showRecurring, setShowRecurring] = useState(false);
  const [form, setForm] = useState<CreateForm>(emptyForm);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [trackingId, setTrackingId] = useState<string | null>(null);

  // Report form
  const [reportForm, setReportForm] = useState({
    work_done_summary: '', issue_resolved: true, parts_used: '',
    client_feedback: '', customer_signature: false, report_notes: '',
  });

  // Lookups
  const { data: clients = [] } = useQuery({
    queryKey: ['clients-it-visits'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name, address, mobile').order('business_name');
      return data || [];
    },
  });

  const { data: engineers = [] } = useQuery({
    queryKey: ['engineers-it-visits'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name').order('full_name');
      return data || [];
    },
  });

  const { data: deals = [] } = useQuery({
    queryKey: ['deals-it-visits'],
    queryFn: async () => {
      const { data } = await supabase.from('closures').select('id, business_name').order('business_name');
      return data || [];
    },
  });

  const { data: amcContracts = [] } = useQuery({
    queryKey: ['amc-it-visits'],
    queryFn: async () => {
      const { data } = await supabase.from('amc_contracts').select('id, contract_number, title, client_id, start_date, end_date, status, visit_frequency, clients(business_name)').is('deleted_at', null).order('contract_number');
      return (data || []).map((a: any) => ({ ...a, client_name: a.clients?.business_name }));
    },
  });

  const { data: assets = [] } = useQuery({
    queryKey: ['assets-it-visits'],
    queryFn: async () => {
      const { data } = await supabase.from('assets').select('id, name, asset_tag').order('name');
      return data || [];
    },
  });

  // Auto-fill location from client
  const handleClientChange = (clientId: string) => {
    setForm(f => ({ ...f, client_id: clientId }));
    const client = clients.find(c => c.id === clientId);
    if (client?.address && !form.location) {
      setForm(f => ({ ...f, location: client.address }));
    }
  };

  // Stats
  const stats = useMemo(() => {
    const total = visits.length;
    const completed = visits.filter(v => v.status === 'completed').length;
    const pending = visits.filter(v => ['scheduled', 'assigned', 'in_transit', 'on_site'].includes(v.status)).length;
    const overdue = visits.filter(v =>
      ['scheduled', 'assigned'].includes(v.status) &&
      isBefore(new Date(v.visit_date), new Date()) && !isToday(new Date(v.visit_date))
    ).length;
    const amcVisits = visits.filter(v => v.amc_contract_id).length;
    return { total, completed, pending, overdue, amcVisits };
  }, [visits]);

  // AMC Dashboard stats
  const amcStats = useMemo(() => {
    return amcContracts.map((contract: any) => {
      const contractVisits = visits.filter(v => v.amc_contract_id === contract.id);
      const completed = contractVisits.filter(v => v.status === 'completed').length;
      const pending = contractVisits.filter(v => ['scheduled', 'assigned', 'in_transit', 'on_site'].includes(v.status)).length;
      const overdue = contractVisits.filter(v =>
        ['scheduled', 'assigned'].includes(v.status) &&
        isBefore(new Date(v.visit_date), new Date()) && !isToday(new Date(v.visit_date))
      ).length;
      const total = contractVisits.length;
      const compliance = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { ...contract, visitStats: { total, completed, pending, overdue, compliance } };
    });
  }, [amcContracts, visits]);

  // Filtered visits
  const filteredVisits = useMemo(() => {
    return visits.filter(v => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (typeFilter !== 'all' && v.visit_type !== typeFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match = (v.visit_title || '').toLowerCase().includes(q) ||
          (v.client_name || '').toLowerCase().includes(q) ||
          (v.engineer_name || '').toLowerCase().includes(q) ||
          (v.location || '').toLowerCase().includes(q) ||
          (v.amc_title || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [visits, statusFilter, typeFilter, searchQuery]);

  // Engineer workload
  const engineerWorkload = useMemo(() => {
    const map = new Map<string, { name: string; total: number; completed: number; pending: number }>();
    visits.forEach(v => {
      if (!v.assigned_user_id) return;
      const existing = map.get(v.assigned_user_id) || { name: v.engineer_name || 'Unknown', total: 0, completed: 0, pending: 0 };
      existing.total++;
      if (v.status === 'completed') existing.completed++;
      else if (v.status !== 'cancelled') existing.pending++;
      map.set(v.assigned_user_id, existing);
    });
    return Array.from(map.entries()).map(([id, data]) => ({ id, ...data }));
  }, [visits]);

  // Create visit
  const handleCreate = () => {
    if (!form.client_id || !form.visit_date) {
      toast.error('Client and Visit Date are required');
      return;
    }
    createVisit.mutate({
      visit_title: form.visit_title || null,
      visit_type: form.visit_type,
      priority: form.priority,
      client_id: form.client_id,
      deal_id: form.deal_id || null,
      amc_contract_id: form.amc_contract_id || null,
      assigned_user_id: form.assigned_user_id || null,
      asset_id: form.asset_id || null,
      visit_date: form.visit_date,
      scheduled_time: form.scheduled_time || null,
      expected_duration: form.expected_duration || null,
      location: form.location || null,
      problem_description: form.problem_description || null,
      instructions: form.instructions || null,
      status: form.assigned_user_id ? 'assigned' : 'scheduled',
    } as any, {
      onSuccess: () => {
        setShowCreate(false);
        setForm(emptyForm);
      },
    });
  };

  // GPS Check-In
  const handleCheckIn = async (visit: FieldServiceVisit) => {
    setTrackingId(visit.id);
    try {
      const coords = await getCurrentLocation();
      updateVisit.mutate({
        id: visit.id, status: 'on_site',
        check_in_time: new Date().toISOString(),
        check_in_lat: coords.lat, check_in_lng: coords.lng,
      } as any);
      const client = clients.find(c => c.id === visit.client_id);
      if (client?.mobile) {
        sendVisitWhatsApp('visit_started', {
          visitId: visit.id, clientName: visit.client_name,
          engineerName: visit.engineer_name, location: visit.location,
          phone: client.mobile,
        });
      }
    } catch {
      updateVisit.mutate({
        id: visit.id, status: 'on_site', check_in_time: new Date().toISOString(),
      } as any);
    }
    setTrackingId(null);
  };

  // GPS Check-Out
  const handleCheckOut = async (visit: FieldServiceVisit) => {
    setTrackingId(visit.id);
    try {
      const coords = await getCurrentLocation();
      let distance: number | undefined;
      if (visit.check_in_lat && visit.check_in_lng) {
        distance = calculateDistance(visit.check_in_lat, visit.check_in_lng, coords.lat, coords.lng);
      }
      updateVisit.mutate({
        id: visit.id, check_out_lat: coords.lat, check_out_lng: coords.lng, distance_km: distance,
      } as any);
    } catch { /* continue */ }
    setTrackingId(null);
    setShowReport(visit);
    setReportForm({
      work_done_summary: visit.work_done_summary || '',
      issue_resolved: visit.issue_resolved ?? true,
      parts_used: visit.parts_used || '',
      client_feedback: visit.client_feedback || '',
      customer_signature: visit.customer_signature || false,
      report_notes: visit.report_notes || '',
    });
  };

  // Submit report
  const handleSubmitReport = () => {
    if (!showReport) return;
    updateVisit.mutate({
      id: showReport.id, status: 'completed',
      check_out_time: new Date().toISOString(),
      work_done_summary: reportForm.work_done_summary || null,
      issue_resolved: reportForm.issue_resolved,
      parts_used: reportForm.parts_used || null,
      client_feedback: reportForm.client_feedback || null,
      customer_signature: reportForm.customer_signature,
      report_notes: reportForm.report_notes || null,
    } as any, {
      onSuccess: () => {
        setShowReport(null);
        const client = clients.find(c => c.id === showReport!.client_id);
        if (client?.mobile) {
          sendVisitWhatsApp('visit_completed', {
            visitId: showReport!.id, clientName: showReport!.client_name,
            engineerName: showReport!.engineer_name, location: showReport!.location,
            visitDate: format(new Date(showReport!.visit_date), 'MMM dd, yyyy'),
            reportNotes: reportForm.work_done_summary || 'N/A',
            phone: client.mobile,
          });
        }
      },
    });
  };

  // Calendar data
  const calendarDays = useMemo(() => {
    const start = startOfMonth(calendarMonth);
    const end = endOfMonth(calendarMonth);
    return eachDayOfInterval({ start, end });
  }, [calendarMonth]);

  const visitsByDate = useMemo(() => {
    const map = new Map<string, FieldServiceVisit[]>();
    filteredVisits.forEach(v => {
      const key = v.visit_date.split('T')[0];
      map.set(key, [...(map.get(key) || []), v]);
    });
    return map;
  }, [filteredVisits]);

  // Recurring visit state
  const [recurringForm, setRecurringForm] = useState({
    amc_contract_id: '', frequency: 'monthly', assigned_user_id: '',
  });
  const [recurringLoading, setRecurringLoading] = useState(false);

  // Generate recurring visits from AMC
  const handleGenerateRecurring = async () => {
    if (!recurringForm.amc_contract_id || !tenant) {
      toast.error('Please select an AMC contract');
      return;
    }
    setRecurringLoading(true);
    try {
      const { data: contract } = await supabase
        .from('amc_contracts')
        .select('*, clients:client_id(business_name, address)')
        .eq('id', recurringForm.amc_contract_id)
        .single();
      if (!contract) throw new Error('Contract not found');

      const freqMap: Record<string, number> = { weekly: 7, biweekly: 14, monthly: 30, quarterly: 90, yearly: 365 };
      const interval = freqMap[recurringForm.frequency] || 30;
      const start = new Date(contract.start_date);
      const end = new Date(contract.end_date);
      const now = new Date();
      const effectiveStart = start > now ? start : now;

      const { data: existingVisits } = await supabase
        .from('field_service_visits')
        .select('visit_date')
        .eq('amc_contract_id', recurringForm.amc_contract_id)
        .neq('status', 'cancelled');
      const existingDates = new Set((existingVisits || []).map((v: any) => v.visit_date));

      const newVisits: any[] = [];
      let current = new Date(effectiveStart);
      while (current <= end) {
        const dateStr = current.toISOString().split('T')[0];
        if (!existingDates.has(dateStr)) {
          newVisits.push({
            tenant_id: tenant.id,
            client_id: contract.client_id,
            amc_contract_id: contract.id,
            visit_title: `AMC Maintenance - ${(contract as any).clients?.business_name || contract.title}`,
            visit_type: 'maintenance',
            priority: 'medium',
            status: recurringForm.assigned_user_id ? 'assigned' : 'scheduled',
            visit_date: dateStr,
            assigned_user_id: recurringForm.assigned_user_id || null,
            assigned_by: recurringForm.assigned_user_id ? user?.id : null,
            created_by: user?.id,
            location: (contract as any).clients?.address || null,
            problem_description: `Scheduled ${recurringForm.frequency} maintenance visit for AMC: ${contract.contract_number}`,
          });
        }
        current.setDate(current.getDate() + interval);
      }

      if (newVisits.length === 0) {
        toast.info('No new visits to create - all dates already have visits');
        setRecurringLoading(false);
        return;
      }

      for (let i = 0; i < newVisits.length; i += 50) {
        const batch = newVisits.slice(i, i + 50);
        const { error } = await supabase.from('field_service_visits').insert(batch);
        if (error) throw error;
      }

      queryClient.invalidateQueries({ queryKey: ['field-service-visits'] });
      toast.success(`${newVisits.length} recurring visits scheduled for AMC: ${contract.contract_number}`);
      setShowRecurring(false);
      setRecurringForm({ amc_contract_id: '', frequency: 'monthly', assigned_user_id: '' });
    } catch (err: any) {
      toast.error(err.message || 'Failed to generate visits');
    }
    setRecurringLoading(false);
  };

  // Fetch tenant branding for PDF
  const { data: tenantBranding } = useQuery({
    queryKey: ['tenant-branding-visits', tenant?.id],
    queryFn: async () => {
      const { data } = await supabase.from('tenants').select('logo_url').eq('id', tenant!.id).single();
      return data;
    },
    enabled: !!tenant,
  });

  // Download Service Report PDF
  const handleDownloadReport = (visit: FieldServiceVisit) => {
    downloadServiceReportPdf({
      visit,
      companyName: tenant?.name || 'Company',
      companyLogo: tenantBranding?.logo_url || undefined,
      brandColor: '#1e40af',
    });
  };

  // Send report to client via WhatsApp
  const handleSendToClient = (visit: FieldServiceVisit) => {
    const client = clients.find(c => c.id === visit.client_id);
    sendVisitWhatsApp('visit_completed', {
      visitId: visit.id,
      clientName: visit.client_name,
      engineerName: visit.engineer_name,
      location: visit.location,
      visitDate: format(new Date(visit.visit_date), 'MMM dd, yyyy'),
      reportNotes: visit.work_done_summary || 'N/A',
      phone: client?.mobile,
    });
  };

  // Action buttons for a visit
  const renderActions = (visit: FieldServiceVisit) => {
    const isTracking = trackingId === visit.id;
    return (
      <div className="flex gap-1 items-center">
        {visit.status === 'completed' && (
          <>
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1"
              onClick={() => handleDownloadReport(visit)}>
              <Download className="h-3 w-3" /> Report
            </Button>
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1"
              onClick={() => handleSendToClient(visit)}>
              <Send className="h-3 w-3" /> Send
            </Button>
          </>
        )}
        {visit.status === 'scheduled' && (
          <Button variant="outline" size="sm" className="h-7 text-xs"
            onClick={() => updateVisit.mutate({ id: visit.id, status: 'assigned' } as any)}>
            Assign
          </Button>
        )}
        {visit.status === 'assigned' && (
          <Button variant="outline" size="sm" className="h-7 text-xs"
            onClick={() => updateVisit.mutate({ id: visit.id, status: 'in_transit' } as any)}>
            <Play className="h-3 w-3 mr-0.5" /> Start
          </Button>
        )}
        {visit.status === 'in_transit' && (
          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={isTracking}
            onClick={() => handleCheckIn(visit)}>
            {isTracking ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3 mr-0.5" />}
            Check In
          </Button>
        )}
        {visit.status === 'on_site' && (
          <Button variant="default" size="sm" className="h-7 text-xs" disabled={isTracking}
            onClick={() => handleCheckOut(visit)}>
            {isTracking ? <Loader2 className="h-3 w-3 animate-spin" /> : <Square className="h-3 w-3 mr-0.5" />}
            Complete
          </Button>
        )}
        {visit.status !== 'completed' && visit.status !== 'cancelled' && (
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0"
            onClick={() => updateVisit.mutate({ id: visit.id, status: 'cancelled' } as any)}>
            <X className="h-3 w-3 text-destructive" />
          </Button>
        )}
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0"
          onClick={() => setShowDetail(visit)}>
          <Eye className="h-3 w-3" />
        </Button>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Main Tabs: Visits vs AMC Dashboard */}
      <Tabs value={mainTab} onValueChange={v => setMainTab(v as any)}>
        <TabsList className="h-9">
          <TabsTrigger value="visits" className="text-xs gap-1.5">
            <CalendarIcon className="h-3.5 w-3.5" /> All Visits
          </TabsTrigger>
          <TabsTrigger value="amc-dashboard" className="text-xs gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" /> AMC Dashboard
          </TabsTrigger>
        </TabsList>

        {/* ===== ALL VISITS TAB ===== */}
        <TabsContent value="visits" className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Total Visits', value: stats.total, icon: <CalendarIcon className="h-4 w-4 text-primary" /> },
              { label: 'Completed', value: stats.completed, icon: <CheckCircle className="h-4 w-4 text-green-500" /> },
              { label: 'Pending', value: stats.pending, icon: <Clock className="h-4 w-4 text-yellow-500" /> },
              { label: 'Overdue', value: stats.overdue, icon: <AlertTriangle className="h-4 w-4 text-red-500" /> },
              { label: 'AMC Visits', value: stats.amcVisits, icon: <Shield className="h-4 w-4 text-primary" /> },
            ].map(s => (
              <Card key={s.label}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-muted">{s.icon}</div>
                  <div>
                    <p className="text-2xl font-bold">{s.value}</p>
                    <p className="text-[11px] text-muted-foreground">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2 items-center flex-wrap">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search visits..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 w-[200px] text-xs"
                />
              </div>

              <Tabs value={view} onValueChange={v => setView(v as any)}>
                <TabsList className="h-8">
                  <TabsTrigger value="list" className="text-xs h-7"><List className="h-3 w-3 mr-1" />List</TabsTrigger>
                  <TabsTrigger value="calendar" className="text-xs h-7"><CalendarIcon className="h-3 w-3 mr-1" />Calendar</TabsTrigger>
                  <TabsTrigger value="engineer" className="text-xs h-7"><Users className="h-3 w-3 mr-1" />Engineers</TabsTrigger>
                </TabsList>
              </Tabs>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[130px] h-8 text-xs"><Filter className="h-3 w-3 mr-1" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {VISIT_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setShowRecurring(true)}>
                <RefreshCw className="h-4 w-4 mr-1" /> AMC Recurring
              </Button>
              <Button size="sm" onClick={() => setShowCreate(true)}>
                <Plus className="h-4 w-4 mr-1" /> Schedule Visit
              </Button>
            </div>
          </div>

          {/* List View */}
          {view === 'list' && (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Title</TableHead>
                      <TableHead className="text-xs">Client</TableHead>
                      <TableHead className="text-xs">Type</TableHead>
                      <TableHead className="text-xs">Priority</TableHead>
                      <TableHead className="text-xs">Engineer</TableHead>
                      <TableHead className="text-xs">Date</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVisits.map(v => (
                      <TableRow key={v.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setShowDetail(v)}>
                        <TableCell className="text-xs font-medium">
                          <div className="flex items-center gap-1.5">
                            {v.visit_title || 'Untitled Visit'}
                            {v.amc_contract_id && (
                              <Badge variant="secondary" className="text-[9px] px-1.5 py-0">AMC</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">{v.client_name || '—'}</TableCell>
                        <TableCell>{typeBadge(v.visit_type)}</TableCell>
                        <TableCell>{priorityBadge(v.priority)}</TableCell>
                        <TableCell className="text-xs">{v.engineer_name || 'Unassigned'}</TableCell>
                        <TableCell className="text-xs">
                          {format(new Date(v.visit_date), 'MMM dd, yyyy')}
                          {v.scheduled_time && <span className="text-muted-foreground ml-1">{v.scheduled_time}</span>}
                        </TableCell>
                        <TableCell>{statusBadge(v.status)}</TableCell>
                        <TableCell className="text-right" onClick={e => e.stopPropagation()}>{renderActions(v)}</TableCell>
                      </TableRow>
                    ))}
                    {filteredVisits.length === 0 && (
                      <TableRow><TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">No visits found</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {/* Calendar View */}
          {view === 'calendar' && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCalendarMonth(m => subMonths(m, 1))}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <CardTitle className="text-sm">{format(calendarMonth, 'MMMM yyyy')}</CardTitle>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCalendarMonth(m => addMonths(m, 1))}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                    <div key={d} className="bg-muted p-2 text-center text-[11px] font-medium text-muted-foreground">{d}</div>
                  ))}
                  {Array.from({ length: calendarDays[0]?.getDay() || 0 }).map((_, i) => (
                    <div key={`pad-${i}`} className="bg-background p-2 min-h-[80px]" />
                  ))}
                  {calendarDays.map(day => {
                    const key = format(day, 'yyyy-MM-dd');
                    const dayVisits = visitsByDate.get(key) || [];
                    return (
                      <div key={key} className={cn(
                        'bg-background p-1.5 min-h-[80px] border-t',
                        isToday(day) && 'bg-primary/5',
                      )}>
                        <div className={cn(
                          'text-[11px] mb-1',
                          isToday(day) ? 'font-bold text-primary' : 'text-muted-foreground',
                        )}>
                          {format(day, 'd')}
                        </div>
                        <div className="space-y-0.5">
                          {dayVisits.slice(0, 3).map(v => (
                            <div key={v.id} className="text-[9px] px-1 py-0.5 rounded bg-primary/10 text-primary truncate cursor-pointer hover:bg-primary/20"
                              onClick={() => setShowDetail(v)}>
                              {v.scheduled_time && <span className="font-medium">{v.scheduled_time} </span>}
                              {v.client_name || v.visit_title || 'Visit'}
                            </div>
                          ))}
                          {dayVisits.length > 3 && (
                            <div className="text-[9px] text-muted-foreground px-1">+{dayVisits.length - 3} more</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Engineer View */}
          {view === 'engineer' && (
            <div className="space-y-3">
              {engineerWorkload.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-8">No engineers with assigned visits</p>
              )}
              {engineerWorkload.map(eng => (
                <Card key={eng.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                          {eng.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{eng.name}</p>
                          <p className="text-[11px] text-muted-foreground">{eng.total} visits · {eng.completed} done · {eng.pending} pending</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {eng.total > 0 ? Math.round((eng.completed / eng.total) * 100) : 0}% completion
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      {filteredVisits.filter(v => v.assigned_user_id === eng.id).slice(0, 5).map(v => (
                        <div key={v.id} className="flex items-center justify-between py-1.5 px-2 rounded bg-muted/30 text-xs">
                          <div className="flex items-center gap-2">
                            {statusBadge(v.status)}
                            <span>{v.visit_title || v.client_name || 'Visit'}</span>
                            <span className="text-muted-foreground">{format(new Date(v.visit_date), 'MMM dd')}</span>
                          </div>
                          {renderActions(v)}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ===== AMC DASHBOARD TAB ===== */}
        <TabsContent value="amc-dashboard" className="space-y-4">
          {/* AMC Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Active AMC Contracts', value: amcContracts.filter((a: any) => a.status === 'active').length, icon: <FileText className="h-4 w-4 text-primary" /> },
              { label: 'Total AMC Visits', value: stats.amcVisits, icon: <CalendarIcon className="h-4 w-4 text-primary" /> },
              { label: 'Completed AMC Visits', value: visits.filter(v => v.amc_contract_id && v.status === 'completed').length, icon: <CheckCircle className="h-4 w-4 text-green-500" /> },
              { label: 'Overdue AMC Visits', value: visits.filter(v => v.amc_contract_id && ['scheduled', 'assigned'].includes(v.status) && isBefore(new Date(v.visit_date), new Date()) && !isToday(new Date(v.visit_date))).length, icon: <AlertTriangle className="h-4 w-4 text-red-500" /> },
            ].map(s => (
              <Card key={s.label}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-muted">{s.icon}</div>
                  <div>
                    <p className="text-2xl font-bold">{s.value}</p>
                    <p className="text-[11px] text-muted-foreground">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* AMC Contract-wise visit tracking */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Contract-wise Visit Tracking</h3>
            <Button size="sm" variant="outline" onClick={() => setShowRecurring(true)}>
              <RefreshCw className="h-4 w-4 mr-1" /> Generate Visits
            </Button>
          </div>

          {amcStats.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No AMC contracts found. Create AMC contracts to track visits.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {amcStats.map((amc: any) => (
                <Card key={amc.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold">{amc.contract_number}</p>
                          <Badge variant={amc.status === 'active' ? 'default' : 'secondary'} className="text-[10px]">{amc.status}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {amc.client_name || 'Unknown Client'} · {amc.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {amc.start_date ? format(new Date(amc.start_date), 'MMM dd, yyyy') : '—'} → {amc.end_date ? format(new Date(amc.end_date), 'MMM dd, yyyy') : '—'}
                          {amc.visit_frequency && <span className="ml-2">· {amc.visit_frequency} visits</span>}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3 text-muted-foreground" />
                          <span className={cn(
                            'text-lg font-bold',
                            amc.visitStats.compliance >= 80 ? 'text-green-600' :
                            amc.visitStats.compliance >= 50 ? 'text-yellow-600' : 'text-red-600'
                          )}>{amc.visitStats.compliance}%</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">SLA Compliance</p>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Visit Progress</span>
                        <span className="font-medium">{amc.visitStats.completed} / {amc.visitStats.total}</span>
                      </div>
                      <Progress value={amc.visitStats.total > 0 ? (amc.visitStats.completed / amc.visitStats.total) * 100 : 0} className="h-2" />
                    </div>

                    {/* Mini stats */}
                    <div className="flex gap-4 mt-3 text-[11px]">
                      <span className="flex items-center gap-1">
                        <div className="h-2 w-2 rounded-full bg-green-500" />
                        Completed: <strong>{amc.visitStats.completed}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <div className="h-2 w-2 rounded-full bg-yellow-500" />
                        Pending: <strong>{amc.visitStats.pending}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <div className="h-2 w-2 rounded-full bg-red-500" />
                        Overdue: <strong>{amc.visitStats.overdue}</strong>
                      </span>
                    </div>

                    {/* Recent visits */}
                    {amc.visitStats.total > 0 && (
                      <div className="mt-3 pt-3 border-t space-y-1">
                        <p className="text-[11px] font-medium text-muted-foreground mb-1">Recent Visits</p>
                        {visits
                          .filter(v => v.amc_contract_id === amc.id)
                          .slice(0, 3)
                          .map(v => (
                            <div key={v.id} className="flex items-center justify-between py-1 px-2 rounded bg-muted/30 text-[11px]">
                              <div className="flex items-center gap-2">
                                {statusBadge(v.status)}
                                <span>{v.engineer_name || 'Unassigned'}</span>
                                <span className="text-muted-foreground">{format(new Date(v.visit_date), 'MMM dd')}</span>
                              </div>
                              <div className="flex gap-1">
                                {v.status === 'completed' && (
                                  <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1" onClick={() => handleDownloadReport(v)}>
                                    <Download className="h-2.5 w-2.5" /> Report
                                  </Button>
                                )}
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setShowDetail(v)}>
                                  <Eye className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Visit Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Schedule Visit</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Visit Title</Label>
              <Input value={form.visit_title} onChange={e => setForm(f => ({ ...f, visit_title: e.target.value }))} placeholder="e.g. Server Installation at ABC Corp" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Visit Type</Label>
                <Select value={form.visit_type} onValueChange={v => setForm(f => ({ ...f, visit_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{VISIT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div className="border rounded-lg p-3 space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase">Linkage</p>
              <div>
                <Label>Client *</Label>
                <Select value={form.client_id} onValueChange={handleClientChange}>
                  <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                  <SelectContent>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Deal (optional)</Label>
                  <Select value={form.deal_id} onValueChange={v => setForm(f => ({ ...f, deal_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Link to deal" /></SelectTrigger>
                    <SelectContent>{deals.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.business_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>AMC Contract (optional)</Label>
                  <Select value={form.amc_contract_id} onValueChange={v => setForm(f => ({ ...f, amc_contract_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Link to AMC" /></SelectTrigger>
                    <SelectContent>{amcContracts.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.contract_number}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Asset (optional)</Label>
                <Select value={form.asset_id} onValueChange={v => setForm(f => ({ ...f, asset_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Link to asset" /></SelectTrigger>
                  <SelectContent>{assets.map(a => <SelectItem key={a.id} value={a.id}>{a.name} ({a.asset_tag})</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>Assign Engineer</Label>
              <Select value={form.assigned_user_id} onValueChange={v => setForm(f => ({ ...f, assigned_user_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select engineer" /></SelectTrigger>
                <SelectContent>{engineers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Visit Date *</Label>
                <Input type="date" value={form.visit_date} onChange={e => setForm(f => ({ ...f, visit_date: e.target.value }))} />
              </div>
              <div>
                <Label>Time Slot</Label>
                <Input type="time" value={form.scheduled_time} onChange={e => setForm(f => ({ ...f, scheduled_time: e.target.value }))} />
              </div>
              <div>
                <Label>Expected Duration</Label>
                <Input value={form.expected_duration} onChange={e => setForm(f => ({ ...f, expected_duration: e.target.value }))} placeholder="e.g. 2 hours" />
              </div>
            </div>

            <div>
              <Label>Location</Label>
              <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Auto-filled from client or enter manually" />
            </div>

            <div>
              <Label>Problem Description</Label>
              <Textarea value={form.problem_description} onChange={e => setForm(f => ({ ...f, problem_description: e.target.value }))} placeholder="Describe the issue" rows={2} />
            </div>
            <div>
              <Label>Instructions for Engineer</Label>
              <Textarea value={form.instructions} onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))} placeholder="Special instructions" rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createVisit.isPending}>
              {createVisit.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Plus className="h-4 w-4 mr-1" />}
              Schedule Visit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Visit Detail Dialog */}
      <Dialog open={!!showDetail} onOpenChange={o => !o && setShowDetail(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          {showDetail && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {showDetail.visit_title || 'Visit Details'}
                  {statusBadge(showDetail.status)}
                  {showDetail.amc_contract_id && (
                    <Badge variant="secondary" className="text-[9px]">AMC</Badge>
                  )}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span className="text-muted-foreground">Type:</span> {typeBadge(showDetail.visit_type)}</div>
                  <div><span className="text-muted-foreground">Priority:</span> {priorityBadge(showDetail.priority)}</div>
                  <div><span className="text-muted-foreground">Client:</span> {showDetail.client_name || '—'}</div>
                  <div><span className="text-muted-foreground">Engineer:</span> {showDetail.engineer_name || 'Unassigned'}</div>
                  <div><span className="text-muted-foreground">Date:</span> {format(new Date(showDetail.visit_date), 'MMM dd, yyyy')}</div>
                  <div><span className="text-muted-foreground">Time:</span> {showDetail.scheduled_time || '—'}</div>
                  {showDetail.expected_duration && <div><span className="text-muted-foreground">Duration:</span> {showDetail.expected_duration}</div>}
                  {showDetail.deal_title && <div><span className="text-muted-foreground">Deal:</span> {showDetail.deal_title}</div>}
                  {showDetail.amc_title && <div><span className="text-muted-foreground">AMC:</span> {showDetail.amc_title}</div>}
                  {showDetail.assigned_by_name && <div><span className="text-muted-foreground">Assigned By:</span> {showDetail.assigned_by_name}</div>}
                </div>

                {showDetail.location && (
                  <div className="p-2 rounded bg-muted/40 text-xs">
                    <MapPin className="h-3 w-3 inline mr-1" />{showDetail.location}
                  </div>
                )}

                {showDetail.problem_description && (
                  <div>
                    <p className="text-xs font-medium mb-1">Problem Description</p>
                    <p className="text-xs text-muted-foreground">{showDetail.problem_description}</p>
                  </div>
                )}
                {showDetail.instructions && (
                  <div>
                    <p className="text-xs font-medium mb-1">Instructions</p>
                    <p className="text-xs text-muted-foreground">{showDetail.instructions}</p>
                  </div>
                )}

                {/* GPS Data */}
                {(showDetail.check_in_lat || showDetail.check_out_lat) && (
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                    <p className="text-xs font-medium mb-2 flex items-center gap-1"><Navigation className="h-3 w-3" /> GPS Tracking</p>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      {showDetail.check_in_lat && (
                        <div>
                          <span className="text-muted-foreground">Check-in:</span>{' '}
                          <a href={`https://maps.google.com/?q=${showDetail.check_in_lat},${showDetail.check_in_lng}`} target="_blank" rel="noopener" className="text-primary hover:underline">
                            {showDetail.check_in_lat.toFixed(5)}, {showDetail.check_in_lng?.toFixed(5)}
                          </a>
                          {showDetail.check_in_time && <span className="ml-1">({format(new Date(showDetail.check_in_time), 'HH:mm')})</span>}
                        </div>
                      )}
                      {showDetail.check_out_lat && (
                        <div>
                          <span className="text-muted-foreground">Check-out:</span>{' '}
                          <a href={`https://maps.google.com/?q=${showDetail.check_out_lat},${showDetail.check_out_lng}`} target="_blank" rel="noopener" className="text-primary hover:underline">
                            {showDetail.check_out_lat.toFixed(5)}, {showDetail.check_out_lng?.toFixed(5)}
                          </a>
                          {showDetail.check_out_time && <span className="ml-1">({format(new Date(showDetail.check_out_time), 'HH:mm')})</span>}
                        </div>
                      )}
                    </div>
                    {showDetail.distance_km != null && (
                      <p className="text-[11px] mt-1"><span className="text-muted-foreground">Distance:</span> <span className="font-medium">{showDetail.distance_km} km</span></p>
                    )}
                  </div>
                )}

                {/* Report */}
                {showDetail.status === 'completed' && (
                  <div className="p-3 rounded-lg bg-muted/40 space-y-2">
                    <p className="text-xs font-medium flex items-center gap-1"><FileText className="h-3 w-3" /> Service Report</p>
                    {showDetail.work_done_summary && <div className="text-xs"><span className="text-muted-foreground">Work Done:</span> {showDetail.work_done_summary}</div>}
                    {showDetail.issue_resolved != null && <div className="text-xs"><span className="text-muted-foreground">Issue Resolved:</span> {showDetail.issue_resolved ? 'Yes' : 'No'}</div>}
                    {showDetail.parts_used && <div className="text-xs"><span className="text-muted-foreground">Parts Used:</span> {showDetail.parts_used}</div>}
                    {showDetail.client_feedback && <div className="text-xs"><span className="text-muted-foreground">Client Feedback:</span> {showDetail.client_feedback}</div>}
                    {showDetail.customer_signature && <Badge variant="default" className="text-[9px]"><CheckCircle className="h-2.5 w-2.5 mr-0.5" /> Client Signed</Badge>}
                    {showDetail.report_notes && <div className="text-xs"><span className="text-muted-foreground">Notes:</span> {showDetail.report_notes}</div>}
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t flex-wrap">
                  {renderActions(showDetail)}
                  {showDetail.status !== 'completed' && showDetail.status !== 'cancelled' && (
                    <Button variant="outline" size="sm" className="h-7 text-xs"
                      onClick={() => updateVisit.mutate({ id: showDetail.id, status: 'rescheduled' } as any)}>
                      Reschedule
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Visit Report Dialog */}
      <Dialog open={!!showReport} onOpenChange={o => !o && setShowReport(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Visit Report</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Work Done Summary *</Label>
              <Textarea value={reportForm.work_done_summary} onChange={e => setReportForm(f => ({ ...f, work_done_summary: e.target.value }))} rows={3} />
            </div>
            <div className="flex items-center gap-2">
              <Label>Issue Resolved?</Label>
              <Switch checked={reportForm.issue_resolved} onCheckedChange={v => setReportForm(f => ({ ...f, issue_resolved: v }))} />
              <span className="text-xs">{reportForm.issue_resolved ? 'Yes' : 'No'}</span>
            </div>
            <div>
              <Label>Parts Used</Label>
              <Input value={reportForm.parts_used} onChange={e => setReportForm(f => ({ ...f, parts_used: e.target.value }))} placeholder="List parts used" />
            </div>
            <div>
              <Label>Client Feedback</Label>
              <Textarea value={reportForm.client_feedback} onChange={e => setReportForm(f => ({ ...f, client_feedback: e.target.value }))} rows={2} />
            </div>
            <div>
              <Label>Additional Notes</Label>
              <Textarea value={reportForm.report_notes} onChange={e => setReportForm(f => ({ ...f, report_notes: e.target.value }))} rows={2} />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={reportForm.customer_signature} onCheckedChange={v => setReportForm(f => ({ ...f, customer_signature: v }))} />
              <Label className="text-xs">Client Signature Obtained</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReport(null)}>Cancel</Button>
            <Button onClick={handleSubmitReport} disabled={updateVisit.isPending}>
              {updateVisit.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <CheckCircle className="h-4 w-4 mr-1" />}
              Submit Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Recurring Visit Generation Dialog */}
      <Dialog open={showRecurring} onOpenChange={setShowRecurring}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" /> Generate AMC Recurring Visits
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>AMC Contract *</Label>
              <Select value={recurringForm.amc_contract_id} onValueChange={v => setRecurringForm(f => ({ ...f, amc_contract_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select AMC contract" /></SelectTrigger>
                <SelectContent>{amcContracts.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.contract_number} - {a.client_name || a.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            <div>
              <Label>Visit Frequency</Label>
              <Select value={recurringForm.frequency} onValueChange={v => setRecurringForm(f => ({ ...f, frequency: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="biweekly">Bi-Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Default Engineer (optional)</Label>
              <Select value={recurringForm.assigned_user_id} onValueChange={v => setRecurringForm(f => ({ ...f, assigned_user_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Auto-assign to engineer" /></SelectTrigger>
                <SelectContent>{engineers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            {recurringForm.amc_contract_id && (() => {
              const amcVisits = visits.filter(v => v.amc_contract_id === recurringForm.amc_contract_id);
              const completed = amcVisits.filter(v => v.status === 'completed').length;
              const pending = amcVisits.filter(v => ['scheduled', 'assigned', 'in_transit', 'on_site'].includes(v.status)).length;
              return (
                <div className="p-3 rounded-lg bg-muted/40 space-y-1">
                  <p className="text-xs font-medium">Existing Visits for this AMC</p>
                  <div className="flex gap-4 text-xs">
                    <span>Total: <strong>{amcVisits.length}</strong></span>
                    <span className="text-green-600">Completed: <strong>{completed}</strong></span>
                    <span className="text-yellow-600">Pending: <strong>{pending}</strong></span>
                  </div>
                </div>
              );
            })()}

            <p className="text-xs text-muted-foreground">
              Visits will be generated from today (or contract start date if future) until the contract end date. Duplicate dates will be skipped.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRecurring(false)}>Cancel</Button>
            <Button onClick={handleGenerateRecurring} disabled={recurringLoading}>
              {recurringLoading ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <RefreshCw className="h-4 w-4 mr-1" />}
              Generate Visits
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ITVisitsTab;
