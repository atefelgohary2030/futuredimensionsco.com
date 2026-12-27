// Future Dimensions Client Portal — email notifications
// Deploy as Supabase Edge Function named: notify
// Required secrets:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (provided automatically by Supabase)
//   RESEND_API_KEY            API key from resend.com (if missing, emails are skipped)
// Optional secrets:
//   NOTIFY_FROM               default: "Future Dimensions <portal@futuredimensionsco.com>"
//   TEAM_EMAIL                default: info@futuredimensionsco.com  (receives client activity)
//   PORTAL_URL                default: https://www.futuredimensionsco.com/app/
//   ALLOWED_ORIGIN            default: https://www.futuredimensionsco.com

import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || 'https://www.futuredimensionsco.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });

const PORTAL = Deno.env.get('PORTAL_URL') || 'https://www.futuredimensionsco.com/app/';
const TEAM = Deno.env.get('TEAM_EMAIL') || 'info@futuredimensionsco.com';
const FROM = Deno.env.get('NOTIFY_FROM') || 'Future Dimensions <portal@futuredimensionsco.com>';

const TABLE: Record<string, string> = {
  invoice_created: 'invoices', document_shared: 'documents', document_status: 'documents', document_uploaded: 'documents',
  meeting_scheduled: 'meetings', meeting_requested: 'meetings', ticket_created: 'tickets', ticket_reply: 'tickets',
  project_updated: 'projects',
};
// Events sent by the team go to the client; events sent by the client go to the team.
const TO_CLIENT = new Set(['invoice_created', 'document_shared', 'document_status', 'meeting_scheduled', 'ticket_reply_team', 'project_updated']);

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function copy(event: string, row: Record<string, any>) {
  const name = row.name_ar || row.title_ar || row.invoice_no || '';
  const nameEn = row.name_en || row.title_en || row.invoice_no || name;
  const when = row.meeting_date ? new Date(row.meeting_date).toLocaleString('en-GB', { timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short' }) + ' (KSA)' : '';
  const m: Record<string, [string, string, string, string]> = {
    invoice_created: ['فاتورة جديدة في بوابة العملاء', `تم إصدار فاتورة جديدة: ${name}`, 'New invoice in your client portal', `A new invoice has been issued: ${nameEn}`],
    document_shared: ['مستند جديد في بوابة العملاء', `أضاف فريقنا مستندًا جديدًا لك: ${name}`, 'New document in your client portal', `Our team shared a new document with you: ${nameEn}`],
    document_status: ['تحديث حالة مستند', `تم تحديث حالة المستند: ${name}`, 'Document status updated', `The status of your document was updated: ${nameEn}`],
    meeting_scheduled: ['تأكيد موعد اجتماع', `تم تأكيد الاجتماع: ${name} — ${when}`, 'Meeting confirmed', `Your meeting is confirmed: ${nameEn} — ${when}`],
    ticket_reply_team: ['رد جديد على طلب الدعم', `رد فريقنا على طلبك: ${name}`, 'New reply to your support request', `Our team replied to your request: ${nameEn}`],
    project_updated: ['تحديث على مشروعك', `تم تحديث المشروع: ${name} — نسبة الإنجاز ${row.progress ?? 0}%`, 'Project update', `Project updated: ${nameEn} — ${row.progress ?? 0}% complete`],
    document_uploaded: ['مستند جديد من عميل', `رفع العميل مستندًا: ${name}`, 'New client document', `A client uploaded a document: ${nameEn}`],
    meeting_requested: ['طلب اجتماع جديد', `طلب العميل اجتماعًا: ${name} — ${when}`, 'New meeting request', `A client requested a meeting: ${nameEn} — ${when}`],
    ticket_created: ['طلب دعم جديد', `فتح العميل طلب دعم: ${name}`, 'New support request', `A client opened a support request: ${nameEn}`],
    ticket_reply_client: ['رد جديد من عميل', `رد العميل على طلب الدعم: ${name}`, 'New client reply', `A client replied to a support request: ${nameEn}`],
  };
  return m[event] || ['تحديث في بوابة العملاء', name, 'Client portal update', nameEn];
}

function html(arTitle: string, arBody: string, enTitle: string, enBody: string) {
  const btn = (label: string) => `<a href="${PORTAL}" style="display:inline-block;background:#D4AF37;color:#0b1322;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">${label}</a>`;
  return `<!doctype html><html><body style="margin:0;background:#f4f5f7;font-family:Segoe UI,Tahoma,Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:24px 0"><tr><td align="center">
  <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e6e8ec">
  <tr><td style="background:#0b1322;padding:20px 28px;color:#fff;font-weight:700;font-size:16px;letter-spacing:.5px">FUTURE DIMENSIONS <span style="color:#D4AF37">· أبعاد المستقبل</span></td></tr>
  <tr><td dir="rtl" style="padding:26px 28px 10px;text-align:right;color:#1b2333"><h2 style="margin:0 0 10px;font-size:19px">${esc(arTitle)}</h2><p style="margin:0 0 18px;font-size:15px;line-height:1.8">${esc(arBody)}</p>${btn('فتح بوابة العملاء')}</td></tr>
  <tr><td style="padding:0 28px"><hr style="border:none;border-top:1px solid #eceef2;margin:18px 0"></td></tr>
  <tr><td dir="ltr" style="padding:0 28px 26px;text-align:left;color:#1b2333"><h2 style="margin:0 0 10px;font-size:18px">${esc(enTitle)}</h2><p style="margin:0 0 18px;font-size:14.5px;line-height:1.7">${esc(enBody)}</p>${btn('Open client portal')}</td></tr>
  <tr><td style="background:#f8f9fb;padding:16px 28px;color:#6b7280;font-size:12px;line-height:1.7">Future Dimensions for Consulting &amp; Business Solutions · info@futuredimensionsco.com<br>This is an automated message from the client portal. Please do not share portal links with others.</td></tr>
  </table></td></tr></table></body></html>`;
}

function ics(row: Record<string, any>) {
  const start = new Date(row.meeting_date);
  const end = new Date(start.getTime() + (Number(row.duration_min) || 60) * 60000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const text = (s: string) => String(s || '').replace(/[,;\\]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Future Dimensions//Client Portal//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${row.id}@futuredimensionsco.com`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
    `SUMMARY:${text(row.title_en || row.title_ar || 'Meeting')} – Future Dimensions`,
    `DESCRIPTION:${text((row.description || '') + (row.meeting_url ? '\n' + row.meeting_url : ''))}`,
    `LOCATION:${text(row.meeting_url || row.location || 'Online')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    // The platform gateway (verify_jwt) has already checked the token signature and expiry.
    // Read the user id from it and load the user with the service key. This keeps working even
    // when the same account signed out on another device.
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    let sub = '';
    try {
      const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const claims = JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
      if (claims.role === 'authenticated' && (!claims.exp || claims.exp * 1000 > Date.now())) sub = String(claims.sub || '');
    } catch (_) { /* not a user token */ }
    if (!sub) return json({ error: 'Not signed in' }, 401);
    const { data: u, error: ue } = await admin.auth.admin.getUserById(sub);
    if (ue || !u?.user) return json({ error: 'Not signed in' }, 401);
    const caller = u.user;
    const isAdmin = ['admin', 'owner', 'manager'].includes(String(caller.app_metadata?.role || '').toLowerCase());

    const body = await req.json().catch(() => ({}));
    const event = String(body.event || '');
    const table = TABLE[event];
    if (!table || !body.id) return json({ error: 'Unknown event' }, 400);

    const { data: row } = await admin.from(table).select('*').eq('id', body.id).single();
    if (!row) return json({ error: 'Not found' }, 404);

    // Who may trigger what
    let clientEmail = '';
    if (row.client_id) {
      const { data: c } = await admin.from('clients').select('email,user_id').eq('id', row.client_id).single();
      clientEmail = c?.email || '';
    }
    if (!clientEmail && row.user_id) {
      const { data: cu } = await admin.auth.admin.getUserById(row.user_id);
      clientEmail = cu?.user?.email || '';
    }
    const ownsRow = row.user_id === caller.id || (clientEmail && clientEmail.toLowerCase() === String(caller.email || '').toLowerCase());
    const key = event === 'ticket_reply' ? (isAdmin ? 'ticket_reply_team' : 'ticket_reply_client') : event;
    const toClient = TO_CLIENT.has(key);
    if (toClient && !isAdmin) return json({ error: 'Not allowed' }, 403);
    if (!toClient && !ownsRow && !isAdmin) return json({ error: 'Not allowed' }, 403);

    const to = toClient ? clientEmail : TEAM;
    if (!to) return json({ ok: true, skipped: 'no recipient' });
    const apiKey = Deno.env.get('RESEND_API_KEY');
    if (!apiKey) return json({ ok: true, skipped: 'email not configured' });

    const [arT, arB, enT, enB] = copy(key, row);
    const payload: Record<string, unknown> = { from: FROM, to: [to], subject: `${arT} | ${enT}`, html: html(arT, arB, enT, enB), reply_to: TEAM };
    if (key === 'meeting_scheduled' && row.meeting_date) {
      payload.attachments = [{ filename: 'meeting.ics', content: btoa(unescape(encodeURIComponent(ics(row)))) }];
    }
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    if (!r.ok) return json({ ok: false, error: 'Email provider error', status: r.status }, 502);
    return json({ ok: true, sent: true });
  } catch (e) {
    return json({ error: (e as Error)?.message || 'Error' }, 400);
  }
});
