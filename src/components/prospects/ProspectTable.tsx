import React, { useState } from 'react';
import { format } from 'date-fns';
import { ProspectTagList, ProspectTagPicker, mergeAutoTags, PipelineStageBadge } from './ProspectTagSystem';
import ProspectDetailSheet from './ProspectDetailSheet';
import { Card, CardContent } from '@/components/ui/card';
import { TablePagination } from '@/components/common/TablePagination';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Phone, 
  MoreVertical, 
  UserPlus, 
  Calendar,
  AlertTriangle,
  Lock,
  History,
  Bot,
  Search as SearchIcon,
  Pencil,
  Trash2,
  UserCheck,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Tag,
  CheckCircle,
} from 'lucide-react';
import { 
  type Prospect, 
  PROSPECT_STATUS_LABELS,
  PROSPECT_SOURCE_LABELS,
  type ProspectSource,
  type ProspectStatus,
  useProspects 
} from '@/hooks/useProspects';
import { ClickToCallButton } from '@/components/calling/ClickToCallButton';
import { ProspectCallDialog } from './ProspectCallDialog';
import { ProspectHistoryDialog } from './ProspectHistoryDialog';
import { useUsers } from '@/hooks/useUsers';
import { usePermissions } from '@/hooks/usePermissions';

interface ProspectTableProps {
  prospects: Prospect[];
  isLoading: boolean;
  isAdmin: boolean;
  isLeadGenerator?: boolean;
}

const statusVariants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  not_called: 'secondary',
  call_attempted: 'outline',
  connected: 'default',
  contacted: 'default',
  not_reachable: 'destructive',
  interested: 'default',
  not_interested: 'destructive',
  callback_scheduled: 'outline',
  converted_to_lead: 'default',
  do_not_call: 'destructive',
  mail_sent: 'outline',
  follow_up_required: 'outline',
  meeting_scheduled: 'default',
  proposal_sent: 'default',
};

const getAIScoreLabel = (score: number | null) => {
  if (score === null || score === undefined) return { label: '-', variant: 'secondary' as const };
  if (score >= 80) return { label: 'HOT', variant: 'destructive' as const };
  if (score >= 50) return { label: 'WARM', variant: 'default' as const };
  return { label: 'COLD', variant: 'secondary' as const };
};

const getEnrichmentLabel = (intentSignal: string | null, aiScore: number | null) => {
  if (aiScore !== null && aiScore > 0) return { label: 'Enriched', color: 'bg-green-500/10 text-green-700 border-green-200' };
  if (intentSignal) return { label: 'Partial', color: 'bg-yellow-500/10 text-yellow-700 border-yellow-200' };
  return { label: 'Pending', color: 'bg-muted text-muted-foreground' };
};

type SortField = 'prospect_number' | 'created_at' | 'business_name' | 'status' | 'ai_score' | 'updated_at' | 'contact_person' | 'source';
type SortDir = 'asc' | 'desc';

export const ProspectTable: React.FC<ProspectTableProps> = ({
  prospects,
  isLoading,
  isAdmin,
  isLeadGenerator = false,
}) => {
  const [sheetProspectId, setSheetProspectId] = useState<string | null>(null);
  const sheetProspect = sheetProspectId ? prospects.find(p => p.id === sheetProspectId) || null : null;
  const { convertToLead, updateProspect } = useProspects();
  const { users = [] } = useUsers();
  const { canPerformAction, canEditRecord, canDeleteRecord, isManager } = usePermissions();
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const [showCallDialog, setShowCallDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [showConvertDialog] = useState(false); // kept for compat but unused
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Edit form state
  const [editForm, setEditForm] = useState({
    business_name: '',
    contact_person: '',
    mobile: '',
    email: '',
    city: '',
    notes: '',
    status: '' as ProspectStatus,
  });

  

  // Sort logic
  const sortedProspects = [...prospects].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    switch (sortField) {
      case 'prospect_number': return (a.prospect_number - b.prospect_number) * dir;
      case 'created_at': return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir;
      case 'updated_at': return (new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime()) * dir;
      case 'business_name': return a.business_name.localeCompare(b.business_name) * dir;
      case 'contact_person': return (a.contact_person || '').localeCompare(b.contact_person || '') * dir;
      case 'source': return a.source.localeCompare(b.source) * dir;
      case 'status': return a.status.localeCompare(b.status) * dir;
      case 'ai_score': return ((a.ai_score || 0) - (b.ai_score || 0)) * dir;
      default: return 0;
    }
  });

  // Pagination
  const totalPages = Math.ceil(sortedProspects.length / pageSize);
  const safePage = Math.min(page, totalPages || 1);
  const paginatedProspects = sortedProspects.slice((safePage - 1) * pageSize, safePage * pageSize);

  // Reset page when data changes
  React.useEffect(() => { setPage(1); }, [prospects.length, sortField, sortDir, pageSize]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-40" />;
    return sortDir === 'asc' 
      ? <ArrowUp className="w-3 h-3 ml-1 text-primary" /> 
      : <ArrowDown className="w-3 h-3 ml-1 text-primary" />;
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(sortedProspects.map(p => p.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) next.add(id); else next.delete(id);
    setSelectedIds(next);
  };

  // Build a map of created_by_user_id -> user name
  const creatorIds = [...new Set(prospects.map(p => p.created_by_user_id).filter(Boolean))] as string[];
  const creatorMap = new Map(users.filter(u => creatorIds.includes(u.id)).map(u => [u.id, u.full_name]));

  const handleStartCall = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setShowCallDialog(true);
  };

  const handleViewHistory = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setShowHistoryDialog(true);
  };

  const handleConvertToLead = async (prospect: Prospect) => {
    await convertToLead.mutateAsync(prospect.id);
  };

  const handleEditProspect = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setEditForm({
      business_name: prospect.business_name,
      contact_person: prospect.contact_person || '',
      mobile: prospect.mobile,
      email: prospect.email || '',
      city: prospect.city || '',
      notes: prospect.notes || '',
      status: prospect.status,
    });
    setShowEditDialog(true);
  };




  const handleDeleteProspect = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setShowDeleteDialog(true);
  };

  const confirmConversion = async () => {
    if (selectedProspect) {
      await convertToLead.mutateAsync(selectedProspect.id);
      setSelectedProspect(null);
    }
  };

  const confirmEdit = async () => {
    if (selectedProspect) {
      const newTags = editForm.status !== selectedProspect.status
        ? mergeAutoTags(selectedProspect.tags, editForm.status)
        : undefined;
      await updateProspect.mutateAsync({
        id: selectedProspect.id,
        business_name: editForm.business_name,
        contact_person: editForm.contact_person || null,
        mobile: editForm.mobile,
        email: editForm.email || null,
        city: editForm.city || null,
        notes: editForm.notes || null,
        status: editForm.status,
        ...(newTags ? { tags: newTags } : {}),
      });
      setShowEditDialog(false);
      setSelectedProspect(null);
    }
  };

  const confirmDelete = async () => {
    if (selectedProspect) {
      await updateProspect.mutateAsync({
        id: selectedProspect.id,
        deleted_at: new Date().toISOString(),
      });
      setShowDeleteDialog(false);
      setSelectedProspect(null);
    }
  };

  const handleMarkDoNotCall = async (prospect: Prospect) => {
    await updateProspect.mutateAsync({
      id: prospect.id,
      status: 'do_not_call',
      tags: mergeAutoTags(prospect.tags, 'do_not_call'),
    });
  };

  const salesUsers = users.filter(u => 
    u.role === 'sales_executive' || u.role === 'sales_manager' || u.role === 'branch_manager'
  );

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  if (prospects.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <SearchIcon className="w-12 h-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No Prospects Found</h3>
          <p className="text-muted-foreground text-center max-w-md">
            No prospects match your current filters. Try adjusting your search, or add prospects manually, import from Excel, or enable AI Auto Discovery in Settings.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  {!isLeadGenerator && (
                    <TableHead className="w-10">
                      <Checkbox
                        checked={selectedIds.size === sortedProspects.length && sortedProspects.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                  )}
                  <TableHead className="cursor-pointer whitespace-nowrap" onClick={() => toggleSort('prospect_number')}>
                    <span className="flex items-center">ID <SortIcon field="prospect_number" /></span>
                  </TableHead>
                  <TableHead className="cursor-pointer whitespace-nowrap" onClick={() => toggleSort('created_at')}>
                    <span className="flex items-center">Date <SortIcon field="created_at" /></span>
                  </TableHead>
                  <TableHead className="cursor-pointer whitespace-nowrap" onClick={() => toggleSort('business_name')}>
                    <span className="flex items-center">Business <SortIcon field="business_name" /></span>
                  </TableHead>
                  <TableHead className="cursor-pointer whitespace-nowrap" onClick={() => toggleSort('contact_person')}>
                    <span className="flex items-center">Contact <SortIcon field="contact_person" /></span>
                  </TableHead>
                  <TableHead className="cursor-pointer whitespace-nowrap" onClick={() => toggleSort('source')}>
                    <span className="flex items-center">Source <SortIcon field="source" /></span>
                  </TableHead>
                  <TableHead className="cursor-pointer whitespace-nowrap" onClick={() => toggleSort('status')}>
                    <span className="flex items-center">Stage <SortIcon field="status" /></span>
                  </TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Priority</TableHead>
                  <TableHead className="whitespace-nowrap">Assignee</TableHead>
                  <TableHead className="cursor-pointer whitespace-nowrap" onClick={() => toggleSort('ai_score')}>
                    <span className="flex items-center">AI Score <SortIcon field="ai_score" /></span>
                  </TableHead>
                  <TableHead className="whitespace-nowrap">Enrichment</TableHead>
                  <TableHead className="whitespace-nowrap">Added By</TableHead>
                  <TableHead className="cursor-pointer whitespace-nowrap" onClick={() => toggleSort('updated_at')}>
                    <span className="flex items-center">Updated <SortIcon field="updated_at" /></span>
                  </TableHead>
                  <TableHead className="whitespace-nowrap">Tags</TableHead>
                  <TableHead className="whitespace-nowrap text-center">Email</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedProspects.map((prospect) => {
                  const aiLabel = getAIScoreLabel(prospect.ai_score);
                  const enrichment = getEnrichmentLabel(prospect.intent_signal, prospect.ai_score);
                  const intentPriority = prospect.ai_score !== null
                    ? (prospect.ai_score >= 80 ? 'High' : prospect.ai_score >= 50 ? 'Medium' : 'Low')
                    : null;

                  return (
                    <TableRow key={prospect.id} className={`cursor-pointer ${prospect.is_locked ? 'opacity-60' : ''}`} onClick={() => setSheetProspectId(prospect.id)}>
                      {!isLeadGenerator && (
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selectedIds.has(prospect.id)}
                            onCheckedChange={(checked) => handleSelectOne(prospect.id, !!checked)}
                          />
                        </TableCell>
                      )}
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {prospect.prospect_number}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {format(new Date(prospect.created_at), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-1.5 max-w-[180px]">
                          {prospect.is_locked && <Lock className="w-3 h-3 text-muted-foreground shrink-0" />}
                          <span className="truncate">{prospect.business_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm max-w-[120px] truncate">
                        {prospect.contact_person || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs whitespace-nowrap">
                          {prospect.source === 'ai_auto_discovery' && <Bot className="w-3 h-3 mr-1 inline" />}
                          {PROSPECT_SOURCE_LABELS[prospect.source as ProspectSource] || prospect.source}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <PipelineStageBadge status={prospect.status} />
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariants[prospect.status] || 'secondary'} className="text-[10px] whitespace-nowrap">
                          {PROSPECT_STATUS_LABELS[prospect.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {intentPriority ? (
                          <Badge 
                            variant="outline" 
                            className={`text-xs whitespace-nowrap ${
                              intentPriority === 'High' ? 'border-red-300 text-red-700 bg-red-50' :
                              intentPriority === 'Medium' ? 'border-yellow-300 text-yellow-700 bg-yellow-50' :
                              'border-muted'
                            }`}
                          >
                            {intentPriority}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm max-w-[150px]">
                        {(() => {
                          const names: string[] = [];
                          if (prospect.assigned_user?.full_name) {
                            names.push(prospect.assigned_user.full_name);
                          }
                          (prospect.prospect_assignments || []).forEach(a => {
                            if (a.full_name && !names.includes(a.full_name)) {
                              names.push(a.full_name);
                            }
                          });
                          if (names.length === 0) return <span className="text-xs text-muted-foreground">-</span>;
                          if (names.length === 1) return <span className="truncate block">{names[0]}</span>;
                          return (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="truncate block cursor-default">{names[0]} +{names.length - 1}</span>
                              </TooltipTrigger>
                              <TooltipContent side="top">
                                {names.map((n, i) => <div key={i}>{n}</div>)}
                              </TooltipContent>
                            </Tooltip>
                          );
                        })()}
                      </TableCell>
                      <TableCell>
                        {prospect.ai_score !== null ? (
                          <Tooltip>
                            <TooltipTrigger>
                              <Badge variant={aiLabel.variant} className="text-xs">
                                {aiLabel.label} ({prospect.ai_score})
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>AI Score: {prospect.ai_score}/100</TooltipContent>
                          </Tooltip>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${enrichment.color}`}>
                          {enrichment.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[100px] truncate">
                        {prospect.created_by_user_id ? (creatorMap.get(prospect.created_by_user_id) || '-') : '-'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {format(new Date(prospect.updated_at), 'dd MMM')}
                      </TableCell>
                      <TableCell>
                        <ProspectTagList tags={prospect.tags} max={3} />
                      </TableCell>
                      <TableCell className="text-center">
                        {prospect.intro_email_sent ? (
                          <Tooltip>
                            <TooltipTrigger>
                              <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
                            </TooltipTrigger>
                            <TooltipContent>
                              Sent {prospect.intro_email_sent_at ? format(new Date(prospect.intro_email_sent_at), 'MMM d, yyyy') : ''}
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {!prospect.is_locked && prospect.status !== 'converted_to_lead' && (
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleStartCall(prospect)}>
                              <Phone className="w-3 h-3 mr-1" />
                              Call
                            </Button>
                          )}
                          {!prospect.is_locked && (
                            <ProspectTagPicker
                              prospectId={prospect.id}
                              currentTags={prospect.tags}
                              trigger={
                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                  <Tag className="h-3.5 w-3.5" />
                                </Button>
                              }
                            />
                          )}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleViewHistory(prospect)}>
                                <History className="w-4 h-4 mr-2" />
                                View Call History
                              </DropdownMenuItem>
                              {!prospect.is_locked && !isLeadGenerator && (isAdmin || isManager || canPerformAction('calling_tracker', 'edit')) && (
                                <DropdownMenuItem onClick={() => handleEditProspect(prospect)}>
                                  <Pencil className="w-4 h-4 mr-2" />
                                  Edit Prospect
                                </DropdownMenuItem>
                              )}


                              {prospect.status === 'interested' && !prospect.is_locked && !isLeadGenerator && (isAdmin || isManager || canPerformAction('calling_tracker', 'create')) && (
                                <DropdownMenuItem onClick={() => handleConvertToLead(prospect)}>
                                  <UserPlus className="w-4 h-4 mr-2" />
                                  Convert to Lead
                                </DropdownMenuItem>
                              )}
                              {prospect.next_callback_date && (
                                <DropdownMenuItem>
                                  <Calendar className="w-4 h-4 mr-2" />
                                  Callback: {format(new Date(prospect.next_callback_date), 'MMM d, HH:mm')}
                                </DropdownMenuItem>
                              )}
                              {!prospect.is_locked && !isLeadGenerator && (isAdmin || isManager || canPerformAction('calling_tracker', 'edit')) && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    className="text-destructive"
                                    onClick={() => handleMarkDoNotCall(prospect)}
                                  >
                                    Mark as Do Not Call
                                  </DropdownMenuItem>
                                </>
                              )}
                              {!isLeadGenerator && (isAdmin || canPerformAction('calling_tracker', 'delete')) && !prospect.is_locked && (
                                <DropdownMenuItem 
                                  className="text-destructive"
                                  onClick={() => handleDeleteProspect(prospect)}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete Prospect
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <TablePagination
        page={safePage}
        pageSize={pageSize}
        totalItems={sortedProspects.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[15, 25, 50, 100]}
      />


      {selectedProspect && (
        <ProspectCallDialog
          open={showCallDialog}
          onOpenChange={setShowCallDialog}
          prospect={selectedProspect}
        />
      )}

      {/* History Dialog */}
      {selectedProspect && (
        <ProspectHistoryDialog
          open={showHistoryDialog}
          onOpenChange={setShowHistoryDialog}
          prospectId={selectedProspect.id}
          prospectName={selectedProspect.business_name}
        />
      )}

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Prospect</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Business Name *</label>
              <Input value={editForm.business_name} onChange={e => setEditForm(f => ({ ...f, business_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Contact Person</label>
                <Input value={editForm.contact_person} onChange={e => setEditForm(f => ({ ...f, contact_person: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Mobile *</label>
                <Input value={editForm.mobile} onChange={e => setEditForm(f => ({ ...f, mobile: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Email</label>
                <Input value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">City</label>
                <Input value={editForm.city} onChange={e => setEditForm(f => ({ ...f, city: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={editForm.status} onValueChange={v => setEditForm(f => ({ ...f, status: v as ProspectStatus }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PROSPECT_STATUS_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Notes</label>
              <Textarea value={editForm.notes} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>Cancel</Button>
            <Button onClick={confirmEdit} disabled={!editForm.business_name || !editForm.mobile || updateProspect.isPending}>
              {updateProspect.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>




      {/* Convert dialog removed - conversion is now instant */}

      {/* Delete Confirmation */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Prospect</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedProspect?.business_name}"? This action will soft-delete the prospect.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              disabled={updateProspect.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {updateProspect.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Prospect Detail Sheet */}
      <ProspectDetailSheet
        prospect={sheetProspect}
        open={!!sheetProspect}
        onOpenChange={(open) => { if (!open) setSheetProspectId(null); }}
      />
    </>
  );
};
