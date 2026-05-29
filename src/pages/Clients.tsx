import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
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
  Plus,
  Upload,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { useClients, type Client, type DuplicateClient } from '@/hooks/useClients';
import { useIndustries } from '@/hooks/useIndustries';
import { useAuth } from '@/contexts/AuthContext';
import { CLVCard } from '@/components/clients/CLVCard';
import { ClientMergeDialog } from '@/components/clients/ClientMergeDialog';
import { InlineAIButton } from '@/components/ai/InlineAIButton';
import { useBulkDelete } from '@/hooks/useBulkDelete';
import { BulkDeleteBar } from '@/components/common/BulkDeleteBar';
import ClientDetailSheet from '@/components/clients/ClientDetailSheet';
import { useToast } from '@/hooks/use-toast';

// ---------- helpers ----------
const EMPTY_FORM = {
  business_name: '',
  contact_person: '',
  mobile: '',
  email: '',
  city: '',
  website_url: '',
  industry_id: '',
  company_size: '',
};

type ClientForm = typeof EMPTY_FORM;

// ---------- Add / Edit Dialog ----------
const ClientDialog: React.FC<{
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: Partial<ClientForm>;
  onSave: (data: ClientForm) => void;
  isSaving: boolean;
  title: string;
}> = ({ open, onOpenChange, initial, onSave, isSaving, title }) => {
  const { industries } = useIndustries();
  const [form, setForm] = useState<ClientForm>({ ...EMPTY_FORM, ...initial });

  React.useEffect(() => {
    if (open) setForm({ ...EMPTY_FORM, ...initial });
  }, [open, JSON.stringify(initial)]);

  const set = (k: keyof ClientForm) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Business Name *</Label>
              <Input value={form.business_name} onChange={e => set('business_name')(e.target.value)} placeholder="Acme Corp" />
            </div>
            <div>
              <Label>Contact Person</Label>
              <Input value={form.contact_person} onChange={e => set('contact_person')(e.target.value)} placeholder="John Doe" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Mobile *</Label>
              <Input value={form.mobile} onChange={e => set('mobile')(e.target.value)} placeholder="+91 98765 43210" />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={e => set('email')(e.target.value)} placeholder="john@acme.com" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>City</Label>
              <Input value={form.city} onChange={e => set('city')(e.target.value)} placeholder="Mumbai" />
            </div>
            <div>
              <Label>Website</Label>
              <Input value={form.website_url} onChange={e => set('website_url')(e.target.value)} placeholder="https://acme.com" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Industry</Label>
              <Select value={form.industry_id} onValueChange={set('industry_id')}>
                <SelectTrigger><SelectValue placeholder="Select industry" /></SelectTrigger>
                <SelectContent>
                  {industries.map(i => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Company Size</Label>
              <Select value={form.company_size} onValueChange={set('company_size')}>
                <SelectTrigger><SelectValue placeholder="Size" /></SelectTrigger>
                <SelectContent>
                  {['1-10', '11-50', '51-200', '201-500', '500+'].map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={() => onSave(form)}
            disabled={!form.business_name || !form.mobile || isSaving}
          >
            {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ---------- CSV Import Dialog ----------
const ImportDialog: React.FC<{
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onImport: (rows: ClientForm[]) => void;
  isImporting: boolean;
}> = ({ open, onOpenChange, onImport, isImporting }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ClientForm[]>([]);
  const [error, setError] = useState('');

  const parseCSV = (text: string) => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) { setError('CSV must have a header row and at least one data row.'); return; }
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    const rows: ClientForm[] = lines.slice(1).map(line => {
      const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
      const obj: any = {};
      headers.forEach((h, i) => { obj[h] = cols[i] || ''; });
      return {
        business_name: obj.business_name || obj.company || '',
        contact_person: obj.contact_person || obj.contact || '',
        mobile: obj.mobile || obj.phone || '',
        email: obj.email || '',
        city: obj.city || '',
        website_url: obj.website_url || obj.website || '',
        industry_id: '',
        company_size: obj.company_size || '',
      };
    }).filter(r => r.business_name && r.mobile);
    if (!rows.length) { setError('No valid rows found. Ensure business_name and mobile columns exist.'); return; }
    setError('');
    setPreview(rows);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => parseCSV(ev.target?.result as string);
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const csv = 'business_name,contact_person,mobile,email,city,website_url,company_size\nAcme Corp,John Doe,+91 98765 43210,john@acme.com,Mumbai,https://acme.com,11-50';
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'client_import_template.csv';
    a.click();
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) { setPreview([]); setError(''); } onOpenChange(v); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import Clients from CSV</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              Download Template
            </Button>
            <span className="text-sm text-muted-foreground">Required columns: business_name, mobile</span>
          </div>
          <div
            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:bg-muted/30 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Click to select a CSV file</p>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFile} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          {preview.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">{preview.length} valid rows detected</p>
              <div className="max-h-48 overflow-y-auto border rounded">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Mobile</TableHead>
                      <TableHead>City</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.slice(0, 10).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-sm">{r.business_name}</TableCell>
                        <TableCell className="text-sm">{r.contact_person}</TableCell>
                        <TableCell className="text-sm">{r.mobile}</TableCell>
                        <TableCell className="text-sm">{r.city}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {preview.length > 10 && <p className="text-xs text-center py-1 text-muted-foreground">…and {preview.length - 10} more</p>}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => onImport(preview)} disabled={!preview.length || isImporting}>
            {isImporting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Import {preview.length > 0 ? `${preview.length} Clients` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ---------- Main Page ----------
const Clients: React.FC = () => {
  const { role, user, tenantId } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const {
    clients,
    isLoading,
    useDuplicateClients,
    topCLVClients,
    clvStats,
    updateClient,
    createClient,
    deleteClient,
  } = useClients();

  const { data: duplicates } = useDuplicateClients();
  const bulkDelete = useBulkDelete('clients');
  const [dependencies, setDependencies] = useState<any[]>([]);
  const [blockers, setBlockers] = useState<string[]>([]);

  const [addOpen, setAddOpen] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [viewingClient, setViewingClient] = useState<Client | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const id = searchParams.get('client');
    if (id && clients?.length) {
      const found = clients.find((c: any) => c.id === id);
      if (found) {
        setViewingClient(found);
        searchParams.delete('client');
        setSearchParams(searchParams, { replace: true });
      }
    }
  }, [searchParams, clients, setSearchParams]);

  const filters = useTableFilters({
    defaultSort: { field: 'business_name', direction: 'asc' },
    searchableFields: ['business_name', 'mobile', 'email', 'contact_person'],
  });

  const { industries } = useIndustries();

  const filterConfigs: FilterConfig[] = useMemo(() => [
    {
      field: 'status',
      label: 'Status',
      type: 'multiselect',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
        { value: 'churned', label: 'Churned' },
        { value: 'merged', label: 'Merged' },
      ],
    },
    {
      field: 'industry_id',
      label: 'Industry',
      type: 'select',
      options: (industries || []).map((i: any) => ({ value: i.id, label: i.name })),
    },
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
      field: 'company_size',
      label: 'Company Size',
      type: 'select',
      options: [
        { value: '1-10', label: '1-10' },
        { value: '11-50', label: '11-50' },
        { value: '51-200', label: '51-200' },
        { value: '201-500', label: '201-500' },
        { value: '500+', label: '500+' },
      ],
    },
    { field: 'total_revenue_collected', label: 'Revenue', type: 'number' },
    { field: 'created_at', label: 'Created Date', type: 'date' },
  ], [industries]);

  const [mergeDialog, setMergeDialog] = useState<{
    open: boolean; clientA: Client | null; clientB: Client | null; matchReason: string;
  }>({ open: false, clientA: null, clientB: null, matchReason: '' });

  React.useEffect(() => {
    if (role && role !== 'admin') navigate('/dashboard', { replace: true });
  }, [role, navigate]);

  const filteredClients = useMemo(() => {
    if (!clients) return [];
    return filters.filterData(clients as any[]) as Client[];
  }, [clients, filters]);

  if (role && role !== 'admin') return null;

  const getTrendIcon = (trend: string) => {
    if (trend === 'up') return <TrendingUp className="w-4 h-4 text-green-500" />;
    if (trend === 'down') return <TrendingDown className="w-4 h-4 text-red-500" />;
    return <Minus className="w-4 h-4 text-muted-foreground" />;
  };

  const openMergeDialog = (dup: DuplicateClient) => {
    const clientA = clients?.find(c => c.id === dup.client_a_id) || null;
    const clientB = clients?.find(c => c.id === dup.client_b_id) || null;
    setMergeDialog({ open: true, clientA, clientB, matchReason: dup.match_reason });
  };

  const handleMerge = async (primaryId: string, secondaryId: string, reason: string) => {
    await updateClient.mutateAsync({ id: secondaryId, status: 'merged', merged_into_client_id: primaryId });
    setMergeDialog({ open: false, clientA: null, clientB: null, matchReason: '' });
  };

  const handleAdd = async (form: ClientForm) => {
    await createClient.mutateAsync({
      ...form,
      industry_id: form.industry_id || null,
      tenant_id: tenantId || '',
      status: 'active',
      total_revenue_collected: 0,
      total_deals_count: 0,
      average_deal_size: 0,
      clv_actual: 0,
      clv_trend: 'stable',
      purchase_frequency_per_year: 0,
      payment_reliability_score: 100,
      avg_payment_delay_days: 0,
      client_age_months: 0,
    } as any);
    setAddOpen(false);
  };

  const handleEdit = async (form: ClientForm) => {
    if (!editClient) return;
    await updateClient.mutateAsync({
      id: editClient.id,
      business_name: form.business_name,
      contact_person: form.contact_person || null,
      mobile: form.mobile,
      email: form.email || null,
      city: form.city || null,
      website_url: form.website_url || null,
      industry_id: form.industry_id || null,
      company_size: form.company_size || null,
    });
    setEditClient(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteClient.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleImport = async (rows: ClientForm[]) => {
    setIsImporting(true);
    let success = 0;
    let failed = 0;
    for (const row of rows) {
      try {
        await createClient.mutateAsync({
          ...row,
          industry_id: row.industry_id || null,
          tenant_id: user?.user_metadata?.tenant_id || '',
          status: 'active',
          total_revenue_collected: 0,
          total_deals_count: 0,
          average_deal_size: 0,
          clv_actual: 0,
          clv_trend: 'stable',
          purchase_frequency_per_year: 0,
          payment_reliability_score: 100,
          avg_payment_delay_days: 0,
          client_age_months: 0,
        } as any);
        success++;
      } catch {
        failed++;
      }
    }
    setIsImporting(false);
    setImportOpen(false);
    toast({
      title: `Import complete`,
      description: `${success} imported${failed ? `, ${failed} failed` : ''}`,
      variant: failed ? 'destructive' : 'default',
    });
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
            <p className="text-muted-foreground">Manage clients, track lifetime value, and discover opportunities</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="w-4 h-4 mr-2" />
              Import CSV
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Client
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card><CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10"><Users className="w-5 h-5 text-primary" /></div>
              <div><p className="text-sm text-muted-foreground">Total Clients</p><p className="text-2xl font-bold">{clients?.length || 0}</p></div>
            </div>
          </CardContent></Card>
          <Card><CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-green-500/10"><DollarSign className="w-5 h-5 text-green-500" /></div>
              <div><p className="text-sm text-muted-foreground">Total CLV</p><p className="text-2xl font-bold">{formatCurrency(clvStats.totalCLV)}</p></div>
            </div>
          </CardContent></Card>
          <Card><CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-blue-500/10"><BarChart3 className="w-5 h-5 text-blue-500" /></div>
              <div><p className="text-sm text-muted-foreground">Avg CLV</p><p className="text-2xl font-bold">{formatCurrency(clvStats.avgCLV)}</p></div>
            </div>
          </CardContent></Card>
          <Card><CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-yellow-500/10"><TrendingUp className="w-5 h-5 text-yellow-500" /></div>
              <div><p className="text-sm text-muted-foreground">Trending Up</p><p className="text-2xl font-bold">{clvStats.trendingUp}</p></div>
            </div>
          </CardContent></Card>
        </div>

        {/* Duplicates Alert */}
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
                      <Merge className="w-3 h-3 mr-1" />Merge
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
            {role === 'admin' && <TabsTrigger value="duplicates">Duplicates</TabsTrigger>}
          </TabsList>

          <UnifiedListToolbar
            filters={filters}
            filterConfigs={filterConfigs}
            searchPlaceholder="Search clients..."
            module="clients"
            showSavedViews
          />

          <TabsContent value="all">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>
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
                      <TableHead className="w-16"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredClients.map((client) => (
                      <TableRow key={client.id} className={bulkDelete.isSelected(client.id) ? 'bg-muted/50' : ''}>
                        {bulkDelete.canDelete && (
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Checkbox checked={bulkDelete.isSelected(client.id)} onCheckedChange={() => bulkDelete.toggleSelection(client.id)} />
                          </TableCell>
                        )}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <p className="font-medium">{client.business_name}</p>
                              {client.city && <p className="text-xs text-muted-foreground">{client.city}</p>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {client.contact_person && <p className="text-sm">{client.contact_person}</p>}
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Phone className="w-3 h-3" />{client.mobile}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{client.industries?.name || 'N/A'}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(client.total_revenue_collected)}</TableCell>
                        <TableCell className="text-right font-semibold text-primary">{formatCurrency(client.clv_actual)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {getTrendIcon(client.clv_trend)}
                            <span className="text-xs capitalize">{client.clv_trend}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{client.total_deals_count}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <InlineAIButton entityType="client" entityId={client.id} entityName={client.business_name} size="icon" variant="ghost" />
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button size="sm" variant="ghost"><MoreHorizontal className="w-4 h-4" /></Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setViewingClient(client)}>
                                  <Eye className="w-4 h-4 mr-2" />View
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setEditClient(client)}>
                                  <Pencil className="w-4 h-4 mr-2" />Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(client)}>
                                  <Trash2 className="w-4 h-4 mr-2" />Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredClients.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={bulkDelete.canDelete ? 9 : 8} className="text-center py-12">
                          <div className="space-y-2">
                            <Users className="w-10 h-10 mx-auto text-muted-foreground opacity-40" />
                            <p className="text-muted-foreground">No clients found</p>
                            <Button variant="outline" size="sm" onClick={() => setAddOpen(true)}>
                              <Plus className="w-4 h-4 mr-1" />Add your first client
                            </Button>
                          </div>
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
                    <Badge variant={index < 3 ? 'default' : 'secondary'}>#{index + 1}</Badge>
                  </div>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">{client.business_name}</p>
                        <p className="text-sm text-muted-foreground">{client.client_age_months} months</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between"><span className="text-muted-foreground">CLV</span><span className="font-bold text-primary">{formatCurrency(client.clv_actual)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Revenue</span><span>{formatCurrency(client.total_revenue_collected)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Deals</span><span>{client.total_deals_count}</span></div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Trend</span>
                        <div className="flex items-center gap-1">{getTrendIcon(client.clv_trend)}<span className="text-sm capitalize">{client.clv_trend}</span></div>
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
                <CardHeader><CardTitle>Duplicate Detection</CardTitle></CardHeader>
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
                            <TableCell><Badge variant="outline">{dup.match_reason}</Badge></TableCell>
                            <TableCell>{dup.confidence}%</TableCell>
                            <TableCell>
                              <Button size="sm" onClick={() => openMergeDialog(dup)}>
                                <Merge className="w-4 h-4 mr-1" />Review & Merge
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

        {/* Dialogs */}
        <ClientDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          title="Add New Client"
          onSave={handleAdd}
          isSaving={createClient.isPending}
        />

        <ClientDialog
          open={!!editClient}
          onOpenChange={v => { if (!v) setEditClient(null); }}
          title="Edit Client"
          initial={editClient ? {
            business_name: editClient.business_name,
            contact_person: editClient.contact_person || '',
            mobile: editClient.mobile,
            email: editClient.email || '',
            city: editClient.city || '',
            website_url: editClient.website_url || '',
            industry_id: editClient.industry_id || '',
            company_size: editClient.company_size || '',
          } : undefined}
          onSave={handleEdit}
          isSaving={updateClient.isPending}
        />

        <ImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          onImport={handleImport}
          isImporting={isImporting}
        />

        <AlertDialog open={!!deleteTarget} onOpenChange={v => { if (!v) setDeleteTarget(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Client</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to remove <strong>{deleteTarget?.business_name}</strong>? This will mark the client as inactive. Historical data is preserved.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {deleteClient.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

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

        <ClientDetailSheet
          client={viewingClient}
          open={!!viewingClient}
          onOpenChange={(v) => { if (!v) setViewingClient(null); }}
        />
      </div>
    </MainLayout>
  );
};

export default Clients;
