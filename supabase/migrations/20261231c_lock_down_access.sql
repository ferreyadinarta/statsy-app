-- Access rules. Run once in the Supabase SQL editor, AFTER the matching app version is live.
-- Safe to re-run. Changes permissions only: no rows are changed or deleted.

begin;

-- 1. Monitored URLs are private. Visitors get display columns; owners get their own rows.
do $do$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'services' and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.services', p.policyname);
  end loop;
end
$do$;

create policy "Visitors can read services" on public.services
  for select to anon using (true);
create policy "Owners can read their services" on public.services
  for select to authenticated using ((select auth.uid()) = user_id);

revoke select on public.services from anon;
grant select (id, status_page_id, name, status, created_at, updated_at, last_checked_at)
  on public.services to anon;

-- Only the monitor (service role) reads this view.
revoke all on public.service_monitoring_view from anon, authenticated;

-- 2. Nobody needs to write without signing in, and nobody but the owner role needs these.
revoke insert, update, delete on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- 3. Plan limits, matching PLAN_LIMITS and resolvePlan in src/lib/plan-shared.ts.
create or replace function public.has_pro(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = owner
      and (
        (s.status in ('active', 'trialing') and s.plan = 'pro')
        or (s.status = 'cancelled' and s.current_period_end > now())
        or (s.status = 'past_due' and s.current_period_end + interval '7 days' > now())
      )
  );
$$;
revoke all on function public.has_pro(uuid) from public, anon, authenticated;

create or replace function public.guard_status_page()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- The service role has no user id and is trusted.
  if auth.uid() is null then return new; end if;

  if new.user_id is distinct from auth.uid() then
    raise exception 'Not your page' using errcode = '42501';
  end if;

  -- Domains are checked and saved by the API only.
  if new.custom_domain is not null
     and (tg_op = 'INSERT' or new.custom_domain is distinct from old.custom_domain) then
    raise exception 'Set custom domains from the settings page' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    -- One at a time per user, so parallel requests can't slip past the limit.
    perform pg_advisory_xact_lock(hashtextextended('pages:' || new.user_id::text, 0));
    if (select count(*) from public.status_pages where user_id = new.user_id)
       >= (case when public.has_pro(new.user_id) then 3 else 1 end) then
      raise exception 'Page limit reached' using errcode = '42501';
    end if;
  end if;
  return new;
end
$$;

create or replace function public.guard_service()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then return new; end if;

  if new.user_id is distinct from auth.uid() or not exists (
    select 1 from public.status_pages where id = new.status_page_id and user_id = auth.uid()
  ) then
    raise exception 'Not your page' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' or new.status_page_id is distinct from old.status_page_id then
    perform pg_advisory_xact_lock(hashtextextended('services:' || new.status_page_id::text, 0));
    if (select count(*) from public.services where status_page_id = new.status_page_id)
       >= (case when public.has_pro(new.user_id) then 10 else 3 end) then
      raise exception 'Service limit reached' using errcode = '42501';
    end if;
  end if;
  return new;
end
$$;

create or replace function public.guard_page_content()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then return new; end if;
  if not exists (
    select 1 from public.status_pages where id = new.status_page_id and user_id = auth.uid()
  ) then
    raise exception 'Not your page' using errcode = '42501';
  end if;
  return new;
end
$$;

drop trigger if exists guard_status_page on public.status_pages;
create trigger guard_status_page before insert or update on public.status_pages
  for each row execute function public.guard_status_page();

drop trigger if exists guard_service on public.services;
create trigger guard_service before insert or update of status_page_id, user_id on public.services
  for each row execute function public.guard_service();

drop trigger if exists guard_incident on public.incidents;
create trigger guard_incident before insert or update of status_page_id on public.incidents
  for each row execute function public.guard_page_content();

drop trigger if exists guard_maintenance on public.maintenance_windows;
create trigger guard_maintenance before insert or update of status_page_id on public.maintenance_windows
  for each row execute function public.guard_page_content();

commit;

notify pgrst, 'reload schema';

-- Undo the read rules if a public page breaks:
--   grant select on public.services to anon;
--   create policy "Public can read services" on public.services for select using (true);
