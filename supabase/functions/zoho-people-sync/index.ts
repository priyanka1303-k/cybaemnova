import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DC_ACCOUNTS: Record<string, string> = {
  com: 'https://accounts.zoho.com', in: 'https://accounts.zoho.in',
  eu: 'https://accounts.zoho.eu', 'com.au': 'https://accounts.zoho.com.au',
};
const DC_API: Record<string, string> = {
  com: 'https://people.zoho.com', in: 'https://people.zoho.in',
  eu: 'https://people.zoho.eu', 'com.au': 'https://people.zoho.com.au',
};

async function refreshAccessToken(supabase: any, conn: any) {
  if (conn.token_expires_at && new Date(conn.token_expires_at).getTime() > Date.now() + 5 * 60 * 1000) {
    return conn.access_token;
  }
  if (!conn.refresh_token) throw new Error('No refresh_token. Please reconnect Zoho.');
  const accountsBase = DC_ACCOUNTS[conn.data_center] || DC_ACCOUNTS.com;
  const res = await fetch(`${accountsBase}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: conn.client_id,
      client_secret: conn.client_secret,
      refresh_token: conn.refresh_token,
    }),
  });
  const j = await res.json();
  if (!j.access_token) throw new Error(`Token refresh failed: ${JSON.stringify(j)}`);
  const expiresAt = new Date(Date.now() + (j.expires_in || 3600) * 1000).toISOString();
  await supabase.from('zoho_people_connections').update({
    access_token: j.access_token, token_expires_at: expiresAt,
  }).eq('id', conn.id);
  return j.access_token;
}

async function zohoGet(apiBase: string, path: string, accessToken: string) {
  const res = await fetch(`${apiBase}${path}`, {
    headers: { Authorization: `Zoho-oauthtoken ${accessToken}` },
  });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { _raw: text, _status: res.status }; }
}

async function zohoPost(apiBase: string, path: string, accessToken: string, formBody: Record<string, string>) {
  const res = await fetch(`${apiBase}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Zoho-oauthtoken ${accessToken}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(formBody),
  });
  return res.json();
}

async function logRun(supabase: any, row: any) {
  await supabase.from('zoho_people_sync_logs').insert(row);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { connectionId, mode = 'all', direction = 'pull', sinceDays = 7 } = body;
    if (!connectionId) throw new Error('connectionId required');

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: conn, error: cErr } = await supabase
      .from('zoho_people_connections').select('*').eq('id', connectionId).single();
    if (cErr || !conn) throw new Error('Connection not found');
    if (!conn.is_enabled) throw new Error('Connection disabled');

    const accessToken = await refreshAccessToken(supabase, conn);
    const apiBase = DC_API[conn.data_center] || DC_API.com;
    const tenantId = conn.tenant_id;
    const results: any = {};

    // --- EMPLOYEES PULL ---
    if ((mode === 'employees' || mode === 'all') && (direction === 'pull' || direction === 'both')) {
      const startedAt = new Date().toISOString();
      let created = 0, updated = 0, processed = 0;
      try {
        const data = await zohoGet(apiBase, '/api/forms/employee/getRecords?sIndex=1&limit=200', accessToken);
        const rows = data?.response?.result || [];
        for (const wrapper of rows) {
          for (const recId of Object.keys(wrapper)) {
            const arr = wrapper[recId];
            const rec = Array.isArray(arr) ? arr[0] : arr;
            if (!rec) continue;
            processed++;
            const empCode = rec['EmployeeID'] || rec['Employee ID'] || recId;
            const firstName = rec['FirstName'] || rec['First Name'] || '';
            const lastName = rec['LastName'] || rec['Last Name'] || '';
            const fullName = `${firstName} ${lastName}`.trim() || rec['Nick Name'] || empCode;
            const email = rec['EmailID'] || rec['Email ID'] || null;
            const phone = rec['Mobile'] || rec['Work phone'] || null;
            const dept = rec['Department'] || null;
            const desig = rec['Designation'] || null;
            const doj = rec['Dateofjoining'] || rec['DateofJoining'] || rec['Date of joining'] || null;

            const { data: existing } = await supabase.from('hr_employees')
              .select('id').eq('tenant_id', tenantId).eq('zoho_employee_id', String(recId)).maybeSingle();

            const payload: any = {
              tenant_id: tenantId,
              zoho_employee_id: String(recId),
              employee_code: String(empCode),
              full_name: fullName,
              email, phone, department: dept, designation: desig,
              joining_date: doj && /^\d{2}-[A-Za-z]{3}-\d{4}$/.test(doj) ? new Date(doj).toISOString().slice(0,10) : (doj || null),
              employment_status: 'active',
              source: 'zoho',
            };

            if (existing) {
              await supabase.from('hr_employees').update(payload).eq('id', existing.id);
              updated++;
              continue;
            }

            // No direct match by zoho_employee_id -> try to find a Nova employee to suggest
            let suggestedId: string | null = null;
            let matchMethod: string | null = null;
            let confidence = 0;

            if (email) {
              const { data: byEmail } = await supabase.from('hr_employees')
                .select('id').eq('tenant_id', tenantId)
                .or(`email.eq.${email},official_email.eq.${email}`)
                .is('zoho_employee_id', null).limit(1).maybeSingle();
              if (byEmail) { suggestedId = byEmail.id; matchMethod = 'email'; confidence = 0.95; }
            }
            if (!suggestedId && phone) {
              const { data: byPhone } = await supabase.from('hr_employees')
                .select('id').eq('tenant_id', tenantId).eq('phone', phone)
                .is('zoho_employee_id', null).limit(1).maybeSingle();
              if (byPhone) { suggestedId = byPhone.id; matchMethod = 'mobile'; confidence = 0.85; }
            }
            if (!suggestedId && empCode) {
              const { data: byCode } = await supabase.from('hr_employees')
                .select('id').eq('tenant_id', tenantId).eq('employee_code', String(empCode))
                .is('zoho_employee_id', null).limit(1).maybeSingle();
              if (byCode) { suggestedId = byCode.id; matchMethod = 'employee_code'; confidence = 0.9; }
            }
            if (!suggestedId && fullName) {
              const { data: byName } = await supabase.from('hr_employees')
                .select('id, full_name').eq('tenant_id', tenantId)
                .ilike('full_name', `%${fullName.split(' ')[0]}%`)
                .is('zoho_employee_id', null).limit(1).maybeSingle();
              if (byName) { suggestedId = byName.id; matchMethod = 'name_fuzzy'; confidence = 0.5; }
            }

            // Upsert into mappings table for admin review
            await supabase.from('zoho_employee_mappings').upsert({
              tenant_id: tenantId,
              connection_id: conn.id,
              zoho_employee_id: String(recId),
              zoho_record: rec,
              zoho_employee_code: empCode ? String(empCode) : null,
              zoho_full_name: fullName,
              zoho_email: email,
              zoho_phone: phone,
              suggested_employee_id: suggestedId,
              match_method: matchMethod,
              confidence,
              status: 'pending',
            }, { onConflict: 'tenant_id,zoho_employee_id' });
            processed; // already counted above
          }
        }
        await supabase.from('zoho_people_connections').update({ last_employee_sync_at: new Date().toISOString(), last_error: null }).eq('id', conn.id);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'employee', direction: 'pull', status: 'success', records_processed: processed, records_created: created, records_updated: updated, started_at: startedAt, completed_at: new Date().toISOString() });
        results.employees_pull = { processed, created, updated };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'employee', direction: 'pull', status: 'failed', error_message: msg, started_at: startedAt, completed_at: new Date().toISOString() });
        results.employees_pull_error = msg;
      }
    }

    // --- EMPLOYEES PUSH ---
    if ((mode === 'employees' || mode === 'all') && (direction === 'push' || direction === 'both')) {
      const startedAt = new Date().toISOString();
      let created = 0, processed = 0;
      try {
        const { data: locals } = await supabase.from('hr_employees')
          .select('id, full_name, email, phone, department, designation, joining_date, employee_code')
          .eq('tenant_id', tenantId)
          .is('zoho_employee_id', null)
          .eq('employment_status', 'active')
          .limit(50);

        for (const emp of locals || []) {
          processed++;
          const [firstName, ...rest] = (emp.full_name || '').split(' ');
          const inputData = {
            EmployeeID: emp.employee_code || `EMP-${emp.id.slice(0,8)}`,
            FirstName: firstName || emp.full_name || 'Employee',
            LastName: rest.join(' ') || '-',
            EmailID: emp.email || '',
            Mobile: emp.phone || '',
            Department: emp.department || '',
            Designation: emp.designation || '',
            Dateofjoining: emp.joining_date || '',
          };
          const resp = await zohoPost(apiBase, '/api/forms/employee/insertRecord', accessToken,
            { inputData: JSON.stringify(inputData) });
          const recId = resp?.response?.result?.[0]?.pkId || resp?.response?.result?.pkId;
          if (recId) {
            await supabase.from('hr_employees').update({ zoho_employee_id: String(recId) }).eq('id', emp.id);
            created++;
          }
        }
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'employee', direction: 'push', status: 'success', records_processed: processed, records_created: created, started_at: startedAt, completed_at: new Date().toISOString() });
        results.employees_push = { processed, created };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'employee', direction: 'push', status: 'failed', error_message: msg, started_at: startedAt, completed_at: new Date().toISOString() });
        results.employees_push_error = msg;
      }
    }

    // --- ATTENDANCE PULL ---
    if ((mode === 'attendance' || mode === 'all') && (direction === 'pull' || direction === 'both')) {
      const startedAt = new Date().toISOString();
      let created = 0, updated = 0, processed = 0;
      try {
        const toDate = new Date();
        const fromDate = new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000);
        const fmt = (d: Date) => `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;

        const { data: emps } = await supabase.from('hr_employees')
          .select('id, zoho_employee_id, employee_code')
          .eq('tenant_id', tenantId)
          .not('zoho_employee_id', 'is', null);

        for (const emp of emps || []) {
          const path = `/api/attendance/getUserReport?sdate=${fmt(fromDate)}&edate=${fmt(toDate)}&empId=${emp.zoho_employee_id}`;
          const data = await zohoGet(apiBase, path, accessToken);
          const days = Array.isArray(data) ? data : (data?.response?.result || []);
          for (const day of days) {
            const date = day?.Date || day?.date;
            if (!date) continue;
            const dateIso = /^\d{2}\/\d{2}\/\d{4}$/.test(date)
              ? `${date.slice(6,10)}-${date.slice(3,5)}-${date.slice(0,2)}`
              : date;
            const ci = day?.FirstIn || day?.firstIn || null;
            const co = day?.LastOut || day?.lastOut || null;
            const status = day?.Status || day?.status || null;
            const hours = day?.TotalHours || day?.totalHours || null;
            processed++;

            const { data: existing } = await supabase.from('hr_attendance')
              .select('id').eq('employee_id', emp.id).eq('attendance_date', dateIso).maybeSingle();

            const payload: any = {
              tenant_id: tenantId, employee_id: emp.id, attendance_date: dateIso,
              check_in_at: ci ? new Date(`${dateIso}T${ci}`).toISOString() : null,
              check_out_at: co ? new Date(`${dateIso}T${co}`).toISOString() : null,
              status, total_hours: hours ? parseFloat(String(hours)) : null,
              source: 'zoho_people', external_id: `${emp.zoho_employee_id}_${dateIso}`,
            };
            if (existing) { await supabase.from('hr_attendance').update(payload).eq('id', existing.id); updated++; }
            else { await supabase.from('hr_attendance').insert(payload); created++; }
          }
        }
        await supabase.from('zoho_people_connections').update({ last_attendance_sync_at: new Date().toISOString() }).eq('id', conn.id);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'attendance', direction: 'pull', status: 'success', records_processed: processed, records_created: created, records_updated: updated, started_at: startedAt, completed_at: new Date().toISOString() });
        results.attendance_pull = { processed, created, updated };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'attendance', direction: 'pull', status: 'failed', error_message: msg, started_at: startedAt, completed_at: new Date().toISOString() });
        results.attendance_pull_error = msg;
      }
    }

    // --- LEAVE TYPES PULL ---
    if ((mode === 'leave_types' || mode === 'all') && (direction === 'pull' || direction === 'both')) {
      const startedAt = new Date().toISOString();
      let processed = 0, created = 0, updated = 0;
      try {
        const data = await zohoGet(apiBase, '/api/leave/getLeaveTypeDetails', accessToken);
        const types = data?.response?.result || data?.result || [];
        for (const t of (Array.isArray(types) ? types : [])) {
          const zid = String(t.Id || t.id || t.LeaveTypeId || '');
          if (!zid) continue;
          processed++;
          const payload = {
            tenant_id: tenantId,
            name: t.Name || t.LeaveName || zid,
            code: t.Code || null,
            is_paid: String(t.PaidType || '').toLowerCase() !== 'unpaid',
            max_days_per_year: t.DaysAllowed ? Number(t.DaysAllowed) : null,
            color: t.Color || null,
            zoho_leave_type_id: zid,
          };
          const { data: existing } = await supabase.from('hr_leave_types')
            .select('id').eq('tenant_id', tenantId).eq('zoho_leave_type_id', zid).maybeSingle();
          if (existing) { await supabase.from('hr_leave_types').update(payload).eq('id', existing.id); updated++; }
          else { await supabase.from('hr_leave_types').insert(payload); created++; }
        }
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'leave_type', direction: 'pull', status: 'success', records_processed: processed, records_created: created, records_updated: updated, started_at: startedAt, completed_at: new Date().toISOString() });
        results.leave_types_pull = { processed, created, updated };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'leave_type', direction: 'pull', status: 'failed', error_message: msg, started_at: startedAt, completed_at: new Date().toISOString() });
        results.leave_types_pull_error = msg;
      }
    }

    // --- LEAVE REQUESTS PULL ---
    if ((mode === 'leave' || mode === 'all') && (direction === 'pull' || direction === 'both')) {
      const startedAt = new Date().toISOString();
      let processed = 0, created = 0, updated = 0;
      try {
        const { data: emps } = await supabase.from('hr_employees')
          .select('id, zoho_employee_id').eq('tenant_id', tenantId).not('zoho_employee_id', 'is', null);
        for (const emp of emps || []) {
          const data = await zohoGet(apiBase, `/api/leave/records?userId=${emp.zoho_employee_id}`, accessToken);
          const recs = data?.response?.result || data?.result || [];
          for (const r of (Array.isArray(recs) ? recs : [])) {
            const zid = String(r.recordId || r.Id || r.id || '');
            if (!zid) continue;
            processed++;
            const { data: lt } = await supabase.from('hr_leave_types')
              .select('id').eq('tenant_id', tenantId).eq('zoho_leave_type_id', String(r.LeaveTypeId || r.leaveTypeId || '')).maybeSingle();
            if (!lt) continue;
            const payload = {
              tenant_id: tenantId, employee_id: emp.id, leave_type_id: lt.id,
              from_date: r.From || r.fromDate, to_date: r.To || r.toDate,
              total_days: Number(r.DaysTaken || r.daysTaken || 1),
              reason: r.Reason || null,
              status: String(r.ApprovalStatus || r.status || 'pending').toLowerCase(),
              zoho_leave_id: zid, sync_status: 'synced', last_synced_at: new Date().toISOString(),
            };
            const { data: existing } = await supabase.from('hr_leave_requests')
              .select('id').eq('tenant_id', tenantId).eq('zoho_leave_id', zid).maybeSingle();
            if (existing) { await supabase.from('hr_leave_requests').update(payload).eq('id', existing.id); updated++; }
            else { await supabase.from('hr_leave_requests').insert(payload); created++; }
          }
        }
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'leave', direction: 'pull', status: 'success', records_processed: processed, records_created: created, records_updated: updated, started_at: startedAt, completed_at: new Date().toISOString() });
        results.leave_pull = { processed, created, updated };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'leave', direction: 'pull', status: 'failed', error_message: msg, started_at: startedAt, completed_at: new Date().toISOString() });
        results.leave_pull_error = msg;
      }
    }

    // --- LEAVE REQUESTS PUSH ---
    if ((mode === 'leave' || mode === 'all') && (direction === 'push' || direction === 'both')) {
      const startedAt = new Date().toISOString();
      let processed = 0, pushed = 0;
      try {
        const { data: pending } = await supabase.from('hr_leave_requests')
          .select('id, employee_id, leave_type_id, from_date, to_date, reason, total_days')
          .eq('tenant_id', tenantId).is('zoho_leave_id', null).eq('status', 'approved').limit(50);
        for (const req of pending || []) {
          processed++;
          const { data: emp } = await supabase.from('hr_employees').select('zoho_employee_id').eq('id', req.employee_id).maybeSingle();
          const { data: lt } = await supabase.from('hr_leave_types').select('zoho_leave_type_id').eq('id', req.leave_type_id).maybeSingle();
          if (!emp?.zoho_employee_id || !lt?.zoho_leave_type_id) continue;
          const inputData = {
            userId: emp.zoho_employee_id, leaveTypeId: lt.zoho_leave_type_id,
            from: req.from_date, to: req.to_date, reason: req.reason || '',
            daysTaken: req.total_days,
          };
          const resp = await zohoPost(apiBase, '/api/leave/records', accessToken, { inputData: JSON.stringify(inputData) });
          const zid = resp?.response?.result?.[0]?.recordId || resp?.recordId;
          if (zid) {
            await supabase.from('hr_leave_requests').update({
              zoho_leave_id: String(zid), sync_status: 'synced', last_synced_at: new Date().toISOString(),
            }).eq('id', req.id);
            pushed++;
          } else {
            await supabase.from('hr_leave_requests').update({
              sync_status: 'failed', sync_error: JSON.stringify(resp).slice(0, 500),
            }).eq('id', req.id);
          }
        }
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'leave', direction: 'push', status: 'success', records_processed: processed, records_created: pushed, started_at: startedAt, completed_at: new Date().toISOString() });
        results.leave_push = { processed, pushed };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'leave', direction: 'push', status: 'failed', error_message: msg, started_at: startedAt, completed_at: new Date().toISOString() });
        results.leave_push_error = msg;
      }
    }

    // --- SHIFTS PULL ---
    if ((mode === 'shifts' || mode === 'all') && (direction === 'pull' || direction === 'both')) {
      const startedAt = new Date().toISOString();
      let processed = 0, created = 0, updated = 0;
      try {
        const data = await zohoGet(apiBase, '/api/attendance/fetchShift', accessToken);
        const shifts = data?.response?.result || data?.result || [];
        for (const s of (Array.isArray(shifts) ? shifts : [])) {
          const zid = String(s.shiftId || s.Id || s.id || '');
          if (!zid) continue;
          processed++;
          const payload = {
            tenant_id: tenantId,
            name: s.ShiftName || s.shiftName || zid,
            code: s.ShiftCode || null,
            start_time: s.StartTime || s.startTime || '09:00:00',
            end_time: s.EndTime || s.endTime || '18:00:00',
            break_minutes: s.BreakDuration ? Number(s.BreakDuration) : 60,
            grace_minutes: s.GracePeriod ? Number(s.GracePeriod) : 10,
            zoho_shift_id: zid,
          };
          const { data: existing } = await supabase.from('hr_shifts')
            .select('id').eq('tenant_id', tenantId).eq('zoho_shift_id', zid).maybeSingle();
          if (existing) { await supabase.from('hr_shifts').update(payload).eq('id', existing.id); updated++; }
          else { await supabase.from('hr_shifts').insert(payload); created++; }
        }
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'shift', direction: 'pull', status: 'success', records_processed: processed, records_created: created, records_updated: updated, started_at: startedAt, completed_at: new Date().toISOString() });
        results.shifts_pull = { processed, created, updated };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'shift', direction: 'pull', status: 'failed', error_message: msg, started_at: startedAt, completed_at: new Date().toISOString() });
        results.shifts_pull_error = msg;
      }
    }

    // --- HOLIDAYS PULL ---
    if ((mode === 'holidays' || mode === 'all') && (direction === 'pull' || direction === 'both')) {
      const startedAt = new Date().toISOString();
      let processed = 0, created = 0, updated = 0;
      try {
        const year = new Date().getFullYear();
        const data = await zohoGet(apiBase, `/api/leave/holidays?year=${year}`, accessToken);
        const holidays = data?.response?.result || data?.result || [];
        for (const h of (Array.isArray(holidays) ? holidays : [])) {
          const zid = String(h.HolidayId || h.Id || h.id || `${h.Name}-${h.fromDate || h.Date}`);
          processed++;
          const dateStr = h.fromDate || h.Date || h.holidayDate;
          if (!dateStr) continue;
          const iso = /^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)
            ? `${dateStr.slice(6,10)}-${dateStr.slice(3,5)}-${dateStr.slice(0,2)}` : dateStr;
          const payload = {
            tenant_id: tenantId, name: h.Name || 'Holiday', holiday_date: iso,
            holiday_type: (h.Type || 'public').toLowerCase(),
            region: h.Region || null, location: h.Location || null,
            is_optional: String(h.Type || '').toLowerCase().includes('optional'),
            zoho_holiday_id: zid,
          };
          const { data: existing } = await supabase.from('hr_holidays')
            .select('id').eq('tenant_id', tenantId).eq('zoho_holiday_id', zid).maybeSingle();
          if (existing) { await supabase.from('hr_holidays').update(payload).eq('id', existing.id); updated++; }
          else { await supabase.from('hr_holidays').insert(payload); created++; }
        }
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'holiday', direction: 'pull', status: 'success', records_processed: processed, records_created: created, records_updated: updated, started_at: startedAt, completed_at: new Date().toISOString() });
        results.holidays_pull = { processed, created, updated };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await logRun(supabase, { tenant_id: tenantId, connection_id: conn.id, entity_type: 'holiday', direction: 'pull', status: 'failed', error_message: msg, started_at: startedAt, completed_at: new Date().toISOString() });
        results.holidays_pull_error = msg;
      }
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ success: false, error: msg }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
