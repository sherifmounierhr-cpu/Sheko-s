-- Everest Eco System, part 22: the month list opens faster.
--
-- Run in the Neon SQL Editor AFTER neon/021_mobile_punch.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';
--
--   * The portal asks for the list of months with punches on every visit. The old
--     query read every punch to find them, which got slower as the history grew.
--     The new one looks only at the first and last punch, then checks each month
--     with the index on ts. Same answer, much less reading.
--   * Adds one index on punches(ts) (a month range needs it). The table is small
--     enough that this takes a moment and changes no data.

begin;

create index if not exists punches_ts on punches (ts);

create or replace function hr_punch_months() returns setof text
language sql stable set search_path = public, pg_temp as $$
  select to_char(m, 'YYYY-MM')
    from generate_series(
           date_trunc('month', (select min(ts) from punches)),
           date_trunc('month', (select max(ts) from punches)),
           interval '1 month') m
   where exists (select 1 from punches p where p.ts >= m and p.ts < m + interval '1 month')
   order by 1 desc
$$;

commit;

notify pgrst, 'reload schema';
