// Future Dimensions Client Portal - Secure Admin Edge Function
// Deploy as Supabase Edge Function named: admin-access
// Required secrets:
// SUPABASE_URL
// SUPABASE_SERVICE_ROLE_KEY
// Admins: users with app_metadata.role = admin, plus info@futuredimensionsco.com (ADMIN_EMAILS is no longer read)
// PORTAL_REDIRECT_URL=https://www.futuredimensionsco.com/app/

import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || 'https://www.futuredimensionsco.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function requiredEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required secret: ${name}`);
  return value;
}

function normalizeEmail(email: string) {
  return String(email || '').trim().toLowerCase();
}

function adminEmails() {
  // Fixed on purpose: an older ADMIN_EMAILS secret may still list personal emails.
  return 'info@futuredimensionsco.com'
    .split(',')
    .map((x) => normalizeEmail(x))
    .filter(Boolean);
}

async function getCallerUser(req: Request, admin: ReturnType<typeof createClient>) {
  const authHeader = req.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) throw new Error('Missing Authorization token');

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) throw new Error('Invalid session token');

  const email = normalizeEmail(data.user.email || '');
  const role = String(data.user.app_metadata?.role || '').toLowerCase();
  const isAdmin = adminEmails().includes(email) || ['admin', 'owner', 'manager'].includes(role);
  if (!isAdmin) throw new Error('This action is for admins only');

  return data.user;
}

async function findUserIdByEmail(admin: ReturnType<typeof createClient>, email: string) {
  const target = normalizeEmail(email);
  let page = 1;
  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (error) break;
    const found = data.users.find((u) => normalizeEmail(u.email || '') === target);
    if (found) return found.id;
    if (data.users.length < 100) break;
    page += 1;
  }
  return null;
}

async function createOrInviteUser(admin: ReturnType<typeof createClient>, payload: { email: string; name?: string; company?: string; redirectTo?: string }) {
  const email = normalizeEmail(payload.email);
  if (!email) throw new Error('Email is required');

  const redirectTo = payload.redirectTo || Deno.env.get('PORTAL_REDIRECT_URL') || 'https://www.futuredimensionsco.com/app/';
  let userId = await findUserIdByEmail(admin, email);

  if (!userId) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: {
        name: payload.name || '',
        company: payload.company || '',
      },
    });

    if (!error && data?.user) {
      userId = data.user.id;
      await admin.auth.admin.updateUserById(userId, { app_metadata: { role: 'client' } });
      return { user_id: userId, email_sent: true };
    }

    // If SMTP blocks the email or the user exists but was not found, create confirmed user and generate fallback link.
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { name: payload.name || '', company: payload.company || '' },
      app_metadata: { role: 'client' },
    });

    if (!createError && created?.user) {
      userId = created.user.id;
    } else if (createError && !String(createError.message || '').toLowerCase().includes('already')) {
      // Continue to generate link if account exists; otherwise surface the error.
      throw createError;
    }
  }

  // Generate a magic link fallback. This returns a link to the admin; it may not send an email automatically.
  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
    options: { redirectTo },
  });
  if (linkError) throw linkError;

  return { user_id: userId, email_sent: false, action_link: linkData?.properties?.action_link || null };
}

async function clientFromRequest(admin: ReturnType<typeof createClient>, requestId: string, userId?: string | null) {
  const { data: request, error } = await admin
    .from('access_requests')
    .select('*')
    .eq('id', requestId)
    .single();
  if (error || !request) throw error || new Error('Request not found');

  const row = {
    user_id: userId || null,
    name: request.company || '',
    contact_name: request.contact_name || '',
    email: normalizeEmail(request.email || ''),
    phone: request.phone || '',
    status: 'active',
    source_request_id: request.id,
    updated_at: new Date().toISOString(),
  };

  const { data: client, error: upsertError } = await admin
    .from('clients')
    .upsert(row, { onConflict: 'email' })
    .select('*')
    .single();
  if (upsertError) throw upsertError;

  return { request, client };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = requiredEnv('SUPABASE_URL');
    const serviceRoleKey = requiredEnv('SUPABASE_SERVICE_ROLE_KEY');
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const caller = await getCallerUser(req, admin);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');

    if (action === 'approve_request') {
      const { error } = await admin
        .from('access_requests')
        .update({ status: 'approved', reviewed_by: caller.email, reviewed_at: new Date().toISOString() })
        .eq('id', body.request_id);
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === 'reject_request') {
      const { error } = await admin
        .from('access_requests')
        .update({ status: 'rejected', reviewed_by: caller.email, reviewed_at: new Date().toISOString() })
        .eq('id', body.request_id);
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === 'create_client') {
      const client = body.client || {};
      const row = {
        user_id: client.user_id || null,
        name: client.name || client.company || '',
        contact_name: client.contact_name || '',
        email: normalizeEmail(client.email || ''),
        phone: client.phone || '',
        status: client.status || 'active',
        source_request_id: client.source_request_id || null,
        updated_at: new Date().toISOString(),
      };
      if (!row.name || !row.email) throw new Error('Client name and email are required');
      const { data, error } = await admin.from('clients').upsert(row, { onConflict: 'email' }).select('*').single();
      if (error) throw error;
      return json({ ok: true, client: data });
    }

    if (action === 'create_client_from_request') {
      const result = await clientFromRequest(admin, String(body.request_id || ''));
      return json({ ok: true, ...result });
    }

    if (action === 'send_invite') {
      const invite = await createOrInviteUser(admin, {
        email: String(body.email || ''),
        name: String(body.name || ''),
        company: String(body.company || ''),
        redirectTo: String(body.redirect_to || ''),
      });
      if (invite.user_id) {
        await admin.from('clients').update({ user_id: invite.user_id, updated_at: new Date().toISOString() })
          .eq('email', normalizeEmail(String(body.email || '')));
      }
      return json({ ok: true, ...invite });
    }

    if (action === 'activate_request') {
      const requestId = String(body.request_id || '');
      const { request } = await clientFromRequest(admin, requestId);
      const invite = await createOrInviteUser(admin, {
        email: request.email,
        name: request.contact_name,
        company: request.company,
        redirectTo: String(body.redirect_to || ''),
      });
      await clientFromRequest(admin, requestId, invite.user_id || null);
      const { error } = await admin
        .from('access_requests')
        .update({ status: 'approved', reviewed_by: caller.email, reviewed_at: new Date().toISOString() })
        .eq('id', requestId);
      if (error) throw error;
      return json({ ok: true, ...invite });
    }

    return json({ error: 'Unknown action' }, 400);
  } catch (error) {
    return json({ error: error?.message || String(error) }, 400);
  }
});
