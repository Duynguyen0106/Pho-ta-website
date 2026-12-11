-- Time-range and weekly booking blocks (full-day closures stay in blackout_dates).
create table if not exists booking_blocks (
  id uuid primary key default gen_random_uuid(),
  location_slug text,
  kind text not null check (kind in ('date', 'weekly')),
  block_date date,
  weekdays smallint[],
  start_time time,
  end_time time,
  valid_from date,
  valid_until date,
  reason text,
  created_at timestamptz not null default now(),
  constraint booking_blocks_date_kind check (kind <> 'date' or block_date is not null),
  constraint booking_blocks_weekly_kind check (
    kind <> 'weekly' or (weekdays is not null and cardinality(weekdays) > 0)
  ),
  constraint booking_blocks_time_range check (
    (start_time is null and end_time is null)
    or (start_time is not null and end_time is not null and end_time > start_time)
  )
);

create index if not exists booking_blocks_kind_idx on booking_blocks (kind, block_date);

alter table booking_blocks enable row level security;

drop policy if exists "Allow select booking_blocks" on booking_blocks;
drop policy if exists "Allow insert booking_blocks" on booking_blocks;
drop policy if exists "Allow delete booking_blocks" on booking_blocks;

create policy "Allow select booking_blocks"
  on booking_blocks for select using (true);
create policy "Allow insert booking_blocks"
  on booking_blocks for insert with check (true);
create policy "Allow delete booking_blocks"
  on booking_blocks for delete using (true);
