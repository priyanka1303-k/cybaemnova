import { TimeEntry } from '@/hooks/useTimeEntries';
import { format, parseISO } from 'date-fns';

const escapeCSV = (val: string) => {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
};

const formatMins = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
};

export const exportTimeTrackingCSV = (entries: TimeEntry[], filename?: string) => {
  const headers = ['Date', 'User', 'Module', 'Department', 'Project', 'Task', 'Related Record', 'Start Time', 'End Time', 'Duration', 'Billable', 'Status', 'Notes'];
  const rows = entries.map(e => [
    e.entry_date,
    e.user?.full_name || '',
    e.module_type || 'delivery',
    e.department || '',
    e.project?.project_name || '',
    e.task?.title || '',
    e.related_record_name || '',
    format(new Date(e.start_time), 'yyyy-MM-dd HH:mm'),
    e.end_time ? format(new Date(e.end_time), 'yyyy-MM-dd HH:mm') : 'Running',
    e.duration_minutes ? formatMins(e.duration_minutes) : 'Running',
    e.is_billable ? 'Yes' : 'No',
    e.approval_status,
    e.notes || '',
  ].map(escapeCSV));

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  downloadFile(csv, filename || `time-tracking-${format(new Date(), 'yyyy-MM-dd')}.csv`, 'text/csv');
};

export const exportTimeTrackingExcel = (entries: TimeEntry[], filename?: string) => {
  // Use tab-separated values for Excel compatibility
  const headers = ['Date', 'User', 'Module', 'Department', 'Project', 'Task', 'Related Record', 'Start Time', 'End Time', 'Duration (mins)', 'Billable', 'Status', 'Notes'];
  const rows = entries.map(e => [
    e.entry_date,
    e.user?.full_name || '',
    e.module_type || 'delivery',
    e.department || '',
    e.project?.project_name || '',
    e.task?.title || '',
    e.related_record_name || '',
    format(new Date(e.start_time), 'yyyy-MM-dd HH:mm'),
    e.end_time ? format(new Date(e.end_time), 'yyyy-MM-dd HH:mm') : 'Running',
    String(e.duration_minutes || 0),
    e.is_billable ? 'Yes' : 'No',
    e.approval_status,
    e.notes || '',
  ]);

  const tsv = [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
  downloadFile(tsv, filename || `time-tracking-${format(new Date(), 'yyyy-MM-dd')}.xlsx`, 'application/vnd.ms-excel');
};

const downloadFile = (content: string, filename: string, type: string) => {
  const blob = new Blob(['\uFEFF' + content], { type: `${type};charset=utf-8;` });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
};
