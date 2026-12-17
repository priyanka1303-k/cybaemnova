import React, { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataImportExportMenu, type ColumnDef } from '@/components/common/DataImportExportMenu';
import MainLayout from '@/components/layout/MainLayout';
import { useLeads } from '@/hooks/useLeads';
import { useServices } from '@/hooks/useServices';
import { useIndustries } from '@/hooks/useIndustries';
import { useAuth } from '@/contexts/AuthContext';
import { useOwnershipAccess } from '@/hooks/useOwnershipAccess';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import StatusBadge from '@/components/common/StatusBadge';
import { getCallStatusVariant } from '@/lib/statusUtils';
import { UnifiedListToolbar } from '@/components/common/UnifiedListToolbar';
import { SortableTableHead } from '@/components/common/SortableTableHead';
import { SmartFilterBar, getLeadSmartFilters } from '@/components/common/SmartFilterBar';
import { BulkActionBar } from '@/components/common/BulkActionBar';
import { TagBadge } from '@/components/tags/TagBadge';
import { useEntityTags } from '@/hooks/useTags';
import DuplicateTagBadge from '@/components/duplicates/DuplicateTagBadge';
import { useTableFilters } from '@/hooks/useTableFilters';
import type { FilterConfig } from '@/hooks/useTableFilters';
import { formatDate, formatPhone, formatDateTime } from '@/lib/formatters';
import { LEAD_SOURCE_LABELS, CALL_STATUS_LABELS, LEAD_PRIORITY_LABELS, CLIENT_CATEGORY_LABELS } from '@/types/crm';
import { CLASSIFICATION_OPTIONS } from '@/hooks/useCustomerClassification';
import { Loader2, Pencil, ArrowRightCircle, Lock, FileText, Eye, Trash2, Brain, UserPlus, BarChart3, List } from 'lucide-react';
import { LeadAgingBadge } from '@/components/leads/LeadAgingBadge';
import { StatusFilterBar } from '@/components/common/StatusFilterBar';
import AddLeadDialog from '@/components/leads/AddLeadDialog';
import EditLeadDialog from '@/components/leads/EditLeadDialog';
import ConvertToClosureDialog from '@/components/leads/ConvertToClosureDialog';
import LeadDetailSheet from '@/components/leads/LeadDetailSheet';
import { LogCallButton } from '@/components/calling/LogCallButton';
import { useBulkDelete } from '@/hooks/useBulkDelete';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const LeadsDashboard = lazy(() => import('@/components/leads/LeadsDashboard'));

const Leads: React.FC = () => {
  const { leads, isLoading, updateLead } = useLeads();
  const { services } = useServices();
  const { industries } = useIndustries();
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const isPartner = role === 'lead_partner';
  const canAccessLeadConversion = ['sales_executive', 'sales_manager', 'admin', 'branch_manager', 'tenant_admin', 'founder'].includes(role ?? '');
  const canMoveToProspect = ['sales_executive', 'sales_manager', 'admin', 'branch_manager'].includes(role ?? '');
  const isConvertibleLeadStatus = (lead: any) => lead.call_status === 'interested' || lead.call_status === 'won';
  const { getLeadsPageTitle, canViewAllData } = useOwnershipAccess();
  const bulkDelete = useBulkDelete('leads');
  const { tagsByEntity } = useEntityTags('leads');
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [editingLead, setEditingLead] = useState<any>(null);
  const [convertingLead, setConvertingLead] = useState<any>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  // Deep-linking: check URL search parameters (highlight, id, lead_id, leadId) from email notifications
  useEffect(() => {
    const highlightId = searchParams.get('highlight') || searchParams.get('id') || searchParams.get('lead_id') || searchParams.get('leadId');
    if (highlightId) {
      setSelectedLeadId(highlightId);
      setActiveView('list');
    }
  }, [searchParams]);

  // Direct lead query fallback in case the highlighted lead is not in the active leads array
  const { data: directLead } = useQuery({
    queryKey: ['lead-direct', selectedLeadId],
    enabled: !!selectedLeadId && !leads.some((l: any) => l.id === selectedLeadId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .eq('id', selectedLeadId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const selectedLead = useMemo(() => {
    if (!selectedLeadId) return null;
    return leads.find((l: any) => l.id === selectedLeadId) || directLead || null;
  }, [selectedLeadId, leads, directLead]);

  const handleCloseDetailSheet = () => {
    setSelectedLeadId(null);
    if (searchParams.has('highlight') || searchParams.has('id') || searchParams.has('lead_id') || searchParams.has('leadId')) {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('highlight');
      newParams.delete('id');
      newParams.delete('lead_id');
      newParams.delete('leadId');
      setSearchParams(newParams, { replace: true });
    }
  };
  const [deletingLead, setDeletingLead] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [movingToProspect, setMovingToProspect] = useState<any>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [smartFilterType, setSmartFilterType] = useState<string | null>(null);
  const [showAIView, setShowAIView] = useState(true);
  const [statusTabFilter, setStatusTabFilter] = useState<string>('all');
  const [activeView, setActiveView] = useState<'list' | 'dashboard'>('list');
  const isAdminUser = ['admin', 'tenant_admin', 'founder', 'super_admin'].includes(role ?? '');

  // Fetch profiles for "Added By", "Assignee", and "Internal Referrer" columns
  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-minimal'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name');
      if (error) throw error;
      return data;
    },
  });

  const profileMap = useMemo(() => {
    const map: Record<string, string> = {};
    profiles.forEach((p: any) => { map[p.id] = p.full_name || '—'; });
    return map;
  }, [profiles]);

  const industryNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    industries.forEach((ind) => { map[ind.id] = ind.name; });
    return map;
  }, [industries]);

  const serviceNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    services.forEach((srv) => { map[srv.id] = srv.name; });
    return map;
  }, [services]);

  const leadExportColumns: ColumnDef[] = useMemo(() => [
    { key: 'business_name', label: 'Business Name' },
    { key: 'contact_person', label: 'Contact Person' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'email', label: 'Email' },
    { key: 'website', label: 'Website' },
    { key: 'city', label: 'City' },
    { key: 'lead_source', label: 'Source', format: (v: string) => LEAD_SOURCE_LABELS[v as keyof typeof LEAD_SOURCE_LABELS] || v || '' },
    { key: 'industry_id', label: 'Industry / Category', format: (v: string) => industryNameMap[v] || v || '' },
    {
      key: 'interested_services',
      label: 'Interested Services',
      format: (v: string[] | string) =>
        Array.isArray(v) ? v.map((id) => serviceNameMap[id] || id).join(', ') : (v || ''),
    },
    { key: 'call_status', label: 'Status', format: (v: string) => CALL_STATUS_LABELS[v as keyof typeof CALL_STATUS_LABELS] || v || '' },
    { key: 'lead_priority', label: 'Priority', format: (v: string) => LEAD_PRIORITY_LABELS[v as keyof typeof LEAD_PRIORITY_LABELS] || v || '' },
    { key: 'probability', label: 'Probability (%)' },
    { key: 'expected_amount', label: 'Expected Amount' },
    { key: 'expected_currency', label: 'Expected Currency' },
    { key: 'next_followup_date', label: 'Follow-up Date', format: (v: string) => v ? new Date(v).toLocaleDateString() : '' },
    { key: 'customer_requirement', label: 'Customer Requirement' },
    { key: 'remarks', label: 'Remarks' },
    { key: 'reference_type', label: 'Reference Type' },
    { key: 'reference_name', label: 'Reference Name' },
    { key: 'reference_mobile', label: 'Reference Mobile' },
    { key: 'reference_email', label: 'Reference Email' },
    { key: 'reference_company', label: 'Reference Company' },
    { key: 'internal_referrer_id', label: 'Internal Referrer', format: (v: string) => profileMap[v] || v || '' },
    { key: 'reference_notes', label: 'Reference Notes' },
    { key: 'created_at', label: 'Created At', format: (v: string) => v ? new Date(v).toLocaleDateString() : '' },
  ], [industryNameMap, serviceNameMap, profileMap]);

  const handleLeadImport = async (records: Record<string, any>[]) => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('Not authenticated');
    const { data: prof } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
    if (!prof?.tenant_id) throw new Error('Tenant not found');

    const resolveEnum = (val: any, labels: Record<string, string>, fallback: string) => {
      const raw = String(val ?? '').trim();
      if (!raw) return fallback;
      const lower = raw.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(labels, lower)) return lower;
      const matched = Object.entries(labels).find(([, label]) => label.toLowerCase() === lower);
      return matched ? matched[0] : fallback;
    };

    const resolveIndustryId = (val: any): string | null => {
      const raw = String(val ?? '').trim();
      if (!raw) return null;
      const byId = industries.find((i) => i.id === raw);
      if (byId) return byId.id;
      const byName = industries.find((i) => i.name.toLowerCase() === raw.toLowerCase());
      return byName ? byName.id : null;
    };

    const resolveServiceIds = (val: any): string[] => {
      const raw = String(val ?? '').trim();
      if (!raw) return [];
      return raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((token) => {
          const byId = services.find((srv) => srv.id === token);
          if (byId) return byId.id;
          const byName = services.find((srv) => srv.name.toLowerCase() === token.toLowerCase());
          return byName ? byName.id : token;
        });
    };

    const resolveReferrerId = (val: any): string | null => {
      const raw = String(val ?? '').trim();
      if (!raw) return null;
      const byId = profiles.find((p: any) => p.id === raw);
      if (byId) return byId.id;
      const byName = profiles.find((p: any) => (p.full_name || '').toLowerCase() === raw.toLowerCase());
      return byName ? byName.id : null;
    };

    const rows = records.map(r => {
      const websiteRaw = String(r['Website'] || r['website'] || '').trim();
      const website = websiteRaw
        ? (websiteRaw.startsWith('http://') || websiteRaw.startsWith('https://') ? websiteRaw : `https://${websiteRaw}`)
        : null;
      const probRaw = r['Probability (%)'] ?? r['probability'];
      const probability = probRaw !== undefined && probRaw !== '' && !isNaN(Number(probRaw))
        ? Math.min(100, Math.max(0, Number(probRaw)))
        : null;
      const followupRaw = String(r['Follow-up Date'] || r['next_followup_date'] || '').trim();
      const parsedFollowup = followupRaw && !isNaN(Date.parse(followupRaw))
        ? new Date(followupRaw).toISOString().split('T')[0]
        : null;

      return {
        business_name: String(r['Business Name'] || r['business_name'] || '').trim(),
        contact_person: String(r['Contact Person'] || r['contact_person'] || '').trim(),
        mobile: String(r['Mobile'] || r['mobile'] || '').trim(),
        email: String(r['Email'] || r['email'] || '').trim() || null,
        website,
        city: String(r['City'] || r['city'] || '').trim(),
        lead_source: resolveEnum(r['Source'] ?? r['lead_source'], LEAD_SOURCE_LABELS, 'telecalling') as any,
        industry_id: resolveIndustryId(r['Industry / Category'] ?? r['industry_id']),
        interested_services: resolveServiceIds(r['Interested Services'] ?? r['interested_services']),
        call_status: resolveEnum(r['Status'] ?? r['call_status'], CALL_STATUS_LABELS, 'new') as any,
        lead_priority: resolveEnum(r['Priority'] ?? r['lead_priority'], LEAD_PRIORITY_LABELS, 'medium'),
        probability,
        expected_amount: parseFloat(r['Expected Amount'] || r['expected_amount']) || 0,
        expected_currency: String(r['Expected Currency'] || r['expected_currency'] || 'INR').trim() || 'INR',
        next_followup_date: parsedFollowup,
        customer_requirement: String(r['Customer Requirement'] || r['customer_requirement'] || '').trim() || null,
        remarks: String(r['Remarks'] || r['remarks'] || '').trim() || null,
        reference_type: String(r['Reference Type'] || r['reference_type'] || '').trim() || null,
        reference_name: String(r['Reference Name'] || r['reference_name'] || '').trim() || null,
        reference_mobile: String(r['Reference Mobile'] || r['reference_mobile'] || '').trim() || null,
        reference_email: String(r['Reference Email'] || r['reference_email'] || '').trim() || null,
        reference_company: String(r['Reference Company'] || r['reference_company'] || '').trim() || null,
        internal_referrer_id: resolveReferrerId(r['Internal Referrer'] ?? r['internal_referrer_id']),
        reference_notes: String(r['Reference Notes'] || r['reference_notes'] || '').trim() || null,
        assigned_to: userData.user.id,
        created_by_user_id: userData.user.id,
        tenant_id: prof.tenant_id,
      };
    });

    const { error } = await supabase.from('leads').insert(rows);
    if (error) throw error;
    queryClient.invalidateQueries({ queryKey: ['leads'] });
  };

  // Fetch AI lead data for prospects that have prospect_id
  const prospectIds = useMemo(() => {
    return (leads || []).map((l: any) => l.prospect_id).filter(Boolean);
  }, [leads]);

  const { data: aiProspects = [] } = useQuery({
    queryKey: ['lead-ai-prospects', prospectIds],
    enabled: prospectIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_prospects')
        .select('id, lead_score, lead_classification, intent_level, enrichment_status, ai_research_summary')
        .in('id', prospectIds);
      if (error) throw error;
      return data || [];
    },
  });

  const aiProspectMap = useMemo(() => {
    const map: Record<string, any> = {};
    aiProspects.forEach((p: any) => { map[p.id] = p; });
    return map;
  }, [aiProspects]);

  // Fetch lead assignments for assignee display
  const { data: leadAssignments = [] } = useQuery({
    queryKey: ['lead-assignments-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lead_assignments')
        .select('lead_id, user_id');
      if (error) throw error;
      return data;
    },
  });

  const assigneeMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    leadAssignments.forEach((a: any) => {
      if (!map[a.lead_id]) map[a.lead_id] = [];
      const name = profileMap[a.user_id];
      if (name) map[a.lead_id].push(name);
    });
    return map;
  }, [leadAssignments, profileMap]);

  // Fetch customer classifications for all leads (for filtering by classification fields)
  const leadIds = useMemo(() => (leads || []).map((l: any) => l.id), [leads]);
  const { data: classifications = [] } = useQuery({
    queryKey: ['lead-classifications', leadIds],
    enabled: leadIds.length > 0,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('customer_classifications')
        .select('entity_id, customer_size, revenue_potential, relationship_status, industry_type, support_priority')
        .eq('entity_type', 'lead')
        .in('entity_id', leadIds);
      if (error) throw error;
      return data || [];
    },
  });

  const classificationMap = useMemo(() => {
    const map: Record<string, any> = {};
    classifications.forEach((c: any) => { map[c.entity_id] = c; });
    return map;
  }, [classifications]);

  const filters = useTableFilters({
    defaultSort: { field: 'created_at', direction: 'desc' },
    searchableFields: ['business_name', 'contact_person', 'mobile', 'city', 'email'],
  });

  const filterConfigs: FilterConfig[] = useMemo(() => [
    {
      field: 'call_status',
      label: 'Status',
      type: 'multiselect',
      options: Object.entries(CALL_STATUS_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      field: 'lead_source',
      label: 'Source',
      type: 'multiselect',
      options: Object.entries(LEAD_SOURCE_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      field: 'priority',
      label: 'Priority',
      type: 'multiselect',
      options: Object.entries(LEAD_PRIORITY_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      field: 'client_category',
      label: 'Category',
      type: 'multiselect',
      options: Object.entries(CLIENT_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
    },
    {
      field: 'assigned_to',
      label: 'Owner',
      type: 'select',
      options: profiles.map((p: any) => ({ value: p.id, label: p.full_name || p.id })),
    },
    {
      field: '_assigned_user',
      label: 'Assigned User',
      type: 'multiselect',
      options: [
        { value: '_unassigned', label: 'Unassigned' },
        ...profiles.map((p: any) => ({ value: p.id, label: p.full_name || p.id })),
      ],
    },
    {
      field: 'source_created_by',
      label: 'Prospect Creator',
      type: 'select',
      options: profiles.map((p: any) => ({ value: p.id, label: p.full_name || p.id })),
    },
    {
      field: 'city',
      label: 'City',
      type: 'text',
    },
    {
      field: 'created_at',
      label: 'Created Date',
      type: 'date',
    },
    {
      field: 'next_follow_up_date',
      label: 'Follow-up Date',
      type: 'date',
    },
    {
      field: '_customer_size',
      label: 'Customer Size',
      type: 'multiselect',
      options: CLASSIFICATION_OPTIONS.customer_size,
    },
    {
      field: '_revenue_potential',
      label: 'Revenue Potential',
      type: 'multiselect',
      options: CLASSIFICATION_OPTIONS.revenue_potential,
    },
    {
      field: '_relationship_status',
      label: 'Relationship',
      type: 'multiselect',
      options: CLASSIFICATION_OPTIONS.relationship_status,
    },
    {
      field: '_industry_type',
      label: 'Industry',
      type: 'multiselect',
      options: CLASSIFICATION_OPTIONS.industry_type,
    },
    {
      field: '_support_priority',
      label: 'Support Priority',
      type: 'multiselect',
      options: CLASSIFICATION_OPTIONS.support_priority,
    },
  ], [profiles]);

  // Helper: check if lead is unassigned (neither junction assignment nor direct assigned_to)
  const isUnassigned = (lead: any) => {
    if (!lead) return true;
    const leadId = typeof lead === 'string' ? lead : lead.id;
    const leadObj = typeof lead === 'object' ? lead : leads?.find((l: any) => l.id === leadId);
    const hasJunction = assigneeMap[leadId] && assigneeMap[leadId].length > 0;
    const hasDirect = Boolean(leadObj?.assigned_to);
    return !hasJunction && !hasDirect;
  };

  // Smart filter counts
  const smartCounts = useMemo(() => {
    if (!leads) return { hot: 0, overdue: 0, today: 0, unassigned: 0, non_relevant: 0, duplicates: 0 };
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    return {
      hot: leads.filter((l: any) => l.call_status === 'interested' || l.call_status === 'follow_up').length,
      overdue: leads.filter((l: any) => l.next_follow_up_date && new Date(l.next_follow_up_date) < now).length,
      today: leads.filter((l: any) => l.next_follow_up_date?.startsWith(today)).length,
      unassigned: leads.filter((l: any) => isUnassigned(l)).length,
      non_relevant: leads.filter((l: any) => l.call_status === 'customer_not_responding').length,
      duplicates: leads.filter((l: any) => l.is_duplicate).length,
    };
  }, [leads, assigneeMap]);
  const smartFilters = getLeadSmartFilters(smartCounts, (type) => {
    setSmartFilterType(prev => prev === type ? null : type);
  });
  const filteredLeads = useMemo(() => {
    if (!leads) return [];
    let data = filters.filterData(leads as any[]) as any[];

    // Default view: hide won, lost, not_interested unless a status tab explicitly shows them
    const closedStatuses = ['won', 'lost', 'not_interested'];
    const showsClosedTab = statusTabFilter === 'converted_to_deal' || statusTabFilter === 'not_interested' || statusTabFilter === 'won' || statusTabFilter === 'lost';
    const hasStatusFilter = filters.state.filters.some(f => f.field === 'call_status');
    if (!showsClosedTab && !hasStatusFilter) {
      data = data.filter((l: any) => !closedStatuses.includes(l.call_status));
    }

    // Apply assigned user filter (custom logic using lead_assignments junction table)
    const assignedUserFilter = filters.state.filters.find(f => f.field === '_assigned_user');
    if (assignedUserFilter) {
      const filterValues = Array.isArray(assignedUserFilter.value) 
        ? (assignedUserFilter.value as string[]) 
        : [String(assignedUserFilter.value)];
      
      const wantsUnassigned = filterValues.includes('_unassigned');
      const userIds = filterValues.filter(v => v !== '_unassigned');
      
      // Build set of lead IDs that match any of the selected users
      const leadsForUsers = new Set(
        leadAssignments
          .filter((a: any) => userIds.includes(a.user_id))
          .map((a: any) => a.lead_id)
      );
      
      data = data.filter((l: any) => {
        if (wantsUnassigned && isUnassigned(l)) return true;
        if (userIds.length > 0 && (leadsForUsers.has(l.id) || (l.assigned_to && userIds.includes(l.assigned_to)))) return true;
        return false;
      });
    }

    // Apply classification filters (virtual fields backed by customer_classifications)
    const classificationFields = ['_customer_size', '_revenue_potential', '_relationship_status', '_industry_type', '_support_priority'] as const;
    classificationFields.forEach(vf => {
      const f = filters.state.filters.find(ff => ff.field === vf);
      if (!f) return;
      const values = Array.isArray(f.value) ? (f.value as string[]) : [String(f.value)];
      if (values.length === 0) return;
      const col = vf.slice(1); // strip leading _
      data = data.filter((l: any) => {
        const c = classificationMap[l.id];
        return c && values.includes(c[col]);
      });
    });
    
    
    // Apply smart filter
    if (smartFilterType === 'hot') {
      data = data.filter((l: any) => l.call_status === 'interested' || l.call_status === 'follow_up');
    } else if (smartFilterType === 'unassigned') {
      data = data.filter((l: any) => isUnassigned(l));
    } else if (smartFilterType === 'overdue') {
      data = data.filter((l: any) => l.next_follow_up_date && new Date(l.next_follow_up_date) < new Date());
    } else if (smartFilterType === 'today') {
      const today = new Date().toISOString().split('T')[0];
      data = data.filter((l: any) => l.next_follow_up_date?.startsWith(today));
    } else if (smartFilterType === 'customer_not_responding') {
      data = data.filter((l: any) => l.call_status === 'customer_not_responding');
    } else if (smartFilterType === 'duplicates') {
      data = data.filter((l: any) => l.is_duplicate);
    }
    // Apply status tab filter
    if (statusTabFilter === 'new_not_contacted') {
      data = data.filter((l: any) => l.call_status === 'new' || l.call_status === 'not_connected');
    } else if (statusTabFilter === 'connected_followup') {
      data = data.filter((l: any) => l.call_status === 'contacted' || l.call_status === 'follow_up');
    } else if (statusTabFilter === 'requirement_discussion') {
      data = data.filter((l: any) => l.call_status === 'requirement_discussion' || l.call_status === 'interested');
    } else if (statusTabFilter === 'meeting_scheduled') {
      data = data.filter((l: any) => l.call_status === 'meeting_scheduled' || l.call_status === 'qualified');
    } else if (statusTabFilter === 'proposal') {
      data = data.filter((l: any) => l.call_status === 'proposal_required' || l.call_status === 'proposal_sent');
    } else if (statusTabFilter === 'negotiation') {
      data = data.filter((l: any) => l.call_status === 'negotiation');
    } else if (statusTabFilter === 'converted_to_deal') {
      data = data.filter((l: any) => l.call_status === 'converted_to_deal' || l.call_status === 'won');
    } else if (statusTabFilter === 'not_interested') {
      data = data.filter((l: any) => l.call_status === 'not_interested' || l.call_status === 'customer_not_responding');
    } else if (statusTabFilter === 'won') {
      data = data.filter((l: any) => l.call_status === 'won');
    } else if (statusTabFilter === 'lost') {
      data = data.filter((l: any) => l.call_status === 'lost');
    }

    return filters.paginateData(data) as any[];
  }, [leads, filters, smartFilterType, statusTabFilter, classificationMap, leadAssignments]);

  const totalFiltered = useMemo(() => {
    if (!leads) return 0;
    return filters.filterData(leads as any[]).length;
  }, [leads, filters]);

  const getStatusVariant = getCallStatusVariant;

  const handleConversionComplete = async () => {
    if (convertingLead) {
      await updateLead.mutateAsync({
        id: convertingLead.id,
        call_status: 'won',
        is_converted: true,
        converted_at: new Date().toISOString(),
      });
    }
    setConvertingLead(null);
  };

  const handleDeleteLead = async () => {
    if (!deletingLead) return;
    setIsDeleting(true);
    try {
      await bulkDelete.softDelete.mutateAsync([deletingLead.id]);
      setDeletingLead(null);
    } catch (e: any) {
      toast({ title: 'Delete failed', description: e.message, variant: 'destructive' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleMoveToProspect = async () => {
    if (!movingToProspect) return;
    setIsMoving(true);
    try {
      // Create a lead record from the prospect data
      const { error } = await supabase.from('prospects').insert({
        business_name: movingToProspect.business_name,
        contact_person: movingToProspect.contact_person,
        mobile: movingToProspect.mobile,
        email: movingToProspect.email,
        city: movingToProspect.city,
        description: movingToProspect.remarks || null,
        source: 'manual' as const,
        status: 'not_called' as const,
        assigned_to: movingToProspect.assigned_to || null,
        tenant_id: movingToProspect.tenant_id,
      });
      if (error) throw error;
      toast({ title: 'Prospect moved to Lead', description: `${movingToProspect.business_name} has been added to the Leads list.` });
      setMovingToProspect(null);
    } catch (e: any) {
      toast({ title: 'Move failed', description: e.message, variant: 'destructive' });
    } finally {
      setIsMoving(false);
    }
  };

  const bulkActions = useMemo(() => [
    {
      key: 'status',
      label: 'Change Prospect Status',
      icon: ArrowRightCircle,
      field: 'call_status',
      type: 'select' as const,
      options: Object.entries(CALL_STATUS_LABELS).map(([value, label]) => ({ value, label })),
    },
  ], []);

  const getAIScoreBadge = (score: number | null) => {
    if (!score) return null;
    if (score >= 70) return <Badge className="badge-destructive text-[10px] px-1.5 py-0 font-medium">{score} HOT</Badge>;
    if (score >= 40) return <Badge className="badge-warning text-[10px] px-1.5 py-0 font-medium">{score} WARM</Badge>;
    return <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-medium">{score} COLD</Badge>;
  };

  const getEnrichmentBadge = (status: string | null) => {
    if (!status || status === 'pending') return <Badge variant="outline" className="text-[10px] px-1 py-0 border-muted-foreground/30 text-muted-foreground">Pending</Badge>;
    if (status === 'in_progress') return <Badge variant="outline" className="text-[10px] px-1 py-0 border-primary/30 text-primary animate-pulse">Enriching...</Badge>;
    if (status === 'completed') return <Badge className="badge-success text-[10px] px-1 py-0">Enriched</Badge>;
    if (status === 'failed') return <Badge variant="destructive" className="text-[10px] px-1 py-0">Failed</Badge>;
    return null;
  };


  return (
    <MainLayout allowedRoles={['admin', 'sales_executive', 'branch_manager', 'lead_partner']}>
      <div className="flex justify-between items-end gap-4 pb-4 mb-4 border-b border-border">
        <div className="space-y-0.5">
          <h1 className="text-[22px] font-semibold text-foreground tracking-tight flex items-center gap-2">
            {canViewAllData ? 'All Prospects' : 'My Prospects'}
            {!canViewAllData && <Lock className="w-3.5 h-3.5 text-muted-foreground" />}
          </h1>
          <p className="text-[13px] text-muted-foreground">
            {canViewAllData ? 'Manage all prospects' : 'Prospects assigned to you'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center border rounded-md overflow-hidden bg-card">
            <Button variant={activeView === 'list' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveView('list')} className="rounded-none h-8 px-3 text-xs">
              <List className="h-3.5 w-3.5 mr-1" /> List
            </Button>
            <Button variant={activeView === 'dashboard' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveView('dashboard')} className="rounded-none h-8 px-3 text-xs">
              <BarChart3 className="h-3.5 w-3.5 mr-1" /> Dashboard
            </Button>
          </div>
          {activeView === 'list' && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant={showAIView ? "default" : "outline"} size="sm" className="h-8 text-xs" onClick={() => setShowAIView(!showAIView)}>
                    <Brain className="w-3.5 h-3.5 mr-1" /> AI View
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Toggle AI Score & Intent columns</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          <AddLeadDialog />
        </div>
      </div>


      {activeView === 'dashboard' ? (
        <Suspense fallback={<div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
          <LeadsDashboard onFilterClick={(tab) => { setActiveView('list'); setStatusTabFilter(tab); }} />
        </Suspense>
      ) : (
      <>

      {/* Status Tab Filter Bar */}
      <div className="mb-2">
        <StatusFilterBar
          options={[
            { value: 'all', label: 'Active', count: leads?.filter((l: any) => !['won', 'lost', 'not_interested'].includes(l.call_status)).length || 0 },
            { value: 'new_not_contacted', label: 'New Prospect', count: leads?.filter((l: any) => l.call_status === 'new' || l.call_status === 'not_connected').length || 0 },
            { value: 'connected_followup', label: 'Contacted - Follow-up', count: leads?.filter((l: any) => l.call_status === 'contacted' || l.call_status === 'follow_up').length || 0 },
            { value: 'requirement_discussion', label: 'Requirement Discussion', count: leads?.filter((l: any) => l.call_status === 'requirement_discussion' || l.call_status === 'interested').length || 0 },
            { value: 'meeting_scheduled', label: 'Meeting Scheduled', count: leads?.filter((l: any) => l.call_status === 'meeting_scheduled' || l.call_status === 'qualified').length || 0 },
            { value: 'proposal', label: 'Proposal Required / Sent', count: leads?.filter((l: any) => l.call_status === 'proposal_required' || l.call_status === 'proposal_sent').length || 0 },
            { value: 'negotiation', label: 'Negotiation', count: leads?.filter((l: any) => l.call_status === 'negotiation').length || 0 },
            { value: 'converted_to_deal', label: 'Converted to Deal', count: leads?.filter((l: any) => l.call_status === 'converted_to_deal' || l.call_status === 'won').length || 0 },
            { value: 'won', label: 'Won', count: leads?.filter((l: any) => l.call_status === 'won').length || 0 },
            { value: 'lost', label: 'Lost', count: leads?.filter((l: any) => l.call_status === 'lost').length || 0 },
            { value: 'not_interested', label: 'Not Interested', count: leads?.filter((l: any) => l.call_status === 'not_interested' || l.call_status === 'customer_not_responding').length || 0 },
          ]}
          value={statusTabFilter}
          onChange={setStatusTabFilter}
        />
      </div>

      {/* Smart Filters */}
      <div className="mb-2">
        <SmartFilterBar filters={smartFilters} />
      </div>

      <div className="mb-2">
        <UnifiedListToolbar
          filters={filters}
          filterConfigs={filterConfigs}
          searchPlaceholder="Search by business, contact, phone, city..."
          module="leads"
          showSavedViews
          actions={
            <DataImportExportMenu
              entityName="Prospects"
              data={leads || []}
              columns={leadExportColumns}
              onImport={handleLeadImport}
              isAdmin={isAdminUser}
            />
          }
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="bg-card border border-border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={filteredLeads.length > 0 && bulkDelete.selectedCount === filteredLeads.length}
                    onCheckedChange={(checked) => {
                      if (checked) bulkDelete.selectAll(filteredLeads.map((l: any) => l.id));
                      else bulkDelete.clearSelection();
                    }}
                  />
                </TableHead>
                <SortableTableHead field="lead_number" currentSort={filters.state.sort} onSort={filters.toggleSort}>ID</SortableTableHead>
                <SortableTableHead field="created_at" currentSort={filters.state.sort} onSort={filters.toggleSort}>Date</SortableTableHead>
                <SortableTableHead field="business_name" currentSort={filters.state.sort} onSort={filters.toggleSort}>Business</SortableTableHead>
                <SortableTableHead field="contact_person" currentSort={filters.state.sort} onSort={filters.toggleSort}>Contact</SortableTableHead>
                <SortableTableHead field="lead_source" currentSort={filters.state.sort} onSort={filters.toggleSort}>Source</SortableTableHead>
                <SortableTableHead field="call_status" currentSort={filters.state.sort} onSort={filters.toggleSort}>Status</SortableTableHead>
                <SortableTableHead field="lead_priority" currentSort={filters.state.sort} onSort={filters.toggleSort}>Priority</SortableTableHead>
                <TableHead>Assignee</TableHead>
                {showAIView && <TableHead>AI Score</TableHead>}
                {showAIView && <TableHead>Enrichment</TableHead>}
                {canViewAllData && <TableHead>Added By</TableHead>}
                {canViewAllData && <TableHead>Prospect Creator</TableHead>}
                <TableHead>Updated</TableHead>
                <TableHead>Aging</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLeads.map((lead: any) => (
                <TableRow 
                  key={lead.id} 
                  className={`cursor-pointer hover:bg-muted/50 ${bulkDelete.isSelected(lead.id) ? 'bg-muted/50' : ''}`}
                  onClick={() => setSelectedLeadId(lead.id)}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={bulkDelete.isSelected(lead.id)}
                      onCheckedChange={() => bulkDelete.toggleSelection(lead.id)}
                    />
                  </TableCell>
                  <TableCell className="font-medium text-[13px]">#{lead.lead_number}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(lead.created_at)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className="truncate max-w-[180px]">{lead.business_name}</span>
                      {isUnassigned(lead) && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-primary/40 text-primary bg-primary/10 shrink-0">
                          New Prospect
                        </Badge>
                      )}
                      {lead.is_duplicate && (
                        <DuplicateTagBadge
                          table="leads"
                          recordId={lead.id}
                          tag={lead.duplicate_tag}
                          score={lead.duplicate_score}
                          compact
                        />
                      )}
                      {lead.quotation_requested && (
                        <Badge variant="outline" className="text-[10px] px-1 py-0">
                          <FileText className="w-2.5 h-2.5 mr-0.5" />
                          Quote
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-[13px]">{lead.contact_person}</div>
                    <div className="text-[11px] text-muted-foreground">{formatPhone(lead.mobile)}</div>
                  </TableCell>
                  <TableCell>{LEAD_SOURCE_LABELS[lead.lead_source as keyof typeof LEAD_SOURCE_LABELS]}</TableCell>
                  <TableCell>
                    {lead.prospect_id && lead.call_status === 'new' ? (
                      <Badge className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] px-2 py-0.5 font-medium whitespace-nowrap">
                        Converted to Prospect
                      </Badge>
                    ) : (
                      <StatusBadge 
                        status={CALL_STATUS_LABELS[lead.call_status as keyof typeof CALL_STATUS_LABELS]} 
                        variant={getStatusVariant(lead.call_status)} 
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      lead.lead_priority === 'high' ? 'destructive' : 
                      lead.lead_priority === 'medium' ? 'default' : 'secondary'
                    } className="text-[10px] px-1.5 py-0">
                      {LEAD_PRIORITY_LABELS[lead.lead_priority] || 'Medium'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {isUnassigned(lead) ? (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-destructive/30 text-destructive bg-destructive/5">
                        Unassigned
                      </Badge>
                    ) : (
                      <div className="text-[13px] truncate max-w-[120px]">
                        {assigneeMap[lead.id]?.join(', ') || profileMap[lead.assigned_to] || '—'}
                      </div>
                    )}
                  </TableCell>
                  {showAIView && (
                    <TableCell>
                      {lead.prospect_id ? getAIScoreBadge(aiProspectMap[lead.prospect_id]?.lead_score) : (
                        <span className="text-[10px] text-muted-foreground italic">No AI</span>
                      )}
                    </TableCell>
                  )}
                  {showAIView && (
                    <TableCell>
                      {lead.prospect_id ? getEnrichmentBadge(aiProspectMap[lead.prospect_id]?.enrichment_status) : (
                        <span className="text-[10px] text-muted-foreground italic">—</span>
                      )}
                    </TableCell>
                  )}
                  {canViewAllData && (
                    <TableCell>
                      <span className="text-[13px] text-muted-foreground truncate max-w-[100px] block">
                        {profileMap[lead.created_by_user_id] || '—'}
                      </span>
                    </TableCell>
                  )}
                  {canViewAllData && (
                    <TableCell>
                      <span className="text-[13px] text-muted-foreground truncate max-w-[100px] block">
                        {lead.source_created_by ? (profileMap[lead.source_created_by] || '—') : '—'}
                      </span>
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="text-[11px] text-muted-foreground whitespace-nowrap">
                      {formatDateTime(lead.updated_at)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <LeadAgingBadge
                      lastActivityDate={lead.updated_at}
                      createdAt={lead.created_at}
                      compact
                    />
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-wrap gap-1">
                      {tagsByEntity[lead.id]?.map(tag => (
                        <TagBadge key={tag.id} name={tag.name} color={tag.color} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setSelectedLeadId(lead.id)} title="View Details">
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      {!isPartner && (
                        <LogCallButton
                          context={{
                            entityType: 'lead',
                            entityId: lead.id,
                            businessName: lead.business_name,
                            mobile: lead.mobile,
                            contactPerson: lead.contact_person,
                            city: lead.city,
                          }}
                        />
                      )}
                      {!isPartner && (
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingLead(lead)} title="Edit Prospect">
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {canMoveToProspect && !lead.is_converted && (
                        <Button 
                          size="icon" variant="ghost" className="h-7 w-7"
                          onClick={() => setMovingToProspect(lead)} title="Move to Lead"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {canAccessLeadConversion && isConvertibleLeadStatus(lead) && (
                        <Button 
                          size="icon" variant="ghost" className="h-7 w-7"
                          onClick={() => setConvertingLead(lead)} title="Convert to Deal"
                        >
                          <ArrowRightCircle className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {role === 'admin' && (
                        <Button
                          size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => setDeletingLead(lead)} title="Delete Prospect"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredLeads.length === 0 && !isLoading && (
                <TableRow>
                  <TableCell colSpan={canViewAllData ? 17 : 15} className="text-center py-8 text-muted-foreground">
                    {filters.hasActiveFilters || smartFilterType
                      ? 'No matching prospects found. Try adjusting your filters.'
                      : 'No prospects yet. Add your first prospect!'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {!isLoading && (
        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>Showing {filteredLeads.length} of {totalFiltered} filtered ({leads?.length || 0} total)</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={filters.state.page <= 1} onClick={() => filters.setPage(filters.state.page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={filteredLeads.length < filters.state.pageSize} onClick={() => filters.setPage(filters.state.page + 1)}>Next</Button>
          </div>
        </div>
      )}

      <LeadDetailSheet
        lead={selectedLead} open={!!selectedLead}
        onOpenChange={(open) => !open && handleCloseDetailSheet()}
        onEdit={() => { setEditingLead(selectedLead); handleCloseDetailSheet(); }}
        onConvert={() => { setConvertingLead(selectedLead); handleCloseDetailSheet(); }}
        canConvert={canAccessLeadConversion}
      />

      {editingLead && (
        <EditLeadDialog lead={editingLead} open={!!editingLead} onOpenChange={(open) => !open && setEditingLead(null)} />
      )}

      {convertingLead && (
        <ConvertToClosureDialog
          lead={convertingLead} open={!!convertingLead}
          onOpenChange={(open) => !open && setConvertingLead(null)}
          onSuccess={handleConversionComplete}
        />
      )}

      {!isPartner && (
        <BulkActionBar
          selectedIds={bulkDelete.selectedIds}
          entityType="leads"
          tableName="leads"
          onClear={bulkDelete.clearSelection}
          onDelete={() => bulkDelete.softDelete.mutate(Array.from(bulkDelete.selectedIds))}
          isDeleting={bulkDelete.softDelete.isPending}
          canDelete={bulkDelete.canDelete}
          actions={bulkActions}
          queryKeyToInvalidate={['leads']}
        />
      )}

      {/* Individual Lead Delete Confirmation */}
      <AlertDialog open={!!deletingLead} onOpenChange={v => { if (!v) setDeletingLead(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Prospect</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deletingLead?.business_name}</strong>? This prospect will be archived and removed from the list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteLead}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Move to Lead Confirmation */}
      <AlertDialog open={!!movingToProspect} onOpenChange={v => { if (!v) setMovingToProspect(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Move to Lead</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to move <strong>{movingToProspect?.business_name}</strong> to the Leads list? A new lead record will be created with this prospect's details.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMoving}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleMoveToProspect} disabled={isMoving}>
              {isMoving ? 'Moving...' : 'Move to Lead'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </>
      )}
    </MainLayout>
  );
};

export default Leads;
