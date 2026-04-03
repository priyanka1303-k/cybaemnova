import React, { useState, useCallback, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useQueryClient } from '@tanstack/react-query';
import { Upload, FileSpreadsheet, AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ParsedRow {
  title: string;
  department?: string;
  location?: string;
  experience_min?: string;
  experience_max?: string;
  positions_count?: string;
  description?: string;
  required_skills?: string;
  client_name?: string;
  priority?: string;
  [key: string]: string | undefined;
}

interface ValidationResult {
  row: ParsedRow;
  rowIndex: number;
  errors: string[];
}

type ImportStep = 'upload' | 'preview' | 'importing' | 'done';

const HEADER_MAP: Record<string, string> = {
  'job title': 'title', 'title': 'title', 'position': 'title', 'role': 'title',
  'department': 'department', 'dept': 'department',
  'location': 'location', 'city': 'location',
  'experience required': 'experience_min', 'experience min': 'experience_min', 'min experience': 'experience_min',
  'experience max': 'experience_max', 'max experience': 'experience_max',
  'open positions': 'positions_count', 'positions': 'positions_count', 'vacancies': 'positions_count', 'positions count': 'positions_count',
  'job description': 'description', 'description': 'description',
  'required skills': 'required_skills', 'skills': 'required_skills',
  'company': 'client_name', 'client': 'client_name', 'organization': 'client_name', 'client name': 'client_name',
  'priority': 'priority',
};

const JobOpeningImportDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const { toast } = useToast();
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<ImportStep>('upload');
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState<ValidationResult[]>([]);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState({ total: 0, success: 0, failed: 0 });

  const reset = () => {
    setStep('upload');
    setFileName('');
    setParsed([]);
    setProgress(0);
    setSummary({ total: 0, success: 0, failed: 0 });
  };

  const mapHeaders = (raw: Record<string, string>): ParsedRow => {
    const mapped: Record<string, string> = {};
    Object.entries(raw).forEach(([key, value]) => {
      const normalized = key.trim().toLowerCase();
      const field = HEADER_MAP[normalized] || normalized;
      mapped[field] = (value || '').trim();
    });
    return mapped as ParsedRow;
  };

  const validateRows = (rows: ParsedRow[]): ValidationResult[] => {
    return rows.map((row, i) => {
      const errors: string[] = [];
      if (!row.title) errors.push('Job Title is required');
      return { row, rowIndex: i + 1, errors };
    });
  };

  const handleFile = useCallback(async (file: File) => {
    setFileName(file.name);
    const ext = file.name.split('.').pop()?.toLowerCase();
    let rawRows: Record<string, string>[] = [];

    if (ext === 'csv') {
      const text = await file.text();
      const result = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
      rawRows = result.data;
    } else if (ext === 'xlsx' || ext === 'xls') {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      rawRows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: '' });
    } else {
      toast({ title: 'Invalid file format', description: 'Please upload a CSV or Excel file', variant: 'destructive' });
      return;
    }

    if (rawRows.length === 0) {
      toast({ title: 'Empty file', variant: 'destructive' });
      return;
    }

    const mapped = rawRows.map(mapHeaders);
    setParsed(validateRows(mapped));
    setStep('preview');
  }, [toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleImport = async () => {
    const validRows = parsed.filter(r => r.errors.length === 0);
    if (validRows.length === 0) return;

    setStep('importing');
    let success = 0;
    let failed = 0;

    for (let i = 0; i < validRows.length; i++) {
      const { row } = validRows[i];
      try {
        const { error } = await supabase.from('job_openings').insert({
          tenant_id: tenant?.id,
          title: row.title,
          department: row.department || null,
          location: row.location || null,
          description: row.description || null,
          required_skills: row.required_skills || null,
          positions_count: row.positions_count ? parseInt(row.positions_count) : 1,
          experience_min: row.experience_min ? parseFloat(row.experience_min) : null,
          experience_max: row.experience_max ? parseFloat(row.experience_max) : null,
          client_name: row.client_name || null,
          priority: ['low', 'medium', 'high', 'urgent'].includes(row.priority?.toLowerCase() || '') ? row.priority?.toLowerCase() : 'medium',
          status: 'open',
          created_by: user?.id,
        } as any);
        if (error) throw error;
        success++;
      } catch {
        failed++;
      }
      setProgress(Math.round(((i + 1) / validRows.length) * 100));
    }

    setSummary({ total: parsed.length, success, failed: failed + parsed.filter(r => r.errors.length > 0).length });
    setStep('done');
    qc.invalidateQueries({ queryKey: ['job_openings'] });
  };

  const downloadTemplate = () => {
    const headers = ['Job Title', 'Company', 'Department', 'Location', 'Experience Min', 'Experience Max', 'Open Positions', 'Job Description', 'Required Skills', 'Priority'];
    const sample = ['Software Engineer', 'Acme Corp', 'Engineering', 'Mumbai', '2', '5', '3', 'Build web applications', 'React, Node.js', 'high'];
    const csv = [headers.join(','), sample.join(',')].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'job_opening_import_template.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const validCount = parsed.filter(r => r.errors.length === 0).length;
  const errorCount = parsed.filter(r => r.errors.length > 0).length;

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />Import Job Openings
          </DialogTitle>
        </DialogHeader>

        {step === 'upload' && (
          <div className="space-y-4">
            <div
              className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
            >
              <FileSpreadsheet className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm font-medium text-foreground">Drop CSV or Excel file here</p>
              <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
              <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Required: Job Title</p>
              <Button variant="outline" size="sm" onClick={downloadTemplate}>
                <Download className="w-3.5 h-3.5 mr-1" />Download Template
              </Button>
            </div>
          </div>
        )}

        {step === 'preview' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="text-xs">{fileName}</Badge>
                <span className="text-xs text-muted-foreground">{parsed.length} rows</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">{validCount} valid</Badge>
                {errorCount > 0 && <Badge variant="destructive">{errorCount} errors</Badge>}
              </div>
            </div>
            <div className="border border-border rounded-lg overflow-auto max-h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">#</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Dept</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Positions</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsed.slice(0, 50).map((r, i) => (
                    <TableRow key={i} className={r.errors.length > 0 ? 'bg-destructive/5' : ''}>
                      <TableCell className="text-xs text-muted-foreground">{r.rowIndex}</TableCell>
                      <TableCell className="text-xs">{r.row.title || '—'}</TableCell>
                      <TableCell className="text-xs">{r.row.client_name || '—'}</TableCell>
                      <TableCell className="text-xs">{r.row.department || '—'}</TableCell>
                      <TableCell className="text-xs">{r.row.location || '—'}</TableCell>
                      <TableCell className="text-xs">{r.row.positions_count || '1'}</TableCell>
                      <TableCell>
                        {r.errors.length > 0 ? (
                          <span className="text-[10px] text-destructive flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />{r.errors[0]}
                          </span>
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={reset}>Back</Button>
              <Button onClick={handleImport} disabled={validCount === 0}>Import {validCount} Job Openings</Button>
            </div>
          </div>
        )}

        {step === 'importing' && (
          <div className="space-y-4 py-8 text-center">
            <p className="text-sm font-medium">Importing job openings...</p>
            <Progress value={progress} className="w-full" />
            <p className="text-xs text-muted-foreground">{progress}% complete</p>
          </div>
        )}

        {step === 'done' && (
          <div className="space-y-4 py-6 text-center">
            <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500" />
            <p className="text-lg font-semibold">Import Complete</p>
            <div className="flex justify-center gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground">{summary.total}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-emerald-600">{summary.success}</p>
                <p className="text-xs text-muted-foreground">Successful</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-destructive">{summary.failed}</p>
                <p className="text-xs text-muted-foreground">Failed</p>
              </div>
            </div>
            <Button onClick={() => { reset(); onOpenChange(false); }}>Done</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default JobOpeningImportDialog;
