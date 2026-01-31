import React, { useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAIProspects } from '@/hooks/useAIProspects';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface ImportAIProspectsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ParsedProspect {
  company_name: string;
  website?: string;
  industry?: string;
  country?: string;
  city?: string;
  primary_contact_name?: string;
  primary_contact_title?: string;
  primary_contact_email?: string;
  primary_contact_phone?: string;
  employee_size_label?: string;
}

const ImportAIProspectsDialog: React.FC<ImportAIProspectsDialogProps> = ({ open, onOpenChange }) => {
  const { importProspects } = useAIProspects();
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedProspect[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [step, setStep] = useState<'upload' | 'preview' | 'complete'>('upload');

  const parseCSV = useCallback((text: string): ParsedProspect[] => {
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length < 2) throw new Error('CSV must have a header row and at least one data row');

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'));
    const data: ParsedProspect[] = [];

    // Map common column names to our fields
    const columnMap: Record<string, keyof ParsedProspect> = {
      'company_name': 'company_name',
      'company': 'company_name',
      'business_name': 'company_name',
      'name': 'company_name',
      'website': 'website',
      'url': 'website',
      'domain': 'website',
      'industry': 'industry',
      'sector': 'industry',
      'country': 'country',
      'city': 'city',
      'location': 'city',
      'contact_name': 'primary_contact_name',
      'primary_contact_name': 'primary_contact_name',
      'contact': 'primary_contact_name',
      'contact_person': 'primary_contact_name',
      'title': 'primary_contact_title',
      'job_title': 'primary_contact_title',
      'role': 'primary_contact_title',
      'email': 'primary_contact_email',
      'contact_email': 'primary_contact_email',
      'phone': 'primary_contact_phone',
      'mobile': 'primary_contact_phone',
      'contact_phone': 'primary_contact_phone',
      'size': 'employee_size_label',
      'employees': 'employee_size_label',
      'employee_count': 'employee_size_label',
      'company_size': 'employee_size_label',
    };

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/^["']|["']$/g, ''));
      if (values.length < headers.length) continue;

      const row: Partial<ParsedProspect> = {};
      headers.forEach((header, index) => {
        const field = columnMap[header];
        if (field && values[index]) {
          row[field] = values[index];
        }
      });

      if (row.company_name) {
        data.push({
          company_name: row.company_name,
          website: row.website,
          industry: row.industry,
          country: row.country || 'India',
          city: row.city,
          primary_contact_name: row.primary_contact_name,
          primary_contact_title: row.primary_contact_title,
          primary_contact_email: row.primary_contact_email,
          primary_contact_phone: row.primary_contact_phone,
          employee_size_label: row.employee_size_label,
        });
      }
    }

    return data;
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setError(null);

    try {
      const text = await selectedFile.text();
      const parsed = parseCSV(text);
      
      if (parsed.length === 0) {
        throw new Error('No valid data found. Ensure your CSV has a "company_name" or "company" column.');
      }

      setParsedData(parsed);
      setStep('preview');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse CSV file');
    }
  };

  const handleImport = async () => {
    if (parsedData.length === 0) return;

    setIsImporting(true);
    try {
      importProspects(parsedData.map(p => ({
        company_name: p.company_name,
        website: p.website || null,
        industry: p.industry || null,
        country: p.country || 'India',
        city: p.city || null,
        primary_contact_name: p.primary_contact_name || null,
        primary_contact_title: p.primary_contact_title || null,
        primary_contact_email: p.primary_contact_email || null,
        primary_contact_phone: p.primary_contact_phone || null,
        employee_size_label: p.employee_size_label || null,
        data_source: 'manual_import' as const,
        source_details: `Imported from ${file?.name}`,
      })));
      setStep('complete');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setParsedData([]);
    setError(null);
    setStep('upload');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Import AI Prospects
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file with company and contact information
          </DialogDescription>
        </DialogHeader>

        {step === 'upload' && (
          <div className="space-y-4">
            <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
              <Input
                type="file"
                accept=".csv"
                className="hidden"
                id="csv-upload"
                onChange={handleFileChange}
              />
              <Label htmlFor="csv-upload" className="cursor-pointer">
                <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg font-medium">Drop your CSV file here</p>
                <p className="text-sm text-muted-foreground mt-1">or click to browse</p>
              </Label>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="w-4 h-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="rounded-lg bg-muted p-4">
              <p className="font-medium mb-2">Expected columns:</p>
              <p className="text-sm text-muted-foreground">
                company_name (required), website, industry, country, city, 
                contact_name, email, phone, title, employees
              </p>
            </div>
          </div>
        )}

        {step === 'preview' && (
          <div className="space-y-4">
            <Alert>
              <CheckCircle2 className="w-4 h-4 text-green-500" />
              <AlertDescription>
                Found <strong>{parsedData.length}</strong> prospects to import
              </AlertDescription>
            </Alert>

            <ScrollArea className="h-[300px] border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Location</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedData.slice(0, 10).map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{p.company_name}</TableCell>
                      <TableCell>{p.primary_contact_name || '-'}</TableCell>
                      <TableCell>{p.primary_contact_email || '-'}</TableCell>
                      <TableCell>{p.city || p.country || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {parsedData.length > 10 && (
                <p className="text-center text-sm text-muted-foreground py-2">
                  ... and {parsedData.length - 10} more
                </p>
              )}
            </ScrollArea>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="w-4 h-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep('upload')}>
                Back
              </Button>
              <Button onClick={handleImport} disabled={isImporting}>
                {isImporting ? 'Importing...' : `Import ${parsedData.length} Prospects`}
              </Button>
            </div>
          </div>
        )}

        {step === 'complete' && (
          <div className="text-center py-8">
            <CheckCircle2 className="w-16 h-16 mx-auto mb-4 text-green-500" />
            <p className="text-xl font-medium mb-2">Import Complete!</p>
            <p className="text-muted-foreground mb-6">
              {parsedData.length} prospects have been imported successfully.
            </p>
            <Button onClick={handleClose}>Close</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ImportAIProspectsDialog;
