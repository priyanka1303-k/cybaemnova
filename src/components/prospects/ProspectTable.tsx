import React, { useState } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
  not_reachable: 'destructive',
  interested: 'default',
  not_interested: 'destructive',
  callback_scheduled: 'outline',
  converted_to_lead: 'default',
  do_not_call: 'destructive',
};

export const ProspectTable: React.FC<ProspectTableProps> = ({
  prospects,
  isLoading,
  isAdmin,
  isLeadGenerator = false,
}) => {
  const navigate = useNavigate();
  const { convertToLead, updateProspect } = useProspects();
  const { users = [] } = useUsers();
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const [showCallDialog, setShowCallDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [showConvertDialog, setShowConvertDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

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

  const [assignUserId, setAssignUserId] = useState('');

  const handleStartCall = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setShowCallDialog(true);
  };

  const handleViewHistory = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setShowHistoryDialog(true);
  };

  const handleConvertToLead = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setShowConvertDialog(true);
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

  const handleAssignProspect = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setAssignUserId(prospect.assigned_sales_executive_id || '');
    setShowAssignDialog(true);
  };

  const handleDeleteProspect = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setShowDeleteDialog(true);
  };

  const confirmConversion = async () => {
    if (selectedProspect) {
      await convertToLead.mutateAsync(selectedProspect.id);
      setShowConvertDialog(false);
      setSelectedProspect(null);
    }
  };

  const confirmEdit = async () => {
    if (selectedProspect) {
      await updateProspect.mutateAsync({
        id: selectedProspect.id,
        business_name: editForm.business_name,
        contact_person: editForm.contact_person || null,
        mobile: editForm.mobile,
        email: editForm.email || null,
        city: editForm.city || null,
        notes: editForm.notes || null,
        status: editForm.status,
      });
      setShowEditDialog(false);
      setSelectedProspect(null);
    }
  };

  const confirmAssign = async () => {
    if (selectedProspect) {
      await updateProspect.mutateAsync({
        id: selectedProspect.id,
        assigned_sales_executive_id: assignUserId || null,
      });
      setShowAssignDialog(false);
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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Last Call</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {prospects.map((prospect) => (
                <TableRow key={prospect.id} className={prospect.is_locked ? 'opacity-60' : ''}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {prospect.is_locked && <Lock className="w-3 h-3 text-muted-foreground" />}
                      {prospect.business_name}
                    </div>
                  </TableCell>
                  <TableCell>{prospect.contact_person || '-'}</TableCell>
                  <TableCell>
                    <ClickToCallButton mobile={prospect.mobile} size="sm" />
                  </TableCell>
                  <TableCell>{prospect.city || '-'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs whitespace-nowrap">
                      {prospect.source === 'ai_auto_discovery' && <Bot className="w-3 h-3 mr-1 inline" />}
                      {PROSPECT_SOURCE_LABELS[prospect.source as ProspectSource] || prospect.source}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariants[prospect.status] || 'secondary'}>
                      {PROSPECT_STATUS_LABELS[prospect.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <span>{prospect.call_attempt_count}</span>
                      {prospect.call_attempt_count >= 5 && (
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {prospect.last_call_date 
                      ? format(new Date(prospect.last_call_date), 'MMM d, HH:mm')
                      : '-'
                    }
                  </TableCell>
                  <TableCell>
                    {prospect.assigned_user?.full_name || '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      {!prospect.is_locked && prospect.status !== 'converted_to_lead' && (
                        <Button
                          size="sm"
                          onClick={() => handleStartCall(prospect)}
                        >
                          <Phone className="w-4 h-4 mr-1" />
                          Call
                        </Button>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleViewHistory(prospect)}>
                            <History className="w-4 h-4 mr-2" />
                            View Call History
                          </DropdownMenuItem>

                          {/* Edit prospect */}
                          {!prospect.is_locked && !isLeadGenerator && (
                            <DropdownMenuItem onClick={() => handleEditProspect(prospect)}>
                              <Pencil className="w-4 h-4 mr-2" />
                              Edit Prospect
                            </DropdownMenuItem>
                          )}

                          {/* Assign / Reassign */}
                          {!prospect.is_locked && isAdmin && (
                            <DropdownMenuItem onClick={() => handleAssignProspect(prospect)}>
                              <UserCheck className="w-4 h-4 mr-2" />
                              {prospect.assigned_sales_executive_id ? 'Reassign' : 'Assign'} Prospect
                            </DropdownMenuItem>
                          )}

                          {/* Convert to Lead */}
                          {prospect.status === 'interested' && !prospect.is_locked && !isLeadGenerator && (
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

                          {!prospect.is_locked && (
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

                          {/* Delete prospect - admin only */}
                          {isAdmin && !prospect.is_locked && (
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
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Call Dialog */}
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

      {/* Assign Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedProspect?.assigned_sales_executive_id ? 'Reassign' : 'Assign'} Prospect</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Select a sales executive to assign <strong>{selectedProspect?.business_name}</strong> to:
            </p>
            <Select value={assignUserId} onValueChange={setAssignUserId}>
              <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
              <SelectContent>
                {salesUsers.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name} ({u.role})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAssignDialog(false)}>Cancel</Button>
            <Button onClick={confirmAssign} disabled={updateProspect.isPending}>
              {updateProspect.isPending ? 'Assigning...' : 'Assign'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Convert Confirmation */}
      <AlertDialog open={showConvertDialog} onOpenChange={setShowConvertDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Convert to Lead</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to convert "{selectedProspect?.business_name}" to a lead?
              This will create a new lead with the prospect's details and lock this prospect.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmConversion}
              disabled={convertToLead.isPending}
            >
              {convertToLead.isPending ? 'Converting...' : 'Convert to Lead'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
    </>
  );
};
