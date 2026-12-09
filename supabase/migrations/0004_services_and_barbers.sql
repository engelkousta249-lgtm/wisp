-- Retire "Καθάρισμα φρυδιών" (brows) and "Αποτρίχωση με κερί" (wax).
-- Deactivated, not deleted: past bookings keep a snapshot of their services
-- (bookings.services jsonb) and still reference the ids in service_ids.
update public.services set active = false, updated_at = now() where id in ('brows', 'wax');

-- Μάνος (barber-2) works Tue–Sat (0 = Monday … 6 = Sunday).
update public.barbers set work_days = '{1,2,3,4,5}', updated_at = now() where id = 'barber-2';

-- Covered already by bookings_barber_start_uniq (partial, confirmed only);
-- this one also serves admin queries that include cancelled bookings.
create index if not exists bookings_barber_start_idx on public.bookings (barber_id, start_at);
