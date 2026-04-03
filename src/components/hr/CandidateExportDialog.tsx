import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Download } from 'lucide-react';
import { HR_STATUSES, HR_STATUS_LABELS } from '@/hooks/useHRModule';
import { exportToCSV } from '@/lib/exportUtils';
import * as XLSX from 'xlsx';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobOpeningId?: string;
  jobTitle?: string;
}

const CandidateExportDialog: React.FC<Props> = ({ open, onOpenChange, jobOpeningId, jobTitle }) => {
  const { toast } = useToast();
  const [format, setFormat] = useState<'csv' | 'excel'>('csv');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      let query = supabase
        .from('hr_candidates')
        .select('*, job_opening:job_openings(title, department)')
        .order('created_at', { ascending: false });

      if (jobOpeningId) query = query.eq('job_opening_id', jobOpeningId);
      if (statusFilter !== 'all') query = query.eq('recruitment_status', statusFilter);
      if (dateFrom) query = query.gte('created_at', dateFrom);
      if (dateTo) query = query.lte('created_at', `${dateTo}T23:59:59`);

      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) {
        toast({ title: 'No data', description: 'No candidates match the selected filters', variant: 'destructive' });
        setExporting(false);
        return;
      }

      const rows = data.map((c: any) => ({
        'Full Name': c.full_name || '',
        'Email': c.email || '',
        'Phone': c.phone || '',
        'Job Opening': c.job_opening?.title || '',
        'Department': c.job_opening?.department || '',
        'Status': HR_STATUS_LABELS[c.recruitment_status as keyof typeof HR_STATUS_LABELS] || c.recruitment_status,
        'Source': c.source || '',
        'Current Company': c.present_company || '',
        'Current Role': c.present_role || '',
        'Experience (Yrs)': c.experience_years ?? '',
        'Expected Salary': c.expected_salary ?? '',
        'Rating': c.rating ?? '',
        'Interview Date': c.interview_date ? new Date(c.interview_date).toLocaleDateString() : '',
        'Applied On': c.created_at ? new Date(c.created_at).toLocaleDateString() : '',
        'Remarks': c.remarks || '',
      }));

      const filename = jobTitle ? `Candidates_${jobTitle.replace(/\s+/g, '_')}` : 'All_Candidates';

      if (format === 'csv') {
        exportToCSV(rows, filename);
      } else {
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Candidates');
        XLSX.writeFile(wb, `${filename}.xlsx`);
      }

      toast({ title: 'Export complete', description: `${rows.length} candidates exported` });
      onOpenChange(false);
    } catch (err: any) {
      toast({ title: 'Export failed', description: err.message, variant: 'destructive' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Export Candidates{jobTitle ? ` — ${jobTitle}` : ''}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Format</Label>
            <Select value={format} onValueChange={v => setFormat(v as 'csv' | 'excel')}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="excel">Excel (.xlsx)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Status</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {HR_STATUSES.map(s => <SelectItem key={s} value={s}>{HR_STATUS_LABELS[s]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>From Date</Label>
              <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div>
              <Label>To Date</Label>
              <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
          </div>
          <Button onClick={handleExport} disabled={exporting} className="w-full">
            {exporting ? 'Exporting...' : 'Export'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CandidateExportDialog;
