-- Everest Eco System, part 25: people who just appeared on the fingerprint device.
--
-- Run in the Neon SQL Editor AFTER neon/024_employee_data.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';
--
--   * The first time a punch code is seen, the date is kept (device_codes). Codes that
--     already have punches when this file runs are marked old, so nobody existing is
--     flagged. From now on, a new code is "new" for 60 days.
--   * hr_new_staff() lists new codes whose data is not complete yet: no employee yet, or
--     no real name, or no salary, or no mobile number, or (no experience and no training
--     period). Only the admin and people with "بيانات الموظفين" can call it. It tells who
--     is missing what, never the salary itself.
--   * hr_new_staff_dismiss() takes a code off the list (a test code, a contractor).

begin;

create table if not exists device_codes (
  code       text primary key,
  first_seen timestamptz not null default now(),
  done_at    timestamptz,
  done_by    text
);
alter table device_codes enable row level security;
revoke all on device_codes from public;
revoke all on device_codes from authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anonymous') then execute 'revoke all on device_codes from anonymous'; end if;
end $$;

-- everything seen so far is old
insert into device_codes (code, first_seen) select distinct p.code, timestamptz '2000-01-01' from punches p on conflict (code) do nothing;

-- every new punch code is remembered the first time it shows up
create or replace function hr_track_code() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into device_codes (code) values (new.code) on conflict (code) do nothing;
  return null;
end $$;
drop trigger if exists punches_track_code on punches;
create trigger punches_track_code after insert on punches for each row execute function hr_track_code();

create or replace function hr_new_staff()
returns table (code text, first_seen timestamptz, last_punch timestamp, has_employee boolean, name text, job text, team_id int,
               has_name boolean, has_salary boolean, has_phone boolean, experience text, has_training boolean, active boolean)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('emp_docs')) then raise exception 'not allowed'; end if;
  return query
    select d.code, d.first_seen, (select max(p.ts) from punches p where p.code = d.code),
           e.code is not null, e.name, e.job, e.team_id,
           coalesce(btrim(e.name) <> '' and e.name !~ '^موظف [0-9A-Za-z]+$', false),
           coalesce(pay.salary, 0) > 0,
           coalesce(pr.phone is not null, false),
           e.experience,
           exists (select 1 from training_plans t where t.code = d.code),
           coalesce(e.active, true)
      from device_codes d
      left join employees e on e.code = d.code
      left join employee_pay pay on pay.code = d.code
      left join employee_private pr on pr.code = d.code
     where d.first_seen > now() - interval '60 days' and d.done_at is null
       and not (e.code is not null
                and coalesce(btrim(e.name) <> '' and e.name !~ '^موظف [0-9A-Za-z]+$', false)
                and coalesce(pay.salary, 0) > 0
                and pr.phone is not null
                and (coalesce(e.experience = 'experienced', false) or exists (select 1 from training_plans t where t.code = d.code)))
     order by d.first_seen desc, d.code;
end $$;

create or replace function hr_new_staff_dismiss(p_code text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('emp_docs')) then raise exception 'not allowed'; end if;
  update device_codes set done_at = now(), done_by = coalesce(hr_my_code(), 'admin') where code = p_code;
end $$;

revoke all on function hr_track_code(), hr_new_staff(), hr_new_staff_dismiss(text) from public;
grant execute on function hr_new_staff(), hr_new_staff_dismiss(text) to authenticated;

commit;

notify pgrst, 'reload schema';
