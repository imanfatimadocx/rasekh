-- =============================================================================
-- 003  OPTIONAL - only students' *reads* of the performance table remain.
-- Run AFTER the new code is deployed. Performance rows (percent and
-- certificate_unlocked) are now recalculated on the server by
-- /api/recalculate-performance, so students no longer need write access.
-- Without this step a student can still PATCH their own row from the browser
-- console and unlock their certificate.
--
-- Review first:  select policyname, cmd, roles, qual, with_check
--                  from pg_policies where tablename = 'performance';
-- =============================================================================
do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'performance'
  loop
    execute format('drop policy %I on public.performance', p.policyname);
  end loop;
end $$;

alter table public.performance enable row level security;

create policy "Students read own performance"
  on public.performance for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.enrollments e
      where e.id = performance.enrollment_id and e.student_id = auth.uid()
    )
  );

-- Admins create the row when they enrol a student (done from the admin UI).
create policy "Admins manage performance"
  on public.performance for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
