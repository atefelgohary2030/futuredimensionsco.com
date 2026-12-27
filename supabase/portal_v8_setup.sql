-- =====================================================================
-- Future Dimensions Client Portal — V8 database setup
-- Run ONCE in Supabase: SQL Editor > New query > paste everything > Run.
-- Safe to run again: it only adds what is missing and re-creates policies.
-- =====================================================================

-- ---------- 1. Tables (existing tables are kept; new columns/tables are added) ----------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  client_id uuid,
  name_ar text, name_en text, client_ar text, client_en text, owner text,
  status text default 'new', stage text default 'diagnose', progress int default 0,
  next_ar text, next_en text,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  client_id uuid, type text default 'other', name_ar text, name_en text,
  status text default 'under_review', storage_path text, created_at timestamptz default now()
);
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  client_id uuid, invoice_no text, name_ar text, name_en text,
  amount numeric default 0, currency text default 'EGP', status text default 'unpaid',
  storage_path text, due_date date, created_at timestamptz default now()
);
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  client_id uuid, title_ar text, title_en text, message text,
  priority text default 'medium', status text default 'open',
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  client_id uuid, title_ar text, title_en text, description text,
  meeting_date timestamptz, status text default 'pending', created_at timestamptz default now()
);
create table if not exists public.access_requests (
  id uuid primary key default gen_random_uuid(),
  company text not null, contact_name text not null, email text not null,
  phone text, service text, message text, status text default 'pending',
  reviewed_by text, reviewed_at timestamptz, created_at timestamptz default now()
);
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null, contact_name text, email text unique not null, phone text,
  status text default 'active', source_request_id uuid,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

-- New columns
alter table public.documents add column if not exists client_id uuid;
alter table public.documents add column if not exists uploaded_by text default 'client';
alter table public.invoices  add column if not exists client_id uuid;
alter table public.invoices  add column if not exists paid_at timestamptz;
alter table public.tickets   add column if not exists client_id uuid;
alter table public.meetings  add column if not exists client_id uuid;
alter table public.meetings  add column if not exists meeting_url text;
alter table public.meetings  add column if not exists location text;
alter table public.meetings  add column if not exists duration_min int default 60;
alter table public.clients   add column if not exists user_id uuid references auth.users(id) on delete set null;

-- Columns the V8 portal reads and writes (older databases were created without them)
alter table public.documents add column if not exists status text default 'under_review';
alter table public.invoices  add column if not exists invoice_no text;
alter table public.invoices  add column if not exists name_ar text;
alter table public.invoices  add column if not exists name_en text;
alter table public.invoices  add column if not exists currency text default 'EGP';
alter table public.invoices  add column if not exists due_date date;
alter table public.tickets   add column if not exists title_ar text;
alter table public.tickets   add column if not exists title_en text;
alter table public.tickets   add column if not exists priority text default 'medium';
alter table public.tickets   add column if not exists updated_at timestamptz default now();
alter table public.meetings  add column if not exists title_ar text;
alter table public.meetings  add column if not exists title_en text;
alter table public.meetings  add column if not exists description text;

-- Older databases: allow rows added by the team before the client account is activated,
-- and keep the meeting time inside meeting_date.
do $$ declare r record; begin
  for r in select table_name, column_name from information_schema.columns
           where table_schema = 'public' and is_nullable = 'NO' and (
             (table_name in ('documents','invoices','tickets','meetings') and column_name = 'user_id') or
             (table_name = 'tickets' and column_name in ('subject_en','subject_ar')) or
             (table_name = 'meetings' and column_name = 'title'))
  loop execute format('alter table public.%I alter column %I drop not null', r.table_name, r.column_name); end loop;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='meetings'
             and column_name='meeting_date' and data_type='date') then
    if exists (select 1 from information_schema.columns where table_schema='public' and table_name='meetings' and column_name='meeting_time') then
      execute 'alter table public.meetings alter column meeting_date type timestamptz using (meeting_date + coalesce(meeting_time, time ''10:00'')) at time zone ''Africa/Cairo''';
    else
      execute 'alter table public.meetings alter column meeting_date type timestamptz using meeting_date::timestamptz';
    end if;
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='tickets' and column_name='subject_en') then
    execute 'update public.tickets set title_en = subject_en, title_ar = subject_ar where title_en is null and title_ar is null';
  end if;
end $$;

-- Support conversation (replies on tickets)
create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  author_role text default 'client',
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz default now()
);

-- Activity feed shown on the client dashboard
create table if not exists public.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid, client_id uuid,
  kind text, ref_id uuid, title text,
  created_at timestamptz default now()
);

-- ---------- 2. Helper functions ----------
-- Admin = app_metadata.role is admin/owner/manager (set only by the server, never by the user).
create or replace function public.is_fd_admin()
returns boolean language sql stable as $$
  select coalesce(lower(auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','owner','manager'), false)
$$;

-- Client profiles that belong to the signed-in user
create or replace function public.fd_my_client_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select id from public.clients
  where user_id = auth.uid()
     or (auth.email() is not null and lower(email) = lower(auth.email()))
$$;

create or replace function public.fd_can_see(row_user uuid, row_client uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_fd_admin()
      or (auth.uid() is not null and row_user = auth.uid())
      or (row_client is not null and row_client in (select public.fd_my_client_ids()))
$$;

-- Fill client_id / user_id automatically on new rows
create or replace function public.fd_fill_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.client_id is null and not public.is_fd_admin() then
    select c into new.client_id from public.fd_my_client_ids() as c limit 1;
  end if;
  if new.user_id is null and new.client_id is not null then
    select user_id into new.user_id from public.clients where id = new.client_id;
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['projects','documents','invoices','tickets','meetings'] loop
    execute format('drop trigger if exists fd_fill_owner on public.%I', t);
    execute format('create trigger fd_fill_owner before insert on public.%I for each row execute function public.fd_fill_owner()', t);
  end loop;
end $$;

-- When a client account is linked, give it the rows that were added before activation
create or replace function public.fd_link_client_rows()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null and (old.user_id is distinct from new.user_id) then
    update public.projects  set user_id = new.user_id where client_id = new.id and user_id is null;
    update public.documents set user_id = new.user_id where client_id = new.id and user_id is null;
    update public.invoices  set user_id = new.user_id where client_id = new.id and user_id is null;
    update public.tickets   set user_id = new.user_id where client_id = new.id and user_id is null;
    update public.meetings  set user_id = new.user_id where client_id = new.id and user_id is null;
  end if;
  return new;
end $$;
drop trigger if exists fd_link_client_rows on public.clients;
create trigger fd_link_client_rows after insert or update of user_id on public.clients
  for each row execute function public.fd_link_client_rows();

-- Ticket replies: set the author role, keep the ticket status in step
create or replace function public.fd_ticket_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.author_id := coalesce(new.author_id, auth.uid());
  new.author_role := case when public.is_fd_admin() then 'team' else 'client' end;
  update public.tickets
     set updated_at = now(),
         status = case when new.author_role = 'team' and status = 'open' then 'in_progress'
                       when new.author_role = 'client' and status = 'closed' then 'open'
                       else status end
   where id = new.ticket_id;
  return new;
end $$;
drop trigger if exists fd_ticket_message on public.ticket_messages;
create trigger fd_ticket_message before insert on public.ticket_messages
  for each row execute function public.fd_ticket_message();

-- Activity feed entries
create or replace function public.fd_log_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare k text := tg_table_name; ttl text; uid uuid; cid uuid; rid uuid;
begin
  if tg_table_name = 'ticket_messages' then
    select user_id, client_id, coalesce(title_ar, title_en) into uid, cid, ttl from public.tickets where id = new.ticket_id;
    k := 'ticket_reply_' || new.author_role; rid := new.ticket_id;
  else
    uid := new.user_id; cid := new.client_id; rid := new.id;
    ttl := coalesce(to_jsonb(new)->>'name_ar', to_jsonb(new)->>'title_ar', to_jsonb(new)->>'name_en', to_jsonb(new)->>'title_en', to_jsonb(new)->>'invoice_no');
    if tg_op = 'UPDATE' then k := k || '_updated'; end if;
  end if;
  insert into public.activity(user_id, client_id, kind, ref_id, title) values (uid, cid, k, rid, ttl);
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['projects','documents','invoices','tickets','meetings','ticket_messages'] loop
    execute format('drop trigger if exists fd_log_activity on public.%I', t);
  end loop;
  create trigger fd_log_activity after insert on public.documents for each row execute function public.fd_log_activity();
  create trigger fd_log_activity after insert on public.invoices  for each row execute function public.fd_log_activity();
  create trigger fd_log_activity after insert on public.tickets   for each row execute function public.fd_log_activity();
  create trigger fd_log_activity after insert on public.meetings  for each row execute function public.fd_log_activity();
  create trigger fd_log_activity after insert on public.ticket_messages for each row execute function public.fd_log_activity();
  create trigger fd_log_activity after insert or update of progress, stage, status on public.projects for each row execute function public.fd_log_activity();
end $$;

-- Access-request protection: field limits and rate limits
create or replace function public.fd_guard_access_request()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(new.company,'')) > 150 or char_length(coalesce(new.contact_name,'')) > 120
     or char_length(coalesce(new.message,'')) > 2000 or char_length(coalesce(new.phone,'')) > 40
     or new.email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Invalid request data';
  end if;
  if (select count(*) from public.access_requests where lower(email) = lower(new.email) and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'Too many requests for this email. Please try again tomorrow.';
  end if;
  if (select count(*) from public.access_requests where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many requests. Please try again later.';
  end if;
  new.status := 'pending'; new.reviewed_by := null; new.reviewed_at := null;
  return new;
end $$;
drop trigger if exists fd_guard_access_request on public.access_requests;
create trigger fd_guard_access_request before insert on public.access_requests
  for each row execute function public.fd_guard_access_request();

-- ---------- 3. Row level security ----------
alter table public.projects enable row level security;
alter table public.documents enable row level security;
alter table public.invoices enable row level security;
alter table public.tickets enable row level security;
alter table public.meetings enable row level security;
alter table public.access_requests enable row level security;
alter table public.clients enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.activity enable row level security;

do $$ declare r record; begin
  for r in select schemaname, tablename, policyname from pg_policies
           where schemaname = 'public' and tablename in
           ('projects','documents','invoices','tickets','meetings','access_requests','clients','ticket_messages','activity')
  loop execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename); end loop;
end $$;

create policy "fd read"   on public.projects  for select using (public.fd_can_see(user_id, client_id));
create policy "fd admin"  on public.projects  for all    using (public.is_fd_admin()) with check (public.is_fd_admin());

create policy "fd read"   on public.documents for select using (public.fd_can_see(user_id, client_id));
create policy "fd upload" on public.documents for insert with check (user_id = auth.uid() and coalesce(uploaded_by,'client') = 'client');
create policy "fd admin"  on public.documents for all    using (public.is_fd_admin()) with check (public.is_fd_admin());

create policy "fd read"   on public.invoices  for select using (public.fd_can_see(user_id, client_id));
create policy "fd admin"  on public.invoices  for all    using (public.is_fd_admin()) with check (public.is_fd_admin());

create policy "fd read"   on public.tickets   for select using (public.fd_can_see(user_id, client_id));
create policy "fd create" on public.tickets   for insert with check (user_id = auth.uid() and status = 'open');
create policy "fd admin"  on public.tickets   for all    using (public.is_fd_admin()) with check (public.is_fd_admin());

create policy "fd read"   on public.meetings  for select using (public.fd_can_see(user_id, client_id));
create policy "fd create" on public.meetings  for insert with check (user_id = auth.uid() and status = 'pending');
create policy "fd admin"  on public.meetings  for all    using (public.is_fd_admin()) with check (public.is_fd_admin());

create policy "fd read"   on public.ticket_messages for select using (exists (select 1 from public.tickets t where t.id = ticket_id and public.fd_can_see(t.user_id, t.client_id)));
create policy "fd reply"  on public.ticket_messages for insert with check (exists (select 1 from public.tickets t where t.id = ticket_id and public.fd_can_see(t.user_id, t.client_id)));
create policy "fd admin"  on public.ticket_messages for all using (public.is_fd_admin()) with check (public.is_fd_admin());

create policy "fd read"   on public.activity for select using (public.fd_can_see(user_id, client_id));
create policy "fd admin"  on public.activity for all using (public.is_fd_admin()) with check (public.is_fd_admin());

create policy "public can request access" on public.access_requests for insert with check (true);
create policy "fd admin"  on public.access_requests for all using (public.is_fd_admin()) with check (public.is_fd_admin());

create policy "fd own profile" on public.clients for select using (id in (select public.fd_my_client_ids()) or public.is_fd_admin());
create policy "fd admin"  on public.clients for all using (public.is_fd_admin()) with check (public.is_fd_admin());

-- ---------- 4. Private file storage ----------
insert into storage.buckets (id, name, public) values ('Documents','Documents', false)
  on conflict (id) do update set public = false;
insert into storage.buckets (id, name, public) values ('Invoices','Invoices', false)
  on conflict (id) do update set public = false;

do $$ declare r record; begin
  for r in select policyname from pg_policies
           where schemaname = 'storage' and tablename = 'objects'
             and (coalesce(qual,'') ilike any (array['%Documents%','%Invoices%']) or coalesce(with_check,'') ilike any (array['%Documents%','%Invoices%']) or policyname like 'fd %')
  loop execute format('drop policy if exists %I on storage.objects', r.policyname); end loop;
end $$;

-- Files are stored as <owner-folder>/<file>. The owner folder is the client's user id or client id.
create policy "fd files read" on storage.objects for select to authenticated using (
  bucket_id in ('Documents','Invoices') and (
    public.is_fd_admin()
    or (storage.foldername(name))[1] = auth.uid()::text
    or (storage.foldername(name))[1] in (select id::text from public.fd_my_client_ids() as id)
  ));
create policy "fd files client upload" on storage.objects for insert to authenticated with check (
  bucket_id = 'Documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fd files admin" on storage.objects for all to authenticated
  using (bucket_id in ('Documents','Invoices') and public.is_fd_admin())
  with check (bucket_id in ('Documents','Invoices') and public.is_fd_admin());

-- ---------- 5. Admin account: only the official company email ----------
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
 where lower(email) = 'info@futuredimensionsco.com';
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) - 'role'
 where lower(email) <> 'info@futuredimensionsco.com'
   and lower(coalesce(raw_app_meta_data->>'role','')) in ('admin','owner','manager');

-- ---------- 6. Indexes ----------
create index if not exists idx_access_requests_status_created on public.access_requests(status, created_at desc);
create index if not exists idx_clients_email on public.clients(lower(email));
create index if not exists idx_clients_user on public.clients(user_id);
create index if not exists idx_documents_client on public.documents(client_id);
create index if not exists idx_invoices_client on public.invoices(client_id);
create index if not exists idx_tickets_client on public.tickets(client_id);
create index if not exists idx_meetings_client on public.meetings(client_id);
create index if not exists idx_projects_client on public.projects(client_id);
create index if not exists idx_ticket_messages_ticket on public.ticket_messages(ticket_id, created_at);
create index if not exists idx_activity_client on public.activity(client_id, created_at desc);

-- Done. Sign out of the portal and sign in again so the admin role takes effect.

-- ---------- 7. Hardening ----------
-- Trigger functions run only from their triggers; nobody needs to call them through the API.
revoke execute on function public.fd_fill_owner(), public.fd_link_client_rows(), public.fd_ticket_message(),
  public.fd_log_activity(), public.fd_guard_access_request() from public, anon, authenticated;
-- The helpers used by the access rules are for signed-in users only.
revoke execute on function public.fd_can_see(uuid, uuid), public.fd_my_client_ids() from public, anon;
grant execute on function public.fd_can_see(uuid, uuid), public.fd_my_client_ids() to authenticated;
alter function public.is_fd_admin() set search_path = public;
