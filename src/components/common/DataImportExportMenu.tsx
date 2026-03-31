import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Download, Upload, FileSpreadsheet, FileText, FileDown, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';

export interface ColumnDef {
  key: string;
  label: string;
  format?: (val: any) => string;
}

interface DataImportExportMenuProps {
  entityName: string; // 'Leads' | 'Deals' | 'Prospects'
  data: any[];
  columns: ColumnDef[];
  onImport?: (records: Record<string, any>[]) => Promise<void>;
  isAdmin?: boolean;
}

export const DataImportExportMenu: React.FC<DataImportExportMenuProps> = ({
  entityName,
  data,
  columns,
  onImport,
  isAdmin = false,
}) => {
  const { toast } = useToast();
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importData, setImportData] = useState<Record<string, any>[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isAdmin) return null;

  // ── Export helpers ──────────────────────────────────────

  const buildRows = () =>
    data.map(row => {
      const out: Record<string, any> = {};
      columns.forEach(col => {
        out[col.label] = col.format ? col.format(row[col.key]) : (row[col.key] ?? '');
      });
      return out;
    });

  const exportCSV = () => {
    const rows = buildRows();
    if (!rows.length) { toast({ title: 'No data to export', variant: 'destructive' }); return; }
    const headers = columns.map(c => c.label);
    const csvLines = [
      headers.join(','),
      ...rows.map(r => headers.map(h => {
        const v = String(r[h] ?? '');
        return v.includes(',') || v.includes('"') || v.includes('\n') ? `"${v.replace(/"/g, '""')}"` : v;
      }).join(',')),
    ];
    downloadBlob(new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' }), `${entityName}.csv`);
    toast({ title: 'CSV exported', description: `${rows.length} records exported.` });
  };

  const exportExcel = () => {
    const rows = buildRows();
    if (!rows.length) { toast({ title: 'No data to export', variant: 'destructive' }); return; }
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, entityName);
    XLSX.writeFile(wb, `${entityName}.xlsx`);
    toast({ title: 'Excel exported', description: `${rows.length} records exported.` });
  };

  const exportPDF = () => {
    const rows = buildRows();
    if (!rows.length) { toast({ title: 'No data to export', variant: 'destructive' }); return; }
    const headers = columns.map(c => c.label);

    const printWindow = window.open('', '_blank', 'width=1200,height=800');
    if (!printWindow) { toast({ title: 'Popup blocked', description: 'Allow popups to export PDF.', variant: 'destructive' }); return; }

    const tableRows = rows.map(r =>
      `<tr>${headers.map(h => `<td style="border:1px solid #ddd;padding:6px 10px;font-size:12px;white-space:nowrap;">${r[h] ?? ''}</td>`).join('')}</tr>`
    ).join('');

    printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${entityName} Export</title>
      <style>
        body{font-family:Arial,sans-serif;margin:20px;}
        table{border-collapse:collapse;width:100%;}
        th{background:#f3f4f6;border:1px solid #ddd;padding:8px 10px;font-size:12px;text-align:left;}
        @media print{@page{size:A4 landscape;margin:10mm;}}
      </style></head><body>
      <h2 style="margin-bottom:12px;">${entityName} Export — ${new Date().toLocaleDateString()}</h2>
      <p style="color:#666;font-size:12px;margin-bottom:16px;">${rows.length} records</p>
      <table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${tableRows}</tbody></table>
    </body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
    toast({ title: 'PDF export ready' });
  };

  // ── Import helpers ──────────────────────────────────────

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    setImportErrors([]);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const ab = evt.target?.result;
        const wb = XLSX.read(ab, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });
        if (!jsonData.length) { setImportErrors(['File is empty or has no data rows']); return; }
        setImportData(jsonData);
      } catch {
        setImportErrors(['Failed to parse file. Please upload a valid CSV or Excel file.']);
      }
    };
    reader.readAsArrayBuffer(file);
    // Reset input for re-upload
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleImport = async () => {
    if (!onImport || !importData.length) return;
    setIsImporting(true);
    try {
      await onImport(importData);
      toast({ title: 'Import successful', description: `${importData.length} records imported.` });
      setShowImportDialog(false);
      setImportData([]);
      setImportFileName('');
    } catch (err: any) {
      toast({ title: 'Import failed', description: err.message, variant: 'destructive' });
    } finally {
      setIsImporting(false);
    }
  };

  const downloadTemplate = () => {
    const headers = columns.map(c => c.label);
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, entityName);
    XLSX.writeFile(wb, `${entityName}_template.xlsx`);
    toast({ title: 'Template downloaded' });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-9 gap-2">
            <FileDown className="h-4 w-4" />
            Import / Export
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>Export</DropdownMenuLabel>
          <DropdownMenuItem onClick={exportCSV}>
            <FileText className="h-4 w-4 mr-2" /> Export CSV
          </DropdownMenuItem>
          <DropdownMenuItem onClick={exportExcel}>
            <FileSpreadsheet className="h-4 w-4 mr-2" /> Export Excel
          </DropdownMenuItem>
          <DropdownMenuItem onClick={exportPDF}>
            <Download className="h-4 w-4 mr-2" /> Export PDF
          </DropdownMenuItem>
          {onImport && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Import</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setShowImportDialog(true)}>
                <Upload className="h-4 w-4 mr-2" /> Import CSV / Excel
              </DropdownMenuItem>
              <DropdownMenuItem onClick={downloadTemplate}>
                <FileSpreadsheet className="h-4 w-4 mr-2" /> Download Template
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Import Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="sm:max-w-[750px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import {entityName}</DialogTitle>
            <DialogDescription>
              Upload a CSV or Excel file. Columns should match: {columns.map(c => c.label).join(', ')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" id="import-file" onChange={handleFileSelect} />
              <label htmlFor="import-file" className="flex items-center gap-2 px-4 py-2 border rounded-lg cursor-pointer hover:bg-muted transition-colors text-sm">
                <Upload className="w-4 h-4" /> Choose File
              </label>
              {importFileName && (
                <span className="flex items-center gap-2 text-sm">
                  <FileSpreadsheet className="w-4 h-4 text-green-600" /> {importFileName}
                </span>
              )}
            </div>

            {importErrors.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{importErrors.join(', ')}</AlertDescription>
              </Alert>
            )}

            {importData.length > 0 && (
              <>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  {importData.length} records found
                </div>
                <div className="border rounded-lg max-h-[300px] overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {Object.keys(importData[0]).slice(0, 6).map(k => (
                          <TableHead key={k}>{k}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {importData.slice(0, 30).map((row, i) => (
                        <TableRow key={i}>
                          {Object.keys(importData[0]).slice(0, 6).map(k => (
                            <TableCell key={k}>{String(row[k] ?? '')}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {importData.length > 30 && (
                  <Alert><AlertDescription>Showing first 30 of {importData.length} records</AlertDescription></Alert>
                )}
              </>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => { setShowImportDialog(false); setImportData([]); setImportFileName(''); }}>
                Cancel
              </Button>
              <Button onClick={handleImport} disabled={isImporting || importData.length === 0}>
                {isImporting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Importing...</> : `Import ${importData.length} Records`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
