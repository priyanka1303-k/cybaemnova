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
import { Users, Handshake, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  DailyCallLog,
  CALL_TYPE_LABELS,
  CALL_OUTCOME_LABELS,
  CallOutcome,
} from '@/hooks/useDailyCallLogs';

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

export const CallLogTable: React.FC<CallLogTableProps> = ({ callLogs, onConvert }) => {
  if (callLogs.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No call logs found. Start logging your calls!
      </div>
    );
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Business</TableHead>
            <TableHead>Mobile</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Outcome</TableHead>
            <TableHead>Duration</TableHead>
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
              <TableCell>{call.mobile}</TableCell>
              <TableCell>
                <Badge variant="outline">{CALL_TYPE_LABELS[call.call_type]}</Badge>
              </TableCell>
              <TableCell>
                <Badge variant={getOutcomeVariant(call.call_outcome)}>
                  {CALL_OUTCOME_LABELS[call.call_outcome]}
                </Badge>
              </TableCell>
              <TableCell>
                {call.call_duration_minutes ? `${call.call_duration_minutes} min` : '-'}
              </TableCell>
              <TableCell>
                {call.conversion_status === 'converted_to_lead' && (
                  <Link to="/leads" className="inline-flex items-center gap-1 text-primary hover:underline">
                    <Users className="w-3 h-3" />
                    Lead
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
                {call.conversion_status === 'converted_to_deal' && (
                  <Link to="/closures" className="inline-flex items-center gap-1 text-primary hover:underline">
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
                {call.call_outcome === 'interested' && call.conversion_status === 'pending' && (
                  <div className="flex gap-2 justify-end">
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
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
