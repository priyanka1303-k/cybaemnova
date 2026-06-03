import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';

const sb: any = supabase;

interface Props {
  employeeId: string | null;
  open: boolean;
  onClose: () => void;
}

const Row: React.FC<{ label: string; value?: React.ReactNode }> = ({ label, value }) => (
  <div className="flex justify-between py-1.5 border-b last:border-0 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium text-right">{value || '—'}</span>
  </div>
);

const EmptyTab: React.FC<{ text: string }> = ({ text }) => (
  <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">{text}</CardContent></Card>
);

const UnifiedEmployeeProfile: React.FC<Props> = ({ employeeId, open, onClose }) => {
  const { data: emp, isLoading } = useQuery({
    queryKey: ['hr_employee', employeeId],
    queryFn: async () => {
      if (!employeeId) return null;
      const { data, error } = await sb.from('hr_employees').select('*').eq('id', employeeId).single();
      if (error) throw error;
      return data;
    },
    enabled: !!employeeId,
  });

  const { data: attendance = [] } = useQuery({
    queryKey: ['hr_attendance_emp', employeeId],
    queryFn: async () => {
      const { data } = await sb.from('hr_attendance').select('*').eq('employee_id', employeeId)
        .order('attendance_date', { ascending: false }).limit(30);
      return data || [];
    },
    enabled: !!employeeId,
  });

  const { data: leaves = [] } = useQuery({
    queryKey: ['hr_leave_emp', employeeId],
    queryFn: async () => {
      const { data } = await sb.from('hr_leave_requests').select('*').eq('employee_id', employeeId)
        .order('created_at', { ascending: false }).limit(20);
      return data || [];
    },
    enabled: !!employeeId,
  });

  const { data: assets = [] } = useQuery({
    queryKey: ['assets_emp', employeeId],
    queryFn: async () => {
      const { data } = await sb.from('assets').select('id,name,asset_tag,status').eq('assigned_to', employeeId).limit(50);
      return data || [];
    },
    enabled: !!employeeId,
  });

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{emp?.full_name || 'Employee Profile'}</SheetTitle>
        </SheetHeader>
        {isLoading || !emp ? (
          <div className="space-y-2 mt-4"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap gap-2">
              {emp.employee_code && <Badge variant="outline">{emp.employee_code}</Badge>}
              <Badge>{emp.employment_status || 'active'}</Badge>
              {emp.source && <Badge variant="secondary">source: {emp.source}</Badge>}
              {emp.zoho_employee_id && <Badge variant="secondary">Zoho linked</Badge>}
            </div>
            <Tabs defaultValue="personal">
              <TabsList className="flex flex-wrap h-auto">
                <TabsTrigger value="personal">Personal</TabsTrigger>
                <TabsTrigger value="employment">Employment</TabsTrigger>
                <TabsTrigger value="attendance">Attendance</TabsTrigger>
                <TabsTrigger value="leave">Leave</TabsTrigger>
                <TabsTrigger value="assets">Assets</TabsTrigger>
              </TabsList>
              <TabsContent value="personal">
                <Card><CardContent className="pt-4">
                  <Row label="Full Name" value={emp.full_name} />
                  <Row label="Email" value={emp.email} />
                  <Row label="Official Email" value={emp.official_email} />
                  <Row label="Phone" value={emp.phone} />
                  <Row label="PAN" value={emp.pan} />
                  <Row label="Aadhaar" value={emp.aadhaar} />
                </CardContent></Card>
              </TabsContent>
              <TabsContent value="employment">
                <Card><CardContent className="pt-4">
                  <Row label="Employee Code" value={emp.employee_code} />
                  <Row label="Department" value={emp.department} />
                  <Row label="Designation" value={emp.designation} />
                  <Row label="Joining Date" value={emp.joining_date && format(new Date(emp.joining_date), 'dd MMM yyyy')} />
                  <Row label="Lifecycle Stage" value={emp.lifecycle_stage} />
                  <Row label="Status" value={emp.employment_status} />
                </CardContent></Card>
              </TabsContent>
              <TabsContent value="attendance">
                {attendance.length === 0 ? <EmptyTab text="No attendance records" /> : (
                  <Card><CardContent className="pt-4 space-y-1">
                    {attendance.map((a: any) => (
                      <div key={a.id} className="flex justify-between text-sm py-1 border-b last:border-0">
                        <span>{a.attendance_date}</span>
                        <span className="text-muted-foreground">{a.status} {a.total_hours ? `· ${a.total_hours}h` : ''}</span>
                      </div>
                    ))}
                  </CardContent></Card>
                )}
              </TabsContent>
              <TabsContent value="leave">
                {leaves.length === 0 ? <EmptyTab text="No leave requests" /> : (
                  <Card><CardContent className="pt-4 space-y-1">
                    {leaves.map((l: any) => (
                      <div key={l.id} className="flex justify-between text-sm py-1 border-b last:border-0">
                        <span>{l.from_date} → {l.to_date} ({l.total_days}d)</span>
                        <Badge variant="outline">{l.status}</Badge>
                      </div>
                    ))}
                  </CardContent></Card>
                )}
              </TabsContent>
              <TabsContent value="assets">
                {assets.length === 0 ? <EmptyTab text="No assigned assets" /> : (
                  <Card><CardContent className="pt-4 space-y-1">
                    {assets.map((a: any) => (
                      <div key={a.id} className="flex justify-between text-sm py-1 border-b last:border-0">
                        <span>{a.name} {a.asset_tag && <span className="text-muted-foreground">· {a.asset_tag}</span>}</span>
                        <Badge variant="outline">{a.status}</Badge>
                      </div>
                    ))}
                  </CardContent></Card>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default UnifiedEmployeeProfile;
