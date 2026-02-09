import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Download, Upload, FileJson, AlertTriangle, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { exportAllToJson, downloadExportAsFile, importFromJson, readJsonFile, ExportResult } from '@/lib/dal/jsonExport';

const AVAILABLE_TABLES = [
  'profiles', 'user_roles', 'clients', 'leads', 'closures',
  'quotations', 'quotation_items', 'prospects', 'ai_prospects',
  'call_logs', 'services', 'industries', 'documents',
  'chat_rooms', 'chat_messages', 'notifications',
  'incentive_plans', 'incentive_earnings', 'targets',
  'invoices', 'payments', 'proposals', 'support_tickets',
  'tasks', 'automations', 'audit_logs', 'organization_settings',
  'custom_fields', 'work_items', 'delivery_assignments',
];

const JsonDataManager: React.FC = () => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTable, setCurrentTable] = useState('');
  const [selectedTables, setSelectedTables] = useState<string[]>([...AVAILABLE_TABLES]);
  const [importPreview, setImportPreview] = useState<ExportResult | null>(null);
  const [importResult, setImportResult] = useState<{ imported: Record<string, number>; errors: Record<string, string> } | null>(null);

  const handleExport = async () => {
    setExporting(true);
    setProgress(0);
    try {
      const result = await exportAllToJson(selectedTables, (table, index, total) => {
        setCurrentTable(table);
        setProgress(Math.round(((index + 1) / total) * 100));
      });
      downloadExportAsFile(result);
      toast({ title: 'Export complete', description: `${result.total_records} records exported` });
    } catch (e: any) {
      toast({ title: 'Export failed', description: e.message, variant: 'destructive' });
    } finally {
      setExporting(false);
      setCurrentTable('');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await readJsonFile(file);
      setImportPreview(data);
      setImportResult(null);
    } catch (err: any) {
      toast({ title: 'Invalid file', description: err.message, variant: 'destructive' });
    }
  };

  const handleImport = async () => {
    if (!importPreview) return;
    setImporting(true);
    setProgress(0);
    try {
      const result = await importFromJson(importPreview, {
        onProgress: (table, index, total) => {
          setCurrentTable(table);
          setProgress(Math.round(((index + 1) / total) * 100));
        },
      });
      setImportResult(result);
      const totalImported = Object.values(result.imported).reduce((a, b) => a + b, 0);
      const errorCount = Object.keys(result.errors).length;
      toast({
        title: 'Import complete',
        description: `${totalImported} records imported${errorCount > 0 ? `, ${errorCount} tables had errors` : ''}`,
        variant: errorCount > 0 ? 'destructive' : 'default',
      });
    } catch (e: any) {
      toast({ title: 'Import failed', description: e.message, variant: 'destructive' });
    } finally {
      setImporting(false);
      setCurrentTable('');
    }
  };

  const toggleTable = (table: string) => {
    setSelectedTables(prev =>
      prev.includes(table) ? prev.filter(t => t !== table) : [...prev, table]
    );
  };

  const toggleAll = () => {
    setSelectedTables(prev =>
      prev.length === AVAILABLE_TABLES.length ? [] : [...AVAILABLE_TABLES]
    );
  };

  return (
    <div className="space-y-6">
      {/* Export Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" /> Export Data as JSON
          </CardTitle>
          <CardDescription>
            Download all CRM data as a portable JSON file for backup or migration.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Select tables to export</span>
              <Button variant="ghost" size="sm" onClick={toggleAll}>
                {selectedTables.length === AVAILABLE_TABLES.length ? 'Deselect All' : 'Select All'}
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-2 border rounded-md">
              {AVAILABLE_TABLES.map(table => (
                <label key={table} className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox
                    checked={selectedTables.includes(table)}
                    onCheckedChange={() => toggleTable(table)}
                  />
                  {table.replace(/_/g, ' ')}
                </label>
              ))}
            </div>
          </div>

          {exporting && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-sm text-muted-foreground">Exporting {currentTable}...</p>
            </div>
          )}

          <Button onClick={handleExport} disabled={exporting || selectedTables.length === 0}>
            <FileJson className="h-4 w-4 mr-2" />
            {exporting ? 'Exporting...' : `Export ${selectedTables.length} Tables`}
          </Button>
        </CardContent>
      </Card>

      {/* Import Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" /> Import Data from JSON
          </CardTitle>
          <CardDescription>
            Restore CRM data from a previously exported JSON file.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4 mr-2" /> Select JSON File
          </Button>

          {importPreview && (
            <div className="space-y-3">
              <div className="p-3 bg-muted rounded-md space-y-1">
                <p className="text-sm font-medium">File Preview</p>
                <p className="text-xs text-muted-foreground">
                  Exported: {new Date(importPreview.exported_at).toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground">
                  Total records: {importPreview.total_records}
                </p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {Object.entries(importPreview.record_counts).map(([table, count]) => (
                    <Badge key={table} variant="secondary" className="text-xs">
                      {table}: {count as number}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 p-3 border border-destructive/50 rounded-md bg-destructive/5">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <p className="text-sm text-destructive">
                  This will upsert records. Existing records with matching IDs will be updated.
                </p>
              </div>

              {importing && (
                <div className="space-y-2">
                  <Progress value={progress} />
                  <p className="text-sm text-muted-foreground">Importing {currentTable}...</p>
                </div>
              )}

              <Button onClick={handleImport} disabled={importing} variant="destructive">
                {importing ? 'Importing...' : 'Start Import'}
              </Button>
            </div>
          )}

          {importResult && (
            <div className="space-y-2">
              <p className="text-sm font-medium flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" /> Import Results
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {Object.entries(importResult.imported).map(([table, count]) => (
                  <div key={table} className="text-xs p-2 bg-muted rounded">
                    <span className="font-medium">{table}</span>: {count} records
                    {importResult.errors[table] && (
                      <span className="text-destructive ml-1">⚠ {importResult.errors[table]}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default JsonDataManager;
