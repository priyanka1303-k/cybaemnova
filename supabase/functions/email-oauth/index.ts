import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// OAuth config from secrets
const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_OAUTH_CLIENT_ID') || '';
const GOOGLE_CLIENT_SECRET = Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET') || '';
const MICROSOFT_CLIENT_ID = Deno.env.get('MICROSOFT_OAUTH_CLIENT_ID') || '';
const MICROSOFT_CLIENT_SECRET = Deno.env.get('MICROSOFT_OAUTH_CLIENT_SECRET') || '';

interface OAuthTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  scope?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const body = await req.json().catch(() => ({}));
    const action = body.action || url.searchParams.get('action');

    // Authenticate the user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const userId = claimsData.claims.sub as string;

    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    switch (action) {
      case 'get_auth_url': {
        const { provider, redirect_uri, tenant_id } = body;
        let authUrl = '';

        if (provider === 'google') {
          if (!GOOGLE_CLIENT_ID) {
            return jsonResponse({ error: 'Google OAuth not configured. Please add GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET.' }, 400);
          }
          const scopes = [
            'https://www.googleapis.com/auth/gmail.send',
            'https://www.googleapis.com/auth/gmail.readonly',
            'https://www.googleapis.com/auth/gmail.modify',
            'https://www.googleapis.com/auth/userinfo.email',
          ].join(' ');
          const state = btoa(JSON.stringify({ provider, userId, tenant_id }));
          authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
            `client_id=${encodeURIComponent(GOOGLE_CLIENT_ID)}` +
            `&redirect_uri=${encodeURIComponent(redirect_uri)}` +
            `&response_type=code` +
            `&scope=${encodeURIComponent(scopes)}` +
            `&access_type=offline` +
            `&prompt=consent` +
            `&state=${encodeURIComponent(state)}`;
        } else if (provider === 'microsoft') {
          if (!MICROSOFT_CLIENT_ID) {
            return jsonResponse({ error: 'Microsoft OAuth not configured. Please add MICROSOFT_OAUTH_CLIENT_ID and MICROSOFT_OAUTH_CLIENT_SECRET.' }, 400);
          }
          const scopes = [
            'Mail.Send',
            'Mail.Read',
            'Mail.ReadWrite',
            'User.Read',
            'offline_access',
          ].join(' ');
          const state = btoa(JSON.stringify({ provider, userId, tenant_id }));
          authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
            `client_id=${encodeURIComponent(MICROSOFT_CLIENT_ID)}` +
            `&redirect_uri=${encodeURIComponent(redirect_uri)}` +
            `&response_type=code` +
            `&scope=${encodeURIComponent(scopes)}` +
            `&state=${encodeURIComponent(state)}`;
        } else {
          return jsonResponse({ error: 'Invalid provider' }, 400);
        }

        return jsonResponse({ auth_url: authUrl });
      }

      case 'exchange_code': {
        const { provider, code, redirect_uri, tenant_id } = body;
        let tokenData: OAuthTokenResponse;
        let userEmail = '';

        if (provider === 'google') {
          // Exchange code for tokens
          const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              code,
              client_id: GOOGLE_CLIENT_ID,
              client_secret: GOOGLE_CLIENT_SECRET,
              redirect_uri,
              grant_type: 'authorization_code',
            }),
          });
          tokenData = await tokenRes.json();
          if (!tokenData.access_token) {
            return jsonResponse({ error: 'Failed to exchange code', details: tokenData }, 400);
          }

          // Get user email
          const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` },
          });
          const profile = await profileRes.json();
          userEmail = profile.email;
        } else if (provider === 'microsoft') {
          const tokenRes = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              code,
              client_id: MICROSOFT_CLIENT_ID,
              client_secret: MICROSOFT_CLIENT_SECRET,
              redirect_uri,
              grant_type: 'authorization_code',
              scope: 'Mail.Send Mail.Read Mail.ReadWrite User.Read offline_access',
            }),
          });
          tokenData = await tokenRes.json();
          if (!tokenData.access_token) {
            return jsonResponse({ error: 'Failed to exchange code', details: tokenData }, 400);
          }

          // Get user email
          const profileRes = await fetch('https://graph.microsoft.com/v1.0/me', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` },
          });
          const profile = await profileRes.json();
          userEmail = profile.mail || profile.userPrincipalName;
        } else {
          return jsonResponse({ error: 'Invalid provider' }, 400);
        }

        // Store tokens
        const expiresAt = new Date(Date.now() + (tokenData.expires_in || 3600) * 1000).toISOString();
        const { data: account, error: upsertError } = await adminClient
          .from('email_oauth_accounts')
          .upsert({
            user_id: userId,
            tenant_id: tenant_id,
            provider,
            email: userEmail,
            access_token_encrypted: tokenData.access_token,
            refresh_token_encrypted: tokenData.refresh_token || null,
            token_expires_at: expiresAt,
            scopes: tokenData.scope?.split(' ') || [],
            is_active: true,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id,provider,email',
          })
          .select()
          .single();

        if (upsertError) {
          console.error('Failed to store OAuth account:', upsertError);
          return jsonResponse({ error: 'Failed to store account' }, 500);
        }

        return jsonResponse({ success: true, account: { id: account.id, email: userEmail, provider } });
      }

      case 'refresh_token': {
        const { account_id } = body;
        const { data: account } = await adminClient
          .from('email_oauth_accounts')
          .select('*')
          .eq('id', account_id)
          .eq('user_id', userId)
          .single();

        if (!account || !account.refresh_token_encrypted) {
          return jsonResponse({ error: 'No refresh token available' }, 400);
        }

        let tokenData: OAuthTokenResponse;
        if (account.provider === 'google') {
          const res = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              refresh_token: account.refresh_token_encrypted,
              client_id: GOOGLE_CLIENT_ID,
              client_secret: GOOGLE_CLIENT_SECRET,
              grant_type: 'refresh_token',
            }),
          });
          tokenData = await res.json();
        } else {
          const res = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              refresh_token: account.refresh_token_encrypted,
              client_id: MICROSOFT_CLIENT_ID,
              client_secret: MICROSOFT_CLIENT_SECRET,
              grant_type: 'refresh_token',
            }),
          });
          tokenData = await res.json();
        }

        if (!tokenData.access_token) {
          return jsonResponse({ error: 'Token refresh failed' }, 400);
        }

        await adminClient
          .from('email_oauth_accounts')
          .update({
            access_token_encrypted: tokenData.access_token,
            refresh_token_encrypted: tokenData.refresh_token || account.refresh_token_encrypted,
            token_expires_at: new Date(Date.now() + (tokenData.expires_in || 3600) * 1000).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', account_id);

        return jsonResponse({ success: true });
      }

      case 'disconnect': {
        const { account_id } = body;
        await adminClient
          .from('email_oauth_accounts')
          .update({ is_active: false, access_token_encrypted: null, refresh_token_encrypted: null })
          .eq('id', account_id)
          .eq('user_id', userId);
        return jsonResponse({ success: true });
      }

      case 'list_accounts': {
        const { data: accounts } = await supabase
          .from('email_oauth_accounts')
          .select('id, provider, email, is_active, last_sync_at, created_at')
          .eq('user_id', userId)
          .eq('is_active', true);
        return jsonResponse({
          accounts: accounts || [],
          configured_providers: {
            google: !!GOOGLE_CLIENT_ID && !!GOOGLE_CLIENT_SECRET,
            microsoft: !!MICROSOFT_CLIENT_ID && !!MICROSOFT_CLIENT_SECRET,
          },
        });
      }

      case 'send_email': {
        const { account_id, to, subject, html, cc } = body;
        const { data: account } = await adminClient
          .from('email_oauth_accounts')
          .select('*')
          .eq('id', account_id)
          .eq('user_id', userId)
          .single();

        if (!account || !account.access_token_encrypted) {
          return jsonResponse({ error: 'Account not found or not connected' }, 400);
        }

        // Check if token needs refresh
        if (account.token_expires_at && new Date(account.token_expires_at) < new Date()) {
          // Auto-refresh
          const refreshBody = JSON.stringify({ action: 'refresh_token', account_id });
          // Self-call to refresh
          await refreshTokenInline(adminClient, account);
        }

        // Re-fetch after potential refresh
        const { data: freshAccount } = await adminClient
          .from('email_oauth_accounts')
          .select('*')
          .eq('id', account_id)
          .single();

        if (freshAccount?.provider === 'google') {
          return await sendViaGmail(freshAccount!, to, subject, html, cc);
        } else if (freshAccount?.provider === 'microsoft') {
          return await sendViaMicrosoft(freshAccount!, to, subject, html, cc);
        }

        return jsonResponse({ error: 'Unknown provider' }, 400);
      }

      case 'sync_emails': {
        const { account_id, lead_id, prospect_id, client_id } = body;
        const { data: account } = await adminClient
          .from('email_oauth_accounts')
          .select('*')
          .eq('id', account_id)
          .eq('user_id', userId)
          .single();

        if (!account) {
          return jsonResponse({ error: 'Account not found' }, 404);
        }

        // Auto refresh if expired
        if (account.token_expires_at && new Date(account.token_expires_at) < new Date()) {
          await refreshTokenInline(adminClient, account);
        }

        const { data: freshAccount } = await adminClient
          .from('email_oauth_accounts')
          .select('*')
          .eq('id', account_id)
          .single();

        let messages: any[] = [];
        if (freshAccount?.provider === 'google') {
          messages = await fetchGmailMessages(freshAccount!, 20);
        } else if (freshAccount?.provider === 'microsoft') {
          messages = await fetchOutlookMessages(freshAccount!, 20);
        }

        // Store messages and create threads
        const tenantId = freshAccount!.tenant_id;
        for (const msg of messages) {
          // Find or create thread
          let threadId: string;
          const { data: existingThread } = await adminClient
            .from('email_threads')
            .select('id')
            .eq('external_thread_id', msg.threadId)
            .eq('oauth_account_id', account_id)
            .maybeSingle();

          if (existingThread) {
            threadId = existingThread.id;
          } else {
            const { data: newThread } = await adminClient
              .from('email_threads')
              .insert({
                tenant_id: tenantId,
                user_id: userId,
                oauth_account_id: account_id,
                external_thread_id: msg.threadId,
                subject: msg.subject,
                lead_id: lead_id || null,
                prospect_id: prospect_id || null,
                client_id: client_id || null,
                last_message_at: msg.date,
                message_count: 1,
                snippet: msg.snippet,
              })
              .select('id')
              .single();
            threadId = newThread!.id;
          }

          // Check if message already synced
          const { data: existingMsg } = await adminClient
            .from('email_messages')
            .select('id')
            .eq('external_message_id', msg.id)
            .maybeSingle();

          if (!existingMsg) {
            await adminClient.from('email_messages').insert({
              tenant_id: tenantId,
              user_id: userId,
              thread_id: threadId,
              external_message_id: msg.id,
              direction: msg.from === freshAccount!.email ? 'outbound' : 'inbound',
              from_email: msg.from,
              from_name: msg.fromName,
              to_emails: msg.to,
              cc_emails: msg.cc,
              subject: msg.subject,
              body_html: msg.bodyHtml,
              body_text: msg.bodyText,
              snippet: msg.snippet,
              has_attachments: msg.hasAttachments,
              sent_at: msg.date,
              received_at: msg.date,
              is_read: msg.isRead,
            });

            // Update thread
            await adminClient
              .from('email_threads')
              .update({
                last_message_at: msg.date,
                snippet: msg.snippet,
                updated_at: new Date().toISOString(),
              })
              .eq('id', threadId);
          }
        }

        // Update last sync
        await adminClient
          .from('email_oauth_accounts')
          .update({ last_sync_at: new Date().toISOString() })
          .eq('id', account_id);

        return jsonResponse({ success: true, synced_count: messages.length });
      }

      default:
        return jsonResponse({ error: 'Invalid action' }, 400);
    }
  } catch (error: unknown) {
    console.error('OAuth error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function refreshTokenInline(adminClient: any, account: any) {
  let tokenUrl = '';
  let params: Record<string, string> = {};

  if (account.provider === 'google') {
    tokenUrl = 'https://oauth2.googleapis.com/token';
    params = {
      refresh_token: account.refresh_token_encrypted,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      grant_type: 'refresh_token',
    };
  } else {
    tokenUrl = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
    params = {
      refresh_token: account.refresh_token_encrypted,
      client_id: MICROSOFT_CLIENT_ID,
      client_secret: MICROSOFT_CLIENT_SECRET,
      grant_type: 'refresh_token',
    };
  }

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
  });
  const tokenData = await res.json();

  if (tokenData.access_token) {
    await adminClient
      .from('email_oauth_accounts')
      .update({
        access_token_encrypted: tokenData.access_token,
        refresh_token_encrypted: tokenData.refresh_token || account.refresh_token_encrypted,
        token_expires_at: new Date(Date.now() + (tokenData.expires_in || 3600) * 1000).toISOString(),
      })
      .eq('id', account.id);
  }
}

async function sendViaGmail(account: any, to: string, subject: string, html: string, cc?: string[]) {
  const boundary = 'boundary_' + Date.now();
  const ccHeader = cc?.length ? `Cc: ${cc.join(', ')}\r\n` : '';
  const raw = [
    `From: ${account.email}\r\n`,
    `To: ${to}\r\n`,
    ccHeader,
    `Subject: ${subject}\r\n`,
    `MIME-Version: 1.0\r\n`,
    `Content-Type: text/html; charset=utf-8\r\n`,
    `\r\n`,
    html,
  ].join('');

  const encodedMessage = btoa(unescape(encodeURIComponent(raw)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${account.access_token_encrypted}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: encodedMessage }),
  });

  const result = await res.json();
  if (res.ok) {
    return jsonResponse({ success: true, message_id: result.id, email_id: `gmail_${result.id}` });
  }
  return jsonResponse({ success: false, error: result.error?.message || 'Gmail send failed' }, 500);
}

async function sendViaMicrosoft(account: any, to: string, subject: string, html: string, cc?: string[]) {
  const message: any = {
    message: {
      subject,
      body: { contentType: 'HTML', content: html },
      toRecipients: [{ emailAddress: { address: to } }],
    },
    saveToSentItems: true,
  };

  if (cc?.length) {
    message.message.ccRecipients = cc.map((e: string) => ({ emailAddress: { address: e } }));
  }

  const res = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${account.access_token_encrypted}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(message),
  });

  if (res.ok || res.status === 202) {
    return jsonResponse({ success: true, email_id: `outlook_${Date.now()}` });
  }
  const err = await res.json().catch(() => ({}));
  return jsonResponse({ success: false, error: err.error?.message || 'Outlook send failed' }, 500);
}

async function fetchGmailMessages(account: any, maxResults = 20) {
  const res = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`,
    { headers: { Authorization: `Bearer ${account.access_token_encrypted}` } }
  );
  const data = await res.json();
  if (!data.messages) return [];

  const messages = [];
  for (const msg of data.messages.slice(0, maxResults)) {
    const detail = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=full`,
      { headers: { Authorization: `Bearer ${account.access_token_encrypted}` } }
    );
    const msgData = await detail.json();

    const headers = msgData.payload?.headers || [];
    const getHeader = (name: string) => headers.find((h: any) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

    let bodyHtml = '';
    let bodyText = '';
    const parts = msgData.payload?.parts || [];
    if (parts.length) {
      for (const part of parts) {
        if (part.mimeType === 'text/html' && part.body?.data) {
          bodyHtml = atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
        }
        if (part.mimeType === 'text/plain' && part.body?.data) {
          bodyText = atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
        }
      }
    } else if (msgData.payload?.body?.data) {
      bodyText = atob(msgData.payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
    }

    messages.push({
      id: msg.id,
      threadId: msg.threadId,
      subject: getHeader('Subject'),
      from: getHeader('From').match(/<(.+)>/)?.[1] || getHeader('From'),
      fromName: getHeader('From').split('<')[0]?.trim() || '',
      to: [getHeader('To')],
      cc: getHeader('Cc') ? [getHeader('Cc')] : [],
      date: new Date(parseInt(msgData.internalDate)).toISOString(),
      snippet: msgData.snippet,
      bodyHtml,
      bodyText,
      hasAttachments: parts.some((p: any) => p.filename),
      isRead: !msgData.labelIds?.includes('UNREAD'),
    });
  }
  return messages;
}

async function fetchOutlookMessages(account: any, maxResults = 20) {
  const res = await fetch(
    `https://graph.microsoft.com/v1.0/me/messages?$top=${maxResults}&$orderby=receivedDateTime desc&$select=id,conversationId,subject,from,toRecipients,ccRecipients,body,bodyPreview,receivedDateTime,hasAttachments,isRead`,
    { headers: { Authorization: `Bearer ${account.access_token_encrypted}` } }
  );
  const data = await res.json();
  if (!data.value) return [];

  return data.value.map((msg: any) => ({
    id: msg.id,
    threadId: msg.conversationId,
    subject: msg.subject,
    from: msg.from?.emailAddress?.address || '',
    fromName: msg.from?.emailAddress?.name || '',
    to: msg.toRecipients?.map((r: any) => r.emailAddress?.address) || [],
    cc: msg.ccRecipients?.map((r: any) => r.emailAddress?.address) || [],
    date: msg.receivedDateTime,
    snippet: msg.bodyPreview,
    bodyHtml: msg.body?.contentType === 'html' ? msg.body.content : '',
    bodyText: msg.body?.contentType === 'text' ? msg.body.content : '',
    hasAttachments: msg.hasAttachments,
    isRead: msg.isRead,
  }));
}
