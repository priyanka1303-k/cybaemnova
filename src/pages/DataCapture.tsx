import { useState, useMemo } from 'react';
import { ScanLine, FileText, FileImage, CheckCircle2, XCircle, Eye, Trash2, MapPin, Sparkles, Loader2, UserPlus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import UploadDropzone from '@/components/data-capture/UploadDropzone';
import VerificationDialog from '@/components/data-capture/VerificationDialog';
import MainLayout from '@/components/layout/MainLayout';

import {
  useDataCaptureUploads,
  useDeleteCaptureUpload,
  useBulkApproveCaptureUploads,
  type DataCaptureUpload,
} from '@/hooks/useDataCapture';
import {
  useDataCaptureSettings,
  useDataCaptureMonthUsage,
} from '@/hooks/useDataCaptureSettings';
import { useUnifiedAccess } from '@/hooks/useUnifiedAccess';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { runExtractionForUpload } from '@/lib/dataCapture/runExtraction';
import { bulkPromoteUploads, type PromoteTarget } from '@/lib/dataCapture/promoteUploads';
import DataCaptureSettingsDialog from '@/components/data-capture/DataCaptureSettingsDialog';


const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'secondary',
  processing: 'secondary',
  extracted: 'outline',
  verified: 'outline',
  approved: 'default',
  rejected: 'destructive',
  failed: 'destructive',
};

const fmtBytes = (n?: number | null) => {
  if (!n) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

export default function DataCapture() {
  const { data: uploads = [], isLoading } = useDataCaptureUploads();
  const { data: archivedUploads = [], isLoading: archivedLoading } = useDataCaptureUploads({ archived: true });
  const { data: settings } = useDataCaptureSettings();
  const { data: monthUsage = 0 } = useDataCaptureMonthUsage();
  const { isAdmin } = useUnifiedAccess();
  const del = useDeleteCaptureUpload();
  const bulk = useBulkApproveCaptureUploads();
  const [search, setSearch] = useState('');
  const [active, setActive] = useState<DataCaptureUpload | null>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [queueSelected, setQueueSelected] = useState<Set<string>>(new Set());
  const [repoSelected, setRepoSelected] = useState<Set<string>>(new Set());
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNotes, setRejectNotes] = useState('');
  const [bulkOcrRunning, setBulkOcrRunning] = useState(false);
  const [bulkOcrProgress, setBulkOcrProgress] = useState({ done: 0, total: 0 });
  const [promoteRunning, setPromoteRunning] = useState(false);
  const [promoteProgress, setPromoteProgress] = useState({ done: 0, total: 0 });
  const { toast } = useToast();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const qc = useQueryClient();

  const runBulkPromote = async (rows: DataCaptureUpload[], target: PromoteTarget) => {
    if (!rows.length || !user || !tenantId) return;
    setPromoteRunning(true);
    setPromoteProgress({ done: 0, total: rows.length });
    const res = await bulkPromoteUploads(
      rows,
      target,
      { userId: user.id, tenantId },
      (done, total) => setPromoteProgress({ done, total }),
    );
    setPromoteRunning(false);
    qc.invalidateQueries({ queryKey: ['data-capture-uploads'] });
    toast({
      title: `Converted to ${target}`,
      description: `${res.ok} created${res.fail ? `, ${res.fail} failed` : ''}.${
        res.errors.length ? ' First error: ' + res.errors[0] : ''
      }`,
      variant: res.fail && !res.ok ? 'destructive' : 'default',
    });
  };



  const runBulkExtract = async (rows: DataCaptureUpload[]) => {
    if (rows.length === 0) return;
    setBulkOcrRunning(true);
    setBulkOcrProgress({ done: 0, total: rows.length });
    let ok = 0;
    let fail = 0;
    for (const u of rows) {
      try {
        await runExtractionForUpload(u);
        ok++;
      } catch (e: any) {
        fail++;
        await (await import('@/integrations/supabase/client')).supabase
          .from('data_capture_uploads' as any)
          .update({ status: 'failed' })
          .eq('id', u.id);
      } finally {
        setBulkOcrProgress((p) => ({ ...p, done: p.done + 1 }));
      }
    }
    setBulkOcrRunning(false);
    setQueueSelected(new Set());
    qc.invalidateQueries({ queryKey: ['data-capture-uploads'] });
    toast({
      title: 'Bulk extraction complete',
      description: `${ok} succeeded${fail ? `, ${fail} failed` : ''}.`,
      variant: fail && !ok ? 'destructive' : 'default',
    });
  };

  const stats = useMemo(() => {
    const by = (s: string) => uploads.filter((u) => u.status === s).length;
    const pendingApproval = uploads.filter(
      (u) => u.requires_approval && u.approval_status === 'pending',
    ).length;
    return {
      total: uploads.length,
      pending: by('pending') + by('processing'),
      extracted: by('extracted'),
      approved: by('approved'),
      rejected: by('rejected') + by('failed'),
      pendingApproval,
    };
  }, [uploads]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return uploads;
    return uploads.filter(
      (u) =>
        u.file_name.toLowerCase().includes(q) ||
        u.doc_type.includes(q) ||
        u.status.includes(q),
    );
  }, [uploads, search]);

  const approvals = filtered.filter(
    (u) => u.requires_approval && u.approval_status === 'pending',
  );
  const queue = filtered.filter(
    (u) =>
      u.status !== 'approved' &&
      u.status !== 'rejected' &&
      !(u.requires_approval && u.approval_status === 'pending'),
  );
  const repository = filtered;

  const quotaLimit = settings?.monthly_quota ?? 0;
  const quotaUsed = Number(monthUsage) || 0;
  const quotaPct = quotaLimit > 0 ? Math.min(100, Math.round((quotaUsed / quotaLimit) * 100)) : 0;
  const quotaAccent: 'ok' | 'warn' | 'bad' | undefined =
    quotaLimit === 0 ? 'ok' : quotaPct >= 100 ? 'bad' : quotaPct >= 80 ? 'warn' : 'ok';

  const openVerify = (u: DataCaptureUpload) => {
    setActive(u);
    setVerifyOpen(true);
  };


  return (
    <MainLayout>
    <div className="container mx-auto p-4 md:p-6 space-y-6">

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <ScanLine className="h-7 w-7 text-primary" />
            Smart Data Capture & OCR
          </h1>
          <p className="text-sm text-muted-foreground">
            Per-tenant OCR powered by Lovable AI. Quota, allowed document types and approval thresholds are set per tenant.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {settings && !settings.is_enabled && (
            <Badge variant="destructive">Feature disabled for this tenant</Badge>
          )}
          <DataCaptureSettingsDialog canEdit={isAdmin} />
        </div>
      </header>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <StatTile label="Total uploads" value={stats.total} />
        <StatTile label="In queue" value={stats.pending} accent="warn" />
        <StatTile label="Needs approval" value={stats.pendingApproval} accent="warn" />
        <StatTile label="Approved" value={stats.approved} accent="ok" />
        <StatTile label="Rejected / failed" value={stats.rejected} accent="bad" />
        <StatTile
          label={quotaLimit === 0 ? 'OCR this month' : `OCR used (of ${quotaLimit})`}
          value={quotaUsed}
          accent={quotaAccent}
        />
      </div>


      <UploadDropzone />

      <Tabs defaultValue="queue">
        <TabsList>
          <TabsTrigger value="queue">
            Processing queue
            {queue.length > 0 && <Badge variant="secondary" className="ml-2">{queue.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="approvals">
            Approval Center
            {approvals.length > 0 && (
              <Badge variant="destructive" className="ml-2">{approvals.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="repository">Document repository</TabsTrigger>
          <TabsTrigger value="archived">
            Archived
            {archivedUploads.length > 0 && <Badge variant="secondary" className="ml-2">{archivedUploads.length}</Badge>}
          </TabsTrigger>
        </TabsList>

        <div className="mt-3">
          <Input
            placeholder="Search by file name, type, or status…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
        </div>

        <TabsContent value="queue" className="mt-3 space-y-3">
          {queue.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/40 px-3 py-2">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={queue.length > 0 && queue.every(a => queueSelected.has(a.id))}
                  onCheckedChange={(c) => {
                    setQueueSelected(c ? new Set(queue.map(a => a.id)) : new Set());
                  }}
                />
                Select all ({queue.length})
              </label>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{queueSelected.size} selected</Badge>
                <Button
                  size="sm"
                  disabled={bulkOcrRunning}
                  onClick={() =>
                    runBulkExtract(
                      queueSelected.size > 0
                        ? queue.filter(u => queueSelected.has(u.id))
                        : queue,
                    )
                  }
                >
                  {bulkOcrRunning
                    ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                    : <Sparkles className="h-3.5 w-3.5 mr-1" />}
                  {queueSelected.size > 0
                    ? `Run OCR & Extract (${queueSelected.size})`
                    : `Run OCR & Extract on all (${queue.length})`}
                </Button>
              </div>
            </div>
          )}
          {bulkOcrRunning && bulkOcrProgress.total > 0 && (
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">
                Processing {bulkOcrProgress.done} of {bulkOcrProgress.total}…
              </div>
              <Progress value={Math.round((bulkOcrProgress.done / bulkOcrProgress.total) * 100)} />
            </div>
          )}
          <UploadsTable
            rows={queue}
            isLoading={isLoading}
            onOpen={openVerify}
            onDelete={(u) => del.mutate(u)}
            emptyText="Queue is empty. Upload a document to get started."
            selectable
            selected={queueSelected}
            onToggleSelect={(id) =>
              setQueueSelected(prev => {
                const next = new Set(prev);
                next.has(id) ? next.delete(id) : next.add(id);
                return next;
              })
            }
          />
        </TabsContent>
        <TabsContent value="approvals" className="mt-3 space-y-3">
          {isAdmin && approvals.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/40 px-3 py-2">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={approvals.length > 0 && approvals.every(a => selected.has(a.id))}
                  onCheckedChange={(c) => {
                    setSelected(c ? new Set(approvals.map(a => a.id)) : new Set());
                  }}
                />
                Select all ({approvals.length})
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary">{selected.size} selected</Badge>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!selected.size || bulkOcrRunning}
                  onClick={() =>
                    runBulkExtract(approvals.filter(u => selected.has(u.id)))
                  }
                >
                  {bulkOcrRunning ? (
                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                  )}
                  Run OCR & Extract ({selected.size})
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-red-300 text-red-700 hover:bg-red-50"
                  disabled={!selected.size || bulk.isPending}
                  onClick={() => setRejectOpen(true)}
                >
                  <XCircle className="h-3.5 w-3.5 mr-1" /> Reject selected
                </Button>
                <Select
                  disabled={!selected.size || promoteRunning}
                  onValueChange={(v) =>
                    runBulkPromote(
                      approvals.filter(u => selected.has(u.id)),
                      v as PromoteTarget,
                    )
                  }
                >
                  <SelectTrigger className="h-9 w-[180px] text-xs gap-1">
                    {promoteRunning ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UserPlus className="h-3.5 w-3.5" />
                    )}
                    <SelectValue placeholder={`Convert to… (${selected.size})`} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lead">Lead</SelectItem>
                    <SelectItem value="prospect">Prospect</SelectItem>
                    <SelectItem value="contact">Contact</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700"
                  disabled={!selected.size || bulk.isPending}
                  onClick={() =>
                    bulk.mutate(
                      { ids: Array.from(selected), approve: true },
                      { onSuccess: () => setSelected(new Set()) },
                    )
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve selected
                </Button>

              </div>
            </div>
          )}
          {bulkOcrRunning && (
            <div className="rounded-md border bg-muted/40 px-3 py-2 space-y-1">
              <div className="text-xs text-muted-foreground">
                Extracting {bulkOcrProgress.done} / {bulkOcrProgress.total}…
              </div>
              <Progress
                value={
                  bulkOcrProgress.total
                    ? (bulkOcrProgress.done / bulkOcrProgress.total) * 100
                    : 0
                }
              />
            </div>
          )}


          <UploadsTable
            rows={approvals}
            isLoading={isLoading}
            onOpen={openVerify}
            onDelete={(u) => del.mutate(u)}
            emptyText="No uploads waiting for approval."
            selectable={isAdmin}
            selected={selected}
            onToggleSelect={(id) =>
              setSelected(prev => {
                const next = new Set(prev);
                next.has(id) ? next.delete(id) : next.add(id);
                return next;
              })
            }
          />
        </TabsContent>
        <TabsContent value="repository" className="mt-3 space-y-3">
          {repository.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/40 px-3 py-2">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={repository.length > 0 && repository.every(a => repoSelected.has(a.id))}
                  onCheckedChange={(c) => {
                    setRepoSelected(c ? new Set(repository.map(a => a.id)) : new Set());
                  }}
                />
                Select all ({repository.length})
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary">{repoSelected.size} selected</Badge>
                <Select
                  disabled={!repoSelected.size || promoteRunning}
                  onValueChange={(v) =>
                    runBulkPromote(
                      repository.filter(u => repoSelected.has(u.id)),
                      v as PromoteTarget,
                    )
                  }
                >
                  <SelectTrigger className="h-9 w-[200px] text-xs gap-1">
                    {promoteRunning ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UserPlus className="h-3.5 w-3.5" />
                    )}
                    <SelectValue placeholder={`Convert to… (${repoSelected.size})`} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lead">Lead</SelectItem>
                    <SelectItem value="prospect">Prospect</SelectItem>
                    <SelectItem value="contact">Contact</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          {promoteRunning && promoteProgress.total > 0 && (
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">
                Converting {promoteProgress.done} of {promoteProgress.total}…
              </div>
              <Progress value={Math.round((promoteProgress.done / promoteProgress.total) * 100)} />
            </div>
          )}
          <UploadsTable
            rows={repository}
            isLoading={isLoading}
            onOpen={openVerify}
            onDelete={(u) => del.mutate(u)}
            emptyText="No uploads yet."
            selectable
            selected={repoSelected}
            onToggleSelect={(id) =>
              setRepoSelected(prev => {
                const next = new Set(prev);
                next.has(id) ? next.delete(id) : next.add(id);
                return next;
              })
            }
          />
        </TabsContent>

        <TabsContent value="archived" className="mt-3">
          <UploadsTable
            rows={archivedUploads}
            isLoading={archivedLoading}
            onOpen={openVerify}
            onDelete={(u) => del.mutate(u)}
            emptyText="No archived uploads yet."
          />
        </TabsContent>
      </Tabs>


      <VerificationDialog upload={active} open={verifyOpen} onOpenChange={setVerifyOpen} />

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject {selected.size} upload(s)</DialogTitle>
          </DialogHeader>
          <Textarea
            placeholder="Reason for rejection (optional)"
            value={rejectNotes}
            onChange={(e) => setRejectNotes(e.target.value)}
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button
              className="bg-red-600 hover:bg-red-700"
              disabled={bulk.isPending}
              onClick={() =>
                bulk.mutate(
                  { ids: Array.from(selected), approve: false, notes: rejectNotes },
                  {
                    onSuccess: () => {
                      setSelected(new Set());
                      setRejectOpen(false);
                      setRejectNotes('');
                    },
                  },
                )
              }
            >
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </MainLayout>
  );
}



function StatTile({
  label, value, accent,
}: { label: string; value: number; accent?: 'ok' | 'warn' | 'bad' }) {
  const color =
    accent === 'ok' ? 'text-emerald-600' :
    accent === 'warn' ? 'text-amber-600' :
    accent === 'bad' ? 'text-destructive' : 'text-foreground';
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
        <div className={`text-2xl font-bold ${color}`}>{value}</div>
      </CardContent>
    </Card>
  );
}

function UploadsTable({
  rows, isLoading, onOpen, onDelete, emptyText,
  selectable = false, selected, onToggleSelect,
}: {
  rows: DataCaptureUpload[];
  isLoading: boolean;
  onOpen: (u: DataCaptureUpload) => void;
  onDelete: (u: DataCaptureUpload) => void;
  emptyText: string;
  selectable?: boolean;
  selected?: Set<string>;
  onToggleSelect?: (id: string) => void;
}) {
  if (isLoading) {
    return <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Loading…</CardContent></Card>;
  }
  if (rows.length === 0) {
    return <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">{emptyText}</CardContent></Card>;
  }
  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            {selectable && <TableHead className="w-8"></TableHead>}
            <TableHead>File</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>OCR conf.</TableHead>
            <TableHead>Geo</TableHead>
            <TableHead>Size</TableHead>
            <TableHead>Uploaded</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((u) => (
            <TableRow key={u.id} data-state={selected?.has(u.id) ? 'selected' : undefined}>
              {selectable && (
                <TableCell>
                  <Checkbox
                    checked={selected?.has(u.id) ?? false}
                    onCheckedChange={() => onToggleSelect?.(u.id)}
                  />
                </TableCell>
              )}
              <TableCell className="flex items-center gap-2 max-w-[280px]">
                {u.file_type?.startsWith('image/') ? <FileImage className="h-4 w-4 text-muted-foreground" /> : <FileText className="h-4 w-4 text-muted-foreground" />}
                <span className="truncate">{u.file_name}</span>
              </TableCell>
              <TableCell><Badge variant="outline">{u.doc_type.replace('_', ' ')}</Badge></TableCell>
              <TableCell><Badge variant={STATUS_VARIANT[u.status] || 'outline'}>{u.status}</Badge></TableCell>
              <TableCell>{u.ocr_confidence != null ? `${u.ocr_confidence}%` : '—'}</TableCell>
              <TableCell>
                {u.geo_lat != null ? (
                  <span className="inline-flex items-center gap-1 text-xs"><MapPin className="h-3 w-3" />yes</span>
                ) : '—'}
              </TableCell>
              <TableCell>{fmtBytes(u.file_size)}</TableCell>
              <TableCell className="text-xs">{new Date(u.created_at).toLocaleString()}</TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="icon" onClick={() => onOpen(u)}>
                  <Eye className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => onDelete(u)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
