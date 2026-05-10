import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Calendar, Clock, Users, MapPin } from 'lucide-react';

export default function AttendanceReports() {
  const { tenantId } = useTenantFilter();
  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['attendance-report', tenantId, from, to],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('technician_attendance')
        .select('*')
        .gte('attendance_date', from)
        .lte('attendance_date', to)
        .order('attendance_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const userIds = useMemo(() => Array.from(new Set(rows.map((r: any) => r.user_id))), [rows]);
  const { data: profiles = [] } = useQuery({
    queryKey: ['attendance-profiles', userIds.join(',')],
    enabled: userIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, email').in('id', userIds);
      return data || [];
    },
  });
  const nameOf = (id: string) => {
    const p: any = profiles.find((x: any) => x.id === id);
    return p?.full_name || p?.email || id.slice(0, 8);
  };

  const totals = useMemo(() => {
    const totalMin = rows.reduce((s: number, r: any) => s + (r.work_minutes || 0), 0);
    const present = rows.filter((r: any) => r.check_in_at).length;
    const techs = new Set(rows.map((r: any) => r.user_id)).size;
    return { hours: Math.round(totalMin / 6) / 10, present, techs };
  }, [rows]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Technician Attendance</h1>
        <p className="text-sm text-muted-foreground">Mobile check-ins, hours worked and field presence.</p>
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs text-muted-foreground">From</label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40"/>
        </div>
        <div>
          <label className="text-xs text-muted-foreground">To</label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40"/>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-4 flex items-center gap-3">
          <div className="size-10 rounded-lg bg-indigo-100 grid place-items-center"><Users className="size-5 text-indigo-600"/></div>
          <div><div className="text-2xl font-bold">{totals.techs}</div><div className="text-xs text-muted-foreground">Active technicians</div></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center gap-3">
          <div className="size-10 rounded-lg bg-emerald-100 grid place-items-center"><Calendar className="size-5 text-emerald-600"/></div>
          <div><div className="text-2xl font-bold">{totals.present}</div><div className="text-xs text-muted-foreground">Check-ins in period</div></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center gap-3">
          <div className="size-10 rounded-lg bg-purple-100 grid place-items-center"><Clock className="size-5 text-purple-600"/></div>
          <div><div className="text-2xl font-bold">{totals.hours}h</div><div className="text-xs text-muted-foreground">Total work hours</div></div>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Attendance log</CardTitle></CardHeader>
        <CardContent>
          {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}
          {!isLoading && rows.length === 0 && <div className="text-sm text-muted-foreground">No attendance records in this period.</div>}
          {rows.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Technician</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead>Check-out</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Geo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r: any) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.attendance_date}</TableCell>
                    <TableCell>{nameOf(r.user_id)}</TableCell>
                    <TableCell>{r.check_in_at ? new Date(r.check_in_at).toLocaleTimeString() : '—'}</TableCell>
                    <TableCell>{r.check_out_at ? new Date(r.check_out_at).toLocaleTimeString() : <Badge variant="outline">Open</Badge>}</TableCell>
                    <TableCell>{r.work_minutes ? (r.work_minutes / 60).toFixed(1) + 'h' : '—'}</TableCell>
                    <TableCell>
                      {r.check_in_lat
                        ? <span className="text-xs flex items-center gap-1 text-muted-foreground"><MapPin className="size-3"/>{r.check_in_lat.toFixed(3)}, {r.check_in_lng?.toFixed(3)}</span>
                        : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
