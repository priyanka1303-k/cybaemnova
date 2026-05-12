import React, { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useHRCandidates, useJobOpenings, useHRInterviews, HR_STATUS_LABELS } from '@/hooks/useHRModule';
import { exportData, ExportFormat } from '@/lib/hr/exportEngine';
import { format, parseISO, isAfter, isBefore } from 'date-fns';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';

type Dataset = 'candidates' | 'openings' | 'interviews';

interface Props { open: boolean; onOpenChange: (v: boolean) => void; }

const CANDIDATE_FIELDS = [
  { key: 'full_name', label: 'Full Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'present_company', label: 'Current Company' },
  { key: 'present_role', label: 'Current Role' },
  { key: 'experience_years', label: 'Experience (yrs)' },
  { key: 'expected_salary', label: 'Expected Salary' },
  { key: 'recruitment_status_label', label: 'Status' },
  { key: 'source', label: 'Source' },
  { key: 'rating', label: 'Rating' },
  { key: 'created_at_fmt', label: 'Created' },
];

const OPENING_FIELDS = [
  { key: 'title', label: 'Job Title' },
  { key: 'department', label: 'Department' },
  { key: 'client_name', label: 'Client' },
  { key: 'location', label: 'Location' },
  { key: 'positions_count', label: 'Positions' },
  { key: 'priority', label: 'Priority' },
  { key: 'status', label: 'Status' },
  { key: 'salary_min', label: 'Salary Min' },
  { key: 'salary_max', label: 'Salary Max' },
  { key: 'created_at_fmt', label: 'Created' },
];

const INTERVIEW_FIELDS = [
  { key: 'candidate_name', label: 'Candidate' },
  { key: 'job_title', label: 'Job' },
  { key: 'interview_type', label: 'Type' },
  { key: 'interview_date_fmt', label: 'Date' },
  { key: 'interviewer_name', label: 'Interviewer' },
  { key: 'status', label: 'Status' },
];

const HRReportExportDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { data: candidates = [] } = useHRCandidates();
  const { data: openings = [] } = useJobOpenings();
  const { data: interviews = [] } = useHRInterviews();

  const [dataset, setDataset] = useState<Dataset>('candidates');
  const [fmt, setFmt] = useState<ExportFormat>('xlsx');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set(CANDIDATE_FIELDS.map(f => f.key)));

  const fieldDefs = dataset === 'candidates' ? CANDIDATE_FIELDS
    : dataset === 'openings' ? OPENING_FIELDS : INTERVIEW_FIELDS;

  React.useEffect(() => {
    setSelected(new Set(fieldDefs.map(f => f.key)));
  }, [dataset]);

  const rows = useMemo(() => {
    const inRange = (d?: string | null) => {
      if (!d) return true;
      const dt = parseISO(d);
      if (from && isBefore(dt, parseISO(from))) return false;
      if (to && isAfter(dt, parseISO(to))) return false;
      return true;
    };
    if (dataset === 'candidates') {
      return candidates.filter(c => inRange(c.created_at)).map(c => ({
        ...c,
        recruitment_status_label: HR_STATUS_LABELS[c.recruitment_status] || c.recruitment_status,
        created_at_fmt: c.created_at ? format(parseISO(c.created_at), 'dd MMM yyyy') : '',
      }));
    }
    if (dataset === 'openings') {
      return openings.filter(o => inRange(o.created_at)).map(o => ({
        ...o,
        created_at_fmt: o.created_at ? format(parseISO(o.created_at), 'dd MMM yyyy') : '',
      }));
    }
    return interviews.filter(i => inRange(i.interview_date)).map(i => ({
      ...i,
      candidate_name: (i.candidate as any)?.full_name || '',
      job_title: (i.job_opening as any)?.title || '',
      interview_date_fmt: i.interview_date ? format(parseISO(i.interview_date), 'dd MMM yyyy HH:mm') : '',
    }));
  }, [dataset, candidates, openings, interviews, from, to]);

  const handleExport = async () => {
    const cols = fieldDefs.filter(f => selected.has(f.key));
    await exportData({
      filename: `hr-${dataset}`,
      title: `HR ${dataset.charAt(0).toUpperCase() + dataset.slice(1)} Report`,
      format: fmt,
      columns: cols,
      rows,
    });
    onOpenChange(false);
  };

  const toggle = (k: string) => {
    const n = new Set(selected);
    n.has(k) ? n.delete(k) : n.add(k);
    setSelected(n);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><FileSpreadsheet className="w-4 h-4" />Export Report</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-xs">Dataset</Label>
            <Select value={dataset} onValueChange={v => setDataset(v as Dataset)}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="candidates">Candidates</SelectItem>
                <SelectItem value="openings">Job Openings</SelectItem>
                <SelectItem value="interviews">Interviews</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Format</Label>
            <Select value={fmt} onValueChange={v => setFmt(v as ExportFormat)}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="xlsx">Excel (.xlsx)</SelectItem>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="pdf">PDF (branded)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">From date</Label>
            <Input type="date" className="h-9" value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">To date</Label>
            <Input type="date" className="h-9" value={to} onChange={e => setTo(e.target.value)} />
          </div>
        </div>
        <div>
          <Label className="text-xs">Columns ({selected.size}/{fieldDefs.length})</Label>
          <div className="grid grid-cols-3 gap-1.5 mt-2 max-h-48 overflow-y-auto p-2 border rounded-md">
            {fieldDefs.map(f => (
              <label key={f.key} className="flex items-center gap-1.5 text-xs cursor-pointer">
                <Checkbox checked={selected.has(f.key)} onCheckedChange={() => toggle(f.key)} />
                {f.label}
              </label>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
            <FileText className="w-3 h-3" /> {rows.length} record(s) match current filters.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleExport} disabled={selected.size === 0 || rows.length === 0}>
            <Download className="w-3.5 h-3.5 mr-1.5" />Download
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default HRReportExportDialog;
