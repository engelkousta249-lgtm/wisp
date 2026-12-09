-- ═══════════════════════════════════════════════════════════════════════
--  WISP · admin v2
--  Run once in Supabase → SQL Editor. Safe to re-run.
-- ═══════════════════════════════════════════════════════════════════════

-- 1. Walk-ins booked by the shop: last name and phone are optional.
--    The public booking form still requires both (validated in the app).
alter table public.bookings alter column customer_last_name drop not null;
alter table public.bookings alter column customer_phone drop not null;

alter table public.bookings drop constraint if exists bookings_customer_last_name_check;
alter table public.bookings add constraint bookings_customer_last_name_check
  check (customer_last_name is null or char_length(customer_last_name) between 1 and 60);

-- Mobile (69…) or Greek landline (2…), 10 digits.
alter table public.bookings drop constraint if exists bookings_customer_phone_check;
alter table public.bookings add constraint bookings_customer_phone_check
  check (customer_phone is null or customer_phone ~ '^(69[0-9]{8}|2[0-9]{9})$');

-- 2. "Δεν ήρθε". Completed is derived (confirmed + end time passed).
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('confirmed', 'cancelled', 'no_show'));

-- 3. Indexes for the admin views.
drop index if exists public.bookings_barber_start_idx;
create index if not exists bookings_barber_start_status_idx on public.bookings (barber_id, start_at, status);
create index if not exists bookings_phone_idx on public.bookings (customer_phone, start_at) where customer_phone is not null;

-- 4. Blocked customers: can't book online, see "call the shop".
create table if not exists public.blocked_customers (
  phone       text primary key check (phone ~ '^(69[0-9]{8}|2[0-9]{9})$'),
  reason      text check (reason is null or char_length(reason) <= 120),
  created_at  timestamptz not null default now()
);

-- 5. Web push subscriptions of the admin devices.
create table if not exists public.push_subscriptions (
  endpoint    text primary key,
  p256dh      text not null,
  auth        text not null,
  user_agent  text,
  created_at  timestamptz not null default now()
);

-- Same security model as the rest: no public access, service role only.
alter table public.blocked_customers  enable row level security;
alter table public.push_subscriptions enable row level security;
revoke all on public.blocked_customers, public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.blocked_customers, public.push_subscriptions to service_role;
