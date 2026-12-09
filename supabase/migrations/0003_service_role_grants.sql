-- New Supabase projects no longer grant table privileges to service_role
-- automatically. The server (service-role / sb_secret key) needs them;
-- anon/authenticated stay locked out (see 0001_init.sql).
grant usage on schema public to service_role;
grant select, insert, update, delete on public.barbers, public.services, public.bookings,
  public.blocked_slots, public.rate_limits to service_role;
grant execute on function public.hit_rate_limit(text, int, int) to service_role;
