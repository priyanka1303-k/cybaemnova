import React, { useMemo, useRef, useState } from 'react';
import { useHREmployees } from '@/hooks/useHRModule';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Search, LayoutGrid, Table as TableIcon, Network, MapPin, Mail, Phone,
  CalendarDays, Plane, Laptop, Star, MessageSquare, Building2,
  Plus, Upload, Download, FileSpreadsheet, Settings2,
} from 'lucide-react';
import Employee360Profile from './Employee360Profile';
import EmployeeOnboardingWizard from './EmployeeOnboardingWizard';
import { downloadTemplate, parseImportFile, exportEmployees } from '@/lib/hr/employeeImportExport';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

const initials = (name?: string) => (name || '?').split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase();

const statusTone: Record<string, string> = {
  active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  probation: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  notice_period: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  exited: 'bg-muted text-muted-foreground',
  inactive: 'bg-muted text-muted-foreground',
};

const EmployeeDirectory: React.FC = () => {
  const { data: employees = [], isLoading } = useHREmployees();
  const tenantId = useTenant().tenant?.id;
  const { toast } = useToast();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<'grid' | 'table' | 'org'>('grid');
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('all');
  const [status, setStatus] = useState('all');
  const [profileId, setProfileId] = useState<string | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleImport = async (file: File) => {
    setImporting(true);
    try {
      const rows = await parseImportFile(file);
      if (!rows.length) throw new Error('No rows found in file');
      // Build inserts with duplicate guard on official_email
      const existingEmails = new Set(employees.map((e: any) => (e.official_email || '').toLowerCase()).filter(Boolean));
      const toInsert: any[] = [];
      const skipped: string[] = [];
      for (const r of rows) {
        const email = String(r.official_email || '').toLowerCase().trim();
        if (!email) { skipped.push(`(missing email): ${r.first_name || ''}`); continue; }
        if (existingEmails.has(email)) { skipped.push(email); continue; }
        const fullName = [r.first_name, r.middle_name, r.last_name].filter(Boolean).join(' ').trim();
        toInsert.push({
          tenant_id: tenantId,
          full_name: fullName || email,
          first_name: r.first_name || null,
          middle_name: r.middle_name || null,
          last_name: r.last_name || null,
          preferred_name: r.preferred_name || null,
          employee_code: r.employee_code || null,
          gender: r.gender || null,
          date_of_birth: r.date_of_birth || null,
          blood_group: r.blood_group || null,
          marital_status: r.marital_status || null,
          nationality: r.nationality || null,
          email: r.email || null,
          official_email: email,
          personal_mobile: r.personal_mobile || null,
          emergency_contact: r.emergency_contact || null,
          branch: r.branch || null,
          business_unit: r.business_unit || null,
          department: r.department || null,
          team: r.team || null,
          designation: r.designation || null,
          job_role: r.job_role || null,
          employee_type: r.employee_type || 'permanent',
          employment_status: r.employment_status || 'active',
          work_location: r.work_location || null,
          joining_date: r.joining_date || null,
          probation_end_date: r.probation_end_date || null,
          confirmation_date: r.confirmation_date || null,
          ctc: r.ctc ? Number(r.ctc) : null,
          gross_salary: r.gross_salary ? Number(r.gross_salary) : null,
          basic_salary: r.basic_salary ? Number(r.basic_salary) : null,
          allowances: r.allowances ? Number(r.allowances) : null,
          pf_amount: r.pf_amount ? Number(r.pf_amount) : null,
          esic_amount: r.esic_amount ? Number(r.esic_amount) : null,
          professional_tax: r.professional_tax ? Number(r.professional_tax) : null,
          uan_number: r.uan_number || null,
          onboarding_status: 'pending_hr',
          provisioning_status: 'pending',
        });
      }
      if (!toInsert.length) {
        toast({ title: 'Nothing to import', description: `Skipped ${skipped.length} rows (duplicates or missing email)`, variant: 'destructive' });
        return;
      }
      const { error } = await supabase.from('hr_employees').insert(toInsert as any);
      if (error) throw error;
      qc.invalidateQueries({ queryKey: ['hr_employees'] });
      toast({
        title: `Imported ${toInsert.length} employees`,
        description: skipped.length ? `Skipped ${skipped.length} (duplicate/invalid)` : 'All rows imported',
      });
    } catch (e: any) {
      toast({ title: 'Import failed', description: e.message, variant: 'destructive' });
    } finally { setImporting(false); }
  };

  const departments = useMemo(
    () => Array.from(new Set(employees.map((e: any) => e.department).filter(Boolean))).sort() as string[],
    [employees],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return employees.filter((e: any) => {
      if (dept !== 'all' && e.department !== dept) return false;
      if (status !== 'all' && e.employment_status !== status) return false;
      if (!q) return true;
      return [e.full_name, e.employee_code, e.email, e.official_email, e.designation, e.department]
        .filter(Boolean).some((s: string) => s.toLowerCase().includes(q));
    });
  }, [employees, search, dept, status]);

  // Org view: group by manager
  const orgGroups = useMemo(() => {
    const groups: Record<string, any[]> = {};
    filtered.forEach((e: any) => {
      const key = e.reporting_manager || 'Leadership';
      (groups[key] ||= []).push(e);
    });
    return Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  }, [filtered]);

  return (
    <div className="space-y-4 mt-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, email, designation..."
            className="pl-8 h-9"
          />
        </div>
        <Select value={dept} onValueChange={setDept}>
          <SelectTrigger className="w-44 h-9"><SelectValue placeholder="Department" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-36 h-9"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="resigned">Resigned</SelectItem>
          </SelectContent>
        </Select>

        <Tabs value={view} onValueChange={(v) => setView(v as any)}>
          <TabsList className="h-9">
            <TabsTrigger value="grid" className="gap-1.5 text-xs"><LayoutGrid className="h-3.5 w-3.5" />Grid</TabsTrigger>
            <TabsTrigger value="table" className="gap-1.5 text-xs"><TableIcon className="h-3.5 w-3.5" />Table</TabsTrigger>
            <TabsTrigger value="org" className="gap-1.5 text-xs"><Network className="h-3.5 w-3.5" />Org</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Action buttons */}
        <div className="flex items-center gap-1.5 ml-auto">
          <Button size="sm" className="h-9 gap-1.5" onClick={() => setWizardOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Employee
          </Button>
          <input
            ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden"
            onChange={(ev) => { const f = ev.target.files?.[0]; if (f) handleImport(f); ev.target.value = ''; }}
          />
          <Button size="sm" variant="outline" className="h-9 gap-1.5"
            onClick={() => fileRef.current?.click()} disabled={importing}>
            <Upload className="h-3.5 w-3.5" /> Import
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" className="h-9 gap-1.5">
                <Download className="h-3.5 w-3.5" /> Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => exportEmployees(filtered, 'xlsx')}>Excel (.xlsx)</DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportEmployees(filtered, 'csv')}>CSV</DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportEmployees(filtered, 'json')}>JSON</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={downloadTemplate}>
                <FileSpreadsheet className="h-3.5 w-3.5 mr-2" /> Download Import Template
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="text-xs text-muted-foreground">
        Showing <strong className="text-foreground">{filtered.length}</strong> of {employees.length} employees
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground py-8 text-center">Loading workforce...</p>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No employees match your filters</CardContent></Card>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map((e: any) => (
            <Card
              key={e.id}
              className="border border-border/50 hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group overflow-hidden"
              onClick={() => setProfileId(e.id)}
            >
              <div className="h-12 bg-gradient-to-br from-primary/15 via-primary/5 to-transparent" />
              <CardContent className="p-4 -mt-8">
                <div className="flex items-start justify-between gap-2">
                  <Avatar className="h-14 w-14 ring-2 ring-background shadow">
                    <AvatarImage src={e.photo_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">{initials(e.full_name)}</AvatarFallback>
                  </Avatar>
                  <Badge variant="outline" className={statusTone[e.employment_status] || ''}>{e.employment_status}</Badge>
                </div>
                <div className="mt-3 min-w-0">
                  <p className="font-semibold text-sm truncate">{e.full_name}</p>
                  <p className="text-xs text-muted-foreground truncate">{e.designation || '—'}</p>
                </div>
                <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                  {e.department && <div className="flex items-center gap-1.5"><Building2 className="h-3 w-3" />{e.department}</div>}
                  {e.branch && <div className="flex items-center gap-1.5"><MapPin className="h-3 w-3" />{e.branch}</div>}
                  {e.reporting_manager && <div className="truncate">↗ {e.reporting_manager}</div>}
                </div>
                {/* Quick actions */}
                <div className="mt-3 pt-3 border-t border-border/40 flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                  {[
                    { Icon: CalendarDays, label: 'Attendance' },
                    { Icon: Plane, label: 'Leave' },
                    { Icon: Laptop, label: 'Assets' },
                    { Icon: Star, label: 'Performance' },
                    { Icon: MessageSquare, label: 'Message' },
                  ].map(({ Icon, label }) => (
                    <Button
                      key={label}
                      size="xs"
                      variant="ghost"
                      className="h-6 w-6 p-0"
                      title={label}
                      onClick={(ev) => { ev.stopPropagation(); setProfileId(e.id); }}
                    >
                      <Icon className="h-3 w-3" />
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : view === 'table' ? (
        <Card className="border border-border/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left p-3 font-medium">Employee</th>
                  <th className="text-left p-3 font-medium">Code</th>
                  <th className="text-left p-3 font-medium">Designation</th>
                  <th className="text-left p-3 font-medium">Department</th>
                  <th className="text-left p-3 font-medium">Manager</th>
                  <th className="text-left p-3 font-medium">Status</th>
                  <th className="text-right p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e: any) => (
                  <tr
                    key={e.id}
                    className="border-t hover:bg-muted/30 cursor-pointer"
                    onClick={() => setProfileId(e.id)}
                  >
                    <td className="p-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="h-8 w-8"><AvatarImage src={e.photo_url || undefined} /><AvatarFallback className="text-[10px]">{initials(e.full_name)}</AvatarFallback></Avatar>
                        <div className="min-w-0">
                          <div className="font-medium truncate">{e.full_name}</div>
                          <div className="text-[11px] text-muted-foreground truncate flex items-center gap-2">
                            {e.official_email && <span className="flex items-center gap-0.5"><Mail className="h-2.5 w-2.5" />{e.official_email}</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-xs">{e.employee_code || '—'}</td>
                    <td className="p-3 text-xs">{e.designation || '—'}</td>
                    <td className="p-3 text-xs">{e.department || '—'}</td>
                    <td className="p-3 text-xs">{e.reporting_manager || '—'}</td>
                    <td className="p-3"><Badge variant="outline" className={statusTone[e.employment_status] || ''}>{e.employment_status}</Badge></td>
                    <td className="p-3 text-right">
                      <Button size="xs" variant="ghost" onClick={(ev) => { ev.stopPropagation(); setProfileId(e.id); }}>Open</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {orgGroups.map(([manager, team]) => (
            <Card key={manager} className="border border-border/50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wide">Reports to</div>
                    <div className="font-semibold text-sm flex items-center gap-2"><Network className="h-3.5 w-3.5" />{manager}</div>
                  </div>
                  <Badge variant="secondary">{team.length} {team.length === 1 ? 'member' : 'members'}</Badge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                  {team.map((e) => (
                    <button
                      key={e.id}
                      onClick={() => setProfileId(e.id)}
                      className="flex items-center gap-2 p-2 rounded-md border border-border/40 hover:bg-muted/40 hover:border-primary/30 transition text-left"
                    >
                      <Avatar className="h-8 w-8"><AvatarImage src={e.photo_url || undefined} /><AvatarFallback className="text-[10px]">{initials(e.full_name)}</AvatarFallback></Avatar>
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">{e.full_name}</div>
                        <div className="text-[10px] text-muted-foreground truncate">{e.designation || '—'}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Employee360Profile employeeId={profileId} open={!!profileId} onClose={() => setProfileId(null)} />
      <EmployeeOnboardingWizard open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
};

export default EmployeeDirectory;
