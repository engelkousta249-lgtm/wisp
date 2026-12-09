-- ═══════════════════════════════════════════════════════════════════════
--  WISP · initial schema
--  Run once in Supabase → SQL Editor (or `supabase db push`).
--  Security model: the public (anon/authenticated) roles get NO access.
--  The Next.js server talks to the DB with the service-role key only.
-- ═══════════════════════════════════════════════════════════════════════

create extension if not exists btree_gist;   -- needed for the overlap constraint

-- ─── Barbers & services (synced from lib/*.ts by `npm run seed`) ────────
create table if not exists public.barbers (
  id          text primary key,
  name        text not null,
  role        text,
  specialty   text,
  work_days   smallint[] not null default '{}',
  active      boolean not null default true,
  sort        int not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.services (
  id           text primary key,
  name         text not null,
  price        numeric(6,2) not null check (price >= 0),
  duration_min int not null check (duration_min > 0),
  active       boolean not null default true,
  sort         int not null default 0,
  updated_at   timestamptz not null default now()
);

-- ─── Bookings ───────────────────────────────────────────────────────────
create table if not exists public.bookings (
  id                   uuid primary key default gen_random_uuid(),
  barber_id            text not null references public.barbers(id),
  service_ids          text[] not null check (cardinality(service_ids) > 0),
  -- snapshot of name/price/duration at booking time (price changes don't rewrite history)
  services             jsonb not null,
  start_at             timestamptz not null,
  end_at               timestamptz not null,
  -- end_at + buffer: the time the chair is actually busy until
  blocked_until        timestamptz not null,
  total_price          numeric(6,2) not null check (total_price >= 0),
  total_duration       int not null check (total_duration > 0),
  customer_first_name  text not null check (char_length(customer_first_name) between 1 and 60),
  customer_last_name   text not null check (char_length(customer_last_name) between 1 and 60),
  customer_phone       text not null check (customer_phone ~ '^69[0-9]{8}$'),
  customer_email       text check (customer_email is null or char_length(customer_email) <= 120),
  note                 text check (note is null or char_length(note) <= 300),
  status               text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  cancel_token         text not null unique,
  cancelled_at         timestamptz,
  created_at           timestamptz not null default now(),
  check (end_at > start_at),
  check (blocked_until >= end_at),

  -- ★ Double-booking prevention, enforced by Postgres itself:
  -- no two CONFIRMED bookings of the same barber may overlap in time
  -- (including buffer), even under concurrent requests.
  constraint bookings_no_overlap exclude using gist (
    barber_id with =,
    tstzrange(start_at, blocked_until, '[)') with &&
  ) where (status = 'confirmed')
);

-- Same barber + same start can never be confirmed twice (explicit guard).
create unique index if not exists bookings_barber_start_uniq
  on public.bookings (barber_id, start_at) where status = 'confirmed';
create index if not exists bookings_start_idx on public.bookings (start_at);

-- ─── Blocked slots (days off, breaks, holidays) ─────────────────────────
create table if not exists public.blocked_slots (
  id          uuid primary key default gen_random_uuid(),
  barber_id   text references public.barbers(id) on delete cascade, -- null = whole shop
  start_at    timestamptz not null,
  end_at      timestamptz not null,
  reason      text check (reason is null or char_length(reason) <= 120),
  created_at  timestamptz not null default now(),
  check (end_at > start_at)
);
create index if not exists blocked_slots_range_idx on public.blocked_slots (start_at, end_at);

-- ─── Rate limiting (hashed IPs only, auto-pruned) ──────────────────────
create table if not exists public.rate_limits (
  id          bigint generated always as identity primary key,
  key         text not null,
  created_at  timestamptz not null default now()
);
create index if not exists rate_limits_key_idx on public.rate_limits (key, created_at);

-- Returns true if allowed (and records the hit), false if over the limit.
create or replace function public.hit_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  -- serialize per key so concurrent hits can't both slip under the limit
  perform pg_advisory_xact_lock(hashtext(p_key));
  delete from rate_limits where created_at < now() - interval '1 day';
  select count(*) into n from rate_limits
   where key = p_key and created_at > now() - make_interval(secs => p_window_seconds);
  if n >= p_max then
    return false;
  end if;
  insert into rate_limits (key) values (p_key);
  return true;
end;
$$;

-- ─── Row Level Security: deny everything to public roles ───────────────
alter table public.barbers       enable row level security;
alter table public.services      enable row level security;
alter table public.bookings      enable row level security;
alter table public.blocked_slots enable row level security;
alter table public.rate_limits   enable row level security;

-- No policies are created on purpose → anon/authenticated can't select,
-- insert, update or delete. The service role bypasses RLS (server only).
revoke all on public.barbers, public.services, public.bookings,
              public.blocked_slots, public.rate_limits from anon, authenticated;
revoke all on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, int, int) to service_role;
-- Explicit grants: new projects no longer give service_role table access by default.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.barbers, public.services, public.bookings,
  public.blocked_slots, public.rate_limits to service_role;
