# Client portal backend (Supabase)

- `portal_v8_setup.sql` — run once in Supabase SQL Editor. Creates/updates tables, row level security, private storage buckets, triggers and sets the admin role for info@futuredimensionsco.com.
- `functions/admin-access` — Edge Function used by the admin panel (approve requests, create clients, send invitations).
- `functions/notify` — Edge Function that emails clients and the team about portal activity (needs a RESEND_API_KEY secret; without it, emails are skipped and the portal works normally).

Auth settings to keep: Site URL and Redirect URLs include `https://www.futuredimensionsco.com/app/`; public sign-ups disabled (clients are invited by the admin).
