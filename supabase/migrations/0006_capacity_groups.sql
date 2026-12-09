-- ═══════════════════════════════════════════════════════════════════════
--  WISP · 2 chairs per barber, group bookings, editable settings
--  ADDITIVE ONLY: the live site keeps working exactly as before after this.
--  It adds tables/columns/functions; it removes nothing and changes no rows.
--  Run once in Supabase → SQL Editor. Safe to re-run.
--
--  The old "one booking per barber per time" constraints are still in force
--  after this file. They are dropped by 0007, at go-live, together with the
--  deploy of the new code.
-- ═══════════════════════════════════════════════════════════════════════

-- 1. Group bookings: one contact row, one booking row per person.
create table if not exists public.booking_groups (
  id            uuid primary key default gen_random_uuid(),
  contact_name  text not null check (char_length(contact_name) between 1 and 80),
  phone         text check (phone is null or phone ~ '^(69[0-9]{8}|2[0-9]{9})$'),
  email         text check (email is null or char_length(email) <= 120),
  created_at    timestamptz not null default now()
);

alter table public.bookings add column if not exists group_id uuid references public.booking_groups(id) on delete set null;
alter table public.bookings add column if not exists person_label text check (person_label is null or char_length(person_label) <= 60);
create index if not exists bookings_group_idx on public.bookings (group_id) where group_id is not null;

-- 2. "Ήρθε ✓" is stored as status 'completed' (the old values stay valid).
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('confirmed', 'cancelled', 'no_show', 'completed'));

-- 3. updated_at, so other devices notice status changes and moves (polling).
alter table public.bookings add column if not exists updated_at timestamptz not null default now();
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists bookings_touch on public.bookings;
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();
create index if not exists bookings_updated_idx on public.bookings (updated_at desc);

-- 4. Shop settings edited in admin → Ρυθμίσεις (hours, work days, prices).
create table if not exists public.shop_settings (
  id          smallint primary key default 1 check (id = 1),
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- 5. Atomic booking with capacity: every person of a group in ONE transaction.
--    Locks each (barber, slot) in a fixed order, counts the chairs taken
--    (confirmed + completed) and refuses if any slot would go over p_capacity.
--    p_force = admin override ("Η ώρα είναι γεμάτη (2/2). Να μπει κι άλλος;").
create or replace function public.book_group(p_group jsonb, p_items jsonb, p_capacity int, p_force boolean)
returns setof public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  k record;
  v_group uuid;
begin
  for k in
    select i->>'barber_id' as barber_id, (i->>'start_at')::timestamptz as start_at, count(*)::int as n
      from jsonb_array_elements(p_items) i
     group by 1, 2
     order by 1, 2
  loop
    perform pg_advisory_xact_lock(hashtext('wisp-slot'), hashtext(k.barber_id || '|' || extract(epoch from k.start_at)::bigint));
    if not p_force and (
      select count(*) from bookings
       where barber_id = k.barber_id and start_at = k.start_at and status in ('confirmed', 'completed')
    ) + k.n > p_capacity then
      raise exception 'WISP_CAPACITY' using errcode = 'P0001';
    end if;
  end loop;

  if p_group is not null and p_group <> 'null'::jsonb then
    insert into booking_groups (contact_name, phone, email)
    values (p_group->>'contact_name', nullif(p_group->>'phone', ''), nullif(p_group->>'email', ''))
    returning id into v_group;
  end if;

  return query
  insert into bookings (
    barber_id, service_ids, services, start_at, end_at, blocked_until, total_price, total_duration,
    customer_first_name, customer_last_name, customer_phone, customer_email, note, cancel_token,
    group_id, person_label
  )
  select
    i->>'barber_id',
    array(select jsonb_array_elements_text(i->'service_ids')),
    i->'services',
    (i->>'start_at')::timestamptz,
    (i->>'end_at')::timestamptz,
    (i->>'blocked_until')::timestamptz,
    (i->>'total_price')::numeric,
    (i->>'total_duration')::int,
    i->>'customer_first_name',
    nullif(i->>'customer_last_name', ''),
    nullif(i->>'customer_phone', ''),
    nullif(i->>'customer_email', ''),
    nullif(i->>'note', ''),
    i->>'cancel_token',
    v_group,
    nullif(i->>'person_label', '')
  from jsonb_array_elements(p_items) with ordinality as t(i, ord)
  order by ord
  returning *;
end;
$$;

-- 6. Move a booking (admin "Αλλαγή ώρας") with the same capacity check.
--    Returns no row when the booking is no longer confirmed.
create or replace function public.move_booking(p_id uuid, p_barber text, p_start timestamptz, p_end timestamptz, p_capacity int, p_force boolean)
returns setof public.bookings
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('wisp-slot'), hashtext(p_barber || '|' || extract(epoch from p_start)::bigint));
  if not p_force and (
    select count(*) from bookings
     where barber_id = p_barber and start_at = p_start and status in ('confirmed', 'completed') and id <> p_id
  ) + 1 > p_capacity then
    raise exception 'WISP_CAPACITY' using errcode = 'P0001';
  end if;
  return query
  update bookings set barber_id = p_barber, start_at = p_start, end_at = p_end, blocked_until = p_end
   where id = p_id and status = 'confirmed'
  returning *;
end;
$$;

-- 7. GDPR retention (called daily by the Vercel cron /api/cron/retention):
--    strips the personal data of bookings older than 12 months. Counts,
--    services and prices stay for the monthly summaries.
create or replace function public.anonymize_bookings(p_before timestamptz)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  update bookings
     set customer_first_name = '—', customer_last_name = null, customer_phone = null,
         customer_email = null, note = null, person_label = null
   where start_at < p_before
     and (customer_first_name <> '—' or customer_phone is not null or customer_email is not null or note is not null);
  get diagnostics n = row_count;
  update booking_groups g
     set contact_name = '—', phone = null, email = null
   where (g.phone is not null or g.email is not null or g.contact_name <> '—')
     and not exists (select 1 from bookings b where b.group_id = g.id and b.start_at >= p_before);
  delete from rate_limits where created_at < now() - interval '1 day';
  return n;
end;
$$;

-- 8. Same security model as the rest: no public access, service role only.
alter table public.booking_groups enable row level security;
alter table public.shop_settings  enable row level security;
revoke all on public.booking_groups, public.shop_settings from anon, authenticated;
grant select, insert, update, delete on public.booking_groups, public.shop_settings to service_role;
revoke all on function public.book_group(jsonb, jsonb, int, boolean) from public, anon, authenticated;
revoke all on function public.move_booking(uuid, text, timestamptz, timestamptz, int, boolean) from public, anon, authenticated;
revoke all on function public.anonymize_bookings(timestamptz) from public, anon, authenticated;
grant execute on function public.book_group(jsonb, jsonb, int, boolean) to service_role;
grant execute on function public.move_booking(uuid, text, timestamptz, timestamptz, int, boolean) to service_role;
grant execute on function public.anonymize_bookings(timestamptz) to service_role;
