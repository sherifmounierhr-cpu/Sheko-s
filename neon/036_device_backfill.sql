-- Everest Eco System, part 36: the fingerprint device now also stores punches of codes that are not employees yet,
-- and accepts the last 45 days for them (known employees keep the old window: the last 3 days, or since just
-- before the last punch the device sent).
--
-- Run in the Neon SQL Editor AFTER neon/035_security_fixes.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';  (the file sends it at the end too)
--
-- Why: a punch from a code that was not in the employees table when it arrived was thrown away, and the office
-- program only re-sends the last day or so. So an employee added later (new code 1000, 429, 719...) had no
-- history: the attendance showed nothing, and the day-by-day log had nothing to show.
--
-- What changes (only hr_device_punches; permissions and RLS stay as they are):
--   * a punch is kept when the code is well formed (letters and digits, 1 to 20 characters), the time is
--     well formed, and it is not more than a day in the future;
--   * for a code that is an employee: not older than 3 days (or than just before the device's last punch), as before,
--     so a leaked device login can't rewrite attendance far back;
--   * for a code that is not an employee yet: not older than 45 days;
--   * codes that are not employees are kept too. They show up in "مبصموش / كود جديد" and in the employees sheet
--     as new codes, exactly as the codes from a manual upload do (neon/028_unknown_punches.sql);
--   * the same punch is never stored twice (unique code + minute).
-- Still true: the function is callable only by the hr_device login, only for a device registered in the portal,
-- 5000 rows at most per call, and it can't read anything.
-- To fill in the history of new codes after running this, run the office program once with:  python sync.py --full

begin;

create or replace function hr_device_punches(p_serial text, p_rows jsonb)
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare n int := 0; latest timestamp; floor_ts timestamp; floor_new timestamp; now_c timestamp := now() at time zone 'Africa/Cairo';
begin
  select least(now_c - interval '3 days', coalesce(last_punch - interval '1 day', now_c)), now_c - interval '45 days'
    into floor_ts, floor_new from devices where serial = p_serial;
  if not found then raise exception 'unknown device'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 5000 then raise exception 'bad rows'; end if;
  with src as (
    select btrim(r->>0) as code, date_trunc('minute', (r->>1)::timestamp) as ts
    from jsonb_array_elements(p_rows) r
    where jsonb_typeof(r) = 'array' and coalesce(btrim(r->>0), '') ~ '^[0-9A-Za-z]{1,20}$'
      and coalesce(r->>1, '') ~ '^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$'),
  ins as (
    insert into punches (code, ts, uploaded_by)
    select s.code, s.ts, 'device:' || p_serial from src s
    where s.ts <= now_c + interval '1 day'
      and s.ts >= case when exists (select 1 from employees e where e.code = s.code) then floor_ts else floor_new end
    on conflict (code, ts) do nothing
    returning ts)
  select count(*), max(ts) into n, latest from ins;
  update devices set last_seen = now(), last_count = n, last_error = null,
    last_punch = greatest(last_punch, latest) where serial = p_serial;
  return n;
end $$;

revoke all on function hr_device_punches(text, jsonb) from public;
grant execute on function hr_device_punches(text, jsonb) to hr_device;

commit;

notify pgrst, 'reload schema';
