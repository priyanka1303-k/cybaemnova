import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Copy, CheckCircle2 } from 'lucide-react';

interface Props { open: boolean; onClose: () => void; }

const NOVA_MODULES = [
  'CRM','Sales','Projects','HR','Payroll','Attendance','ITSM',
  'Helpdesk','Finance','Inventory','Marketing','Cloud Management','Reports','Admin Panel',
];
const ROLES = [
  { v: 'admin', l: 'System Administrator' },
  { v: 'hr_manager', l: 'HR Manager' },
  { v: 'sales_executive', l: 'Sales Executive' },
  { v: 'sales_manager', l: 'Sales Manager' },
  { v: 'finance_manager', l: 'Finance Manager' },
  { v: 'project_manager', l: 'Project Manager' },
  { v: 'engineer', l: 'Engineer' },
  { v: 'cloud_engineer', l: 'Cloud Engineer' },
  { v: 'marketing_executive', l: 'Marketing Executive' },
  { v: 'department_head', l: 'Department Head' },
  { v: 'ceo', l: 'CEO' },
  { v: 'employee', l: 'Employee (default)' },
];

const STEPS = [
  ['basic', 'Basic'],
  ['org', 'Organization'],
  ['login', 'Login'],
  ['roles', 'Roles'],
  ['docs', 'Documents'],
  ['salary', 'Salary'],
  ['assets', 'Assets'],
  ['modules', 'Modules'],
  ['approval', 'Approval'],
] as const;

const genTemp = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
  const a = new Uint8Array(12); crypto.getRandomValues(a);
  return Array.from(a, v => chars[v % chars.length]).join('');
};

const EmployeeOnboardingWizard: React.FC<Props> = ({ open, onClose }) => {
  const { user } = useAuth();
  const tenantId = useTenant().tenant?.id;
  const { toast } = useToast();
  const qc = useQueryClient();
  const [step, setStep] = useState<string>('basic');
  const [saving, setSaving] = useState(false);
  const [tempPwdShown, setTempPwdShown] = useState<string | null>(null);

  const [f, setF] = useState<any>({
    // basic
    employee_code: '', first_name: '', middle_name: '', last_name: '',
    preferred_name: '', gender: '', date_of_birth: '', blood_group: '',
    marital_status: '', nationality: 'Indian', email: '', personal_mobile: '',
    emergency_contact: '', photo_url: '',
    // org
    company_id: '', branch: '', business_unit: '', department: '', team: '',
    designation: '', job_role: '', reporting_manager_id: '', dept_head_id: '',
    employee_type: 'permanent', employment_status: 'active', work_location: '',
    shift_id: '', joining_date: new Date().toISOString().slice(0,10),
    probation_end_date: '', confirmation_date: '',
    // login
    username: '', official_email: '', provision_mode: 'magic_link',
    role: 'employee', default_dashboard: 'unified',
    default_language: 'en', time_zone: 'Asia/Kolkata',
    // roles
    role_assignments: [] as string[],
    // docs (just placeholder list, real uploads via Employee360Profile)
    // salary
    ctc: '', gross_salary: '', basic_salary: '', allowances: '',
    pf_amount: '', esic_amount: '', professional_tax: '', uan_number: '',
    bank_name: '', bank_account: '', bank_ifsc: '',
    // assets
    assigned_assets: [] as string[],
    // modules
    module_access: [] as string[],
    // approval
    onboarding_status: 'pending_hr',
    send_welcome: true,
  });

  const upd = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));

  const fullName = [f.first_name, f.middle_name, f.last_name].filter(Boolean).join(' ').trim();

  const submit = async () => {
    if (!fullName || !f.official_email) {
      toast({ title: 'Full name and official email are required', variant: 'destructive' });
      setStep('basic'); return;
    }
    setSaving(true);
    try {
      const payload: any = {
        tenant_id: tenantId,
        created_by: user?.id,
        full_name: fullName,
        first_name: f.first_name,
        middle_name: f.middle_name || null,
        last_name: f.last_name || null,
        preferred_name: f.preferred_name || null,
        employee_code: f.employee_code || null,
        gender: f.gender || null,
        date_of_birth: f.date_of_birth || null,
        blood_group: f.blood_group || null,
        marital_status: f.marital_status || null,
        nationality: f.nationality || null,
        email: f.email || null,
        official_email: f.official_email.toLowerCase(),
        personal_mobile: f.personal_mobile || null,
        emergency_contact: f.emergency_contact || null,
        photo_url: f.photo_url || null,
        company_id: f.company_id || null,
        branch: f.branch || null,
        business_unit: f.business_unit || null,
        department: f.department || null,
        team: f.team || null,
        designation: f.designation || null,
        job_role: f.job_role || null,
        reporting_manager_id: f.reporting_manager_id || null,
        dept_head_id: f.dept_head_id || null,
        employee_type: f.employee_type,
        employment_status: f.employment_status,
        work_location: f.work_location || null,
        shift_id: f.shift_id || null,
        joining_date: f.joining_date || null,
        probation_end_date: f.probation_end_date || null,
        confirmation_date: f.confirmation_date || null,
        username: f.username || f.official_email.split('@')[0],
        default_dashboard: f.default_dashboard,
        default_language: f.default_language,
        time_zone: f.time_zone,
        role_assignments: f.role_assignments,
        module_access: f.module_access,
        ctc: f.ctc ? Number(f.ctc) : null,
        gross_salary: f.gross_salary ? Number(f.gross_salary) : null,
        basic_salary: f.basic_salary ? Number(f.basic_salary) : null,
        allowances: f.allowances ? Number(f.allowances) : null,
        pf_amount: f.pf_amount ? Number(f.pf_amount) : null,
        esic_amount: f.esic_amount ? Number(f.esic_amount) : null,
        professional_tax: f.professional_tax ? Number(f.professional_tax) : null,
        uan_number: f.uan_number || null,
        bank_details: (f.bank_name || f.bank_account)
          ? { bank_name: f.bank_name, account: f.bank_account, ifsc: f.bank_ifsc }
          : null,
        assigned_assets: f.assigned_assets,
        onboarding_status: f.onboarding_status,
        provision_mode: f.provision_mode,
        provisioning_status: 'pending',
      };

      const { data: emp, error } = await supabase
        .from('hr_employees').insert([payload]).select('id').single();
      if (error) throw error;

      // Auto-provision when status is "pending_it" or "active"
      if (['pending_it', 'active'].includes(f.onboarding_status)) {
        const { data: prov, error: pErr } = await supabase.functions.invoke('hr-employee-provision', {
          body: {
            employee_id: emp.id,
            mode: f.provision_mode,
            role: f.role || 'employee',
            send_welcome_email: f.send_welcome,
          },
        });
        if (pErr) throw pErr;
        if (prov?.temp_password) setTempPwdShown(prov.temp_password);
      }

      qc.invalidateQueries({ queryKey: ['hr_employees'] });
      toast({ title: 'Employee onboarded', description: fullName });
      if (!tempPwdShown && !['pending_it','active'].includes(f.onboarding_status)) {
        onClose();
      } else if (f.provision_mode === 'magic_link') {
        onClose();
      }
    } catch (e: any) {
      toast({ title: 'Onboarding failed', description: e.message, variant: 'destructive' });
    } finally { setSaving(false); }
  };

  const idx = STEPS.findIndex(s => s[0] === step);
  const next = () => setStep(STEPS[Math.min(STEPS.length - 1, idx + 1)][0]);
  const prev = () => setStep(STEPS[Math.max(0, idx - 1)][0]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Onboard Employee</DialogTitle>
        </DialogHeader>

        {tempPwdShown ? (
          <div className="space-y-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
            <p className="font-medium">Account created for {fullName}</p>
            <p className="text-sm text-muted-foreground">
              Share this temporary password with the employee. They must reset on first login.
              <strong className="block mt-1">This password will not be shown again.</strong>
            </p>
            <div className="flex items-center justify-center gap-2">
              <code className="px-3 py-2 bg-muted rounded font-mono text-sm">{tempPwdShown}</code>
              <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(tempPwdShown)}>
                <Copy className="h-3.5 w-3.5 mr-1" />Copy
              </Button>
            </div>
            <Button onClick={() => { setTempPwdShown(null); onClose(); }}>Done</Button>
          </div>
        ) : (
          <>
            <Tabs value={step} onValueChange={setStep}>
              <TabsList className="grid grid-cols-9 h-auto">
                {STEPS.map(([k, l], i) => (
                  <TabsTrigger key={k} value={k} className="text-[11px] flex-col py-2">
                    <span className="text-[10px] opacity-60">{i + 1}</span>{l}
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="basic" className="space-y-3 pt-4">
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Employee Code"><Input value={f.employee_code} onChange={e => upd('employee_code', e.target.value)} placeholder="Auto / Manual" /></Field>
                  <Field label="First Name *"><Input value={f.first_name} onChange={e => upd('first_name', e.target.value)} /></Field>
                  <Field label="Middle Name"><Input value={f.middle_name} onChange={e => upd('middle_name', e.target.value)} /></Field>
                  <Field label="Last Name"><Input value={f.last_name} onChange={e => upd('last_name', e.target.value)} /></Field>
                  <Field label="Display Name"><Input value={f.preferred_name} onChange={e => upd('preferred_name', e.target.value)} /></Field>
                  <Field label="Gender">
                    <Select value={f.gender} onValueChange={v => upd('gender', v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {['male','female','other','prefer_not_to_say'].map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Date of Birth"><Input type="date" value={f.date_of_birth} onChange={e => upd('date_of_birth', e.target.value)} /></Field>
                  <Field label="Blood Group"><Input value={f.blood_group} onChange={e => upd('blood_group', e.target.value)} placeholder="e.g. O+" /></Field>
                  <Field label="Marital Status">
                    <Select value={f.marital_status} onValueChange={v => upd('marital_status', v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {['single','married','divorced','widowed'].map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Nationality"><Input value={f.nationality} onChange={e => upd('nationality', e.target.value)} /></Field>
                  <Field label="Personal Email"><Input type="email" value={f.email} onChange={e => upd('email', e.target.value)} /></Field>
                  <Field label="Mobile"><Input value={f.personal_mobile} onChange={e => upd('personal_mobile', e.target.value)} /></Field>
                  <Field label="Emergency Contact" colSpan={2}><Input value={f.emergency_contact} onChange={e => upd('emergency_contact', e.target.value)} placeholder="Name & phone" /></Field>
                  <Field label="Profile Photo URL"><Input value={f.photo_url} onChange={e => upd('photo_url', e.target.value)} /></Field>
                </div>
              </TabsContent>

              <TabsContent value="org" className="space-y-3 pt-4">
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Branch"><Input value={f.branch} onChange={e => upd('branch', e.target.value)} /></Field>
                  <Field label="Business Unit"><Input value={f.business_unit} onChange={e => upd('business_unit', e.target.value)} /></Field>
                  <Field label="Department"><Input value={f.department} onChange={e => upd('department', e.target.value)} /></Field>
                  <Field label="Team"><Input value={f.team} onChange={e => upd('team', e.target.value)} /></Field>
                  <Field label="Designation"><Input value={f.designation} onChange={e => upd('designation', e.target.value)} /></Field>
                  <Field label="Job Role"><Input value={f.job_role} onChange={e => upd('job_role', e.target.value)} /></Field>
                  <Field label="Employee Type">
                    <Select value={f.employee_type} onValueChange={v => upd('employee_type', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['permanent','contract','consultant','intern','freelancer'].map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Employment Status">
                    <Select value={f.employment_status} onValueChange={v => upd('employment_status', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['active','probation','notice_period','exited','inactive'].map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Work Location"><Input value={f.work_location} onChange={e => upd('work_location', e.target.value)} /></Field>
                  <Field label="Date of Joining"><Input type="date" value={f.joining_date} onChange={e => upd('joining_date', e.target.value)} /></Field>
                  <Field label="Probation End"><Input type="date" value={f.probation_end_date} onChange={e => upd('probation_end_date', e.target.value)} /></Field>
                  <Field label="Confirmation Date"><Input type="date" value={f.confirmation_date} onChange={e => upd('confirmation_date', e.target.value)} /></Field>
                </div>
              </TabsContent>

              <TabsContent value="login" className="space-y-3 pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Username"><Input value={f.username} onChange={e => upd('username', e.target.value)} placeholder="Auto from email" /></Field>
                  <Field label="Official Email *"><Input type="email" value={f.official_email} onChange={e => upd('official_email', e.target.value)} /></Field>
                  <Field label="Provisioning Mode">
                    <Select value={f.provision_mode} onValueChange={v => upd('provision_mode', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="magic_link">Magic-link invite (recommended)</SelectItem>
                        <SelectItem value="temp_password">Auto-generated temp password</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Primary Role">
                    <Select value={f.role} onValueChange={v => upd('role', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ROLES.map(r => <SelectItem key={r.v} value={r.v}>{r.l}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Default Dashboard"><Input value={f.default_dashboard} onChange={e => upd('default_dashboard', e.target.value)} /></Field>
                  <Field label="Language">
                    <Select value={f.default_language} onValueChange={v => upd('default_language', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['en','hi','mr','ta','te'].map(g => <SelectItem key={g} value={g}>{g.toUpperCase()}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Time Zone"><Input value={f.time_zone} onChange={e => upd('time_zone', e.target.value)} /></Field>
                </div>
                <p className="text-xs text-muted-foreground bg-muted/40 p-2 rounded">
                  ✓ A Nova user account will be auto-created and kept in 2-way sync with this employee record.
                </p>
              </TabsContent>

              <TabsContent value="roles" className="space-y-3 pt-4">
                <Label className="text-xs">Additional role assignments (multi-role support)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {ROLES.map(r => {
                    const checked = f.role_assignments.includes(r.v);
                    return (
                      <label key={r.v} className="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-muted/30">
                        <Checkbox checked={checked} onCheckedChange={(c) => {
                          upd('role_assignments', c ? [...f.role_assignments, r.v] : f.role_assignments.filter((x: string) => x !== r.v));
                        }} />
                        <span className="text-sm">{r.l}</span>
                      </label>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="docs" className="space-y-3 pt-4">
                <p className="text-sm text-muted-foreground">
                  After creating the record, upload Resume, Offer Letter, PAN, Aadhaar, etc. from the
                  <strong> Employee 360° Profile → Documents</strong> tab. Expiry reminders are tracked automatically.
                </p>
                <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  {['Resume','Offer Letter','Joining Letter','PAN','Aadhaar','Passport','Driving License','Education','Experience','Bank Details','PF','ESIC','NDA','Employment Agreement'].map(d => (
                    <Badge key={d} variant="outline" className="justify-start font-normal">{d}</Badge>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="salary" className="space-y-3 pt-4">
                <p className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 p-2 rounded">
                  🔒 Salary information is restricted to HR & Finance roles and encrypted at rest.
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="CTC"><Input type="number" value={f.ctc} onChange={e => upd('ctc', e.target.value)} /></Field>
                  <Field label="Gross Salary"><Input type="number" value={f.gross_salary} onChange={e => upd('gross_salary', e.target.value)} /></Field>
                  <Field label="Basic"><Input type="number" value={f.basic_salary} onChange={e => upd('basic_salary', e.target.value)} /></Field>
                  <Field label="Allowances"><Input type="number" value={f.allowances} onChange={e => upd('allowances', e.target.value)} /></Field>
                  <Field label="PF"><Input type="number" value={f.pf_amount} onChange={e => upd('pf_amount', e.target.value)} /></Field>
                  <Field label="ESIC"><Input type="number" value={f.esic_amount} onChange={e => upd('esic_amount', e.target.value)} /></Field>
                  <Field label="Professional Tax"><Input type="number" value={f.professional_tax} onChange={e => upd('professional_tax', e.target.value)} /></Field>
                  <Field label="UAN"><Input value={f.uan_number} onChange={e => upd('uan_number', e.target.value)} /></Field>
                  <Field label="Bank Name"><Input value={f.bank_name} onChange={e => upd('bank_name', e.target.value)} /></Field>
                  <Field label="Bank Account"><Input value={f.bank_account} onChange={e => upd('bank_account', e.target.value)} /></Field>
                  <Field label="IFSC"><Input value={f.bank_ifsc} onChange={e => upd('bank_ifsc', e.target.value)} /></Field>
                </div>
              </TabsContent>

              <TabsContent value="assets" className="space-y-3 pt-4">
                <Label className="text-xs">Assets to allocate (auto-creates entries in Asset Management)</Label>
                <div className="grid grid-cols-3 gap-2">
                  {['Laptop','Desktop','Mobile','SIM','Access Card','ID Card','Email Account','Microsoft 365','VPN','Software License','Headset','Monitor'].map(a => {
                    const checked = f.assigned_assets.includes(a);
                    return (
                      <label key={a} className="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-muted/30">
                        <Checkbox checked={checked} onCheckedChange={(c) => {
                          upd('assigned_assets', c ? [...f.assigned_assets, a] : f.assigned_assets.filter((x: string) => x !== a));
                        }} />
                        <span className="text-sm">{a}</span>
                      </label>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="modules" className="space-y-3 pt-4">
                <Label className="text-xs">Accessible Nova modules</Label>
                <div className="grid grid-cols-3 gap-2">
                  {NOVA_MODULES.map(m => {
                    const checked = f.module_access.includes(m);
                    return (
                      <label key={m} className="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-muted/30">
                        <Checkbox checked={checked} onCheckedChange={(c) => {
                          upd('module_access', c ? [...f.module_access, m] : f.module_access.filter((x: string) => x !== m));
                        }} />
                        <span className="text-sm">{m}</span>
                      </label>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="approval" className="space-y-4 pt-4">
                <Field label="Initial Status / Stage">
                  <Select value={f.onboarding_status} onValueChange={v => upd('onboarding_status', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="pending_hr">Pending HR Review</SelectItem>
                      <SelectItem value="pending_approval">Pending Dept Head Approval</SelectItem>
                      <SelectItem value="pending_it">Pending IT Provisioning</SelectItem>
                      <SelectItem value="active">Active (provision now)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <div className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <p className="text-sm font-medium">Send welcome email</p>
                    <p className="text-xs text-muted-foreground">Welcome email, login credentials & manager notification</p>
                  </div>
                  <Switch checked={f.send_welcome} onCheckedChange={v => upd('send_welcome', v)} />
                </div>
                <div className="rounded border bg-muted/30 p-3 text-xs space-y-1">
                  <p className="font-semibold">Workflow</p>
                  <p>Employee Creation → HR Review → Dept Head Approval → IT Provisioning → Account Creation → Asset Allocation → Activated</p>
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={prev} disabled={idx === 0}>Back</Button>
              {idx < STEPS.length - 1 ? (
                <Button onClick={next}>Next</Button>
              ) : (
                <Button onClick={submit} disabled={saving}>
                  {saving && <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />}
                  Submit Onboarding
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode; colSpan?: number }> = ({ label, children, colSpan }) => (
  <div className={colSpan ? `col-span-${colSpan} space-y-1` : 'space-y-1'}>
    <Label className="text-xs">{label}</Label>
    {children}
  </div>
);

export default EmployeeOnboardingWizard;
