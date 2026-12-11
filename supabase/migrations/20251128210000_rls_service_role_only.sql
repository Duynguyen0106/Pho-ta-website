-- Run ONLY after SUPABASE_SERVICE_ROLE_KEY is set on the Cloudflare Worker.
-- The app talks to Postgres only from the server with the service role (RLS bypassed).
-- The publishable key must NOT be used for broad table access.

drop policy if exists "Allow insert customers" on customers;
drop policy if exists "Allow select customers" on customers;
drop policy if exists "Allow update customers" on customers;
drop policy if exists "Allow insert bookings" on bookings;
drop policy if exists "Allow select bookings" on bookings;
drop policy if exists "Allow update bookings" on bookings;
drop policy if exists "Allow select blackouts" on blackout_dates;
drop policy if exists "Allow insert blackouts" on blackout_dates;
drop policy if exists "Allow delete blackouts" on blackout_dates;
drop policy if exists "Allow select menu" on menu_settings;
drop policy if exists "Allow insert menu" on menu_settings;
drop policy if exists "Allow update menu" on menu_settings;
drop policy if exists "Allow select site_settings" on site_settings;
drop policy if exists "Allow insert site_settings" on site_settings;
drop policy if exists "Allow update site_settings" on site_settings;
drop policy if exists "Allow select rota_settings" on rota_settings;
drop policy if exists "Allow insert rota_settings" on rota_settings;
drop policy if exists "Allow update rota_settings" on rota_settings;
drop policy if exists "Allow select notification_log" on notification_log;
drop policy if exists "Allow insert notification_log" on notification_log;
drop policy if exists "Allow select booking_blocks" on booking_blocks;
drop policy if exists "Allow insert booking_blocks" on booking_blocks;
drop policy if exists "Allow delete booking_blocks" on booking_blocks;

-- No permissive policies for anon/authenticated — service_role only (server-side).