// JSON Export/Import utility for full data portability

import { dal } from './index';

// Core tables to export
const EXPORT_TABLES = [
  'profiles',
  'user_roles',
  'clients',
  'leads',
  'closures',
  'quotations',
  'quotation_items',
  'prospects',
  'ai_prospects',
  'call_logs',
  'services',
  'industries',
  'documents',
  'chat_rooms',
  'chat_messages',
  'notifications',
  'incentive_plans',
  'incentive_earnings',
  'targets',
  'invoices',
  'payments',
  'proposals',
  'support_tickets',
  'tasks',
  'automations',
  'audit_logs',
  'organization_settings',
  'custom_fields',
  'integration_settings',
  'sales_teams',
  'sales_team_members',
  'work_items',
  'delivery_assignments',
] as const;

export interface ExportResult {
  version: string;
  exported_at: string;
  tables: Record<string, any[]>;
  record_counts: Record<string, number>;
  total_records: number;
}

export async function exportAllToJson(
  tables?: string[],
  onProgress?: (table: string, index: number, total: number) => void
): Promise<ExportResult> {
  const tablesToExport = tables ?? [...EXPORT_TABLES];
  const result: ExportResult = {
    version: '1.0',
    exported_at: new Date().toISOString(),
    tables: {},
    record_counts: {},
    total_records: 0,
  };

  for (let i = 0; i < tablesToExport.length; i++) {
    const table = tablesToExport[i];
    onProgress?.(table, i, tablesToExport.length);

    try {
      // Use raw() to access supabase directly for bulk reads
      const raw = dal.raw();
      let allData: any[] = [];
      let offset = 0;
      const batchSize = 1000;

      // Paginate to get all records
      while (true) {
        const { data, error } = await (raw as any)
          .from(table)
          .select('*')
          .range(offset, offset + batchSize - 1);

        if (error || !data || data.length === 0) break;
        allData = allData.concat(data);
        if (data.length < batchSize) break;
        offset += batchSize;
      }

      result.tables[table] = allData;
      result.record_counts[table] = allData.length;
      result.total_records += allData.length;
    } catch (e) {
      console.warn(`Export skipped for ${table}:`, e);
      result.tables[table] = [];
      result.record_counts[table] = 0;
    }
  }

  return result;
}

export function downloadExportAsFile(exportData: ExportResult, filename?: string) {
  const json = JSON.stringify(exportData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename ?? `crm-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importFromJson(
  jsonData: ExportResult,
  options?: { 
    tables?: string[]; 
    clearExisting?: boolean;
    onProgress?: (table: string, index: number, total: number) => void;
  }
): Promise<{ imported: Record<string, number>; errors: Record<string, string> }> {
  const imported: Record<string, number> = {};
  const errors: Record<string, string> = {};
  const tablesToImport = options?.tables ?? Object.keys(jsonData.tables);
  const raw = dal.raw();

  for (let i = 0; i < tablesToImport.length; i++) {
    const table = tablesToImport[i];
    options?.onProgress?.(table, i, tablesToImport.length);

    const records = jsonData.tables[table];
    if (!records || records.length === 0) {
      imported[table] = 0;
      continue;
    }

    try {
      if (options?.clearExisting) {
        // Delete existing records (be careful with this)
        await (raw as any).from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');
      }

      // Insert in batches of 100
      const batchSize = 100;
      let count = 0;
      for (let j = 0; j < records.length; j += batchSize) {
        const batch = records.slice(j, j + batchSize);
        const { error } = await (raw as any).from(table).upsert(batch, { onConflict: 'id' });
        if (error) {
          errors[table] = error.message;
          break;
        }
        count += batch.length;
      }
      imported[table] = count;
    } catch (e: any) {
      errors[table] = e.message ?? 'Unknown error';
    }
  }

  return { imported, errors };
}

export function readJsonFile(file: File): Promise<ExportResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (!data.version || !data.tables) {
          reject(new Error('Invalid export file format'));
          return;
        }
        resolve(data as ExportResult);
      } catch (err) {
        reject(new Error('Failed to parse JSON file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}
