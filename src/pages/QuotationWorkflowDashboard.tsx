import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  FileText, Search, Filter, User, Calendar, TrendingUp,
  Clock, CheckCircle2, Send, Eye, XCircle, ArrowRight
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/formatters';
import QuotationWorkflowProgress from '@/components/quotations/QuotationWorkflowProgress';
import { useUsers } from '@/hooks/useUsers';
import EntityTimeTracker from '@/components/time-tracking/EntityTimeTracker';
import { Quotation, QuotationStatus } from '@/hooks/useQuotations';

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'in_review', label: 'Internal Review' },
  { value: 'pending_approval', label: 'Pending Approval' },
  { value: 'sent_to_client', label: 'Sent to Client' },
  { value: 'revised', label: 'Negotiation' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'expired', label: 'Expired' },
];

const QuotationWorkflowDashboard: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [selectedQuotationId, setSelectedQuotationId] = useState<string | null>(null);
  const { users } = useUsers();

  const { data: quotations = [], isLoading } = useQuery({
    queryKey: ['quotation-workflow-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotations')
        .select(`
          *,
          quotation_owner:profiles!quotations_quotation_owner_id_fkey(id, full_name, email),
          creator:profiles!quotations_created_by_fkey(id, full_name, email)
        `)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as Quotation[];
    },
  });

  const filtered = quotations.filter(q => {
    const matchesSearch = !search || 
      q.business_name.toLowerCase().includes(search.toLowerCase()) ||
      q.formatted_number?.toLowerCase().includes(search.toLowerCase()) ||
      q.contact_person?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
    const matchesOwner = ownerFilter === 'all' || q.quotation_owner_id === ownerFilter;
    return matchesSearch && matchesStatus && matchesOwner;
  });

  // Stats
  const statusCounts = quotations.reduce((acc, q) => {
    acc[q.status] = (acc[q.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const totalValue = quotations.reduce((sum, q) => sum + (q.total_amount || 0), 0);
  const approvedValue = quotations.filter(q => q.status === 'approved').reduce((sum, q) => sum + (q.total_amount || 0), 0);
  const conversionRate = quotations.length > 0
    ? Math.round(((statusCounts['approved'] || 0) / quotations.length) * 100)
    : 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Quotation Workflow</h1>
          <p className="text-muted-foreground">Track quotation progress across all stages</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <FileText className="w-4 h-4" /> Total
              </div>
              <div className="text-2xl font-bold text-foreground">{quotations.length}</div>
              <div className="text-xs text-muted-foreground">{formatCurrency(totalValue)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <Clock className="w-4 h-4" /> In Progress
              </div>
              <div className="text-2xl font-bold text-foreground">
                {(statusCounts['draft'] || 0) + (statusCounts['in_review'] || 0) + (statusCounts['pending_approval'] || 0)}
              </div>
              <div className="text-xs text-muted-foreground">Draft + Review + Approval</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <CheckCircle2 className="w-4 h-4" /> Approved
              </div>
              <div className="text-2xl font-bold text-foreground">{statusCounts['approved'] || 0}</div>
              <div className="text-xs text-muted-foreground">{formatCurrency(approvedValue)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <TrendingUp className="w-4 h-4" /> Conversion
              </div>
              <div className="text-2xl font-bold text-foreground">{conversionRate}%</div>
              <div className="text-xs text-muted-foreground">Approved / Total</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by business, number, contact..."
              className="pl-9"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={ownerFilter} onValueChange={setOwnerFilter}>
            <SelectTrigger className="w-48">
              <User className="w-4 h-4 mr-2" />
              <SelectValue placeholder="All Users" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              {users.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Pipeline View by Status */}
        <Tabs defaultValue="list">
          <TabsList>
            <TabsTrigger value="list">List View</TabsTrigger>
            <TabsTrigger value="pipeline">Pipeline View</TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="space-y-3">
            {isLoading ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">Loading...</CardContent></Card>
            ) : filtered.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">No quotations found</CardContent></Card>
            ) : (
              filtered.map(q => (
                <Card key={q.id} className="overflow-hidden">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-medium text-foreground">
                            {q.formatted_number || `#${q.quotation_number}`}
                          </span>
                          <span className="text-foreground font-medium">{q.business_name}</span>
                          {q.title && <span className="text-muted-foreground">— {q.title}</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                          {q.quotation_owner && (
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" /> {q.quotation_owner.full_name}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {formatDate(q.created_at)}
                          </span>
                          <span className="font-medium text-foreground">{formatCurrency(q.total_amount)}</span>
                          {q.lead_id && (
                            <Badge variant="outline" className="text-xs">Lead Linked</Badge>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedQuotationId(selectedQuotationId === q.id ? null : q.id)}
                      >
                        {selectedQuotationId === q.id ? 'Hide' : 'Details'}
                      </Button>
                    </div>
                    <QuotationWorkflowProgress
                      status={q.status}
                      approvalStatus={q.approval_status}
                      createdAt={q.created_at}
                      updatedAt={q.updated_at}
                      compact
                    />
                    {selectedQuotationId === q.id && (
                      <div className="pt-3 border-t space-y-4">
                        <QuotationWorkflowProgress
                          status={q.status}
                          approvalStatus={q.approval_status}
                          createdAt={q.created_at}
                          updatedAt={q.updated_at}
                        />
                        <EntityTimeTracker
                          entityType="quotation"
                          entityId={q.id}
                          entityTitle={q.formatted_number || `Quotation #${q.quotation_number}`}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="pipeline">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {STATUS_OPTIONS.filter(s => s.value !== 'all' && s.value !== 'expired').map(stage => {
                const stageQuotations = filtered.filter(q => q.status === stage.value);
                const stageValue = stageQuotations.reduce((s, q) => s + (q.total_amount || 0), 0);
                return (
                  <Card key={stage.value}>
                    <CardHeader className="pb-2 px-3 pt-3">
                      <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                        {stage.label}
                        <Badge variant="secondary" className="text-xs">{stageQuotations.length}</Badge>
                      </CardTitle>
                      <div className="text-xs text-muted-foreground">{formatCurrency(stageValue)}</div>
                    </CardHeader>
                    <CardContent className="px-3 pb-3 space-y-2 max-h-[400px] overflow-y-auto">
                      {stageQuotations.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-4">No items</p>
                      ) : (
                        stageQuotations.map(q => (
                          <div key={q.id} className="p-2 bg-muted/50 rounded border text-xs space-y-1">
                            <div className="font-medium text-foreground truncate">{q.business_name}</div>
                            <div className="text-muted-foreground">{q.formatted_number}</div>
                            <div className="font-medium text-foreground">{formatCurrency(q.total_amount)}</div>
                            {q.quotation_owner && (
                              <div className="text-muted-foreground truncate">{q.quotation_owner.full_name}</div>
                            )}
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default QuotationWorkflowDashboard;
