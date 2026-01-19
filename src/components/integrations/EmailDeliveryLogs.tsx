import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, RefreshCw, Search, Mail, AlertCircle, CheckCircle, Clock, XCircle, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';

interface EmailDeliveryLogsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type QueueStatus = 'queued' | 'processing' | 'sent' | 'failed' | 'cancelled';

const STATUS_CONFIG: Record<QueueStatus, { icon: React.ReactNode; className: string }> = {
  queued: { icon: <Clock className="h-3 w-3" />, className: 'bg-yellow-100 text-yellow-800' },
  processing: { icon: <Loader2 className="h-3 w-3 animate-spin" />, className: 'bg-blue-100 text-blue-800' },
  sent: { icon: <CheckCircle className="h-3 w-3" />, className: 'bg-green-100 text-green-800' },
  failed: { icon: <XCircle className="h-3 w-3" />, className: 'bg-red-100 text-red-800' },
  cancelled: { icon: <AlertCircle className="h-3 w-3" />, className: 'bg-gray-100 text-gray-800' },
};

const EmailDeliveryLogs: React.FC<EmailDeliveryLogsProps> = ({ open, onOpenChange }) => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const { data: emails, isLoading, refetch } = useQuery({
    queryKey: ['email-queue', statusFilter, typeFilter],
    queryFn: async () => {
      let query = supabase
        .from('email_queue')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter as QueueStatus);
      }
      if (typeFilter !== 'all') {
        query = query.eq('email_type', typeFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const retryEmail = useMutation({
    mutationFn: async (emailId: string) => {
      const { data, error } = await supabase.functions.invoke('process-email-queue', {
        body: { email_id: emailId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-queue'] });
      toast({ title: 'Email retry initiated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Retry failed', description: error.message, variant: 'destructive' });
    },
  });

  const processQueue = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('process-email-queue', {
        body: { batch_size: 10 },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['email-queue'] });
      toast({ 
        title: 'Queue processed', 
        description: `Sent: ${data.sent}, Failed: ${data.failed}, Retried: ${data.retried}` 
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Processing failed', description: error.message, variant: 'destructive' });
    },
  });

  const filteredEmails = emails?.filter(email =>
    email.recipient_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    email.subject?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const emailTypes = [...new Set(emails?.map(e => e.email_type) || [])];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Delivery Logs
          </DialogTitle>
          <DialogDescription>
            Monitor email queue status, view delivery logs, and retry failed emails.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Filters */}
          <div className="flex gap-4 items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by recipient or subject..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="queued">Queued</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {emailTypes.map(type => (
                  <SelectItem key={type} value={type}>{type.replace(/_/g, ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button 
              onClick={() => processQueue.mutate()}
              disabled={processQueue.isPending}
            >
              {processQueue.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Process Queue
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-5 gap-4">
            {['queued', 'processing', 'sent', 'failed', 'cancelled'].map((status) => {
              const count = emails?.filter(e => e.status === status).length || 0;
              const config = STATUS_CONFIG[status as QueueStatus];
              return (
                <div key={status} className={`p-3 rounded-lg ${config.className}`}>
                  <div className="flex items-center gap-2">
                    {config.icon}
                    <span className="text-sm font-medium capitalize">{status}</span>
                  </div>
                  <p className="text-2xl font-bold mt-1">{count}</p>
                </div>
              );
            })}
          </div>

          {/* Table */}
          <ScrollArea className="h-[400px] border rounded-lg">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredEmails.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No emails found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Attempts</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmails.map((email) => {
                    const config = STATUS_CONFIG[email.status as QueueStatus] || STATUS_CONFIG.queued;
                    return (
                      <TableRow key={email.id}>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {email.email_type?.replace(/_/g, ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[150px] truncate">
                          {email.recipient_email}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {email.subject}
                        </TableCell>
                        <TableCell>
                          <Badge className={`${config.className} flex items-center gap-1 w-fit`}>
                            {config.icon}
                            {email.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {email.attempt_count}/{email.max_attempts}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(email.created_at), 'MMM d, HH:mm')}
                        </TableCell>
                        <TableCell>
                          {(email.status === 'failed' || email.status === 'queued') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => retryEmail.mutate(email.id)}
                              disabled={retryEmail.isPending}
                              title="Retry"
                            >
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </ScrollArea>

          {/* Error Details */}
          {filteredEmails.some(e => e.error_message) && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="font-medium text-red-800 mb-2">Recent Errors</h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {filteredEmails
                  .filter(e => e.error_message)
                  .slice(0, 5)
                  .map(e => (
                    <div key={e.id} className="text-sm text-red-700">
                      <strong>{e.recipient_email}:</strong> {e.error_message}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EmailDeliveryLogs;
