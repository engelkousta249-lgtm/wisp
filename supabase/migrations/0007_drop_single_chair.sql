-- ═══════════════════════════════════════════════════════════════════════
--  WISP · go-live of "2 chairs per barber"
--  Run ONLY together with the production deploy of the new code (after 0006).
--
--  Drops the two old rules that allowed just ONE booking per barber per time.
--  From now on capacity (2 per barber per 30′ slot) is enforced by the
--  book_group / move_booking functions from 0006, under a lock.
--
--  Undo (only if no slot has 2 bookings yet):
--    create unique index bookings_barber_start_uniq on public.bookings (barber_id, start_at) where status = 'confirmed';
-- ═══════════════════════════════════════════════════════════════════════

alter table public.bookings drop constraint if exists bookings_no_overlap;
drop index if exists public.bookings_barber_start_uniq;
