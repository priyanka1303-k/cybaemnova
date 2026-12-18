import * as XLSX from 'xlsx';

export const EMPLOYEE_IMPORT_COLUMNS = [
  'employee_code','first_name','middle_name','last_name','preferred_name',
  'gender','date_of_birth','blood_group','marital_status','nationality',
  'email','official_email','personal_mobile','emergency_contact',
  'branch','business_unit','department','team','designation','job_role',
  'employee_type','employment_status','work_location','joining_date',
  'probation_end_date','confirmation_date',
  'ctc','gross_salary','basic_salary','allowances','pf_amount','esic_amount',
  'professional_tax','uan_number',
];

export const EMPLOYEE_EXPORT_COLUMNS = [
  ...EMPLOYEE_IMPORT_COLUMNS,
  'full_name','onboarding_status','provisioning_status','created_at','reporting_manager',
];

export function downloadTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([
    EMPLOYEE_IMPORT_COLUMNS,
    // sample row
    [
      'EMP001','Asha','','Patil','Asha',
      'female','1995-06-12','O+','single','Indian',
      'asha@personal.com','asha@futura-it.com','9999999999','Father: 9888888888',
      'Pune HQ','Engineering','Engineering','Platform','Senior Engineer','Backend',
      'permanent','active','Pune','2024-01-15',
      '2024-07-15','2024-07-16',
      1200000,1100000,55000,30000,1800,200,200,'UAN123456789',
    ],
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Employees');
  XLSX.writeFile(wb, 'employee-import-template.xlsx');
}

export async function parseImportFile(file: File): Promise<Record<string, any>[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: null });
  return rows;
}

export function exportEmployees(employees: any[], format: 'xlsx' | 'csv' | 'json' = 'xlsx') {
  const rows = employees.map((e) => {
    const out: Record<string, any> = {};
    for (const c of EMPLOYEE_EXPORT_COLUMNS) out[c] = e[c] ?? '';
    return out;
  });
  if (format === 'json') {
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
    triggerDownload(blob, 'employees.json'); return;
  }
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Employees');
  if (format === 'csv') XLSX.writeFile(wb, 'employees.csv', { bookType: 'csv' });
  else XLSX.writeFile(wb, 'employees.xlsx');
}

function triggerDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
