import { useEffect, useMemo, useState } from 'react';
import { Loader2, CheckCircle2, XCircle, RefreshCw, AlertTriangle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { supabase } from '@/integrations/supabase/client';
import type { ExtractedFields } from '@/lib/dataCapture/extractors';

const REQUIRED_BY_DOC: Record<string, string[]> = {
  business_card: ['first_name', 'mobile'],
  invoice: ['invoice_number', 'amount'],
  resume: ['candidate_name', 'mobile'],
  visitor_form: ['visitor_name', 'mobile'],
  customer_form: ['customer_name', 'mobile'],
  other: [],
};
import { findDuplicates, type DuplicateMatch } from '@/lib/dataCapture/duplicates';
import { createTargetRecord, DEFAULT_TARGET, type TargetModule } from '@/lib/dataCapture/createTargetRecord';
import { useUpdateCaptureUpload, type DataCaptureUpload } from '@/hooks/useDataCapture';
import { useDataCaptureSettings } from '@/hooks/useDataCaptureSettings';


interface Props {
  upload: DataCaptureUpload | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const isImage = (mime?: string | null) => !!mime && mime.startsWith('image/');

export default function VerificationDialog({ upload, open, onOpenChange }: Props) {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const { toast } = useToast();
  const updateUpload = useUpdateCaptureUpload();
  const { data: tenantSettings } = useDataCaptureSettings();



  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrText, setOcrText] = useState('');
  const [ocrConf, setOcrConf] = useState<number | null>(null);
  const [fields, setFields] = useState<ExtractedFields>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [extractConf, setExtractConf] = useState(0);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [target, setTarget] = useState<TargetModule | null>(null);
  const [saving, setSaving] = useState(false);

  // Initialize from upload
  useEffect(() => {
    if (!upload) return;
    setOcrText(upload.ocr_text || '');
    setOcrConf(upload.ocr_confidence ?? null);
    setFields(upload.extracted_fields || {});
    setMissing(upload.missing_fields || []);
    setTarget(DEFAULT_TARGET[upload.doc_type]);
    setExtractConf(0);
    setDuplicates([]);
    // Auto-check duplicates when reviewing an already-extracted upload.
    if (tenantId && upload.extracted_fields && Object.keys(upload.extracted_fields).length > 0) {
      findDuplicates(tenantId, upload.extracted_fields).then(setDuplicates).catch(() => {});
    }
  }, [upload, tenantId]);


  const fieldKeys = useMemo(() => Object.keys(fields), [fields]);

  const runExtraction = async () => {
    if (!upload) return;
    setOcrRunning(true);
    setOcrProgress(10);
    try {
      // Ensure we have a fresh signed URL the edge function can fetch.
      const { data: signed, error: signErr } = await supabase.storage
        .from('data-capture')
        .createSignedUrl(upload.file_path, 3600);
      if (signErr || !signed?.signedUrl) throw new Error('Could not get file URL');

      setOcrProgress(35);

      const { data, error } = await supabase.functions.invoke('data-capture-ocr', {
        body: {
          file_url: signed.signedUrl,
          mime_type: upload.file_type,
          doc_type: upload.doc_type,
          upload_id: upload.id,
          tenant_id: upload.tenant_id,
        },
      });

      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);

      setOcrProgress(90);

      const rawText: string = (data as any).raw_text || '';
      const extractedFields: ExtractedFields = (data as any).fields || {};
      const conf: number = (data as any).confidence ?? 0;

      const required = REQUIRED_BY_DOC[upload.doc_type] || [];
      const miss = required.filter((k) => !extractedFields[k]);

      setOcrText(rawText);
      setOcrConf(conf);
      setFields(extractedFields);
      setMissing(miss);
      setExtractConf(conf);
      setOcrProgress(100);

      await updateUpload.mutateAsync({
        id: upload.id,
        patch: {
          ocr_text: rawText,
          ocr_confidence: conf,
          ocr_engine: 'gemini-2.5-flash',
          extracted_fields: extractedFields,
          missing_fields: miss,
          status: 'extracted',
        },
      });

      // Run duplicate check
      if (tenantId) {
        const dups = await findDuplicates(tenantId, extractedFields);
        setDuplicates(dups);
      }
    } catch (e: any) {
      toast({ title: 'Extraction failed', description: e.message, variant: 'destructive' });
      await updateUpload.mutateAsync({ id: upload.id, patch: { status: 'failed' } });
    } finally {
      setOcrRunning(false);
    }
  };

  const APPROVAL_THRESHOLD = tenantSettings?.auto_approve_threshold ?? 90;


  const needsApproval = (conf: number, dupCount: number) =>
    conf < APPROVAL_THRESHOLD || dupCount > 0;

  const handleApprove = async () => {
    if (!upload || !tenantId || !user || !target) return;
    setSaving(true);
    try {
      // Gate low-confidence / duplicate-hit uploads through approval queue.
      if (
        !upload.requires_approval &&
        needsApproval(extractConf || upload.ocr_confidence || 0, duplicates.length)
      ) {
        await updateUpload.mutateAsync({
          id: upload.id,
          patch: {
            extracted_fields: fields,
            missing_fields: missing,
            status: 'extracted',
            requires_approval: true,
            approval_status: 'pending',
            approval_notes:
              duplicates.length > 0
                ? `${duplicates.length} duplicate match(es) detected`
                : `Low extract confidence (${extractConf}%)`,
          },
        });
        toast({
          title: 'Sent to Approval Center',
          description:
            duplicates.length > 0
              ? 'Duplicates detected — needs reviewer approval.'
              : 'Confidence below threshold — needs reviewer approval.',
        });
        onOpenChange(false);
        return;
      }

      await createTargetRecord({
        tenantId,
        userId: user.id,
        uploadId: upload.id,
        module: target,
        fields,
      });
      await updateUpload.mutateAsync({
        id: upload.id,
        patch: {
          extracted_fields: fields,
          missing_fields: missing,
          status: 'approved',
          approval_status: upload.requires_approval ? 'approved' : null,
          approved_by: upload.requires_approval ? user.id : null,
          approved_at: upload.requires_approval ? new Date().toISOString() : null,
        },
      });
      toast({ title: 'Record created', description: `Saved to ${target}.` });
      onOpenChange(false);
    } catch (e: any) {
      toast({ title: 'Save failed', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    if (!upload || !user) return;
    await updateUpload.mutateAsync({
      id: upload.id,
      patch: {
        status: 'rejected',
        approval_status: upload.requires_approval ? 'rejected' : null,
        approved_by: upload.requires_approval ? user.id : null,
        approved_at: upload.requires_approval ? new Date().toISOString() : null,
      },
    });
    onOpenChange(false);
  };


  if (!upload) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Verification — {upload.file_name}
            <Badge variant="outline">{upload.doc_type.replace('_', ' ')}</Badge>
            <Badge>{upload.status}</Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 overflow-hidden">
          {/* LEFT: Document preview */}
          <div className="border rounded-md overflow-hidden bg-muted/30 flex flex-col">
            <div className="px-3 py-2 border-b text-xs font-medium text-muted-foreground flex items-center justify-between">
              <span>Original Document</span>
              {upload.geo_address && <span>📍 {upload.geo_address}</span>}
            </div>
            <div className="flex-1 overflow-auto p-2">
              {isImage(upload.file_type) && upload.file_url ? (
                <img src={upload.file_url} alt={upload.file_name} className="max-w-full h-auto mx-auto" />
              ) : upload.file_type === 'application/pdf' && upload.file_url ? (
                <iframe src={upload.file_url} className="w-full h-[500px]" title={upload.file_name} />
              ) : (
                <div className="text-sm text-muted-foreground p-6 text-center">
                  Preview not available
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: OCR + fields */}
          <div className="flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 mb-2">
              <Button size="sm" onClick={runExtraction} disabled={ocrRunning}>
                {ocrRunning ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                {fieldKeys.length ? 'Reprocess' : 'Run OCR & Extract'}
              </Button>
              {ocrConf !== null && (
                <Badge variant="outline">OCR conf: {ocrConf}%</Badge>
              )}
              {extractConf > 0 && (
                <Badge variant="outline">Extract conf: {extractConf}%</Badge>
              )}
            </div>

            {ocrRunning && <Progress value={ocrProgress} className="mb-2" />}

            <Tabs defaultValue="fields" className="flex-1 flex flex-col overflow-hidden">
              <TabsList>
                <TabsTrigger value="fields">Fields</TabsTrigger>
                <TabsTrigger value="text">Raw text</TabsTrigger>
                <TabsTrigger value="duplicates">
                  Duplicates {duplicates.length > 0 && <Badge variant="destructive" className="ml-2">{duplicates.length}</Badge>}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="fields" className="flex-1 overflow-hidden mt-2">
                <ScrollArea className="h-[400px] pr-3">
                  {fieldKeys.length === 0 && (
                    <div className="text-sm text-muted-foreground p-4 text-center">
                      Click <strong>Run OCR &amp; Extract</strong> to populate fields.
                    </div>
                  )}
                  <div className="space-y-3">
                    {fieldKeys.map((k) => (
                      <div key={k}>
                        <Label className="text-xs capitalize">{k.replace(/_/g, ' ')}</Label>
                        <Input
                          value={fields[k] || ''}
                          onChange={(e) => setFields((f) => ({ ...f, [k]: e.target.value }))}
                          className={missing.includes(k) ? 'border-destructive' : ''}
                        />
                      </div>
                    ))}
                  </div>
                  {missing.length > 0 && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-destructive">
                      <AlertTriangle className="h-4 w-4" />
                      Missing: {missing.join(', ')}
                    </div>
                  )}
                </ScrollArea>
              </TabsContent>

              <TabsContent value="text" className="flex-1 overflow-hidden mt-2">
                <ScrollArea className="h-[400px]">
                  <pre className="text-xs whitespace-pre-wrap font-mono p-2 bg-muted/40 rounded">
                    {ocrText || 'No OCR text yet.'}
                  </pre>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="duplicates" className="flex-1 overflow-hidden mt-2">
                <ScrollArea className="h-[400px]">
                  {duplicates.length === 0 ? (
                    <div className="text-sm text-muted-foreground p-4 text-center">
                      No duplicates detected.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {duplicates.map((d) => (
                        <div key={`${d.table}-${d.id}`} className="border rounded p-3 flex items-center justify-between">
                          <div>
                            <div className="font-medium text-sm">{d.label}</div>
                            <div className="text-xs text-muted-foreground">
                              {d.table} · matched on {d.matchedOn}
                            </div>
                          </div>
                          <Badge variant="outline">existing</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2 flex-wrap">
          <div className="flex-1 flex items-center gap-2 text-xs text-muted-foreground">
            <span>Move to:</span>
            <select
              value={target ?? ''}
              onChange={(e) => setTarget((e.target.value || null) as TargetModule | null)}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
            >
              <option value="">— Select destination —</option>
              <option value="contact">Contact</option>
              <option value="lead">Lead</option>
              <option value="customer">Customer</option>
              <option value="vendor">Vendor</option>
              <option value="candidate">Candidate</option>
              <option value="visitor">Visitor</option>
            </select>
            {duplicates.length > 0 && <span>· Duplicates found — review before approving</span>}
          </div>
          <Button variant="outline" onClick={handleReject} disabled={saving}>
            <XCircle className="h-4 w-4 mr-2" />Reject
          </Button>
          <Button onClick={handleApprove} disabled={saving || !target || fieldKeys.length === 0}>
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
            Approve & Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
