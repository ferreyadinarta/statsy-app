-- Outage log. Run once in the Supabase SQL editor. Additive and safe to re-run.
-- Run it BEFORE deploying the new run-checks function, which needs it to alert
-- subscribers correctly around maintenance. Without it, outage history stays hidden.

create table if not exists public.service_outages (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  status_page_id uuid not null references public.status_pages (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  reason text
);

-- At most one open outage per service.
create unique index if not exists service_outages_one_open on public.service_outages (service_id) where ended_at is null;
create index if not exists service_outages_service_started on public.service_outages (service_id, started_at desc);
create index if not exists service_outages_page_started on public.service_outages (status_page_id, started_at desc);

-- No policies: only the service role reads or writes this.
alter table public.service_outages enable row level security;
revoke all on public.service_outages from anon, authenticated;
grant select, insert, update, delete on public.service_outages to service_role;

-- Pro shows 90 days of history, so 180 is plenty. Re-running replaces the job.
do $do$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'purge-service-outages',
      '23 3 * * *',
      $$ delete from public.service_outages where ended_at < now() - interval '180 days' $$
    );
  end if;
end
$do$;

-- Lets the API see the new table right away.
notify pgrst, 'reload schema';
