-- Free 10 and Pro 50 services per page, matching PLAN_LIMITS in src/lib/plan-shared.ts.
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
       >= (case when public.has_pro(new.user_id) then 50 else 10 end) then
      raise exception 'Service limit reached' using errcode = '42501';
    end if;
  end if;
  return new;
end
$$;
