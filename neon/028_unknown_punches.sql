-- Everest Eco System, part 28: fingerprint codes that punch regularly but belong to nobody yet.
--
-- Run in the Neon SQL Editor AFTER neon/025_new_staff.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';
--
--   * hr_unknown_punches() lists every device code that has punched on at least p_min_days
--     different days and has no employee yet, or only a placeholder name ("موظف 123").
--     It does not depend on how long ago the code first appeared (unlike hr_new_staff).
--     Codes the admin dismissed come back with ignored = true so they can be restored.
--   * hr_unknown_restore() puts a dismissed code back on the list.
--   Only the admin and people with "بيانات الموظفين" can call them. No salary or private data is returned.

begin;

create or replace function hr_unknown_punches(p_min_days int default 2)
returns table (code text, punches bigint, days bigint, days_30 bigint, first_ts timestamp, last_ts timestamp,
               has_employee boolean, name text, ignored boolean)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('emp_docs')) then raise exception 'not allowed'; end if;
  return query
    select p.code, count(*)::bigint, count(distinct p.ts::date)::bigint,
           count(distinct p.ts::date) filter (where p.ts >= now()::timestamp - interval '30 days')::bigint,
           min(p.ts), max(p.ts), e.code is not null, e.name, coalesce(d.done_at is not null, false)
      from punches p
      left join employees e on e.code = p.code
      left join device_codes d on d.code = p.code
     where e.code is null or btrim(coalesce(e.name, '')) = '' or e.name ~ '^موظف [0-9A-Za-z]+$'
     group by p.code, e.code, e.name, d.done_at
    having count(distinct p.ts::date) >= greatest(coalesce(p_min_days, 2), 1)
     order by max(p.ts) desc, p.code;
end $$;

create or replace function hr_unknown_restore(p_code text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('emp_docs')) then raise exception 'not allowed'; end if;
  update device_codes set done_at = null, done_by = null where code = p_code;
end $$;

revoke all on function hr_unknown_punches(int), hr_unknown_restore(text) from public;
grant execute on function hr_unknown_punches(int), hr_unknown_restore(text) to authenticated;

commit;

notify pgrst, 'reload schema';
