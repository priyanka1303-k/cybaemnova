import React, { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileSpreadsheet, AlertTriangle, CheckCircle } from 'lucide-react';
import { useProspects, type CallList } from '@/hooks/useProspects';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import { CreateCallListDialog } from './CreateCallListDialog';

interface ImportProspectsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  callLists: CallList[];
}

interface ParsedProspect {
  business_name: string;
  contact_person?: string;
  mobile: string;
  email?: string;
  city?: string;
  valid: boolean;
  error?: string;
}

export const ImportProspectsDialog: React.FC<ImportProspectsDialogProps> = ({
  open,
  onOpenChange,
  callLists,
}) => {
  const { bulkCreateProspects } = useProspects();
  const { toast } = useToast();
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [parsedData, setParsedData] = useState<ParsedProspect[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [isImporting, setIsImporting] = useState(false);
  const [showCreateList, setShowCreateList] = useState(false);

  const parseCSV = (text: string): ParsedProspect[] => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
    const businessNameIdx = headers.findIndex(h => h.includes('business') || h.includes('company') || h.includes('name'));
    const contactIdx = headers.findIndex(h => h.includes('contact') || h.includes('person'));
    const mobileIdx = headers.findIndex(h => h.includes('mobile') || h.includes('phone') || h.includes('number'));
    const emailIdx = headers.findIndex(h => h.includes('email'));
    const cityIdx = headers.findIndex(h => h.includes('city') || h.includes('location'));

    return lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim().replace(/^["']|["']$/g, ''));
      
      const business_name = businessNameIdx >= 0 ? values[businessNameIdx] : '';
      const contact_person = contactIdx >= 0 ? values[contactIdx] : undefined;
      const mobile = mobileIdx >= 0 ? values[mobileIdx]?.replace(/\D/g, '') : '';
      const email = emailIdx >= 0 ? values[emailIdx] : undefined;
      const city = cityIdx >= 0 ? values[cityIdx] : undefined;

      let valid = true;
      let error: string | undefined;

      if (!business_name) {
        valid = false;
        error = 'Missing business name';
      } else if (!mobile || mobile.length < 10) {
        valid = false;
        error = 'Invalid mobile number';
      }

      return { business_name, contact_person, mobile, email, city, valid, error };
    }).filter(p => p.business_name || p.mobile);
  };

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'csv') {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const parsed = parseCSV(text);
        setParsedData(parsed);
      };
      reader.readAsText(file);
    } else if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const ab = event.target?.result as ArrayBuffer;
          const wb = XLSX.read(ab, { type: 'array' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });
          
          const parsed: ParsedProspect[] = rows.map((r) => {
            const business_name = String(r['Business Name'] || r['business_name'] || r['Company'] || r['company'] || r['Name'] || r['name'] || '').trim();
            const contact_person = r['Contact Person'] || r['contact_person'] || r['Contact'] || r['contact'] || undefined;
            const mobile = String(r['Mobile'] || r['mobile'] || r['Phone'] || r['phone'] || r['Mobile Number'] || r['mobile_number'] || '').replace(/\D/g, '');
            const email = r['Email'] || r['email'] || undefined;
            const city = r['City'] || r['city'] || r['Location'] || r['location'] || undefined;

            let valid = true;
            let error: string | undefined;

            if (!business_name) {
              valid = false;
              error = 'Missing business name';
            } else if (!mobile || mobile.length < 10) {
              valid = false;
              error = 'Invalid mobile number';
            }

            return { business_name, contact_person, mobile, email, city, valid, error };
          }).filter(p => p.business_name || p.mobile);

          setParsedData(parsed);
        } catch (err: any) {
          toast({ title: 'Error reading Excel file', description: err.message, variant: 'destructive' });
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      toast({ title: 'Unsupported format', description: 'Please select a CSV or Excel file.', variant: 'destructive' });
    }
  }, [toast]);

  const handleImport = async () => {
    if (!selectedListId) {
      toast({ title: 'Please select a call list', variant: 'destructive' });
      return;
    }

    const validProspects = parsedData.filter(p => p.valid);
    if (validProspects.length === 0) {
      toast({ title: 'No valid prospects to import', variant: 'destructive' });
      return;
    }

    setIsImporting(true);
    try {
      await bulkCreateProspects.mutateAsync(
        validProspects.map(p => ({
          call_list_id: selectedListId,
          business_name: p.business_name,
          contact_person: p.contact_person || null,
          mobile: p.mobile,
          email: p.email || null,
          city: p.city || null,
          source: 'excel_upload' as const,
        }))
      );
      onOpenChange(false);
      setParsedData([]);
      setFileName('');
      setSelectedListId('');
    } catch (error) {
      // Error handled by mutation
    } finally {
      setIsImporting(false);
    }
  };

  const validCount = parsedData.filter(p => p.valid).length;
  const invalidCount = parsedData.filter(p => !p.valid).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Leads from Excel/CSV</DialogTitle>
          <DialogDescription>
            Upload a CSV or Excel file (.xlsx/.xls) with columns: Business Name, Contact Person, Mobile, Email, City
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* List Selection */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label>Target Call List *</Label>
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 text-xs text-primary hover:underline"
                onClick={() => setShowCreateList(true)}
              >
                + Create New List
              </Button>
            </div>
            <Select value={selectedListId} onValueChange={setSelectedListId}>
              <SelectTrigger>
                <SelectValue placeholder="Select call list" />
              </SelectTrigger>
              <SelectContent>
                {callLists.length === 0 ? (
                  <SelectItem value="_empty" disabled>
                    No call lists found. Please create one.
                  </SelectItem>
                ) : (
                  callLists.map((list) => (
                    <SelectItem key={list.id} value={list.id}>
                      {list.list_name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* File Upload */}
          <div>
            <Label>Upload File</Label>
            <div className="mt-1 flex items-center gap-4">
              <Input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
                id="csv-upload"
              />
              <label
                htmlFor="csv-upload"
                className="flex items-center gap-2 px-4 py-2 border rounded-lg cursor-pointer hover:bg-muted transition-colors"
              >
                <Upload className="w-4 h-4" />
                Choose File
              </label>
              {fileName && (
                <div className="flex items-center gap-2 text-sm">
                  <FileSpreadsheet className="w-4 h-4 text-green-600" />
                  {fileName}
                </div>
              )}
            </div>
          </div>

          {/* Preview */}
          {parsedData.length > 0 && (
            <>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  {validCount} valid
                </div>
                {invalidCount > 0 && (
                  <div className="flex items-center gap-2 text-sm text-destructive">
                    <AlertTriangle className="w-4 h-4" />
                    {invalidCount} invalid
                  </div>
                )}
              </div>

              <div className="border rounded-lg max-h-[300px] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Status</TableHead>
                      <TableHead>Business Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Mobile</TableHead>
                      <TableHead>City</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedData.slice(0, 50).map((prospect, idx) => (
                      <TableRow key={idx} className={!prospect.valid ? 'bg-destructive/10' : ''}>
                        <TableCell>
                          {prospect.valid ? (
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          ) : (
                            <span title={prospect.error}>
                              <AlertTriangle className="w-4 h-4 text-destructive" />
                            </span>
                          )}
                        </TableCell>
                        <TableCell>{prospect.business_name || '-'}</TableCell>
                        <TableCell>{prospect.contact_person || '-'}</TableCell>
                        <TableCell>{prospect.mobile || '-'}</TableCell>
                        <TableCell>{prospect.city || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {parsedData.length > 50 && (
                <Alert>
                  <AlertDescription>
                    Showing first 50 of {parsedData.length} records
                  </AlertDescription>
                </Alert>
              )}
            </>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleImport} 
              disabled={isImporting || validCount === 0 || !selectedListId}
            >
              {isImporting ? 'Importing...' : `Import ${validCount} Leads`}
            </Button>
          </div>
        </div>
      </DialogContent>
      <CreateCallListDialog
        open={showCreateList}
        onOpenChange={setShowCreateList}
      />
    </Dialog>
  );
};
