-- Runs the run-checks Edge Function every minute. Run once in the SQL editor.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret(
  'https://qrueldyowivizvylyikq.supabase.co/functions/v1/run-checks',
  'run_checks_url'
);
-- Random secret generated inside the database; copy it to the function's CRON_SECRET.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'run_checks_secret');

select cron.schedule(
  'run-checks',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'run_checks_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'run_checks_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);

-- Keep cron history small.
select cron.schedule(
  'purge-cron-history',
  '17 3 * * *',
  $$ delete from cron.job_run_details where end_time < now() - interval '3 days' $$
);
