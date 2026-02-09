import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { companyName, companyDomain, adminName, adminEmail, password, country, currency } = await req.json()

    // Validate inputs
    if (!companyName || !companyDomain || !adminName || !adminEmail || !password) {
      return new Response(JSON.stringify({ error: 'All fields are required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (password.length < 6) {
      return new Response(JSON.stringify({ error: 'Password must be at least 6 characters' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Check domain uniqueness
    const { data: existingTenant } = await supabaseAdmin
      .from('tenants')
      .select('id')
      .eq('company_domain', companyDomain.toLowerCase().trim())
      .maybeSingle()

    if (existingTenant) {
      return new Response(JSON.stringify({ error: 'A company with this domain already exists' }), {
        status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Check email uniqueness
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers()
    const emailExists = existingUsers?.users?.some(u => u.email === adminEmail.toLowerCase().trim())
    if (emailExists) {
      return new Response(JSON.stringify({ error: 'An account with this email already exists' }), {
        status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // 1. Create tenant
    const now = new Date()
    const trialEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

    const { data: tenant, error: tenantError } = await supabaseAdmin
      .from('tenants')
      .insert({
        name: companyName.trim(),
        company_domain: companyDomain.toLowerCase().trim(),
        country: country || 'India',
        currency: currency || 'INR',
        slug: companyDomain.toLowerCase().trim().replace(/[^a-z0-9]/g, '-'),
        status: 'trial',
        plan: 'trial',
        trial_expires_at: trialEnd.toISOString(),
        trial_starts_at: now.toISOString(),
        max_users: 5,
        user_limit: 5,
        is_read_only: false,
      })
      .select()
      .single()

    if (tenantError) {
      console.error('Tenant creation error:', tenantError)
      return new Response(JSON.stringify({ error: 'Failed to create company: ' + tenantError.message }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // 2. Create admin user
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: adminEmail.toLowerCase().trim(),
      password,
      email_confirm: true,
      user_metadata: {
        full_name: adminName.trim(),
        role: 'admin',
        tenant_id: tenant.id,
      }
    })

    if (authError) {
      // Rollback tenant
      await supabaseAdmin.from('tenants').delete().eq('id', tenant.id)
      console.error('Auth user creation error:', authError)
      return new Response(JSON.stringify({ error: 'Failed to create admin account: ' + authError.message }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // 3. Update tenant with admin id
    await supabaseAdmin
      .from('tenants')
      .update({ primary_admin_id: authUser.user.id })
      .eq('id', tenant.id)

    // 4. Create profile
    await supabaseAdmin.from('profiles').upsert({
      id: authUser.user.id,
      email: adminEmail.toLowerCase().trim(),
      full_name: adminName.trim(),
      tenant_id: tenant.id,
      is_active: true,
      lifecycle_state: 'active',
    })

    // 5. Create tenant membership (owner)
    await supabaseAdmin.from('tenant_memberships').insert({
      tenant_id: tenant.id,
      user_id: authUser.user.id,
      is_owner: true,
      is_active: true,
    })

    // 6. Assign admin role
    await supabaseAdmin.from('user_roles').insert({
      user_id: authUser.user.id,
      role: 'admin',
    })

    return new Response(JSON.stringify({
      success: true,
      tenantId: tenant.id,
      message: 'Company registered successfully. You can now sign in.',
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('Registration error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
