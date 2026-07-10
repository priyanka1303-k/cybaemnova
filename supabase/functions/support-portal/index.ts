// Customer Support Portal API — multi-tenant.
// All actions are tenant-scoped via slug; sessions are opaque tokens.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string, salt: string) {
  return sha256(`${salt}:${password}`);
}

function randomToken(len = 48) {
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function getTenantBySlug(supabase: any, slug: string) {
  const { data } = await supabase
    .from('tenants')
    .select('id, name, slug, logo_url, settings')
    .eq('slug', slug)
    .maybeSingle();
  return data;
}

async function authSession(supabase: any, sessionToken: string | undefined, tenantId: string) {
  if (!sessionToken) return null;
  const { data: session } = await supabase
    .from('portal_sessions')
    .select('*, portal_users!inner(*)')
    .eq('session_token', sessionToken)
    .eq('tenant_id', tenantId)
    .eq('is_revoked', false)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();
  if (!session) return null;
  await supabase
    .from('portal_sessions')
    .update({ last_accessed_at: new Date().toISOString() })
    .eq('id', session.id);
  return session;
}

const isPreviewOrigin = (o: string) => /lovableproject\.com|lovable\.app/i.test(o);
const normalizePortalUrl = (value?: string | null) => {
  if (!value) return '';
  const trimmed = String(value).trim().replace(/\/$/, '');
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};
const usablePortalDomain = (value?: string | null) => {
  const normalized = normalizePortalUrl(value);
  return normalized && !isPreviewOrigin(normalized) ? normalized : '';
};
async function resolvePortalBaseUrl(req: Request, supabase: any, tenantId?: string | null): Promise<string> {
  const envUrl = normalizePortalUrl(Deno.env.get('APP_BASE_URL'));
  if (tenantId) {
    try {
      const { data: dom } = await supabase
        .from('client_brand_domains')
        .select('domain, verified_at')
        .eq('tenant_id', tenantId)
        .eq('dns_status', 'verified')
        .order('verified_at', { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();
      const customDomain = usablePortalDomain(dom?.domain);
      if (customDomain) return customDomain;

      const { data: tenant } = await supabase
        .from('tenants')
        .select('company_domain, subdomain')
        .eq('id', tenantId)
        .maybeSingle();
      const tenantDomain = usablePortalDomain(tenant?.company_domain) || usablePortalDomain(tenant?.subdomain);
      if (tenantDomain) return tenantDomain;
    } catch { /* ignore */ }
  }
  if (envUrl && !isPreviewOrigin(envUrl)) return envUrl;
  const origin = req.headers.get('origin');
  const safeOrigin = usablePortalDomain(origin);
  if (safeOrigin) return safeOrigin;
  const referer = req.headers.get('referer');
  if (referer) {
    try {
      const rOrigin = new URL(referer).origin;
      const safeReferer = usablePortalDomain(rOrigin);
      if (safeReferer) return safeReferer;
    } catch { /* ignore */ }
  }
  if (envUrl) return envUrl;
  return 'https://7cd94ed7-fc88-489e-b0f7-3a0c9d25acf0.lovable.app';
}



Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const body = await req.json();
    const { action, slug, sessionToken, payload } = body || {};
    if (!action) return json({ error: 'Missing action' }, 400);

    // ============ ADMIN ACTIONS (ITSM staff via Supabase JWT) ============
    if (action.startsWith('admin_')) {
      const authHeader = req.headers.get('Authorization') || '';
      const jwt = authHeader.replace('Bearer ', '');
      if (!jwt) return json({ error: 'Unauthorized' }, 401);
      const authClient = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_ANON_KEY')!,
        { global: { headers: { Authorization: authHeader } } },
      );
      const { data: u } = await authClient.auth.getUser();
      if (!u?.user) return json({ error: 'Unauthorized' }, 401);
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', u.user.id).maybeSingle();
      const adminTenantId = profile?.tenant_id;
      if (!adminTenantId) return json({ error: 'No tenant' }, 403);

      if (action === 'admin_create_company') {
        const p = payload || {};
        if (!p.name) return json({ error: 'Company name required' }, 400);
        const { data: created, error } = await supabase.from('portal_companies').insert({
          tenant_id: adminTenantId,
          name: p.name,
          code: p.code || null,
          industry: p.industry || null,
          website: p.website || null,
          gst_number: p.gst_number || null,
          email: p.email || null,
          phone: p.phone || null,
          address: p.address || null,
          city: p.city || null,
          state: p.state || null,
          country: p.country || null,
          status: p.auto_approve === false ? 'pending_verification' : 'approved',
          approved_by: p.auto_approve === false ? null : u.user.id,
          approved_at: p.auto_approve === false ? null : new Date().toISOString(),
          created_by: u.user.id,
        }).select().single();
        if (error) return json({ error: error.message }, 500);

        // Auto-invite a primary company admin via email so they can set password
        // and manage their own users from the customer portal.
        let invite: any = null;
        const inviteEmail = (p.contact_email || p.email || '').toString().trim().toLowerCase();
        if (inviteEmail) {
          try {
            const fullName = (p.contact_name || '').toString().trim()
              || `${p.name} Admin`;
            // Reuse existing portal_users row if present, else create with random hash
            let portalUserId: string | null = null;
            const { data: existingUser } = await supabase.from('portal_users')
              .select('id').eq('tenant_id', adminTenantId).eq('email', inviteEmail).maybeSingle();
            if (existingUser) {
              portalUserId = existingUser.id;
            } else {
              const salt = randomToken(16);
              const tempHash = await hashPassword(randomToken(16), salt);
              const { data: nu, error: nuErr } = await supabase.from('portal_users').insert({
                tenant_id: adminTenantId,
                full_name: fullName,
                email: inviteEmail,
                phone: p.contact_phone || p.phone || null,
                password_hash: tempHash,
                password_salt: salt,
                role: 'company_admin',
                is_verified: false,
              }).select('id').single();
              if (nuErr) throw nuErr;
              portalUserId = nu.id;
            }

            // Ensure membership linking them to the new company as admin
            const { data: existingMem } = await supabase.from('portal_company_members')
              .select('id').eq('portal_user_id', portalUserId!).eq('company_id', created.id).maybeSingle();
            if (!existingMem) {
              await supabase.from('portal_company_members').insert({
                tenant_id: adminTenantId,
                company_id: created.id,
                portal_user_id: portalUserId!,
                member_role: 'company_admin',
                status: 'active',
                approved_by: u.user.id,
                approved_at: new Date().toISOString(),
                is_primary_company: true,
              });
            }

            // Generate a one-time setup token (valid 7 days)
            const setupToken = randomToken();
            const tokenHash = await sha256(setupToken);
            await supabase.from('portal_password_resets').insert({
              portal_user_id: portalUserId!,
              token_hash: tokenHash,
              expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            });

            // Resolve tenant slug + base URL for the link
            const { data: tnt } = await supabase.from('tenants')
              .select('slug, name, logo_url').eq('id', adminTenantId).maybeSingle();
            const slug = tnt?.slug || 'default';
            const tenantName = tnt?.name || 'Support Portal';
            const APP_BASE_URL = await resolvePortalBaseUrl(req, supabase, adminTenantId);
            const setupLink = `${APP_BASE_URL}/support/${slug}/set-password?token=${setupToken}`;
            const loginLink = `${APP_BASE_URL}/support/${slug}/login`;

            const subject = `Welcome to ${tenantName} Customer Portal — set up your account`;
            const html = `
              <div style="font-family:Arial,Helvetica,sans-serif;max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e6e8eb;border-radius:10px;overflow:hidden">
                <div style="background:#0f172a;padding:22px 28px;color:#ffffff">
                  <div style="font-size:18px;font-weight:700">${tenantName}</div>
                  <div style="font-size:13px;opacity:.85">Customer Self-Service Portal</div>
                </div>
                <div style="padding:26px 28px;color:#0f172a;font-size:14px;line-height:1.55">
                  <p>Hi ${fullName},</p>
                  <p>An account has been created for <b>${p.name}</b> on the <b>${tenantName}</b> customer portal.
                  As the primary administrator you can raise &amp; track support tickets, view your assets &amp; AMCs,
                  and invite or manage your own team members from a single dashboard.</p>
                  <p style="margin:22px 0">
                    <a href="${setupLink}" style="background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;font-weight:600;display:inline-block">Set your password &amp; activate account</a>
                  </p>
                  <p style="font-size:12px;color:#64748b">This secure link is valid for 7 days. If it expires, contact your account manager to receive a new one.</p>
                  <hr style="border:none;border-top:1px solid #e6e8eb;margin:20px 0" />
                  <div style="font-size:13px">
                    <div><b>Portal:</b> <a href="${loginLink}" style="color:#2563eb">${loginLink}</a></div>
                    <div><b>Login email:</b> ${inviteEmail}</div>
                    <div><b>Role:</b> Company Administrator</div>
                  </div>
                </div>
                <div style="background:#f8fafc;padding:14px 28px;color:#64748b;font-size:12px;text-align:center">
                  You received this email because your organisation was registered on ${tenantName}'s support portal.
                </div>
              </div>`;

            await supabase.functions.invoke('send-email', {
              body: {
                to: inviteEmail,
                subject,
                html,
                email_type: 'portal_invite',
                notification_type: 'company_portal_invite',
                module_source: 'itsm',
              },
            });
            invite = { sent_to: inviteEmail, portal_user_id: portalUserId };
          } catch (e: any) {
            console.error('admin_create_company invite error', e?.message || e);
            invite = { error: e?.message || String(e) };
          }
        }

        return json({ company: created, invite });
      }

      if (action === 'admin_resend_invite') {
        const companyId = payload?.company_id;
        if (!companyId) return json({ error: 'company_id required' }, 400);
        const { data: comp } = await supabase.from('portal_companies')
          .select('id, name, email, tenant_id').eq('id', companyId).eq('tenant_id', adminTenantId).maybeSingle();
        if (!comp) return json({ error: 'Company not found' }, 404);
        // Find primary admin member
        const { data: mem } = await supabase.from('portal_company_members')
          .select('portal_user_id, portal_users:portal_user_id(id,email,full_name)')
          .eq('company_id', companyId).eq('member_role', 'company_admin')
          .order('created_at', { ascending: true }).limit(1).maybeSingle();
        const pu: any = (mem as any)?.portal_users;
        const inviteEmail = (pu?.email || comp.email || '').toLowerCase();
        if (!pu || !inviteEmail) return json({ error: 'No admin user to invite' }, 400);

        const setupToken = randomToken();
        const tokenHash = await sha256(setupToken);
        await supabase.from('portal_password_resets').insert({
          portal_user_id: pu.id,
          token_hash: tokenHash,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });
        const { data: tnt } = await supabase.from('tenants').select('slug,name').eq('id', adminTenantId).maybeSingle();
        const slug = tnt?.slug || 'default';
        const APP_BASE_URL = await resolvePortalBaseUrl(req, supabase, adminTenantId);
        const setupLink = `${APP_BASE_URL}/support/${slug}/set-password?token=${setupToken}`;
        const html = `<div style="font-family:Arial;max-width:620px;margin:auto"><h2>${tnt?.name || 'Support Portal'}</h2><p>Hi ${pu.full_name || ''},</p><p>Use the secure link below to set your password and activate your customer portal account for <b>${comp.name}</b>.</p><p><a href="${setupLink}" style="background:#2563eb;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none">Set password</a></p><p style="font-size:12px;color:#64748b">Link valid for 7 days.</p></div>`;
        await supabase.functions.invoke('send-email', {
          body: { to: inviteEmail, subject: `Activate your ${tnt?.name || 'Support'} portal account`, html, email_type: 'portal_invite', notification_type: 'company_portal_invite', module_source: 'itsm' },
        });
        return json({ ok: true, sent_to: inviteEmail });
      }

      if (action === 'admin_create_user') {
        const p = payload || {};
        if (!p.company_id || !p.email || !p.password || !p.full_name) return json({ error: 'company_id, email, password, full_name required' }, 400);
        if (p.password.length < 8) return json({ error: 'Password must be at least 8 characters' }, 400);
        const { data: comp } = await supabase.from('portal_companies').select('id, tenant_id').eq('id', p.company_id).eq('tenant_id', adminTenantId).maybeSingle();
        if (!comp) return json({ error: 'Company not found' }, 404);

        const salt = randomToken(16);
        const password_hash = await hashPassword(p.password, salt);
        const { data: created, error } = await supabase.from('portal_users').insert({
          tenant_id: adminTenantId,
          full_name: p.full_name,
          email: String(p.email).toLowerCase(),
          phone: p.phone || null,
          password_hash,
          password_salt: salt,
          role: p.role === 'company_admin' ? 'company_admin' : 'customer',
          is_verified: true,
        }).select().single();
        if (error) {
          if (String(error.message).includes('duplicate')) return json({ error: 'Email already registered' }, 409);
          return json({ error: error.message }, 500);
        }

        const { error: memErr } = await supabase.from('portal_company_members').insert({
          tenant_id: adminTenantId,
          company_id: comp.id,
          portal_user_id: created.id,
          member_role: p.role === 'company_admin' ? 'company_admin' : 'end_user',
          employee_id: p.employee_id || null,
          department: p.department || null,
          status: 'active',
          approved_by: u.user.id,
          approved_at: new Date().toISOString(),
          is_primary_company: true,
        });
        if (memErr) return json({ error: memErr.message }, 500);
        return json({ user: { id: created.id, email: created.email, full_name: created.full_name } });
      }

      return json({ error: 'Unknown admin action' }, 400);
    }

    if (!slug) return json({ error: 'Missing slug' }, 400);

    const tenant = await getTenantBySlug(supabase, slug);
    if (!tenant) return json({ error: 'Tenant not found' }, 404);

    // Public actions
    if (action === 'tenant_branding') {
      return json({
        tenant: {
          id: tenant.id,
          name: tenant.name,
          slug: tenant.slug,
          logo_url: tenant.logo_url,
          theme: (tenant.settings as any)?.theme || null,
        },
      });
    }

    // Public: return canonical hosted domain for this tenant so browsers can
    // redirect away from Lovable preview origins to the tenant's support domain.
    if (action === 'resolve_domain') {
      const canonical = await resolvePortalBaseUrl(req, supabase, tenant.id);
      const safe = canonical && !isPreviewOrigin(canonical) ? canonical : '';
      return json({ slug: tenant.slug, domain: safe });
    }

    // Public: search existing companies for "join existing" flow
    if (action === 'companies_search') {
      const term = (payload?.search || '').toString().trim().toLowerCase();
      let q = supabase
        .from('portal_companies')
        .select('id, name, code, city, status')
        .eq('tenant_id', tenant.id)
        .in('status', ['approved', 'under_review', 'pending_verification'])
        .order('name')
        .limit(20);
      if (term) q = q.ilike('name', `%${term}%`);
      const { data } = await q;
      return json({ companies: data || [] });
    }

    if (action === 'register') {
      const { email, password, full_name, phone, company_mode, company_id, company_code, employee_id, new_company } = payload || {};
      if (!email || !password || !full_name) return json({ error: 'Missing required fields' }, 400);
      if (password.length < 8) return json({ error: 'Password must be at least 8 characters' }, 400);
      if (!company_mode || !['join', 'create'].includes(company_mode)) {
        return json({ error: 'Please choose to join an existing company or register a new one' }, 400);
      }

      let targetCompanyId: string | null = null;
      let companyStatus = 'pending_verification';

      if (company_mode === 'join') {
        if (!company_id) return json({ error: 'Please select a company to join' }, 400);
        const { data: comp } = await supabase
          .from('portal_companies').select('id, status, code')
          .eq('tenant_id', tenant.id).eq('id', company_id).maybeSingle();
        if (!comp) return json({ error: 'Company not found' }, 404);
        if (company_code && comp.code && comp.code !== company_code) {
          return json({ error: 'Company code does not match' }, 400);
        }
        targetCompanyId = comp.id;
        companyStatus = comp.status;
      } else {
        if (!new_company?.name) return json({ error: 'Company name is required' }, 400);
        const { data: createdCo, error: coErr } = await supabase
          .from('portal_companies')
          .insert({
            tenant_id: tenant.id,
            name: new_company.name,
            industry: new_company.industry || null,
            website: new_company.website || null,
            gst_number: new_company.gst_number || null,
            email: new_company.email || email,
            phone: new_company.phone || phone || null,
            address: new_company.address || null,
            city: new_company.city || null,
            state: new_company.state || null,
            country: new_company.country || null,
            status: 'pending_verification',
          })
          .select('id, status').single();
        if (coErr) return json({ error: coErr.message }, 500);
        targetCompanyId = createdCo.id;
        companyStatus = createdCo.status;
        await supabase.from('portal_company_locations').insert({
          tenant_id: tenant.id,
          company_id: createdCo.id,
          name: 'Head Office',
          location_type: 'head_office',
          address: new_company.address || null,
          city: new_company.city || null,
          state: new_company.state || null,
          country: new_company.country || null,
          is_primary: true,
        });
      }

      const salt = randomToken(16);
      const password_hash = await hashPassword(password, salt);
      const { data: created, error } = await supabase
        .from('portal_users')
        .insert({
          tenant_id: tenant.id,
          client_id: null,
          full_name,
          email: email.toLowerCase(),
          phone: phone || null,
          password_hash,
          password_salt: salt,
          role: company_mode === 'create' ? 'company_admin' : 'customer',
          is_verified: true,
        })
        .select().single();
      if (error) {
        if (String(error.message).includes('duplicate')) return json({ error: 'Email already registered' }, 409);
        return json({ error: error.message }, 500);
      }

      await supabase.from('portal_company_members').insert({
        tenant_id: tenant.id,
        company_id: targetCompanyId,
        portal_user_id: created.id,
        member_role: company_mode === 'create' ? 'company_admin' : 'end_user',
        employee_id: employee_id || null,
        status: 'pending',
        is_primary_company: true,
      });

      const token = randomToken();
      const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      await supabase.from('portal_sessions').insert({
        portal_user_id: created.id,
        tenant_id: tenant.id,
        session_token: token,
        expires_at: expires,
      });

      return json({
        token,
        user: { id: created.id, email: created.email, full_name: created.full_name, role: created.role },
        pending_approval: true,
        company_status: companyStatus,
      });
    }


    if (action === 'verify_setup_token') {
      const { token } = payload || {};
      if (!token) return json({ error: 'Token required' }, 400);
      const tokenHash = await sha256(token);
      const { data: row } = await supabase.from('portal_password_resets')
        .select('id, portal_user_id, expires_at, used_at, portal_users:portal_user_id(id,email,full_name,tenant_id)')
        .eq('token_hash', tokenHash).maybeSingle();
      if (!row || row.used_at || new Date(row.expires_at) < new Date()) {
        return json({ error: 'Invalid or expired link' }, 400);
      }
      const pu: any = (row as any).portal_users;
      if (!pu || pu.tenant_id !== tenant.id) return json({ error: 'Invalid link' }, 400);
      return json({ email: pu.email, full_name: pu.full_name });
    }

    if (action === 'complete_password_setup') {
      const { token, password } = payload || {};
      if (!token || !password) return json({ error: 'Token and password required' }, 400);
      if (String(password).length < 8) return json({ error: 'Password must be at least 8 characters' }, 400);
      const tokenHash = await sha256(token);
      const { data: row } = await supabase.from('portal_password_resets')
        .select('id, portal_user_id, expires_at, used_at, portal_users:portal_user_id(id,tenant_id,email,full_name,role,client_id)')
        .eq('token_hash', tokenHash).maybeSingle();
      if (!row || row.used_at || new Date(row.expires_at) < new Date()) {
        return json({ error: 'Invalid or expired link' }, 400);
      }
      const pu: any = (row as any).portal_users;
      if (!pu || pu.tenant_id !== tenant.id) return json({ error: 'Invalid link' }, 400);

      const salt = randomToken(16);
      const hash = await hashPassword(password, salt);
      await supabase.from('portal_users').update({
        password_hash: hash, password_salt: salt, is_verified: true, is_active: true,
      }).eq('id', pu.id);
      await supabase.from('portal_password_resets').update({ used_at: new Date().toISOString() }).eq('id', row.id);
      // Activate any pending memberships for this user
      await supabase.from('portal_company_members').update({ status: 'active' })
        .eq('portal_user_id', pu.id).eq('status', 'pending');

      // Auto-login
      const sToken = randomToken();
      const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      await supabase.from('portal_sessions').insert({
        portal_user_id: pu.id, tenant_id: tenant.id, session_token: sToken, expires_at: expires,
      });
      await supabase.from('portal_users').update({ last_login_at: new Date().toISOString() }).eq('id', pu.id);
      return json({ token: sToken, user: { id: pu.id, email: pu.email, full_name: pu.full_name, role: pu.role, client_id: pu.client_id } });
    }

    if (action === 'login') {
      const { email, password } = payload || {};
      if (!email || !password) return json({ error: 'Missing email or password' }, 400);

      const { data: user } = await supabase
        .from('portal_users')
        .select('*')
        .eq('tenant_id', tenant.id)
        .eq('email', String(email).toLowerCase())
        .eq('is_active', true)
        .maybeSingle();

      if (!user) return json({ error: 'Invalid credentials' }, 401);
      const hash = await hashPassword(password, user.password_salt);
      if (hash !== user.password_hash) return json({ error: 'Invalid credentials' }, 401);

      const token = randomToken();
      const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      await supabase.from('portal_sessions').insert({
        portal_user_id: user.id,
        tenant_id: tenant.id,
        session_token: token,
        expires_at: expires,
      });
      await supabase.from('portal_users').update({ last_login_at: new Date().toISOString() }).eq('id', user.id);

      return json({ token, user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role, client_id: user.client_id } });
    }

    if (action === 'logout') {
      if (sessionToken) await supabase.from('portal_sessions').update({ is_revoked: true }).eq('session_token', sessionToken);
      return json({ ok: true });
    }

    // === Authenticated actions below ===
    const session = await authSession(supabase, sessionToken, tenant.id);
    if (!session) return json({ error: 'Unauthorized' }, 401);
    const user = session.portal_users;
    const clientFilter = user.client_id;

    if (action === 'me') {
      let client = null;
      if (clientFilter) {
        const { data } = await supabase.from('clients').select('id, business_name, email, mobile').eq('id', clientFilter).maybeSingle();
        client = data;
      }
      // Resolve membership + company
      const { data: membership } = await supabase
        .from('portal_company_members')
        .select('id, member_role, status, employee_id, department, location_id, company:portal_companies(id, name, code, status, industry, city)')
        .eq('portal_user_id', user.id)
        .order('is_primary_company', { ascending: false })
        .limit(1)
        .maybeSingle();
      return json({
        user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role, client_id: user.client_id },
        client,
        membership: membership || null,
        tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, logo_url: tenant.logo_url, theme: (tenant.settings as any)?.theme || null },
      });
    }

    if (action === 'update_profile') {
      const p = payload || {};
      const updates: Record<string, unknown> = {};
      if (typeof p.full_name === 'string' && p.full_name.trim()) updates.full_name = p.full_name.trim();
      if (typeof p.phone === 'string') updates.phone = p.phone.trim() || null;
      if (typeof p.email === 'string' && p.email.trim()) {
        const newEmail = p.email.trim().toLowerCase();
        if (newEmail !== user.email) {
          const { data: existing } = await supabase
            .from('portal_users')
            .select('id')
            .eq('tenant_id', tenant.id)
            .eq('email', newEmail)
            .maybeSingle();
          if (existing && existing.id !== user.id) return json({ error: 'Email already in use' }, 409);
          updates.email = newEmail;
        }
      }
      if (Object.keys(updates).length === 0) return json({ ok: true, user });
      const { data: updated, error } = await supabase
        .from('portal_users')
        .update(updates)
        .eq('id', user.id)
        .select('id, email, full_name, role, client_id, phone')
        .single();
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, user: updated });
    }

    if (action === 'change_password') {
      const { current_password, new_password } = payload || {};
      if (!current_password || !new_password) return json({ error: 'Both current and new password required' }, 400);
      if (String(new_password).length < 8) return json({ error: 'New password must be at least 8 characters' }, 400);
      const currentHash = await hashPassword(current_password, user.password_salt);
      if (currentHash !== user.password_hash) return json({ error: 'Current password is incorrect' }, 401);
      const newSalt = randomToken(16);
      const newHash = await hashPassword(new_password, newSalt);
      const { error } = await supabase
        .from('portal_users')
        .update({ password_hash: newHash, password_salt: newSalt })
        .eq('id', user.id);
      if (error) return json({ error: error.message }, 400);
      // Revoke all other sessions for safety
      await supabase
        .from('portal_sessions')
        .update({ is_revoked: true })
        .eq('portal_user_id', user.id)
        .neq('session_token', sessionToken);
      return json({ ok: true });
    }



    if (action === 'dashboard') {
      const baseTickets = supabase
        .from('support_tickets')
        .select('id, ticket_number, subject, status, priority, sla_breached, escalation_level, created_at, updated_at, resolved_at, sla_deadline')
        .eq('tenant_id', tenant.id)
        .eq('is_archived', false);

      const ticketsQuery = user.role === 'company_admin' && clientFilter
        ? baseTickets.eq('client_id', clientFilter)
        : baseTickets.or(`raised_by.eq.${user.id},requester_user_id.eq.${user.id},end_user_id.eq.${user.id}`);

      const { data: tickets } = await ticketsQuery.order('created_at', { ascending: false }).limit(100);

      const [assets, amc, visits] = await Promise.all([
        clientFilter
          ? supabase.from('assets').select('id, asset_tag, asset_type, brand, model, status, warranty_expiry').eq('tenant_id', tenant.id).eq('assigned_client_id', clientFilter).is('deleted_at', null)
          : Promise.resolve({ data: [] }),
        clientFilter
          ? supabase.from('amc_contracts').select('id, contract_number, title, start_date, end_date, status').eq('tenant_id', tenant.id).eq('client_id', clientFilter).is('deleted_at', null)
          : Promise.resolve({ data: [] }),
        clientFilter
          ? supabase.from('field_service_visits').select('id, visit_title, visit_date, status, scheduled_time, assigned_user_id, location').eq('tenant_id', tenant.id).eq('client_id', clientFilter).gte('visit_date', new Date().toISOString().slice(0, 10)).order('visit_date').limit(20)
          : Promise.resolve({ data: [] }),
      ]);

      return json({
        tickets: tickets || [],
        assets: assets.data || [],
        amc: amc.data || [],
        visits: visits.data || [],
      });
    }

    if (action === 'ticket_get') {
      const id = payload?.id;
      if (!id) return json({ error: 'id required' }, 400);
      const { data: ticket } = await supabase
        .from('support_tickets').select('*').eq('id', id).eq('tenant_id', tenant.id).maybeSingle();
      if (!ticket) return json({ error: 'Not found' }, 404);
      if (user.role !== 'company_admin' && ticket.raised_by !== user.id && ticket.requester_user_id !== user.id && ticket.end_user_id !== user.id) return json({ error: 'Forbidden' }, 403);
      if (clientFilter && ticket.client_id && ticket.client_id !== clientFilter) return json({ error: 'Forbidden' }, 403);

      const [comments, attachments, primaryEngineer, assigneeRows, category, asset, visits] = await Promise.all([
        supabase.from('ticket_comments').select('id, content, created_at, author_id, is_internal').eq('ticket_id', id).eq('is_internal', false).order('created_at'),
        supabase.from('ticket_attachments').select('id, file_name, file_path, mime_type, created_at').eq('ticket_id', id).order('created_at'),
        ticket.assigned_to
          ? supabase.from('profiles').select('id, full_name, email, mobile, employee_title, photo_url, avatar_url').eq('id', ticket.assigned_to).maybeSingle()
          : Promise.resolve({ data: null }),
        supabase.from('support_ticket_assignees').select('user_id, assigned_at').eq('ticket_id', id),
        ticket.category_id
          ? supabase.from('ticket_categories').select('id, name').eq('id', ticket.category_id).eq('tenant_id', tenant.id).maybeSingle()
          : Promise.resolve({ data: null }),
        ticket.asset_id
          ? supabase.from('assets').select('id, asset_tag, asset_type, brand, model').eq('id', ticket.asset_id).eq('tenant_id', tenant.id).maybeSingle()
          : Promise.resolve({ data: null }),
        supabase.from('field_service_visits')
          .select('id, visit_title, visit_date, scheduled_time, status, location, assigned_user_id, check_in_time, check_out_time, work_done_summary, expected_duration, problem_description, ticket_id')
          .eq('tenant_id', tenant.id)
          .or(`ticket_id.eq.${id},asset_id.eq.${ticket.asset_id || '00000000-0000-0000-0000-000000000000'},client_id.eq.${ticket.client_id || '00000000-0000-0000-0000-000000000000'}`)
          .order('visit_date', { ascending: false })
          .limit(10),
      ]);

      // Collect engineer user ids: from ticket.assigned_to, support_ticket_assignees, and visits
      const allEngIds = Array.from(new Set([
        ticket.assigned_to,
        ...((assigneeRows.data || []).map((a: any) => a.user_id)),
        ...((visits.data || []).map((v: any) => v.assigned_user_id)),
      ].filter(Boolean)));
      const { data: engProfiles } = allEngIds.length
        ? await supabase.from('profiles').select('id, full_name, mobile, email, employee_title, photo_url, avatar_url').in('id', allEngIds)
        : { data: [] };
      const engMap = Object.fromEntries((engProfiles || []).map((e: any) => [e.id, e]));
      const assignedEngineers = Array.from(new Set([
        ticket.assigned_to,
        ...((assigneeRows.data || []).map((a: any) => a.user_id)),
      ].filter(Boolean))).map((uid: any) => engMap[uid]).filter(Boolean);
      const visitsWithEng = (visits.data || []).map((v: any) => ({ ...v, engineer: engMap[v.assigned_user_id] || null }));
      const engineer = { data: primaryEngineer.data || assignedEngineers[0] || null };

      const tl: { ts: string; label: string; kind: string; detail?: string }[] = [];
      tl.push({ ts: ticket.created_at, label: 'Ticket Created', kind: 'created' });
      if (assignedEngineers.length) tl.push({ ts: ticket.updated_at, label: 'Engineer Assigned', kind: 'assigned', detail: assignedEngineers.map((e: any) => e.full_name).join(', ') });
      if (ticket.first_response_at) tl.push({ ts: ticket.first_response_at, label: 'First Response', kind: 'response' });
      (visitsWithEng || []).forEach((v: any) => {
        const engName = v.engineer?.full_name;
        tl.push({ ts: (v.visit_date || ticket.created_at) + (v.scheduled_time ? `T${v.scheduled_time}` : 'T09:00'), label: `Visit ${v.status}`, kind: 'visit', detail: [v.visit_title || v.location, engName].filter(Boolean).join(' · ') });
        if (v.check_in_time) tl.push({ ts: v.check_in_time, label: 'Engineer Checked In', kind: 'checkin', detail: [engName, v.location].filter(Boolean).join(' · ') });
        if (v.check_out_time) tl.push({ ts: v.check_out_time, label: 'Engineer Checked Out', kind: 'checkout', detail: engName });
      });
      (comments.data || []).forEach((c: any) => tl.push({ ts: c.created_at, label: 'Conversation update', kind: 'comment' }));
      if ((ticket.escalation_level || 0) > 0) tl.push({ ts: ticket.updated_at, label: `Escalated (Level ${ticket.escalation_level})`, kind: 'escalation' });
      if (ticket.resolved_at) tl.push({ ts: ticket.resolved_at, label: 'Resolved by Engineer', kind: 'resolved', detail: ticket.resolution_notes });
      tl.sort((a, b) => +new Date(a.ts) - +new Date(b.ts));

      return json({
        ticket,
        comments: comments.data || [],
        attachments: attachments.data || [],
        engineer: engineer.data || null,
        assigned_engineers: assignedEngineers,
        category: category.data || null,
        asset: asset.data || null,
        visits: visitsWithEng,
        timeline: tl,
      });
    }

    if (action === 'ticket_approve_resolution') {
      const { ticket_id, feedback, rating } = payload || {};
      if (!ticket_id) return json({ error: 'ticket_id required' }, 400);
      const { data: ticket } = await supabase.from('support_tickets').select('id, raised_by, client_id, requester_user_id, end_user_id').eq('id', ticket_id).eq('tenant_id', tenant.id).maybeSingle();
      if (!ticket) return json({ error: 'Not found' }, 404);
      if (user.role !== 'company_admin' && ticket.raised_by !== user.id && ticket.requester_user_id !== user.id && ticket.end_user_id !== user.id) return json({ error: 'Forbidden' }, 403);
      if (clientFilter && ticket.client_id && ticket.client_id !== clientFilter) return json({ error: 'Forbidden' }, 403);
      await supabase.from('support_tickets').update({ status: 'closed', updated_at: new Date().toISOString() }).eq('id', ticket_id);
      await supabase.from('ticket_comments').insert({
        ticket_id, tenant_id: tenant.id, author_id: user.id, is_internal: false,
        content: `✅ Customer approved resolution.${rating ? ` Rating: ${rating}/5.` : ''}${feedback ? `\n\nFeedback: ${feedback}` : ''}`,
      });
      return json({ ok: true });
    }

    if (action === 'ticket_reject_resolution') {
      const { ticket_id, reason } = payload || {};
      if (!ticket_id || !reason) return json({ error: 'ticket_id and reason required' }, 400);
      const { data: ticket } = await supabase.from('support_tickets').select('id, raised_by, client_id, requester_user_id, end_user_id').eq('id', ticket_id).eq('tenant_id', tenant.id).maybeSingle();
      if (!ticket) return json({ error: 'Not found' }, 404);
      if (user.role !== 'company_admin' && ticket.raised_by !== user.id && ticket.requester_user_id !== user.id && ticket.end_user_id !== user.id) return json({ error: 'Forbidden' }, 403);
      if (clientFilter && ticket.client_id && ticket.client_id !== clientFilter) return json({ error: 'Forbidden' }, 403);
      await supabase.from('support_tickets').update({ status: 'in_progress', resolved_at: null, resolution_notes: null, updated_at: new Date().toISOString() }).eq('id', ticket_id);
      await supabase.from('ticket_comments').insert({
        ticket_id, tenant_id: tenant.id, author_id: user.id, is_internal: false,
        content: `❌ Customer rejected resolution / requested rework.\n\nReason: ${reason}`,
      });
      return json({ ok: true });
    }

    if (action === 'visits_list') {
      if (!clientFilter) return json({ visits: [] });
      const { data } = await supabase
        .from('field_service_visits')
        .select('id, visit_title, visit_type, visit_date, scheduled_time, status, location, assigned_user_id, check_in_time, check_out_time, work_done_summary, expected_duration, problem_description')
        .eq('tenant_id', tenant.id)
        .eq('client_id', clientFilter)
        .order('visit_date', { ascending: false })
        .limit(100);
      const engIds = Array.from(new Set((data || []).map((v: any) => v.assigned_user_id).filter(Boolean)));
      const { data: engs } = engIds.length
        ? await supabase.from('profiles').select('id, full_name, mobile, email, employee_title, photo_url, avatar_url').in('id', engIds)
        : { data: [] };
      const engMap = Object.fromEntries((engs || []).map((e: any) => [e.id, e]));
      return json({ visits: (data || []).map((v: any) => ({ ...v, engineer: engMap[v.assigned_user_id] || null })) });
    }

    if (action === 'ticket_create') {
      const { subject, description, priority, category_id, subcategory_id, asset_id } = payload || {};
      if (!subject) return json({ error: 'subject required' }, 400);

      // Resolve the user's primary company membership so we can link the ticket
      // to the right portal_company (and therefore the right CRM client).
      let resolvedCompanyId: string | null = null;
      let resolvedClientId: string | null = user.client_id || null;
      const { data: mem } = await supabase
        .from('portal_company_members')
        .select('company_id, company:portal_companies(id, client_id)')
        .eq('portal_user_id', user.id)
        .eq('status', 'active')
        .order('is_primary_company', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (mem) {
        resolvedCompanyId = (mem as any).company_id || null;
        if (!resolvedClientId) resolvedClientId = (mem as any)?.company?.client_id || null;
      }

      // ticket number
      const tn = `TKT-${Date.now().toString(36).toUpperCase()}`;

      // Pull defaults from sub-category first (more specific), then category
      const catRowId = subcategory_id || category_id;
      const { data: cat } = catRowId
        ? await supabase.from('ticket_categories')
            .select('default_sla_hours, default_response_hours, default_priority')
            .eq('id', catRowId).eq('tenant_id', tenant.id).maybeSingle()
        : { data: null } as any;

      const slaHours = cat?.default_sla_hours ?? 24;
      const responseHours = cat?.default_response_hours ?? 4;
      const finalPriority = priority || cat?.default_priority || 'medium';

      const sla_deadline = new Date(Date.now() + slaHours * 3600 * 1000).toISOString();

      const { data: created, error } = await supabase
        .from('support_tickets')
        .insert({
          tenant_id: tenant.id,
          ticket_number: tn,
          subject,
          description: description || null,
          priority: finalPriority,
          status: 'open',
          client_id: resolvedClientId,
          company_id: resolvedCompanyId,
          requester_user_id: user.id,
          category_id: category_id || null,
          subcategory_id: subcategory_id || null,
          asset_id: asset_id || null,
          sla_hours: slaHours,
          response_sla_hours: responseHours,
          sla_deadline,
          raised_by: user.id,
          raised_by_type: 'client',
          source: 'portal',
          contact_person_name: user.full_name,
          contact_person_email: user.email,
          contact_person_phone: user.phone,
        })
        .select()
        .single();
      if (error) return json({ error: error.message }, 500);

      // Fire ticket.created notification via central dispatcher (fire-and-forget)
      try {
        const baseUrl = await resolvePortalBaseUrl(req, supabase, tenant.id);
        supabase.functions.invoke('itsm-notify', {
          body: {
            event_key: 'ticket.created',
            ticket_id: (created as any)?.id,
            actor_user_id: user.id,
            extra: { base_url: baseUrl },
          },
        }).catch((e) => console.error('[support-portal] itsm-notify failed:', e));
      } catch (e) {
        console.error('[support-portal] itsm-notify dispatch error:', e);
      }

      return json({ ticket: created });
    }


    if (action === 'ticket_comment') {
      const { ticket_id, content } = payload || {};
      if (!ticket_id || !content) return json({ error: 'ticket_id and content required' }, 400);
      const { data: ticket } = await supabase.from('support_tickets').select('id, raised_by, client_id, is_locked, locked_reason, company_admin_user_id, requester_user_id, end_user_id').eq('id', ticket_id).eq('tenant_id', tenant.id).maybeSingle();
      if (!ticket) return json({ error: 'Not found' }, 404);
      if (user.role !== 'company_admin' && ticket.raised_by !== user.id && ticket.requester_user_id !== user.id && ticket.end_user_id !== user.id) return json({ error: 'Forbidden' }, 403);
      if (clientFilter && ticket.client_id && ticket.client_id !== clientFilter) return json({ error: 'Forbidden' }, 403);
      // Locked tickets: only company admin (or the assigned company_admin) can comment
      if (ticket.is_locked && user.role !== 'company_admin' && ticket.company_admin_user_id !== user.id) {
        return json({ error: ticket.locked_reason ? `Ticket is locked: ${ticket.locked_reason}` : 'This ticket is locked by support. Please contact your company admin.' }, 423);
      }
      const { error } = await supabase.from('ticket_comments').insert({
        ticket_id,
        tenant_id: tenant.id,
        author_id: user.id,
        content,
        is_internal: false,
      });
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }


    if (action === 'categories') {
      const { data } = await supabase
        .from('ticket_categories')
        .select('id, name, parent_id, default_priority, default_sla_hours, is_active')
        .eq('tenant_id', tenant.id)
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .order('name', { ascending: true });
      return json({ categories: data || [] });
    }


    if (action === 'knowledge_list') {
      const search = payload?.search?.toString().trim();
      let q = supabase
        .from('knowledge_articles')
        .select('id, title, slug, category, content, tags, views_count, created_at')
        .eq('tenant_id', tenant.id)
        .eq('status', 'published')
        .in('visibility', ['public', 'customers'])
        .order('views_count', { ascending: false })
        .limit(50);
      if (search) q = q.ilike('title', `%${search}%`);
      const { data } = await q;
      return json({ articles: data || [] });
    }

    return json({ error: 'Unknown action' }, 400);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
