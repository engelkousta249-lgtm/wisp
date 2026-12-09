-- Optional but recommended (matches the privacy policy): delete bookings
-- 12 months after the appointment. Requires the pg_cron extension
-- (Supabase → Database → Extensions → enable "pg_cron"), then run this.
create extension if not exists pg_cron;

select cron.schedule(
  'wisp-retention',
  '15 3 * * *', -- every day 03:15 UTC
  $$
    delete from public.bookings where start_at < now() - interval '12 months';
    delete from public.blocked_slots where end_at < now() - interval '12 months';
    delete from public.rate_limits where created_at < now() - interval '1 day';
  $$
);
