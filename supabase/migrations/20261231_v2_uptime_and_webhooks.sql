-- Statsy v2. Run once in the Supabase SQL editor. Additive and safe to re-run.
-- The app works without it: uptime history and chat alerts stay hidden until these exist.

-- One row per service per UTC day.
create table if not exists public.service_daily_stats (
  service_id uuid not null references public.services (id) on delete cascade,
  day date not null,
  checks integer not null default 0,
  failures integer not null default 0,
  response_ms_total bigint not null default 0,
  primary key (service_id, day)
);

-- Kept apart from status_pages because that table is publicly readable.
create table if not exists public.alert_webhooks (
  status_page_id uuid primary key references public.status_pages (id) on delete cascade,
  url text not null,
  created_at timestamptz not null default now()
);

-- No policies: only the service role reads or writes these.
alter table public.service_daily_stats enable row level security;
alter table public.alert_webhooks enable row level security;
revoke all on public.service_daily_stats, public.alert_webhooks from anon, authenticated;
grant select, insert, update, delete on public.service_daily_stats, public.alert_webhooks to service_role;

-- Adds one batch of check results to today's totals.
create or replace function public.record_service_checks(results jsonb)
returns void
language sql
set search_path = ''
as $$
  insert into public.service_daily_stats as d (service_id, day, checks, failures, response_ms_total)
  select
    s.id,
    (now() at time zone 'utc')::date,
    1,
    case when r.failed then 1 else 0 end,
    case when r.failed then 0 else coalesce(r.response_time_ms, 0) end
  from jsonb_to_recordset(results) as r(service_id uuid, failed boolean, response_time_ms integer)
  join public.services s on s.id = r.service_id
  on conflict (service_id, day) do update set
    checks = d.checks + excluded.checks,
    failures = d.failures + excluded.failures,
    response_ms_total = d.response_ms_total + excluded.response_ms_total;
$$;

revoke all on function public.record_service_checks(jsonb) from public, anon, authenticated;
grant execute on function public.record_service_checks(jsonb) to service_role;
