-- =============================================================================
-- 001  Batch session links + access-control fixes
-- Safe to re-run. Run in the Supabase SQL editor BEFORE deploying the new code.
-- =============================================================================

-- ── Helper functions ──────────────────────────────────────────────────────────
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and coalesce(admin_role, 'super_admin') = 'super_admin'
  );
$$;

create or replace function public.is_enrolled_in_batch(p_batch uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.enrollments
    where student_id = auth.uid() and batch_id = p_batch
  );
$$;

revoke all on function public.is_admin()                    from public, anon;
revoke all on function public.is_super_admin()              from public, anon;
revoke all on function public.is_enrolled_in_batch(uuid)    from public, anon;
grant execute on function public.is_admin()                 to authenticated;
grant execute on function public.is_super_admin()           to authenticated;
grant execute on function public.is_enrolled_in_batch(uuid) to authenticated;

-- ── batch_sessions: one row per live session (meeting link) of a batch ───────
create table if not exists public.batch_sessions (
  id           uuid primary key default gen_random_uuid(),
  batch_id     uuid not null references public.batches(id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 150),
  meeting_url  text not null check (
                 meeting_url ~* '^https://[^[:space:]]+$'
                 and char_length(meeting_url) <= 2048),
  starts_at    timestamptz not null,
  notes        text check (notes is null or char_length(notes) <= 500),
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists batch_sessions_batch_starts_idx
  on public.batch_sessions (batch_id, starts_at);

alter table public.batch_sessions enable row level security;

-- Explicit table privileges (RLS below decides which rows).
grant select on public.batch_sessions to authenticated;
grant all    on public.batch_sessions to service_role;

-- Students see sessions only for batches they are enrolled in; admins see all.
-- There are deliberately NO insert/update/delete policies: all writes go
-- through /api/admin/batch-sessions, which checks the admin's permission and
-- uses the service role.
drop policy if exists "Read sessions of my batches" on public.batch_sessions;
create policy "Read sessions of my batches"
  on public.batch_sessions for select to authenticated
  using (public.is_admin() or public.is_enrolled_in_batch(batch_id));

-- ── notifications: optional batch targeting + safe "mark read" ───────────────
alter table public.notifications
  add column if not exists batch_id uuid references public.batches(id) on delete cascade;

create index if not exists notifications_batch_idx on public.notifications (batch_id);

alter table public.notifications enable row level security;

-- Old policies let ANY signed-in user insert notifications and edit any column
-- of any notification. Replace them.
drop policy if exists "Students can read notifications" on public.notifications;
drop policy if exists "Admins can insert notifications" on public.notifications;
drop policy if exists "Admins can update notifications" on public.notifications;
drop policy if exists "Students can mark read"          on public.notifications;
drop policy if exists "Read notifications for my batches" on public.notifications;

create policy "Read notifications for my batches"
  on public.notifications for select to authenticated
  using (
    batch_id is null
    or public.is_admin()
    or public.is_enrolled_in_batch(batch_id)
  );
-- No insert/update policy: the server inserts with the service role, and
-- students mark notifications read through the functions below.

create or replace function public.mark_notification_read(p_id uuid)
returns void
language sql security definer set search_path = public as $$
  update public.notifications n
     set read_by = array_append(n.read_by, auth.uid())
   where n.id = p_id
     and auth.uid() is not null
     and not (auth.uid() = any (n.read_by))
     and (n.batch_id is null
          or public.is_enrolled_in_batch(n.batch_id)
          or public.is_admin());
$$;

create or replace function public.mark_all_notifications_read()
returns void
language sql security definer set search_path = public as $$
  update public.notifications n
     set read_by = array_append(n.read_by, auth.uid())
   where auth.uid() is not null
     and not (auth.uid() = any (n.read_by))
     and (n.batch_id is null
          or public.is_enrolled_in_batch(n.batch_id)
          or public.is_admin());
$$;

revoke all on function public.mark_notification_read(uuid)   from public, anon;
revoke all on function public.mark_all_notifications_read()  from public, anon;
grant execute on function public.mark_notification_read(uuid)  to authenticated;
grant execute on function public.mark_all_notifications_read() to authenticated;

-- Make sure the bell's realtime subscription keeps working.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- Live updates for the student "Live Sessions" card.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'batch_sessions'
  ) then
    alter publication supabase_realtime add table public.batch_sessions;
  end if;
end $$;

-- ── client_leads: only admins may read / change / delete ─────────────────────
alter table public.client_leads enable row level security;

drop policy if exists "Anyone can submit a lead"          on public.client_leads;
drop policy if exists "Admins can read leads"             on public.client_leads;
drop policy if exists "Admins can update lead status"     on public.client_leads;
drop policy if exists "Admins can update leads"           on public.client_leads;
drop policy if exists "Admins can delete leads"           on public.client_leads;

create policy "Anyone can submit a lead"
  on public.client_leads for insert to anon, authenticated
  with check (
    status = 'new'
    and char_length(name)  between 1 and 200
    and char_length(email) between 3 and 320
    and (phone    is null or char_length(phone)    <= 40)
    and (business is null or char_length(business) <= 200)
    and (message  is null or char_length(message)  <= 4000)
  );

create policy "Admins can read leads"
  on public.client_leads for select to authenticated
  using (public.is_admin());

create policy "Admins can update leads"
  on public.client_leads for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can delete leads"
  on public.client_leads for delete to authenticated
  using (public.is_admin());

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'client_leads_status_check') then
    alter table public.client_leads
      add constraint client_leads_status_check
      check (status in ('new', 'contacted', 'closed')) not valid;
  end if;
end $$;

-- ── profiles: stop users from granting themselves admin rights ───────────────
-- Even if a profiles UPDATE/INSERT policy lets users write their own row, this
-- trigger rejects changes to role / admin_role / permissions unless the caller
-- is a super admin (or the change comes from the service role / SQL editor).
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.role() = 'authenticated' and not public.is_super_admin() then
    if tg_op = 'INSERT' then
      if new.role is distinct from 'student'
         or new.admin_role is not null
         or coalesce(new.permissions::text, '{}') not in ('{}', 'null') then
        raise exception 'Not allowed to set privileged profile fields';
      end if;
    elsif new.role is distinct from old.role
       or new.admin_role is distinct from old.admin_role
       or new.permissions::text is distinct from old.permissions::text then
      raise exception 'Not allowed to change privileged profile fields';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges
  before insert or update on public.profiles
  for each row execute function public.protect_profile_privileges();

-- ── Storage: registration uploads ────────────────────────────────────────────
-- Visitors may upload (never overwrite) into receipts/ or id-proofs/;
-- only admins can read files back (through signed URLs).
drop policy if exists "Registration uploads: anyone can add"  on storage.objects;
drop policy if exists "Registration uploads: admins can read" on storage.objects;

create policy "Registration uploads: anyone can add"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'registrations'
    and (storage.foldername(name))[1] in ('receipts', 'id-proofs')
  );

create policy "Registration uploads: admins can read"
  on storage.objects for select to authenticated
  using (bucket_id = 'registrations' and public.is_admin());
