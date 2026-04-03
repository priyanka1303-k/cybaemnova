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
import { Upload, FileSpreadsheet, AlertTriangle, CheckCircle2, XCircle, Download } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobOpeningId: string;
  jobTitle: string;
}

interface ParsedRow {
  full_name: string;
  email: string;
  phone: string;
  skills?: string;
  experience_years?: string;
  present_company?: string;
  expected_salary?: string;
  notice_period?: string;
  resume_url?: string;
  source?: string;
  [key: string]: string | undefined;
}

interface ValidationResult {
  row: ParsedRow;
  rowIndex: number;
  errors: string[];
  isDuplicate: boolean;
}

type ImportStep = 'upload' | 'preview' | 'importing' | 'done';

const REQUIRED_FIELDS = ['full_name', 'email', 'phone'];
const HEADER_MAP: Record<string, string> = {
  'full name': 'full_name', 'name': 'full_name', 'candidate name': 'full_name',
  'email': 'email', 'email address': 'email', 'e-mail': 'email',
  'phone': 'phone', 'phone number': 'phone', 'mobile': 'phone', 'contact': 'phone',
  'skills': 'skills', 'skill set': 'skills',
  'experience': 'experience_years', 'experience (years)': 'experience_years', 'exp': 'experience_years', 'years of experience': 'experience_years',
  'current company': 'present_company', 'company': 'present_company', 'present company': 'present_company',
  'expected salary': 'expected_salary', 'salary': 'expected_salary', 'expected ctc': 'expected_salary',
  'notice period': 'notice_period',
  'resume': 'resume_url', 'resume link': 'resume_url', 'resume url': 'resume_url',
  'source': 'source', 'lead source': 'source',
};

const CandidateImportDialog: React.FC<Props> = ({ open, onOpenChange, jobOpeningId, jobTitle }) => {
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

  const validateRows = async (rows: ParsedRow[]): Promise<ValidationResult[]> => {
    // Get existing emails for duplicate check
    const { data: existing } = await supabase
      .from('hr_candidates')
      .select('email, phone')
      .eq('job_opening_id', jobOpeningId);

    const existingEmails = new Set((existing || []).map(e => e.email?.toLowerCase()).filter(Boolean));
    const existingPhones = new Set((existing || []).map(e => e.phone?.replace(/\D/g, '')).filter(Boolean));
    const seenEmails = new Set<string>();

    return rows.map((row, i) => {
      const errors: string[] = [];
      let isDuplicate = false;

      if (!row.full_name) errors.push('Full Name is required');
      if (!row.email) errors.push('Email is required');
      else {
        const emailLower = row.email.toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower)) errors.push('Invalid email format');
        if (existingEmails.has(emailLower) || seenEmails.has(emailLower)) {
          isDuplicate = true;
          errors.push('Duplicate email');
        }
        seenEmails.add(emailLower);
      }
      if (!row.phone) errors.push('Phone is required');
      else if (existingPhones.has(row.phone.replace(/\D/g, ''))) {
        isDuplicate = true;
        errors.push('Duplicate phone');
      }

      return { row, rowIndex: i + 1, errors, isDuplicate };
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
      toast({ title: 'Empty file', description: 'No data rows found', variant: 'destructive' });
      return;
    }

    const mapped = rawRows.map(mapHeaders);
    const validated = await validateRows(mapped);
    setParsed(validated);
    setStep('preview');
  }, [jobOpeningId, toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleImport = async () => {
    const validRows = parsed.filter(r => r.errors.length === 0);
    if (validRows.length === 0) {
      toast({ title: 'No valid rows', description: 'Fix errors before importing', variant: 'destructive' });
      return;
    }

    setStep('importing');
    let success = 0;
    let failed = 0;

    for (let i = 0; i < validRows.length; i++) {
      const { row } = validRows[i];
      try {
        const { error } = await supabase.from('hr_candidates').insert({
          tenant_id: tenant?.id,
          job_opening_id: jobOpeningId,
          full_name: row.full_name,
          email: row.email || null,
          phone: row.phone || null,
          present_company: row.present_company || null,
          experience_years: row.experience_years ? parseFloat(row.experience_years) : null,
          expected_salary: row.expected_salary ? parseFloat(row.expected_salary.replace(/[^0-9.]/g, '')) : null,
          source: row.source || 'direct',
          resume_url: row.resume_url || null,
          remarks: row.notice_period ? `Notice Period: ${row.notice_period}` : null,
          recruitment_status: 'application_received',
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
    qc.invalidateQueries({ queryKey: ['hr_candidates'] });
  };

  const downloadTemplate = () => {
    const headers = ['Full Name', 'Email', 'Phone', 'Skills', 'Experience (Years)', 'Current Company', 'Expected Salary', 'Notice Period', 'Resume URL', 'Source'];
    const sample = ['John Doe', 'john@example.com', '9876543210', 'React, Node.js', '3', 'Acme Corp', '800000', '30 days', '', 'LinkedIn'];
    const csv = [headers.join(','), sample.join(',')].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'candidate_import_template.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const validCount = parsed.filter(r => r.errors.length === 0).length;
  const errorCount = parsed.filter(r => r.errors.length > 0).length;

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Import Candidates — {jobTitle}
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
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Required: Full Name, Email, Phone Number</p>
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
                <span className="text-xs text-muted-foreground">{parsed.length} rows found</span>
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
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Exp</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsed.slice(0, 50).map((r, i) => (
                    <TableRow key={i} className={r.errors.length > 0 ? 'bg-destructive/5' : ''}>
                      <TableCell className="text-xs text-muted-foreground">{r.rowIndex}</TableCell>
                      <TableCell className="text-xs">{r.row.full_name || '—'}</TableCell>
                      <TableCell className="text-xs">{r.row.email || '—'}</TableCell>
                      <TableCell className="text-xs">{r.row.phone || '—'}</TableCell>
                      <TableCell className="text-xs">{r.row.present_company || '—'}</TableCell>
                      <TableCell className="text-xs">{r.row.experience_years || '—'}</TableCell>
                      <TableCell className="text-xs capitalize">{r.row.source || '—'}</TableCell>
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
            {parsed.length > 50 && <p className="text-xs text-muted-foreground text-center">Showing first 50 of {parsed.length} rows</p>}

            <div className="flex justify-between">
              <Button variant="outline" onClick={reset}>Back</Button>
              <Button onClick={handleImport} disabled={validCount === 0}>
                Import {validCount} Candidates
              </Button>
            </div>
          </div>
        )}

        {step === 'importing' && (
          <div className="space-y-4 py-8 text-center">
            <p className="text-sm font-medium">Importing candidates...</p>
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

export default CandidateImportDialog;
