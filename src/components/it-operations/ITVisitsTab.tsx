import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MultiSelect } from '@/components/ui/multi-select';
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
  Navigation, Loader2, AlertTriangle, Square, MoreHorizontal,
  Building2, Wrench, Eye, ChevronLeft, ChevronRight, Filter, Download, RefreshCw,
  Search, BarChart3, Send, TrendingUp, Shield, Pencil, Trash2, UserPlus,
  CalendarClock, ArrowRightLeft, ClipboardPlus, Zap, LinkIcon, Eraser
} from 'lucide-react';
import { SignaturePad } from '@/components/ui/signature-pad';
import VisitCommentsHistory from '@/components/it-operations/VisitCommentsHistory';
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

const STATUS_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
  scheduled: { label: 'Scheduled', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', dot: 'bg-blue-500' },
  assigned: { label: 'Assigned', color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400', dot: 'bg-indigo-500' },
  in_transit: { label: 'In Transit', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400', dot: 'bg-purple-500' },
  on_site: { label: 'On Site', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400', dot: 'bg-amber-500' },
  completed: { label: 'Completed', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', dot: 'bg-green-500' },
  cancelled: { label: 'Cancelled', color: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  rescheduled: { label: 'Rescheduled', color: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400', dot: 'bg-pink-500' },
};

const priorityBadge = (p: string) => {
  const cfg = PRIORITIES.find(pr => pr.value === p) || PRIORITIES[1];
  return <Badge className={`text-[10px] ${cfg.color}`}>{cfg.label}</Badge>;
};

const statusBadge = (s: string) => {
  const cfg = STATUS_CONFIG[s] || STATUS_CONFIG.scheduled;
  return (
    <Badge className={`text-[10px] gap-1 ${cfg.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </Badge>
  );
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
    <Badge variant="outline" className="text-[10px] gap-1 capitalize">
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
  client_ids?: string[];
  client_location_id: string;
  deal_id: string;
  lead_id: string;
  amc_contract_id: string;
  assigned_user_id: string;
  engineer_ids: string[];
  visit_date: string;
  scheduled_time: string;
  end_time: string;
  expected_duration: string;
  location: string;
  problem_description: string;
  instructions: string;
  asset_id: string;
}

const emptyForm: CreateForm = {
  visit_title: '', visit_type: 'support', priority: 'medium', client_id: '', client_ids: [], client_location_id: '',
  deal_id: '', lead_id: '', amc_contract_id: '', assigned_user_id: '', engineer_ids: [],
  visit_date: '', scheduled_time: '', end_time: '', expected_duration: '', location: '',
  problem_description: '', instructions: '', asset_id: '',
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
  const [showEdit, setShowEdit] = useState<FieldServiceVisit | null>(null);
  const [showDelete, setShowDelete] = useState<FieldServiceVisit | null>(null);
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [newLocationForm, setNewLocationForm] = useState({ location_name: '', address: '', city: '', state: '', contact_person: '', contact_phone: '', is_primary: false });
  const [addLocationFor, setAddLocationFor] = useState<'create' | 'edit'>('create');
  const [form, setForm] = useState<CreateForm>(emptyForm);
  const [editForm, setEditForm] = useState<CreateForm>(emptyForm);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [engineerFilter, setEngineerFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [trackingId, setTrackingId] = useState<string | null>(null);

  // Report form
  const [reportForm, setReportForm] = useState({
    work_done_summary: '', issue_resolved: true, parts_used: '',
    client_feedback: '', customer_signature: false, report_notes: '',
    issues_found: '', resolution: '', customer_signature_url: '' as string,
    visit_images: [] as string[],
  });
  const [uploadingImage, setUploadingImage] = useState(false);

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
      const { data } = await supabase.from('profiles').select('id, full_name, email, is_active, deleted_at, lifecycle_state').order('full_name');
      const { filterActiveUsers } = await import('@/lib/itsm/filterDeletedUsers');
      return filterActiveUsers(data || []);
    },
  });

  const { data: deals = [] } = useQuery({
    queryKey: ['deals-it-visits'],
    queryFn: async () => {
      const { data } = await supabase.from('closures').select('id, business_name').order('business_name');
      return data || [];
    },
  });

  const { data: leads = [] } = useQuery({
    queryKey: ['leads-it-visits'],
    queryFn: async () => {
      const { data } = await supabase.from('leads').select('id, business_name').is('deleted_at', null).order('business_name');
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

  // Client locations query
  const { data: clientLocations = [], refetch: refetchLocations } = useQuery({
    queryKey: ['client-locations-visits'],
    queryFn: async () => {
      const { data } = await supabase.from('client_locations' as any).select('id, client_id, location_name, address, city, state, is_primary, is_active, contact_person, contact_phone').eq('is_active', true).order('is_primary', { ascending: false });
      return (data || []) as any[];
    },
  });





  // Engineer visit counts for availability display
  const engineerTodayCounts = useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const counts = new Map<string, number>();
    visits.forEach(v => {
      if (v.visit_date.split('T')[0] !== todayStr) return;
      // Count primary assignment
      if (v.assigned_user_id) counts.set(v.assigned_user_id, (counts.get(v.assigned_user_id) || 0) + 1);
      // Count multi-engineer assignments
      (v.assigned_engineers || []).forEach(e => {
        counts.set(e.id, (counts.get(e.id) || 0) + 1);
      });
    });
    return counts;
  }, [visits]);

  const engineerOptionsWithAvailability = useMemo(() =>
    engineers.map(e => {
      const count = engineerTodayCounts.get(e.id) || 0;
      return {
        value: e.id,
        label: `${e.full_name}${count > 0 ? ` (${count} visits today)` : ' (Available)'}`,
      };
    }),
    [engineers, engineerTodayCounts]
  );

  const handleClientChange = (clientId: string) => {
    setForm(f => ({ ...f, client_id: clientId, client_location_id: '' }));
    const locs = clientLocations.filter((l: any) => l.client_id === clientId);
    if (locs.length === 1) {
      setForm(f => ({ ...f, client_location_id: locs[0].id, location: locs[0].address || '' }));
    } else {
      const client = clients.find(c => c.id === clientId);
      if (client?.address && !form.location) {
        setForm(f => ({ ...f, location: client.address }));
      }
    }
  };

  const handleEditClientChange = (clientId: string) => {
    setEditForm(f => ({ ...f, client_id: clientId, client_location_id: '' }));
    const locs = clientLocations.filter((l: any) => l.client_id === clientId);
    if (locs.length === 1) {
      setEditForm(f => ({ ...f, client_location_id: locs[0].id, location: locs[0].address || '' }));
    } else {
      const client = clients.find(c => c.id === clientId);
      if (client?.address && !editForm.location) {
        setEditForm(f => ({ ...f, location: client.address }));
      }
    }
  };

  const handleLocationSelect = (locationId: string, formSetter: React.Dispatch<React.SetStateAction<CreateForm>>) => {
    formSetter(f => ({ ...f, client_location_id: locationId }));
    const loc = clientLocations.find((l: any) => l.id === locationId);
    if (loc) {
      formSetter(f => ({ ...f, location: [loc.address, loc.city, loc.state].filter(Boolean).join(', ') }));
    }
  };

  const handleAddNewLocation = async (formTarget: 'create' | 'edit') => {
    const targetClientId = formTarget === 'create' ? form.client_id : editForm.client_id;
    if (!targetClientId || !newLocationForm.location_name) {
      toast.error('Location name is required');
      return;
    }
    const { data, error } = await supabase.from('client_locations' as any).insert({
      client_id: targetClientId,
      tenant_id: tenant!.id,
      ...newLocationForm,
    }).select().single();
    if (error) { toast.error(error.message); return; }
    await refetchLocations();
    const setter = formTarget === 'create' ? setForm : setEditForm;
    setter(f => ({ ...f, client_location_id: (data as any).id, location: [newLocationForm.address, newLocationForm.city, newLocationForm.state].filter(Boolean).join(', ') }));
    setShowAddLocation(false);
    setNewLocationForm({ location_name: '', address: '', city: '', state: '', contact_person: '', contact_phone: '', is_primary: false });
    toast.success('Location added');
  };

  // Stats
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const stats = useMemo(() => {
    const total = visits.length;
    const todayVisits = visits.filter(v => v.visit_date.split('T')[0] === todayStr);
    const scheduledToday = todayVisits.filter(v => v.status === 'scheduled' || v.status === 'assigned').length;
    const completedToday = todayVisits.filter(v => v.status === 'completed').length;
    const completed = visits.filter(v => v.status === 'completed').length;
    const pending = visits.filter(v => ['scheduled', 'assigned', 'in_transit', 'on_site'].includes(v.status)).length;
    const overdue = visits.filter(v =>
      ['scheduled', 'assigned'].includes(v.status) &&
      isBefore(new Date(v.visit_date), new Date()) && !isToday(new Date(v.visit_date))
    ).length;
    const amcVisits = visits.filter(v => v.amc_contract_id).length;
    return { total, completed, pending, overdue, amcVisits, todayTotal: todayVisits.length, scheduledToday, completedToday, todayVisits };
  }, [visits, todayStr]);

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

  // Filtered visits - enhanced with more filters
  const filteredVisits = useMemo(() => {
    return visits.filter(v => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (typeFilter !== 'all' && v.visit_type !== typeFilter) return false;
      if (priorityFilter !== 'all' && v.priority !== priorityFilter) return false;
      if (engineerFilter !== 'all') {
        const matchesPrimary = v.assigned_user_id === engineerFilter;
        const matchesMulti = (v.assigned_engineers || []).some(e => e.id === engineerFilter);
        if (!matchesPrimary && !matchesMulti) return false;
      }
      if (dateFilter && v.visit_date.split('T')[0] !== dateFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match = (v.visit_title || '').toLowerCase().includes(q) ||
          (v.client_name || '').toLowerCase().includes(q) ||
          (v.engineer_name || '').toLowerCase().includes(q) ||
          (v.location || '').toLowerCase().includes(q) ||
          (v.amc_title || '').toLowerCase().includes(q) ||
          (v.deal_title || '').toLowerCase().includes(q) ||
          (v.lead_title || '').toLowerCase().includes(q) ||
          (v.assigned_engineers || []).some(e => e.name.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [visits, statusFilter, typeFilter, priorityFilter, engineerFilter, dateFilter, searchQuery]);

  // Engineer workload
  const engineerWorkload = useMemo(() => {
    const map = new Map<string, { name: string; total: number; completed: number; pending: number; todayCount: number }>();
    visits.forEach(v => {
      const addToMap = (id: string, name: string) => {
        const existing = map.get(id) || { name, total: 0, completed: 0, pending: 0, todayCount: 0 };
        existing.total++;
        if (v.status === 'completed') existing.completed++;
        else if (v.status !== 'cancelled') existing.pending++;
        if (v.visit_date.split('T')[0] === todayStr) existing.todayCount++;
        map.set(id, existing);
      };
      if (v.assigned_user_id) addToMap(v.assigned_user_id, v.engineer_name || 'Unknown');
      (v.assigned_engineers || []).forEach(e => addToMap(e.id, e.name));
    });
    return Array.from(map.entries()).map(([id, data]) => ({ id, ...data })).sort((a, b) => b.todayCount - a.todayCount);
  }, [visits, todayStr]);

  // Create visit
  const handleCreate = async () => {
    const targetClientIds = (form.client_ids && form.client_ids.length > 0)
      ? form.client_ids
      : (form.client_id ? [form.client_id] : []);

    if (targetClientIds.length === 0 || !form.visit_date) {
      toast.error('At least one client and Visit Date are required');
      return;
    }

    try {
      for (const cId of targetClientIds) {
        const clientObj = clients.find((c: any) => c.id === cId);
        const locs = clientLocations.filter((l: any) => l.client_id === cId);
        const locationStr = form.location || (locs[0] ? [locs[0].address, locs[0].city].filter(Boolean).join(', ') : (clientObj?.address || null));

        await createVisit.mutateAsync({
          visit_title: form.visit_title
            ? (targetClientIds.length > 1 ? `${form.visit_title} (${clientObj?.business_name || ''})` : form.visit_title)
            : (targetClientIds.length > 1 ? `Visit for ${clientObj?.business_name || 'Client'}` : null),
          visit_type: form.visit_type,
          priority: form.priority,
          client_id: cId,
          client_location_id: form.client_location_id || (locs[0]?.id || null),
          deal_id: form.deal_id || null,
          lead_id: form.lead_id || null,
          amc_contract_id: form.amc_contract_id || null,
          assigned_user_id: form.assigned_user_id || null,
          asset_id: form.asset_id || null,
          visit_date: form.visit_date,
          scheduled_time: form.scheduled_time ? new Date(`${form.visit_date}T${form.scheduled_time}:00`).toISOString() : null,
          expected_duration: form.expected_duration || null,
          location: locationStr,
          problem_description: form.problem_description || null,
          instructions: form.instructions || null,
          status: form.assigned_user_id || form.engineer_ids.length > 0 ? 'assigned' : 'scheduled',
          engineer_ids: form.engineer_ids,
        } as any);
      }
      setShowCreate(false);
      setForm(emptyForm);
      toast.success(`${targetClientIds.length} visit${targetClientIds.length > 1 ? 's' : ''} scheduled successfully`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to schedule visit');
    }
  };

  // Edit visit
  const handleOpenEdit = (visit: FieldServiceVisit) => {
    setEditForm({
      visit_title: visit.visit_title || '',
      visit_type: visit.visit_type,
      priority: visit.priority,
      client_id: visit.client_id || '',
      client_location_id: visit.client_location_id || '',
      deal_id: visit.deal_id || '',
      lead_id: visit.lead_id || '',
      amc_contract_id: visit.amc_contract_id || '',
      assigned_user_id: visit.assigned_user_id || '',
      engineer_ids: (visit.assigned_engineers || []).map(e => e.id),
      visit_date: visit.visit_date.split('T')[0],
      scheduled_time: visit.scheduled_time
        ? (visit.scheduled_time.includes('T')
            ? format(new Date(visit.scheduled_time), 'HH:mm')
            : visit.scheduled_time)
        : '',
      end_time: '',
      expected_duration: visit.expected_duration || '',
      location: visit.location || '',
      problem_description: visit.problem_description || '',
      instructions: visit.instructions || '',
      asset_id: visit.asset_id || '',
    });
    setShowEdit(visit);
  };

  const handleSaveEdit = () => {
    if (!showEdit) return;
    updateVisit.mutate({
      id: showEdit.id,
      visit_title: editForm.visit_title || null,
      visit_type: editForm.visit_type,
      priority: editForm.priority,
      client_id: editForm.client_id || null,
      client_location_id: editForm.client_location_id || null,
      deal_id: editForm.deal_id || null,
      lead_id: editForm.lead_id || null,
      amc_contract_id: editForm.amc_contract_id || null,
      assigned_user_id: editForm.assigned_user_id || null,
      asset_id: editForm.asset_id || null,
      visit_date: editForm.visit_date,
      scheduled_time: editForm.scheduled_time
        ? (editForm.scheduled_time.includes('T')
            ? editForm.scheduled_time
            : new Date(`${editForm.visit_date}T${editForm.scheduled_time}:00`).toISOString())
        : null,
      expected_duration: editForm.expected_duration || null,
      location: editForm.location || null,
      problem_description: editForm.problem_description || null,
      instructions: editForm.instructions || null,
      engineer_ids: editForm.engineer_ids,
    } as any, { onSuccess: () => setShowEdit(null) });
  };

  // Delete visit
  const handleDeleteVisit = async () => {
    if (!showDelete) return;
    const { error } = await supabase.from('field_service_visits').delete().eq('id', showDelete.id);
    if (error) {
      toast.error(error.message);
    } else {
      queryClient.invalidateQueries({ queryKey: ['field-service-visits'] });
      toast.success('Visit deleted');
    }
    setShowDelete(null);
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
      issues_found: visit.issues_found || '',
      resolution: visit.resolution || '',
      customer_signature_url: visit.customer_signature_url || '',
      visit_images: (visit.visit_images as string[] | null) || [],
    });
  };

  // Upload signature to storage
  const uploadSignature = async (dataUrl: string, visitId: string): Promise<string | null> => {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const path = `signatures/${visitId}_${Date.now()}.png`;
      const { error } = await supabase.storage.from('visit-attachments').upload(path, blob, { contentType: 'image/png' });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from('visit-attachments').getPublicUrl(path);
      return urlData.publicUrl;
    } catch (e: any) {
      console.error('Signature upload failed:', e);
      return null;
    }
  };

  // Upload visit image
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImage(true);
    try {
      const newUrls: string[] = [];
      for (const file of Array.from(files)) {
        const path = `visit-photos/${showReport?.id || 'temp'}_${Date.now()}_${file.name}`;
        const { error } = await supabase.storage.from('visit-attachments').upload(path, file, { contentType: file.type });
        if (error) throw error;
        const { data: urlData } = supabase.storage.from('visit-attachments').getPublicUrl(path);
        newUrls.push(urlData.publicUrl);
      }
      setReportForm(f => ({ ...f, visit_images: [...f.visit_images, ...newUrls] }));
      toast.success(`${newUrls.length} image(s) uploaded`);
    } catch (err: any) {
      toast.error(err.message || 'Image upload failed');
    }
    setUploadingImage(false);
  };

  // Submit report
  const handleSubmitReport = async () => {
    if (!showReport) return;
    let signatureUrl = reportForm.customer_signature_url || null;
    // If there's a data URL signature, upload it first
    if (signatureUrl && signatureUrl.startsWith('data:')) {
      signatureUrl = await uploadSignature(signatureUrl, showReport.id);
    }
    updateVisit.mutate({
      id: showReport.id, status: 'completed',
      check_out_time: new Date().toISOString(),
      work_done_summary: reportForm.work_done_summary || null,
      issue_resolved: reportForm.issue_resolved,
      parts_used: reportForm.parts_used || null,
      client_feedback: reportForm.client_feedback || null,
      customer_signature: !!signatureUrl || reportForm.customer_signature,
      customer_signature_url: signatureUrl,
      report_notes: reportForm.report_notes || null,
      issues_found: reportForm.issues_found || null,
      resolution: reportForm.resolution || null,
      visit_images: reportForm.visit_images.length > 0 ? reportForm.visit_images : null,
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
      const [tenantRes, orgRes] = await Promise.all([
        supabase.from('tenants').select('logo_url, name, company_domain').eq('id', tenant!.id).single(),
        supabase.from('organization_settings').select('setting_key, setting_value').eq('tenant_id', tenant!.id).in('setting_key', ['company_address', 'company_phone', 'company_email', 'company_website']),
      ]);
      const orgMap = new Map((orgRes.data || []).map(s => [s.setting_key, s.setting_value as string]));
      return {
        logo_url: tenantRes.data?.logo_url,
        address: orgMap.get('company_address') || '',
        phone: orgMap.get('company_phone') || '',
        email: orgMap.get('company_email') || '',
        website: orgMap.get('company_website') || tenantRes.data?.company_domain || '',
      };
    },
    enabled: !!tenant,
  });

  const handleDownloadReport = async (visit: FieldServiceVisit) => {
    const engineerNames = [
      visit.engineer_name,
      ...(visit.assigned_engineers || []).map(e => e.name),
    ].filter(Boolean);

    await downloadServiceReportPdf({
      visit: {
        ...visit,
        engineer_name: engineerNames.length > 0 ? engineerNames.join(', ') : undefined,
      },
      companyName: tenant?.name || 'Company',
      companyLogo: tenantBranding?.logo_url || undefined,
      companyAddress: tenantBranding?.address || undefined,
      companyPhone: tenantBranding?.phone || undefined,
      companyEmail: tenantBranding?.email || undefined,
      companyWebsite: tenantBranding?.website || undefined,
      brandColor: '#1e40af',
    });
  };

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

  // Inline status change
  const handleStatusChange = (visit: FieldServiceVisit, newStatus: string) => {
    updateVisit.mutate({ id: visit.id, status: newStatus } as any);
  };

  // Assign engineer inline
  const handleAssignEngineer = (visit: FieldServiceVisit, engineerId: string) => {
    updateVisit.mutate({
      id: visit.id,
      assigned_user_id: engineerId,
      status: visit.status === 'scheduled' ? 'assigned' : visit.status,
    } as any);
  };

  // Render engineers display (multi-engineer aware)
  const renderEngineers = (visit: FieldServiceVisit) => {
    const allEngineers = [
      ...(visit.engineer_name ? [visit.engineer_name] : []),
      ...(visit.assigned_engineers || []).filter(e => e.id !== visit.assigned_user_id).map(e => e.name),
    ];
    if (allEngineers.length === 0) {
      return <span className="text-muted-foreground italic text-xs">Unassigned</span>;
    }
    if (allEngineers.length === 1) {
      return <span className="text-xs">{allEngineers[0]}</span>;
    }
    return (
      <div className="flex items-center gap-1">
        <span className="text-xs">{allEngineers[0]}</span>
        <Badge variant="secondary" className="text-[9px] px-1 py-0">+{allEngineers.length - 1}</Badge>
      </div>
    );
  };

  // Render the actions dropdown for each visit row
  const renderActions = (visit: FieldServiceVisit) => {
    const isTracking = trackingId === visit.id;
    return (
      <div className="flex gap-1 items-center justify-end">
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" title="View" onClick={() => setShowDetail(visit)}>
          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" title="Edit" onClick={() => handleOpenEdit(visit)}>
          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" title="Delete" onClick={() => setShowDelete(visit)}>
          <Trash2 className="h-3.5 w-3.5 text-destructive/70" />
        </Button>

        {visit.status === 'in_transit' && (
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={isTracking} onClick={() => handleCheckIn(visit)}>
            {isTracking ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />} Check In
          </Button>
        )}
        {visit.status === 'on_site' && (
          <Button variant="default" size="sm" className="h-7 text-xs gap-1" disabled={isTracking} onClick={() => handleCheckOut(visit)}>
            {isTracking ? <Loader2 className="h-3 w-3 animate-spin" /> : <Square className="h-3 w-3" />} Complete
          </Button>
        )}
        {visit.status === 'completed' && (
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => handleDownloadReport(visit)}>
            <Download className="h-3 w-3" /> Report
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {visit.status !== 'completed' && visit.status !== 'cancelled' && (
              <>
                <DropdownMenuItem className="text-xs gap-2" disabled>
                  <ArrowRightLeft className="h-3 w-3" /> Change Status
                </DropdownMenuItem>
                {Object.entries(STATUS_CONFIG).filter(([k]) => k !== visit.status).map(([k, v]) => (
                  <DropdownMenuItem key={k} className="text-xs pl-7 gap-2" onClick={() => handleStatusChange(visit, k)}>
                    <span className={`h-2 w-2 rounded-full ${v.dot}`} />
                    {v.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </>
            )}

            {visit.status !== 'completed' && visit.status !== 'cancelled' && (
              <>
                <DropdownMenuItem className="text-xs gap-2" disabled>
                  <UserPlus className="h-3 w-3" /> Assign Engineer
                </DropdownMenuItem>
                {engineers.slice(0, 5).map(eng => (
                  <DropdownMenuItem key={eng.id} className="text-xs pl-7" onClick={() => handleAssignEngineer(visit, eng.id)}>
                    {eng.full_name}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </>
            )}

            {visit.status !== 'completed' && visit.status !== 'cancelled' && (
              <DropdownMenuItem className="text-xs gap-2" onClick={() => {
                setShowReport(visit);
                setReportForm({
                  work_done_summary: visit.work_done_summary || '',
                  issue_resolved: visit.issue_resolved ?? true,
                  parts_used: visit.parts_used || '',
                  client_feedback: visit.client_feedback || '',
                  customer_signature: visit.customer_signature || false,
                  report_notes: visit.report_notes || '',
                  issues_found: visit.issues_found || '',
                  resolution: visit.resolution || '',
                  customer_signature_url: visit.customer_signature_url || '',
                  visit_images: (visit.visit_images as string[] | null) || [],
                });
              }}>
                <ClipboardPlus className="h-3 w-3" /> Add Report
              </DropdownMenuItem>
            )}

            {visit.status === 'completed' && (
              <>
                <DropdownMenuItem className="text-xs gap-2" onClick={() => handleSendToClient(visit)}>
                  <Send className="h-3 w-3" /> Send to Client
                </DropdownMenuItem>
                <DropdownMenuItem className="text-xs gap-2" onClick={() => handleDownloadReport(visit)}>
                  <Download className="h-3 w-3" /> Download PDF
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };

  // Form fields component reused for Create & Edit
  const renderFormFields = (
    formData: CreateForm,
    setFormData: React.Dispatch<React.SetStateAction<CreateForm>>,
    clientChangeHandler: (id: string) => void
  ) => (
    <div className="space-y-4">
      <div>
        <Label>Visit Title</Label>
        <Input value={formData.visit_title} onChange={e => setFormData(f => ({ ...f, visit_title: e.target.value }))} placeholder="e.g. Server Installation at ABC Corp" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Visit Type</Label>
          <Select value={formData.visit_type} onValueChange={v => setFormData(f => ({ ...f, visit_type: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{VISIT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Priority</Label>
          <Select value={formData.priority} onValueChange={v => setFormData(f => ({ ...f, priority: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      {/* Multi-Engineer Assignment */}
      <div className="border rounded-lg p-3 space-y-3 bg-muted/20">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
          <Users className="h-3 w-3" /> Engineer Assignment
        </p>
        <div>
          <Label>Primary Engineer</Label>
          <Select value={formData.assigned_user_id} onValueChange={v => setFormData(f => ({ ...f, assigned_user_id: v }))}>
            <SelectTrigger><SelectValue placeholder="Select primary engineer" /></SelectTrigger>
            <SelectContent>{engineerOptionsWithAvailability.map(e => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Additional Engineers (optional)</Label>
          <MultiSelect
            options={engineerOptionsWithAvailability}
            selected={formData.engineer_ids}
            onChange={v => setFormData(f => ({ ...f, engineer_ids: v }))}
            placeholder="Assign additional engineers..."
          />
        </div>
      </div>

      {/* CRM Linkage Section */}
      <div className="border rounded-lg p-3 space-y-3 bg-muted/20">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
          <LinkIcon className="h-3 w-3" /> CRM Linkage & Client Selection
        </p>
        <div>
          <Label>Client(s) *</Label>
          <MultiSelect
            options={clients.map(c => ({ value: c.id, label: c.business_name }))}
            selected={formData.client_ids && formData.client_ids.length > 0 ? formData.client_ids : (formData.client_id ? [formData.client_id] : [])}
            onChange={selectedIds => {
              const primaryId = selectedIds[0] || '';
              setFormData(f => ({
                ...f,
                client_ids: selectedIds,
                client_id: primaryId,
                client_location_id: selectedIds.length === 1 ? f.client_location_id : '',
              }));
              if (primaryId) {
                clientChangeHandler(primaryId);
              }
            }}
            placeholder="Select one or multiple clients..."
          />
        </div>

        {/* Location Picker - shows when client is selected */}
        {formData.client_id && (() => {
          const locs = clientLocations.filter((l: any) => l.client_id === formData.client_id);
          return (
            <div className="border rounded-md p-2.5 space-y-2 bg-background">
              <div className="flex items-center justify-between">
                <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> Visit Location</Label>
                <Button
                  type="button" variant="ghost" size="sm" className="h-6 text-[10px] gap-1"
                  onClick={() => { setAddLocationFor(formData === form ? 'create' : 'edit'); setShowAddLocation(true); }}
                >
                  <Plus className="h-3 w-3" /> Add Location
                </Button>
              </div>
              {locs.length > 0 ? (
                <div className="space-y-1.5">
                  {locs.map((loc: any) => (
                    <div
                      key={loc.id}
                      onClick={() => handleLocationSelect(loc.id, setFormData)}
                      className={cn(
                        'flex items-center gap-2 p-2 rounded-md border cursor-pointer transition-colors text-xs',
                        formData.client_location_id === loc.id
                          ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                          : 'border-border hover:bg-muted/50'
                      )}
                    >
                      <MapPin className={cn('h-3.5 w-3.5 shrink-0', formData.client_location_id === loc.id ? 'text-primary' : 'text-muted-foreground')} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{loc.location_name}{loc.is_primary && <span className="text-muted-foreground ml-1">(Primary)</span>}</p>
                        {loc.address && <p className="text-muted-foreground truncate">{[loc.address, loc.city, loc.state].filter(Boolean).join(', ')}</p>}
                        {loc.contact_person && <p className="text-muted-foreground">{loc.contact_person}{loc.contact_phone ? ` · ${loc.contact_phone}` : ''}</p>}
                      </div>
                      {formData.client_location_id === loc.id && <CheckCircle className="h-3.5 w-3.5 text-primary shrink-0" />}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground py-2">No locations added for this client. Click "Add Location" to create one.</p>
              )}
            </div>
          );
        })()}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Lead (optional)</Label>
            <Select value={formData.lead_id} onValueChange={v => setFormData(f => ({ ...f, lead_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Link to lead" /></SelectTrigger>
              <SelectContent>{leads.map((l: any) => <SelectItem key={l.id} value={l.id}>{l.business_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Deal (optional)</Label>
            <Select value={formData.deal_id} onValueChange={v => setFormData(f => ({ ...f, deal_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Link to deal" /></SelectTrigger>
              <SelectContent>{deals.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.business_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>AMC Contract (optional)</Label>
            <Select value={formData.amc_contract_id} onValueChange={v => setFormData(f => ({ ...f, amc_contract_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Link to AMC" /></SelectTrigger>
              <SelectContent>{amcContracts.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.contract_number}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Asset (optional)</Label>
            <Select value={formData.asset_id} onValueChange={v => setFormData(f => ({ ...f, asset_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Link to asset" /></SelectTrigger>
              <SelectContent>{assets.map(a => <SelectItem key={a.id} value={a.id}>{a.name} ({a.asset_tag})</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Schedule */}
      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label>Visit Date *</Label>
          <Input type="date" value={formData.visit_date} onChange={e => setFormData(f => ({ ...f, visit_date: e.target.value }))} />
        </div>
        <div>
          <Label>Start Time</Label>
          <Input type="time" value={formData.scheduled_time} onChange={e => setFormData(f => ({ ...f, scheduled_time: e.target.value }))} />
        </div>
        <div>
          <Label>Expected Duration</Label>
          <Input value={formData.expected_duration} onChange={e => setFormData(f => ({ ...f, expected_duration: e.target.value }))} placeholder="e.g. 2 hours" />
        </div>
      </div>
      <div>
        <Label>Location</Label>
        <Input value={formData.location} onChange={e => setFormData(f => ({ ...f, location: e.target.value }))} placeholder="Auto-filled from client or enter manually" />
      </div>
      <div>
        <Label>Problem Description</Label>
        <Textarea value={formData.problem_description} onChange={e => setFormData(f => ({ ...f, problem_description: e.target.value }))} placeholder="Describe the issue" rows={2} />
      </div>
      <div>
        <Label>Instructions for Engineer</Label>
        <Textarea value={formData.instructions} onChange={e => setFormData(f => ({ ...f, instructions: e.target.value }))} placeholder="Special instructions" rows={2} />
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Main Tabs */}
      <Tabs value={mainTab} onValueChange={v => setMainTab(v as any)}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <TabsList className="h-9">
            <TabsTrigger value="visits" className="text-xs gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5" /> All Visits
            </TabsTrigger>
            <TabsTrigger value="amc-dashboard" className="text-xs gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" /> AMC Dashboard
            </TabsTrigger>
          </TabsList>

          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5" onClick={() => setShowRecurring(true)}>
              <RefreshCw className="h-3.5 w-3.5" /> AMC Recurring
            </Button>
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setShowCreate(true)}>
              <Plus className="h-3.5 w-3.5" /> Schedule Visit
            </Button>
          </div>
        </div>

        {/* ===== ALL VISITS TAB ===== */}
        <TabsContent value="visits" className="space-y-5 mt-4">

          {/* Hero KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Card className="bg-primary/5 border-primary/20 col-span-2 md:col-span-1">
              <CardContent className="p-3.5">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10"><Zap className="h-4 w-4 text-primary" /></div>
                  <div>
                    <p className="text-2xl font-bold">{stats.todayTotal}</p>
                    <p className="text-[10px] text-muted-foreground">Today's Visits</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            {[
              { label: 'Scheduled Today', value: stats.scheduledToday, icon: <CalendarIcon className="h-4 w-4 text-blue-500" />, bg: 'bg-blue-500/10' },
              { label: 'Completed Today', value: stats.completedToday, icon: <CheckCircle className="h-4 w-4 text-green-500" />, bg: 'bg-green-500/10' },
              { label: 'Pending', value: stats.pending, icon: <Clock className="h-4 w-4 text-yellow-500" />, bg: 'bg-yellow-500/10' },
              { label: 'Overdue', value: stats.overdue, icon: <AlertTriangle className="h-4 w-4 text-red-500" />, bg: 'bg-red-500/10' },
              { label: 'AMC Visits', value: stats.amcVisits, icon: <Shield className="h-4 w-4 text-indigo-500" />, bg: 'bg-indigo-500/10' },
            ].map(s => (
              <Card key={s.label}>
                <CardContent className="p-3.5 flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${s.bg}`}>{s.icon}</div>
                  <div>
                    <p className="text-2xl font-bold">{s.value}</p>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Today's Schedule */}
          {stats.todayVisits.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-primary" />
                  Today's Schedule ({stats.todayVisits.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-1.5">
                  {stats.todayVisits
                    .sort((a, b) => (a.scheduled_time || '').localeCompare(b.scheduled_time || ''))
                    .map(v => (
                      <div key={v.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer group" onClick={() => setShowDetail(v)}>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`h-2 w-2 rounded-full shrink-0 ${(STATUS_CONFIG[v.status] || STATUS_CONFIG.scheduled).dot}`} />
                          <span className="text-xs font-medium text-muted-foreground w-14 shrink-0">{v.scheduled_time || '—'}</span>
                          <span className="text-sm truncate">{v.client_name || v.visit_title || 'Visit'}</span>
                          {renderEngineers(v)}
                        </div>
                        <div className="flex items-center gap-2">
                          {statusBadge(v.status)}
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={e => { e.stopPropagation(); handleOpenEdit(v); }}><Pencil className="h-3 w-3" /></Button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Smart Search & Filters */}
          <div className="flex items-center gap-2 flex-wrap sticky top-0 z-10 bg-background py-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search by client, engineer, deal, lead, title..."
                className="pl-8 h-8 text-xs"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <Tabs value={view} onValueChange={v => setView(v as any)}>
              <TabsList className="h-8">
                <TabsTrigger value="list" className="text-xs h-7 gap-1"><List className="h-3 w-3" />List</TabsTrigger>
                <TabsTrigger value="calendar" className="text-xs h-7 gap-1"><CalendarIcon className="h-3 w-3" />Calendar</TabsTrigger>
                <TabsTrigger value="engineer" className="text-xs h-7 gap-1"><Users className="h-3 w-3" />Engineers</TabsTrigger>
              </TabsList>
            </Tabs>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[120px] h-8 text-xs"><Filter className="h-3 w-3 mr-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[120px] h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {VISIT_TYPES.map(t => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[120px] h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                {PRIORITIES.map(p => (
                  <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={engineerFilter} onValueChange={setEngineerFilter}>
              <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Engineers</SelectItem>
                {engineers.map(e => (
                  <SelectItem key={e.id} value={e.id}>{e.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input type="date" className="w-[140px] h-8 text-xs" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
            <p className="text-xs text-muted-foreground">{filteredVisits.length} visits</p>
          </div>

          {/* List View */}
          {view === 'list' && (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Engineers</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>CRM</TableHead>
                      <TableHead className="text-right w-[200px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVisits.map(v => (
                      <TableRow key={v.id} className="group">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate max-w-[180px]">{v.visit_title || 'Untitled Visit'}</span>
                            {v.amc_contract_id && (
                              <Badge variant="secondary" className="text-[9px] px-1.5 py-0 shrink-0">AMC</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div>{v.client_name || '—'}</div>
                          {v.location_name && <div className="text-[10px] text-muted-foreground flex items-center gap-0.5"><MapPin className="h-2.5 w-2.5" />{v.location_name}</div>}
                        </TableCell>
                        <TableCell>{typeBadge(v.visit_type)}</TableCell>
                        <TableCell>{priorityBadge(v.priority)}</TableCell>
                        <TableCell>{renderEngineers(v)}</TableCell>
                        <TableCell>
                          <div className="text-xs">
                            {format(new Date(v.visit_date), 'MMM dd, yyyy')}
                            {v.scheduled_time && <span className="text-muted-foreground ml-1 text-[11px]">{v.scheduled_time}</span>}
                          </div>
                        </TableCell>
                        <TableCell>{statusBadge(v.status)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {v.lead_title && <Badge variant="outline" className="text-[8px] px-1 py-0">Lead</Badge>}
                            {v.deal_title && <Badge variant="outline" className="text-[8px] px-1 py-0">Deal</Badge>}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{renderActions(v)}</TableCell>
                      </TableRow>
                    ))}
                    {filteredVisits.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center text-sm text-muted-foreground py-12">
                          <div className="flex flex-col items-center gap-2">
                            <CalendarIcon className="h-8 w-8 text-muted-foreground/40" />
                            <p>No visits found</p>
                            <Button size="sm" variant="outline" onClick={() => setShowCreate(true)}>
                              <Plus className="h-3.5 w-3.5 mr-1" /> Schedule your first visit
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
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
                        isToday(day) && 'bg-primary/5 ring-1 ring-primary/20',
                      )}>
                        <div className={cn(
                          'text-[11px] mb-1',
                          isToday(day) ? 'font-bold text-primary' : 'text-muted-foreground',
                        )}>
                          {format(day, 'd')}
                          {dayVisits.length > 0 && (
                            <Badge variant="secondary" className="text-[8px] ml-1 px-1 py-0">{dayVisits.length}</Badge>
                          )}
                        </div>
                        <div className="space-y-0.5">
                          {dayVisits.slice(0, 3).map(v => (
                            <div key={v.id}
                              className={cn(
                                'text-[9px] px-1 py-0.5 rounded truncate cursor-pointer transition-colors',
                                v.status === 'completed' ? 'bg-green-500/10 text-green-700 hover:bg-green-500/20 dark:text-green-400' :
                                v.status === 'cancelled' ? 'bg-muted text-muted-foreground' :
                                'bg-primary/10 text-primary hover:bg-primary/20',
                              )}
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

          {/* Engineer Workload View */}
          {view === 'engineer' && (
            <div className="space-y-3">
              {engineerWorkload.length === 0 && (
                <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No engineers with assigned visits</CardContent></Card>
              )}
              {engineerWorkload.map(eng => {
                const completionRate = eng.total > 0 ? Math.round((eng.completed / eng.total) * 100) : 0;
                return (
                  <Card key={eng.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                            {eng.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold">{eng.name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              <span className="font-medium text-foreground">{eng.todayCount}</span> today · {eng.total} total · {eng.completed} done · {eng.pending} pending
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={cn(
                            'text-lg font-bold',
                            completionRate >= 80 ? 'text-green-600' : completionRate >= 50 ? 'text-yellow-600' : 'text-red-600',
                          )}>{completionRate}%</p>
                          <p className="text-[10px] text-muted-foreground">Completion</p>
                        </div>
                      </div>
                      <Progress value={completionRate} className="h-1.5 mb-3" />
                      <div className="space-y-1">
                        {filteredVisits.filter(v =>
                          v.assigned_user_id === eng.id ||
                          (v.assigned_engineers || []).some(e => e.id === eng.id)
                        ).slice(0, 5).map(v => (
                          <div key={v.id} className="flex items-center justify-between py-1.5 px-2 rounded-md bg-muted/30 text-xs group hover:bg-muted/50 transition-colors">
                            <div className="flex items-center gap-2 min-w-0">
                              {statusBadge(v.status)}
                              <span className="truncate">{v.visit_title || v.client_name || 'Visit'}</span>
                              <span className="text-muted-foreground shrink-0">{format(new Date(v.visit_date), 'MMM dd')}</span>
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setShowDetail(v)}><Eye className="h-3 w-3" /></Button>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleOpenEdit(v)}><Pencil className="h-3 w-3" /></Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ===== AMC DASHBOARD TAB ===== */}
        <TabsContent value="amc-dashboard" className="space-y-4 mt-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Active AMC Contracts', value: amcContracts.filter((a: any) => a.status === 'active').length, icon: <FileText className="h-4 w-4 text-primary" />, bg: 'bg-primary/10' },
              { label: 'Total AMC Visits', value: stats.amcVisits, icon: <CalendarIcon className="h-4 w-4 text-blue-500" />, bg: 'bg-blue-500/10' },
              { label: 'Completed AMC', value: visits.filter(v => v.amc_contract_id && v.status === 'completed').length, icon: <CheckCircle className="h-4 w-4 text-green-500" />, bg: 'bg-green-500/10' },
              { label: 'Overdue AMC', value: visits.filter(v => v.amc_contract_id && ['scheduled', 'assigned'].includes(v.status) && isBefore(new Date(v.visit_date), new Date()) && !isToday(new Date(v.visit_date))).length, icon: <AlertTriangle className="h-4 w-4 text-red-500" />, bg: 'bg-red-500/10' },
            ].map(s => (
              <Card key={s.label}>
                <CardContent className="p-3.5 flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${s.bg}`}>{s.icon}</div>
                  <div>
                    <p className="text-2xl font-bold">{s.value}</p>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Contract-wise Visit Tracking</h3>
            <Button size="sm" variant="outline" onClick={() => setShowRecurring(true)}>
              <RefreshCw className="h-4 w-4 mr-1" /> Generate Visits
            </Button>
          </div>

          {amcStats.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No AMC contracts found.</CardContent></Card>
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
                        <p className="text-xs text-muted-foreground mt-0.5">{amc.client_name || 'Unknown Client'} · {amc.title}</p>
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
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Visit Progress</span>
                        <span className="font-medium">{amc.visitStats.completed} / {amc.visitStats.total}</span>
                      </div>
                      <Progress value={amc.visitStats.total > 0 ? (amc.visitStats.completed / amc.visitStats.total) * 100 : 0} className="h-2" />
                    </div>
                    <div className="flex gap-4 mt-3 text-[11px]">
                      <span className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-green-500" />Completed: <strong>{amc.visitStats.completed}</strong></span>
                      <span className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-yellow-500" />Pending: <strong>{amc.visitStats.pending}</strong></span>
                      <span className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-red-500" />Overdue: <strong>{amc.visitStats.overdue}</strong></span>
                    </div>
                    {amc.visitStats.total > 0 && (
                      <div className="mt-3 pt-3 border-t space-y-1">
                        <p className="text-[11px] font-medium text-muted-foreground mb-1">Recent Visits</p>
                        {visits.filter(v => v.amc_contract_id === amc.id).slice(0, 3).map(v => (
                          <div key={v.id} className="flex items-center justify-between py-1 px-2 rounded bg-muted/30 text-[11px]">
                            <div className="flex items-center gap-2">
                              {statusBadge(v.status)}
                              {renderEngineers(v)}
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

      {/* ===== DIALOGS ===== */}

      {/* Create Visit Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Plus className="h-5 w-5" /> Schedule New Visit</DialogTitle></DialogHeader>
          {renderFormFields(form, setForm, handleClientChange)}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createVisit.isPending}>
              {createVisit.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Plus className="h-4 w-4 mr-1" />}
              Schedule Visit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Visit Dialog */}
      <Dialog open={!!showEdit} onOpenChange={o => !o && setShowEdit(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Pencil className="h-5 w-5" /> Edit Visit</DialogTitle></DialogHeader>
          {renderFormFields(editForm, setEditForm, handleEditClientChange)}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEdit(null)}>Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={updateVisit.isPending}>
              {updateVisit.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <CheckCircle className="h-4 w-4 mr-1" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!showDelete} onOpenChange={o => !o && setShowDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Visit</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this visit? This action cannot be undone.
              {showDelete && (
                <span className="block mt-2 font-medium text-foreground">
                  "{showDelete.visit_title || 'Untitled Visit'}" — {showDelete.client_name || 'Unknown Client'}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteVisit} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              <Trash2 className="h-4 w-4 mr-1" /> Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Visit Detail Dialog */}
      <Dialog open={!!showDetail} onOpenChange={o => !o && setShowDetail(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          {showDetail && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 flex-wrap">
                  {showDetail.visit_title || 'Visit Details'}
                  {statusBadge(showDetail.status)}
                  {showDetail.amc_contract_id && <Badge variant="secondary" className="text-[9px]">AMC</Badge>}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span className="text-muted-foreground">Type:</span> {typeBadge(showDetail.visit_type)}</div>
                  <div><span className="text-muted-foreground">Priority:</span> {priorityBadge(showDetail.priority)}</div>
                  <div><span className="text-muted-foreground">Client:</span> {showDetail.client_name || '—'}</div>
                  <div><span className="text-muted-foreground">Primary Engineer:</span> {showDetail.engineer_name || 'Unassigned'}</div>
                  <div><span className="text-muted-foreground">Date:</span> {format(new Date(showDetail.visit_date), 'MMM dd, yyyy')}</div>
                  <div><span className="text-muted-foreground">Time:</span> {showDetail.scheduled_time || '—'}</div>
                  {showDetail.expected_duration && <div><span className="text-muted-foreground">Duration:</span> {showDetail.expected_duration}</div>}
                  {showDetail.deal_title && <div><span className="text-muted-foreground">Deal:</span> <Badge variant="outline" className="text-[9px]">{showDetail.deal_title}</Badge></div>}
                  {showDetail.lead_title && <div><span className="text-muted-foreground">Lead:</span> <Badge variant="outline" className="text-[9px]">{showDetail.lead_title}</Badge></div>}
                  {showDetail.amc_title && <div><span className="text-muted-foreground">AMC:</span> {showDetail.amc_title}</div>}
                  {showDetail.assigned_by_name && <div><span className="text-muted-foreground">Assigned By:</span> {showDetail.assigned_by_name}</div>}
                </div>

                {/* Multi-engineer display */}
                {(showDetail.assigned_engineers || []).length > 0 && (
                  <div className="p-2 rounded-lg bg-muted/40">
                    <p className="text-xs font-medium mb-1.5 flex items-center gap-1"><Users className="h-3 w-3" /> Assigned Team</p>
                    <div className="flex flex-wrap gap-1.5">
                      {showDetail.engineer_name && (
                        <Badge variant="default" className="text-[10px]">{showDetail.engineer_name} (Primary)</Badge>
                      )}
                      {(showDetail.assigned_engineers || []).filter(e => e.id !== showDetail.assigned_user_id).map(e => (
                        <Badge key={e.id} variant="secondary" className="text-[10px]">{e.name}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Comments & History */}
                <VisitCommentsHistory visitId={showDetail.id} />


                {(showDetail.location || showDetail.location_name) && (
                  <div className="p-2 rounded-lg bg-muted/40 text-xs">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                      <div>
                        {showDetail.location_name && <span className="font-medium">{showDetail.location_name}</span>}
                        {showDetail.location_name && showDetail.location && <span className="text-muted-foreground"> · </span>}
                        {showDetail.location && <span className="text-muted-foreground">{showDetail.location}</span>}
                      </div>
                    </div>
                  </div>
                )}
                {showDetail.problem_description && (
                  <div><p className="text-xs font-medium mb-1">Problem Description</p><p className="text-xs text-muted-foreground">{showDetail.problem_description}</p></div>
                )}
                {showDetail.instructions && (
                  <div><p className="text-xs font-medium mb-1">Instructions</p><p className="text-xs text-muted-foreground">{showDetail.instructions}</p></div>
                )}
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
                {showDetail.status === 'completed' && (
                  <div className="p-3 rounded-lg bg-muted/40 space-y-2">
                    <p className="text-xs font-medium flex items-center gap-1"><FileText className="h-3 w-3" /> Service Report</p>
                    {showDetail.work_done_summary && <div className="text-xs"><span className="text-muted-foreground">Work Done:</span> {showDetail.work_done_summary}</div>}
                    {showDetail.issue_resolved != null && <div className="text-xs"><span className="text-muted-foreground">Issue Resolved:</span> {showDetail.issue_resolved ? 'Yes' : 'No'}</div>}
                    {showDetail.parts_used && <div className="text-xs"><span className="text-muted-foreground">Parts Used:</span> {showDetail.parts_used}</div>}
                    {showDetail.issues_found && <div className="text-xs"><span className="text-muted-foreground">Issues Found:</span> {showDetail.issues_found}</div>}
                    {showDetail.resolution && <div className="text-xs"><span className="text-muted-foreground">Resolution:</span> {showDetail.resolution}</div>}
                    {showDetail.client_feedback && <div className="text-xs"><span className="text-muted-foreground">Client Feedback:</span> <em>"{showDetail.client_feedback}"</em></div>}
                    {showDetail.report_notes && <div className="text-xs"><span className="text-muted-foreground">Notes:</span> {showDetail.report_notes}</div>}
                    {/* Visit Photos */}
                    {((showDetail.visit_images as string[] | null) || []).length > 0 && (
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-1">Visit Photos</p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {((showDetail.visit_images as string[] | null) || []).map((url, i) => (
                            <img key={i} src={url} alt={`Photo ${i+1}`} className="w-full h-16 object-cover rounded border" />
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Signature */}
                    {showDetail.customer_signature_url ? (
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-1">Client Signature</p>
                        <div className="bg-white border rounded p-1.5 inline-block">
                          <img src={showDetail.customer_signature_url} alt="Client Signature" className="max-h-12" />
                        </div>
                      </div>
                    ) : showDetail.customer_signature ? (
                      <Badge variant="default" className="text-[9px]"><CheckCircle className="h-2.5 w-2.5 mr-0.5" /> Client Signed</Badge>
                    ) : null}
                  </div>
                )}
                <div className="flex gap-2 pt-2 border-t flex-wrap">
                  <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => { setShowDetail(null); handleOpenEdit(showDetail); }}>
                    <Pencil className="h-3 w-3" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => { setShowDetail(null); setShowDelete(showDetail); }}>
                    <Trash2 className="h-3 w-3" /> Delete
                  </Button>
                  {showDetail.status !== 'completed' && showDetail.status !== 'cancelled' && (
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1"
                      onClick={() => updateVisit.mutate({ id: showDetail.id, status: 'rescheduled' } as any)}>
                      <CalendarClock className="h-3 w-3" /> Reschedule
                    </Button>
                  )}
                  {showDetail.status === 'completed' && (
                    <>
                      <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => handleDownloadReport(showDetail)}>
                        <Download className="h-3 w-3" /> PDF Report
                      </Button>
                      <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => handleSendToClient(showDetail)}>
                        <Send className="h-3 w-3" /> Send
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Visit Report Dialog */}
      <Dialog open={!!showReport} onOpenChange={o => !o && setShowReport(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><ClipboardPlus className="h-5 w-5" /> Visit Report</DialogTitle></DialogHeader>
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

            {/* Issues Found & Resolution */}
            <div className="border rounded-lg p-3 space-y-3 bg-muted/20">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <AlertTriangle className="h-3 w-3" /> Issues & Resolution
              </p>
              <div>
                <Label>Issues Found</Label>
                <Textarea value={reportForm.issues_found} onChange={e => setReportForm(f => ({ ...f, issues_found: e.target.value }))} rows={2} placeholder="e.g. Network latency issue, outdated firmware..." />
              </div>
              <div>
                <Label>Resolution</Label>
                <Textarea value={reportForm.resolution} onChange={e => setReportForm(f => ({ ...f, resolution: e.target.value }))} rows={2} placeholder="e.g. Optimized routing, updated firmware to v3.2..." />
              </div>
            </div>

            <div>
              <Label>Client Feedback</Label>
              <Textarea value={reportForm.client_feedback} onChange={e => setReportForm(f => ({ ...f, client_feedback: e.target.value }))} rows={2} placeholder='"Service was excellent"' />
            </div>
            <div>
              <Label>Additional Notes</Label>
              <Textarea value={reportForm.report_notes} onChange={e => setReportForm(f => ({ ...f, report_notes: e.target.value }))} rows={2} />
            </div>

            {/* Image Upload */}
            <div className="border rounded-lg p-3 space-y-2 bg-muted/20">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                📷 Visit Photos
              </p>
              {reportForm.visit_images.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {reportForm.visit_images.map((url, i) => (
                    <div key={i} className="relative group">
                      <img src={url} alt={`Visit photo ${i + 1}`} className="w-full h-20 object-cover rounded-md border" />
                      <Button
                        type="button" variant="destructive" size="sm"
                        className="absolute top-0.5 right-0.5 h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => setReportForm(f => ({ ...f, visit_images: f.visit_images.filter((_, idx) => idx !== i) }))}
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <div>
                <Input
                  type="file" accept="image/*" multiple
                  onChange={handleImageUpload}
                  disabled={uploadingImage}
                  className="text-xs h-8"
                />
                {uploadingImage && <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-1"><Loader2 className="h-3 w-3 animate-spin" /> Uploading...</p>}
              </div>
            </div>

            {/* Digital Signature */}
            <div className="border rounded-lg p-3 space-y-2 bg-muted/20">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                ✍️ Client Digital Signature
              </p>
              {reportForm.customer_signature_url ? (
                <div className="space-y-2">
                  <div className="border rounded-md bg-white p-2">
                    <img src={reportForm.customer_signature_url} alt="Client signature" className="max-h-16 mx-auto" />
                  </div>
                  <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1 w-full"
                    onClick={() => setReportForm(f => ({ ...f, customer_signature_url: '', customer_signature: false }))}>
                    <Eraser className="h-3 w-3" /> Clear & Re-sign
                  </Button>
                </div>
              ) : (
                <SignaturePad
                  onSave={(dataUrl) => setReportForm(f => ({ ...f, customer_signature_url: dataUrl, customer_signature: true }))}
                  width={380}
                  height={150}
                />
              )}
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

      {/* Recurring Visit Dialog */}
      <Dialog open={showRecurring} onOpenChange={setShowRecurring}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><RefreshCw className="h-5 w-5" /> Generate AMC Recurring Visits</DialogTitle>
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
            <p className="text-xs text-muted-foreground">Visits will be generated from today (or contract start date if future) until the contract end date. Duplicate dates will be skipped.</p>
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

      {/* Add Location Dialog */}
      <Dialog open={showAddLocation} onOpenChange={setShowAddLocation}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><MapPin className="h-5 w-5" /> Add Client Location</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Location Name *</Label>
              <Input value={newLocationForm.location_name} onChange={e => setNewLocationForm(f => ({ ...f, location_name: e.target.value }))} placeholder="e.g. Head Office, Branch Office, Warehouse" />
            </div>
            <div>
              <Label>Address</Label>
              <Input value={newLocationForm.address} onChange={e => setNewLocationForm(f => ({ ...f, address: e.target.value }))} placeholder="Street address" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>City</Label>
                <Input value={newLocationForm.city} onChange={e => setNewLocationForm(f => ({ ...f, city: e.target.value }))} />
              </div>
              <div>
                <Label>State</Label>
                <Input value={newLocationForm.state} onChange={e => setNewLocationForm(f => ({ ...f, state: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Contact Person</Label>
                <Input value={newLocationForm.contact_person} onChange={e => setNewLocationForm(f => ({ ...f, contact_person: e.target.value }))} />
              </div>
              <div>
                <Label>Contact Phone</Label>
                <Input value={newLocationForm.contact_phone} onChange={e => setNewLocationForm(f => ({ ...f, contact_phone: e.target.value }))} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={newLocationForm.is_primary} onCheckedChange={v => setNewLocationForm(f => ({ ...f, is_primary: v }))} />
              <Label className="text-xs">Mark as primary location</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddLocation(false)}>Cancel</Button>
            <Button onClick={() => handleAddNewLocation(addLocationFor)}>
              <Plus className="h-4 w-4 mr-1" /> Add Location
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ITVisitsTab;
