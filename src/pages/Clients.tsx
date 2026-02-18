import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { UnifiedListToolbar } from '@/components/common/UnifiedListToolbar';
import { useTableFilters } from '@/hooks/useTableFilters';
import type { FilterConfig } from '@/hooks/useTableFilters';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Users,
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  Building2,
  Phone,
  Eye,
  Merge,
  AlertTriangle,
  Loader2,
  BarChart3,
} from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { useClients, type Client, type DuplicateClient } from '@/hooks/useClients';
import { useAuth } from '@/contexts/AuthContext';
import { CLVCard } from '@/components/clients/CLVCard';
import { ClientMergeDialog } from '@/components/clients/ClientMergeDialog';
import { InlineAIButton } from '@/components/ai/InlineAIButton';
import { format } from 'date-fns';
import { useBulkDelete } from '@/hooks/useBulkDelete';
import { BulkDeleteBar } from '@/components/common/BulkDeleteBar';

const Clients: React.FC = () => {
  const { role, user } = useAuth();
  const navigate = useNavigate();
  
  // All hooks must be called before any conditional returns
  const { 
    clients, 
    isLoading, 
    useDuplicateClients, 
    topCLVClients, 
    clvStats,
    updateClient,
  } = useClients();
  
  const { data: duplicates } = useDuplicateClients();
  const bulkDelete = useBulkDelete('clients');
  const [dependencies, setDependencies] = useState<any[]>([]);
  const [blockers, setBlockers] = useState<string[]>([]);
  
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  const filters = useTableFilters({
    defaultSort: { field: 'business_name', direction: 'asc' },
    searchableFields: ['business_name', 'mobile', 'email', 'contact_person'],
  });

  const filterConfigs: FilterConfig[] = useMemo(() => [
    {
      field: 'clv_trend',
      label: 'CLV Trend',
      type: 'select',
      options: [
        { value: 'up', label: 'Trending Up' },
        { value: 'down', label: 'Trending Down' },
        { value: 'stable', label: 'Stable' },
      ],
    },
    {
      field: 'total_revenue_collected',
      label: 'Revenue',
      type: 'number',
    },
    {
      field: 'created_at',
      label: 'Created',
      type: 'date',
    },
  ], []);
  const [mergeDialog, setMergeDialog] = useState<{
    open: boolean;
    clientA: Client | null;
    clientB: Client | null;
    matchReason: string;
  }>({ open: false, clientA: null, clientB: null, matchReason: '' });
  
  // SECURITY FIX: Only Admin/Founder can see global client list
  // Sales, Branch Manager, and Delivery are strictly blocked
  // They can ONLY see client details via assigned leads, deals, or deliveries
  React.useEffect(() => {
    if (role && role !== 'admin') {
      navigate('/dashboard', { replace: true });
    }
  }, [role, navigate]);
  
  // Filter clients using unified filters
  const filteredClients = useMemo(() => {
    if (!clients) return [];
    return filters.filterData(clients as any[]) as Client[];
  }, [clients, filters]);

  // Don't render anything for non-admin (extra protection)
  if (role && role !== 'admin') {
    return null;
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-red-500" />;
      default:
        return <Minus className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const openMergeDialog = (dup: DuplicateClient) => {
    const clientA = clients?.find(c => c.id === dup.client_a_id) || null;
    const clientB = clients?.find(c => c.id === dup.client_b_id) || null;
    setMergeDialog({
      open: true,
      clientA,
      clientB,
      matchReason: dup.match_reason,
    });
  };

  const handleMerge = async (primaryId: string, secondaryId: string, reason: string) => {
    // Mark secondary as merged
    await updateClient.mutateAsync({
      id: secondaryId,
      status: 'merged',
      merged_into_client_id: primaryId,
    });
    setMergeDialog({ open: false, clientA: null, clientB: null, matchReason: '' });
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="w-6 h-6" />
              Client Intelligence
            </h1>
            <p className="text-muted-foreground">
              Manage clients, track lifetime value, and discover opportunities
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-primary/10">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Clients</p>
                  <p className="text-2xl font-bold">{clients?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-green-500/10">
                  <DollarSign className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total CLV</p>
                  <p className="text-2xl font-bold">{formatCurrency(clvStats.totalCLV)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-blue-500/10">
                  <BarChart3 className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Avg CLV</p>
                  <p className="text-2xl font-bold">{formatCurrency(clvStats.avgCLV)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-yellow-500/10">
                  <TrendingUp className="w-5 h-5 text-yellow-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Trending Up</p>
                  <p className="text-2xl font-bold">{clvStats.trendingUp}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Duplicates Alert (Admin only) */}
        {role === 'admin' && duplicates && duplicates.length > 0 && (
          <Card className="border-yellow-500/50 bg-yellow-500/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2 text-yellow-600">
                <AlertTriangle className="w-5 h-5" />
                {duplicates.length} Potential Duplicate{duplicates.length > 1 ? 's' : ''} Detected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {duplicates.slice(0, 3).map((dup, index) => (
                  <div key={index} className="flex items-center justify-between p-2 rounded bg-background">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{dup.client_a_name}</span>
                      <span className="text-muted-foreground">↔</span>
                      <span className="text-sm">{dup.client_b_name}</span>
                      <Badge variant="outline" className="text-xs">{dup.match_reason}</Badge>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => openMergeDialog(dup)}>
                      <Merge className="w-3 h-3 mr-1" />
                      Merge
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">All Clients</TabsTrigger>
            <TabsTrigger value="top-clv">Top CLV</TabsTrigger>
            {role === 'admin' && (
              <TabsTrigger value="duplicates">Duplicates</TabsTrigger>
            )}
          </TabsList>

          {/* Unified Filters */}
          <UnifiedListToolbar
            filters={filters}
            filterConfigs={filterConfigs}
            searchPlaceholder="Search clients..."
            module="clients"
            showSavedViews
          />

          <TabsContent value="all">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      {bulkDelete.canDelete && (
                        <TableHead className="w-10">
                          <Checkbox
                            checked={filteredClients.length > 0 && bulkDelete.selectedCount === filteredClients.length}
                            onCheckedChange={(checked) => {
                              if (checked) bulkDelete.selectAll(filteredClients.map(c => c.id));
                              else bulkDelete.clearSelection();
                            }}
                          />
                        </TableHead>
                      )}
                      <TableHead>Client</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Industry</TableHead>
                      <TableHead className="text-right">Total Revenue</TableHead>
                      <TableHead className="text-right">CLV</TableHead>
                      <TableHead>Trend</TableHead>
                      <TableHead className="text-right">Deals</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredClients.map((client) => (
                      <TableRow key={client.id} className={bulkDelete.isSelected(client.id) ? 'bg-muted/50' : ''}>
                        {bulkDelete.canDelete && (
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              checked={bulkDelete.isSelected(client.id)}
                              onCheckedChange={() => bulkDelete.toggleSelection(client.id)}
                            />
                          </TableCell>
                        )}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <p className="font-medium">{client.business_name}</p>
                              {client.city && (
                                <p className="text-xs text-muted-foreground">{client.city}</p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {client.contact_person && (
                              <p className="text-sm">{client.contact_person}</p>
                            )}
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Phone className="w-3 h-3" />
                              {client.mobile}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {client.industries?.name || 'N/A'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(client.total_revenue_collected)}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-primary">
                          {formatCurrency(client.clv_actual)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {getTrendIcon(client.clv_trend)}
                            <span className="text-xs capitalize">{client.clv_trend}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          {client.total_deals_count}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSelectedClient(client)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <InlineAIButton 
                              entityType="client" 
                              entityId={client.id}
                              entityName={client.business_name}
                              size="icon"
                              variant="ghost"
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredClients.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={bulkDelete.canDelete ? 9 : 8} className="text-center py-8 text-muted-foreground">
                          No clients found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="top-clv">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {topCLVClients.map((client, index) => (
                <Card key={client.id} className="relative overflow-hidden">
                  <div className="absolute top-2 right-2">
                    <Badge variant={index < 3 ? 'default' : 'secondary'}>
                      #{index + 1}
                    </Badge>
                  </div>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">{client.business_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {client.client_age_months} months
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">CLV</span>
                        <span className="font-bold text-primary">
                          {formatCurrency(client.clv_actual)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Revenue</span>
                        <span>{formatCurrency(client.total_revenue_collected)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Deals</span>
                        <span>{client.total_deals_count}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Trend</span>
                        <div className="flex items-center gap-1">
                          {getTrendIcon(client.clv_trend)}
                          <span className="text-sm capitalize">{client.clv_trend}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {role === 'admin' && (
            <TabsContent value="duplicates">
              <Card>
                <CardHeader>
                  <CardTitle>Duplicate Detection</CardTitle>
                </CardHeader>
                <CardContent>
                  {!duplicates || duplicates.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No duplicates detected</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Client A</TableHead>
                          <TableHead>Client B</TableHead>
                          <TableHead>Match Reason</TableHead>
                          <TableHead>Confidence</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {duplicates.map((dup, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-medium">{dup.client_a_name}</TableCell>
                            <TableCell className="font-medium">{dup.client_b_name}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{dup.match_reason}</Badge>
                            </TableCell>
                            <TableCell>{dup.confidence}%</TableCell>
                            <TableCell>
                              <Button size="sm" onClick={() => openMergeDialog(dup)}>
                                <Merge className="w-4 h-4 mr-1" />
                                Review & Merge
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>

        {/* Merge Dialog */}
        <ClientMergeDialog
          open={mergeDialog.open}
          onOpenChange={(open) => setMergeDialog(prev => ({ ...prev, open }))}
          clientA={mergeDialog.clientA}
          clientB={mergeDialog.clientB}
          matchReason={mergeDialog.matchReason}
          onMerge={handleMerge}
          isLoading={updateClient.isPending}
        />

        <BulkDeleteBar
          selectedCount={bulkDelete.selectedCount}
          entityLabel={bulkDelete.entityLabel}
          onDelete={() => bulkDelete.softDelete.mutate(Array.from(bulkDelete.selectedIds))}
          onClear={bulkDelete.clearSelection}
          isDeleting={bulkDelete.softDelete.isPending}
          canDelete={bulkDelete.canDelete}
          dependencies={dependencies}
          blockers={blockers}
          onCheckDependencies={async () => {
            const result = await bulkDelete.checkDependencies(Array.from(bulkDelete.selectedIds));
            setDependencies(result.dependencies);
            setBlockers(result.blockers);
          }}
        />
      </div>
    </MainLayout>
  );
};

export default Clients;
