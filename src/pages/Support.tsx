import { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useSupportTickets, useTicketComments, SupportTicket, TicketStatus, TicketPriority } from '@/hooks/useSupportTickets';
import { useClients } from '@/hooks/useClients';
import { useUsers } from '@/hooks/useUsers';
import { Plus, Search, MessageSquare, Clock, AlertCircle, CheckCircle2, Send } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

const Support = () => {
  const [statusFilter, setStatusFilter] = useState<TicketStatus[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [newComment, setNewComment] = useState('');
  const [newTicket, setNewTicket] = useState({
    subject: '',
    description: '',
    client_id: '',
    priority: 'medium' as TicketPriority,
    assigned_to: '',
    sla_hours: 24,
  });

  const { tickets, isLoading, createTicket, updateTicket, ticketStats } = useSupportTickets({
    status: statusFilter.length > 0 ? statusFilter : undefined,
    priority: priorityFilter.length > 0 ? priorityFilter : undefined,
  });
  const { clients } = useClients();
  const { users } = useUsers();
  const { comments, addComment } = useTicketComments(selectedTicket?.id || '');

  const filteredTickets = tickets.filter(ticket =>
    ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ticket.ticket_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateTicket = () => {
    createTicket.mutate(newTicket, {
      onSuccess: () => {
        setIsCreateOpen(false);
        setNewTicket({
          subject: '',
          description: '',
          client_id: '',
          priority: 'medium',
          assigned_to: '',
          sla_hours: 24,
        });
      },
    });
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    addComment.mutate({ content: newComment }, {
      onSuccess: () => setNewComment(''),
    });
  };

  const getPriorityColor = (priority: TicketPriority) => {
    switch (priority) {
      case 'critical': return 'destructive';
      case 'high': return 'default';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
    }
  };

  const getStatusIcon = (status: TicketStatus) => {
    switch (status) {
      case 'resolved':
      case 'closed':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'in_progress':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'waiting_customer':
        return <MessageSquare className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Support Tickets</h1>
            <p className="text-muted-foreground">Manage customer support requests</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" /> New Ticket
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Support Ticket</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Subject</Label>
                  <Input
                    value={newTicket.subject}
                    onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                    placeholder="Brief description of the issue"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={newTicket.description}
                    onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                    placeholder="Detailed explanation of the issue"
                    rows={4}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Client</Label>
                    <Select
                      value={newTicket.client_id}
                      onValueChange={(v) => setNewTicket({ ...newTicket, client_id: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select client" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map((client) => (
                          <SelectItem key={client.id} value={client.id}>
                            {client.business_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Priority</Label>
                    <Select
                      value={newTicket.priority}
                      onValueChange={(v) => setNewTicket({ ...newTicket, priority: v as TicketPriority })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Assign To</Label>
                    <Select
                      value={newTicket.assigned_to}
                      onValueChange={(v) => setNewTicket({ ...newTicket, assigned_to: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select user" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>SLA (hours)</Label>
                    <Input
                      type="number"
                      value={newTicket.sla_hours}
                      onChange={(e) => setNewTicket({ ...newTicket, sla_hours: parseInt(e.target.value) || 24 })}
                    />
                  </div>
                </div>
                <Button onClick={handleCreateTicket} disabled={!newTicket.subject || createTicket.isPending}>
                  Create Ticket
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold">{ticketStats.total}</div>
              <p className="text-muted-foreground text-sm">Total Tickets</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-blue-500">{ticketStats.open}</div>
              <p className="text-muted-foreground text-sm">Open</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-yellow-500">{ticketStats.inProgress}</div>
              <p className="text-muted-foreground text-sm">In Progress</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-red-500">{ticketStats.breached}</div>
              <p className="text-muted-foreground text-sm">SLA Breached</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-green-500">{ticketStats.resolved}</div>
              <p className="text-muted-foreground text-sm">Resolved</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={statusFilter[0] || 'all'}
            onValueChange={(v) => setStatusFilter(v === 'all' ? [] : [v as TicketStatus])}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="waiting_customer">Waiting</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={priorityFilter[0] || 'all'}
            onValueChange={(v) => setPriorityFilter(v === 'all' ? [] : [v as TicketPriority])}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Ticket List */}
        <Card>
          <CardHeader>
            <CardTitle>Ticket List</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading tickets...</div>
            ) : filteredTickets.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No tickets found</div>
            ) : (
              <div className="space-y-3">
                {filteredTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => setSelectedTicket(ticket)}
                  >
                    <div className="flex items-center gap-4">
                      {getStatusIcon(ticket.status)}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono text-muted-foreground">{ticket.ticket_number}</span>
                          <h3 className="font-medium">{ticket.subject}</h3>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={getPriorityColor(ticket.priority)}>{ticket.priority}</Badge>
                          {ticket.sla_breached && (
                            <Badge variant="destructive">SLA Breached</Badge>
                          )}
                          {ticket.client && (
                            <span className="text-sm text-muted-foreground">{ticket.client.business_name}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(ticket.created_at), { addSuffix: true })}
                      </p>
                      {ticket.sla_deadline && (
                        <p className="text-xs text-muted-foreground">
                          Due: {format(new Date(ticket.sla_deadline), 'MMM d, h:mm a')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Ticket Detail Sheet */}
      <Sheet open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
        <SheetContent className="w-[500px] sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>
              <span className="font-mono text-muted-foreground">{selectedTicket?.ticket_number}</span>
            </SheetTitle>
          </SheetHeader>
          {selectedTicket && (
            <div className="mt-6 space-y-6">
              <div>
                <h2 className="text-xl font-semibold">{selectedTicket.subject}</h2>
                <p className="text-muted-foreground mt-2">{selectedTicket.description}</p>
              </div>
              <div className="flex gap-2">
                <Badge variant={getPriorityColor(selectedTicket.priority)}>{selectedTicket.priority}</Badge>
                <Badge variant="outline">{selectedTicket.status.replace('_', ' ')}</Badge>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Client:</span>
                  <span>{selectedTicket.client?.business_name || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">SLA:</span>
                  <span>{selectedTicket.sla_hours} hours</span>
                </div>
              </div>

              {/* Status Update */}
              <div>
                <Label>Update Status</Label>
                <Select
                  value={selectedTicket.status}
                  onValueChange={(v) => {
                    updateTicket.mutate({ id: selectedTicket.id, status: v as TicketStatus });
                    setSelectedTicket({ ...selectedTicket, status: v as TicketStatus });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="waiting_customer">Waiting for Customer</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Comments */}
              <div>
                <Label>Comments</Label>
                <ScrollArea className="h-48 border rounded-md p-3 mt-2">
                  {comments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No comments yet</p>
                  ) : (
                    <div className="space-y-3">
                      {comments.map((comment) => (
                        <div key={comment.id} className="text-sm">
                          <p className="font-medium">{comment.author?.full_name || 'User'}</p>
                          <p className="text-muted-foreground">{comment.content}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
                <div className="flex gap-2 mt-2">
                  <Input
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                  />
                  <Button size="icon" onClick={handleAddComment} disabled={!newComment.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </MainLayout>
  );
};

export default Support;
