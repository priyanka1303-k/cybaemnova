import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Download } from 'lucide-react';
import { exportToCSV } from '@/lib/exportUtils';
import * as XLSX from 'xlsx';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const JobOpeningExportDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { toast } = useToast();
  const [format, setFormat] = useState<'csv' | 'excel'>('csv');
  const [statusFilter, setStatusFilter] = useState('all');
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      let query = supabase
        .from('job_openings')
        .select('*')
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') query = query.eq('status', statusFilter);

      const { data: openings, error } = await query;
      if (error) throw error;
      if (!openings || openings.length === 0) {
        toast({ title: 'No data', description: 'No job openings match the selected filters', variant: 'destructive' });
        setExporting(false);
        return;
      }

      // Fetch candidate counts per job opening
      const ids = openings.map(o => o.id);
      const { data: candidates } = await supabase
        .from('hr_candidates')
        .select('job_opening_id')
        .in('job_opening_id', ids);

      const countMap: Record<string, number> = {};
      (candidates || []).forEach((c: any) => {
        countMap[c.job_opening_id] = (countMap[c.job_opening_id] || 0) + 1;
      });

      const rows = openings.map((o: any) => ({
        'Job Title': o.title || '',
        'Department': o.department || '',
        'Location': o.location || '',
        'Client': o.client_name || '',
        'Positions': o.positions_count || 1,
        'Status': o.status || '',
        'Priority': o.priority || 'medium',
        'Experience Min': o.experience_min ?? '',
        'Experience Max': o.experience_max ?? '',
        'Salary Min': o.salary_min ?? '',
        'Salary Max': o.salary_max ?? '',
        'Required Skills': o.required_skills || '',
        'Candidates': countMap[o.id] || 0,
        'Created At': o.created_at ? new Date(o.created_at).toLocaleDateString() : '',
        'Description': o.description || '',
      }));

      if (format === 'csv') {
        exportToCSV(rows, 'Job_Openings');
      } else {
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Job Openings');
        XLSX.writeFile(wb, 'Job_Openings.xlsx');
      }

      toast({ title: 'Export complete', description: `${rows.length} job openings exported` });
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
            <Download className="w-5 h-5" />Export Job Openings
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
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="on_hold">On Hold</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleExport} disabled={exporting} className="w-full">
            {exporting ? 'Exporting...' : 'Export'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default JobOpeningExportDialog;
