import React, { useState } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  Phone, 
  MoreVertical, 
  UserPlus, 
  Calendar,
  AlertTriangle,
  Lock,
  History,
  Bot,
  Search as SearchIcon,
} from 'lucide-react';
import { 
  type Prospect, 
  PROSPECT_STATUS_LABELS,
  PROSPECT_SOURCE_LABELS,
  type ProspectSource,
  useProspects 
} from '@/hooks/useProspects';
import { ClickToCallButton } from '@/components/calling/ClickToCallButton';
import { ProspectCallDialog } from './ProspectCallDialog';
import { ProspectHistoryDialog } from './ProspectHistoryDialog';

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
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const [showCallDialog, setShowCallDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [showConvertDialog, setShowConvertDialog] = useState(false);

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

  const confirmConversion = async () => {
    if (selectedProspect) {
      await convertToLead.mutateAsync(selectedProspect.id);
      setShowConvertDialog(false);
      setSelectedProspect(null);
    }
  };

  const handleMarkDoNotCall = async (prospect: Prospect) => {
    await updateProspect.mutateAsync({
      id: prospect.id,
      status: 'do_not_call',
    });
  };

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
    </>
  );
};
