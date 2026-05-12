import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  useClientSubmissions, CLIENT_SUBMISSION_STATUSES, ClientSubmissionStatus,
} from '@/hooks/useHRClientSubmissions';
import { useHRCandidates } from '@/hooks/useHRModule';
import { exportData, ExportFormat } from '@/lib/hr/exportEngine';
import { Download, Search, Send, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const HRClientSubmissionsTab: React.FC = () => {
  const { data: submissions = [], isLoading, update, remove } = useClientSubmissions();
  const { data: candidates = [] } = useHRCandidates();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [clientFilter, setClientFilter] = useState<string>('all');

  const candidateMap = useMemo(() => Object.fromEntries(candidates.map(c => [c.id, c])), [candidates]);
  const clientList = useMemo(() => Array.from(new Set(submissions.map(s => s.client_name).filter(Boolean))).sort(), [submissions]);

  const filtered = useMemo(() => {
    return submissions.filter(s => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (clientFilter !== 'all' && s.client_name !== clientFilter) return false;
      if (search) {
        const cand = candidateMap[s.candidate_id];
        const text = `${cand?.full_name || ''} ${s.client_name} ${s.feedback || ''} ${s.remarks || ''}`.toLowerCase();
        if (!text.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [submissions, search, statusFilter, clientFilter, candidateMap]);

  const stats = useMemo(() => {
    const counts: Record<string, number> = { total: submissions.length };
    CLIENT_SUBMISSION_STATUSES.forEach(s => { counts[s.value] = submissions.filter(x => x.status === s.value).length; });
    return counts;
  }, [submissions]);

  const handleExport = async (fmt: ExportFormat) => {
    await exportData({
      filename: 'client-submissions',
      title: 'Client Submissions',
      format: fmt,
      columns: [
        { key: 'candidate', label: 'Candidate' },
        { key: 'client_name', label: 'Client' },
        { key: 'status', label: 'Status' },
        { key: 'rounds_completed', label: 'Rounds' },
        { key: 'submission_date', label: 'Submitted' },
        { key: 'feedback', label: 'Feedback' },
        { key: 'remarks', label: 'Remarks' },
      ],
      rows: filtered.map(s => ({
        ...s,
        candidate: candidateMap[s.candidate_id]?.full_name || '—',
        submission_date: s.submission_date ? format(parseISO(s.submission_date), 'dd MMM yyyy') : '',
      })),
    });
  };

  return (
    <div className="space-y-4 mt-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
        <KpiCard label="Total" value={stats.total} tone="bg-muted" />
        {CLIENT_SUBMISSION_STATUSES.map(s => (
          <KpiCard key={s.value} label={s.label} value={stats[s.value] || 0} tone={s.color} />
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search candidate, client, feedback…" className="h-9 pl-8 text-xs" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9 w-[160px] text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {CLIENT_SUBMISSION_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={clientFilter} onValueChange={setClientFilter}>
          <SelectTrigger className="h-9 w-[180px] text-xs"><SelectValue placeholder="Client" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            {clientList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={() => handleExport('xlsx')}><Download className="w-3 h-3 mr-1" />Excel</Button>
          <Button size="sm" variant="outline" onClick={() => handleExport('csv')}><Download className="w-3 h-3 mr-1" />CSV</Button>
          <Button size="sm" variant="outline" onClick={() => handleExport('pdf')}><Download className="w-3 h-3 mr-1" />PDF</Button>
        </div>
      </div>

      {/* Table */}
      <Card className="border border-border/50">
        <CardContent className="p-0">
          {isLoading ? (
            <p className="py-12 text-center text-sm text-muted-foreground">Loading submissions…</p>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <Send className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground">No client submissions yet.</p>
              <p className="text-xs text-muted-foreground/70 mt-1">Submit a candidate from the candidate detail panel.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Rounds</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Feedback</TableHead>
                  <TableHead className="w-[60px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(s => {
                  const cand = candidateMap[s.candidate_id];
                  const statusMeta = CLIENT_SUBMISSION_STATUSES.find(x => x.value === s.status);
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{cand?.full_name || '—'}</TableCell>
                      <TableCell>{s.client_name}</TableCell>
                      <TableCell>
                        <Select value={s.status} onValueChange={v => update.mutate({ id: s.id, status: v as ClientSubmissionStatus })}>
                          <SelectTrigger className={cn('h-7 w-[140px] text-[11px] border-0', statusMeta?.color)}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {CLIENT_SUBMISSION_STATUSES.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary" className="text-[10px]">{s.rounds_completed}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {s.submission_date ? format(parseISO(s.submission_date), 'dd MMM yyyy') : '—'}
                      </TableCell>
                      <TableCell className="max-w-[260px] truncate text-muted-foreground" title={s.feedback || ''}>
                        {s.feedback || '—'}
                      </TableCell>
                      <TableCell>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => remove.mutate(s.id)}>
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const KpiCard: React.FC<{ label: string; value: number; tone: string }> = ({ label, value, tone }) => (
  <div className={cn('rounded-md p-2.5 border border-border/40', tone)}>
    <p className="text-lg font-bold leading-none">{value}</p>
    <p className="text-[10px] mt-1 opacity-80">{label}</p>
  </div>
);

export default HRClientSubmissionsTab;
