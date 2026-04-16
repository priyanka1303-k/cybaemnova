import React from 'react';
import { format } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, Handshake, ExternalLink, Edit, Timer, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  DailyCallLog,
  CALL_TYPE_LABELS,
  CALL_OUTCOME_LABELS,
  CallOutcome,
  useDailyCallLogs,
} from '@/hooks/useDailyCallLogs';
import { CallTimer } from './CallTimer';
import { EditCallDialog } from './EditCallDialog';
import { ClickToCallButton } from './ClickToCallButton';
import { useAuth } from '@/contexts/AuthContext';

interface CallLogTableProps {
  callLogs: DailyCallLog[];
  onConvert: (callLog: DailyCallLog, type: 'lead' | 'deal') => void;
}

const getOutcomeVariant = (outcome: CallOutcome): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (outcome) {
    case 'interested':
      return 'default';
    case 'call_back':
      return 'secondary';
    case 'not_interested':
    case 'not_reachable':
      return 'destructive';
    default:
      return 'outline';
  }
};

const formatDuration = (seconds: number | null) => {
  if (!seconds) return '-';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const CallLogTable: React.FC<CallLogTableProps> = ({ callLogs, onConvert }) => {
  const { user, role } = useAuth();
  const { startCall, stopCall, deleteCallLog } = useDailyCallLogs();
  const [editingCall, setEditingCall] = React.useState<DailyCallLog | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];

  // Check if user can edit a call log
  const canEdit = (call: DailyCallLog) => {
    if (role === 'admin') return true;
    if (call.sales_executive_id === user?.id && call.call_date === today) return true;
    return false;
  };

  const handleDelete = (call: DailyCallLog) => {
    if (!window.confirm(`Delete call log for "${call.business_name}"? This cannot be undone.`)) return;
    setDeletingId(call.id);
    deleteCallLog.mutate(call.id, { onSettled: () => setDeletingId(null) });
  };

  if (callLogs.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No call logs found. Start logging your calls!
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Business</TableHead>
              <TableHead>Mobile</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Outcome</TableHead>
              <TableHead>Timer / Duration</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {callLogs.map((call) => (
              <TableRow key={call.id}>
                <TableCell className="whitespace-nowrap">
                  {format(new Date(call.call_date), 'dd MMM yyyy')}
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium">{call.business_name}</p>
                    {call.contact_person && (
                      <p className="text-sm text-muted-foreground">{call.contact_person}</p>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span>{call.mobile}</span>
                    <ClickToCallButton 
                      mobile={call.mobile} 
                      callLogId={call.id}
                      size="icon"
                      variant="ghost"
                      showLabel={false}
                    />
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{CALL_TYPE_LABELS[call.call_type]}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={getOutcomeVariant(call.call_outcome)}>
                    {CALL_OUTCOME_LABELS[call.call_outcome]}
                  </Badge>
                </TableCell>
                <TableCell>
                  {/* Show timer for today's calls that are idle or in progress */}
                  {call.call_date === today && call.call_status !== 'completed' ? (
                    <CallTimer
                      callId={call.id}
                      callStatus={call.call_status || 'idle'}
                      callStartTime={call.call_start_time}
                      callDurationSeconds={call.call_duration_seconds}
                      onStartCall={(id) => startCall.mutate(id)}
                      onStopCall={(id) => stopCall.mutate(id)}
                      isStarting={startCall.isPending}
                      isStopping={stopCall.isPending}
                    />
                  ) : (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Timer className="w-4 h-4" />
                      <span className="font-mono">
                        {call.call_duration_seconds 
                          ? formatDuration(call.call_duration_seconds)
                          : call.call_duration_minutes 
                            ? `${call.call_duration_minutes}m`
                            : '-'}
                      </span>
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  {call.conversion_status === 'converted_to_lead' && (
                    <Link 
                      to="/leads" 
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <Users className="w-3 h-3" />
                      Lead
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                  {call.conversion_status === 'converted_to_deal' && (
                    <Link 
                      to="/closures" 
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <Handshake className="w-3 h-3" />
                      Deal
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                  {call.conversion_status === 'pending' && call.call_outcome !== 'interested' && (
                    <span className="text-muted-foreground">-</span>
                  )}
                  {call.conversion_status === 'no_conversion' && (
                    <span className="text-muted-foreground">No conversion</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-2 justify-end">
                    {/* Edit button - visible to owner (same day) or admin */}
                    {canEdit(call) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingCall(call)}
                        className="gap-1"
                      >
                        <Edit className="w-3 h-3" />
                        Edit
                      </Button>
                    )}
                    
                    {/* Convert buttons - only for interested & pending calls */}
                    {call.call_outcome === 'interested' && call.conversion_status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onConvert(call, 'lead')}
                          className="gap-1"
                        >
                          <Users className="w-3 h-3" />
                          To Lead
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => onConvert(call, 'deal')}
                          className="gap-1"
                        >
                          <Handshake className="w-3 h-3" />
                          To Deal
                        </Button>
                      </>
                    )}

                    {/* Delete button - admin only */}
                    {role === 'admin' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(call)}
                        disabled={deletingId === call.id}
                        className="gap-1 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Edit Dialog */}
      {editingCall && (
        <EditCallDialog
          open={!!editingCall}
          onOpenChange={(open) => !open && setEditingCall(null)}
          callLog={editingCall}
        />
      )}
    </>
  );
};
