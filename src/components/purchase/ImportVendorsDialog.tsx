import React, { useState, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Download, Upload, FileSpreadsheet, AlertTriangle, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useVendors, VENDOR_CATEGORY_LABELS } from '@/hooks/useVendors';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ParsedVendor {
  vendor_name: string;
  company_name: string;
  contact_person: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  gst_number: string;
  category: string;
  notes: string;
}

interface ValidationResult {
  row: number;
  data: ParsedVendor;
  errors: string[];
  isDuplicate: boolean;
  isValid: boolean;
}

const TEMPLATE_COLUMNS = [
  'Vendor Name', 'Company Name', 'Contact Person', 'Email', 'Phone',
  'Address', 'City', 'State', 'Country', 'GST Number', 'Category', 'Notes',
];

const VALID_CATEGORIES = Object.keys(VENDOR_CATEGORY_LABELS);

const normalizeCategory = (val: string): string => {
  if (!val) return 'general';
  const lower = val.toLowerCase().trim().replace(/\s+/g, '_');
  if (VALID_CATEGORIES.includes(lower)) return lower;
  // fuzzy match
  const match = VALID_CATEGORIES.find(c => VENDOR_CATEGORY_LABELS[c].toLowerCase() === val.toLowerCase().trim());
  return match || 'general';
};

const mapRowToVendor = (row: Record<string, string>): ParsedVendor => {
  // Support both exact and case-insensitive header matching
  const get = (key: string) => {
    const exact = row[key];
    if (exact !== undefined) return (exact ?? '').toString().trim();
    const lower = key.toLowerCase();
    const found = Object.entries(row).find(([k]) => k.toLowerCase().replace(/\s+/g, ' ').trim() === lower);
    return found ? (found[1] ?? '').toString().trim() : '';
  };

  return {
    vendor_name: get('Vendor Name') || get('vendor_name'),
    company_name: get('Company Name') || get('company_name'),
    contact_person: get('Contact Person') || get('contact_person'),
    email: get('Email') || get('email'),
    phone: get('Phone') || get('phone') || get('Phone Number') || get('phone_number'),
    address: get('Address') || get('address'),
    city: get('City') || get('city'),
    state: get('State') || get('state'),
    country: get('Country') || get('country'),
    gst_number: get('GST Number') || get('gst_number'),
    category: get('Category') || get('category') || get('Service / Product Category'),
    notes: get('Notes') || get('notes'),
  };
};

const ImportVendorsDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { vendors, createVendor } = useVendors();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'upload' | 'preview' | 'results'>('upload');
  const [parsed, setParsed] = useState<ValidationResult[]>([]);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<{ success: number; failed: number; skipped: number; errors: { row: number; message: string }[] }>({ success: 0, failed: 0, skipped: 0, errors: [] });

  const reset = () => {
    setStep('upload');
    setParsed([]);
    setResults({ success: 0, failed: 0, skipped: 0, errors: [] });
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleClose = (o: boolean) => {
    if (!o) reset();
    onOpenChange(o);
  };

  const downloadTemplate = () => {
    const sampleData = [
      TEMPLATE_COLUMNS,
      ['Acme Corp', 'Acme Corporation', 'John Doe', 'john@acme.com', '+91-9876543210', '123 Main St', 'Mumbai', 'Maharashtra', 'India', '27AABCU9603R1ZM', 'Hardware', 'Preferred hardware vendor'],
      ['TechSoft Ltd', 'TechSoft Limited', 'Jane Smith', 'jane@techsoft.com', '+91-8765432109', '456 Tech Park', 'Bangalore', 'Karnataka', 'India', '29AABCT1234R1ZN', 'Software', 'Software licensing vendor'],
    ];
    const csv = sampleData.map(row => row.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vendor_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const validateRows = useCallback((rows: ParsedVendor[]): ValidationResult[] => {
    const existingNames = new Set(vendors.map(v => v.vendor_name.toLowerCase().trim()));
    const seenNames = new Set<string>();

    return rows.map((data, i) => {
      const errors: string[] = [];
      let isDuplicate = false;

      // Mandatory field
      if (!data.vendor_name) errors.push('Vendor Name is required');

      // Email validation
      if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        errors.push('Invalid email format');
      }

      // Duplicate check against existing vendors
      const nameLower = data.vendor_name?.toLowerCase().trim();
      if (nameLower && existingNames.has(nameLower)) {
        isDuplicate = true;
        errors.push('Duplicate: vendor already exists');
      }

      // Duplicate within import file
      if (nameLower && seenNames.has(nameLower)) {
        isDuplicate = true;
        errors.push('Duplicate: repeated in file');
      }
      if (nameLower) seenNames.add(nameLower);

      return { row: i + 2, data, errors, isDuplicate, isValid: errors.length === 0 };
    });
  }, [vendors]);

  const parseFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'csv') {
      Papa.parse<Record<string, string>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (result) => {
          const mapped = result.data.map(mapRowToVendor).filter(v => v.vendor_name || v.email);
          setParsed(validateRows(mapped));
          setStep('preview');
        },
        error: () => toast({ title: 'Failed to parse CSV', variant: 'destructive' }),
      });
    } else if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target?.result, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '' });
          const mapped = rows.map(mapRowToVendor).filter(v => v.vendor_name || v.email);
          setParsed(validateRows(mapped));
          setStep('preview');
        } catch {
          toast({ title: 'Failed to parse Excel file', variant: 'destructive' });
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      toast({ title: 'Unsupported file format', description: 'Please upload CSV or Excel (.xlsx/.xls) files.', variant: 'destructive' });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
  };

  const handleImport = async () => {
    const validRows = parsed.filter(r => r.isValid);
    if (validRows.length === 0) {
      toast({ title: 'No valid rows to import', variant: 'destructive' });
      return;
    }

    setImporting(true);
    let success = 0;
    let failed = 0;
    const errors: { row: number; message: string }[] = [];

    for (const row of validRows) {
      try {
        await createVendor.mutateAsync({
          vendor_name: row.data.vendor_name,
          contact_person: row.data.contact_person || null,
          email: row.data.email || null,
          phone: row.data.phone || null,
          address: [row.data.address, row.data.state].filter(Boolean).join(', ') || null,
          city: row.data.city || null,
          country: row.data.country || null,
          gst_number: row.data.gst_number || null,
          category: normalizeCategory(row.data.category),
          notes: row.data.notes || null,
        });
        success++;
      } catch (e: any) {
        failed++;
        errors.push({ row: row.row, message: e.message || 'Unknown error' });
      }
    }

    const skipped = parsed.filter(r => !r.isValid).length;
    setResults({ success, failed, skipped, errors });
    setStep('results');
    setImporting(false);
  };

  const validCount = parsed.filter(r => r.isValid).length;
  const invalidCount = parsed.filter(r => !r.isValid).length;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Import Vendors
          </DialogTitle>
          <DialogDescription>
            Upload a CSV or Excel file to bulk import vendor records.
          </DialogDescription>
        </DialogHeader>

        {step === 'upload' && (
          <div className="space-y-6 py-4">
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center space-y-4">
              <Upload className="w-10 h-10 mx-auto text-muted-foreground" />
              <div>
                <p className="font-medium">Drop your file here or click to browse</p>
                <p className="text-sm text-muted-foreground mt-1">Supports CSV, XLS, XLSX files</p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                <Upload className="w-4 h-4 mr-2" />Choose File
              </Button>
            </div>

            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div>
                <p className="text-sm font-medium">Need a template?</p>
                <p className="text-xs text-muted-foreground">Download our sample CSV with all required columns</p>
              </div>
              <Button variant="secondary" size="sm" onClick={downloadTemplate}>
                <Download className="w-4 h-4 mr-2" />Download Template
              </Button>
            </div>
          </div>
        )}

        {step === 'preview' && (
          <div className="space-y-4 flex-1 min-h-0 flex flex-col">
            <div className="flex items-center gap-3">
              <Badge variant="default" className="text-xs">{validCount} valid</Badge>
              {invalidCount > 0 && <Badge variant="destructive" className="text-xs">{invalidCount} invalid</Badge>}
              <span className="text-xs text-muted-foreground ml-auto">{parsed.length} total rows</span>
            </div>

            <ScrollArea className="flex-1 border rounded-md max-h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Vendor Name</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsed.map((r, i) => (
                    <TableRow key={i} className={r.isValid ? '' : 'bg-destructive/5'}>
                      <TableCell className="text-xs text-muted-foreground">{r.row}</TableCell>
                      <TableCell className="font-medium text-sm">{r.data.vendor_name || '—'}</TableCell>
                      <TableCell className="text-sm">{r.data.contact_person || '—'}</TableCell>
                      <TableCell className="text-sm">{r.data.email || '—'}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">
                          {VENDOR_CATEGORY_LABELS[normalizeCategory(r.data.category)] || r.data.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {r.isValid ? (
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                        ) : (
                          <div className="flex items-center gap-1">
                            {r.isDuplicate ? (
                              <AlertTriangle className="w-4 h-4 text-amber-500" />
                            ) : (
                              <XCircle className="w-4 h-4 text-destructive" />
                            )}
                            <span className="text-[10px] text-destructive">{r.errors[0]}</span>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>

            <div className="flex justify-between items-center pt-2">
              <Button variant="outline" onClick={reset}>Back</Button>
              <Button onClick={handleImport} disabled={importing || validCount === 0}>
                {importing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Importing...</> : `Import ${validCount} Vendors`}
              </Button>
            </div>
          </div>
        )}

        {step === 'results' && (
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="border rounded-lg p-4 text-center">
                <CheckCircle2 className="w-6 h-6 text-green-500 mx-auto mb-1" />
                <p className="text-2xl font-bold">{results.success}</p>
                <p className="text-xs text-muted-foreground">Imported</p>
              </div>
              <div className="border rounded-lg p-4 text-center">
                <XCircle className="w-6 h-6 text-destructive mx-auto mb-1" />
                <p className="text-2xl font-bold">{results.failed}</p>
                <p className="text-xs text-muted-foreground">Failed</p>
              </div>
              <div className="border rounded-lg p-4 text-center">
                <AlertTriangle className="w-6 h-6 text-amber-500 mx-auto mb-1" />
                <p className="text-2xl font-bold">{results.skipped}</p>
                <p className="text-xs text-muted-foreground">Skipped</p>
              </div>
            </div>

            {results.errors.length > 0 && (
              <div className="border border-destructive/20 rounded-lg p-3">
                <p className="text-sm font-medium text-destructive mb-2">Error Details</p>
                <ScrollArea className="max-h-[150px]">
                  {results.errors.map((e, i) => (
                    <p key={i} className="text-xs text-muted-foreground">Row {e.row}: {e.message}</p>
                  ))}
                </ScrollArea>
              </div>
            )}

            <div className="flex justify-end">
              <Button onClick={() => handleClose(false)}>Done</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ImportVendorsDialog;
