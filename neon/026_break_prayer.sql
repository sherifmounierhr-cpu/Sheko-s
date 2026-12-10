-- Everest Eco System, part 26: break time, prayer reminders (step 1 of 4).
--
-- Run in the Neon SQL Editor AFTER neon/025_new_staff.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';
--
--   * Religion, read from the national ID card photo and set by the admin or a person with
--     "بيانات الموظفين" (never by the employee, never visible to managers). It decides who
--     gets prayer reminders. It joins the "who is missing what" lists.
--   * Break time: each team gets a window (start and end). Everyone in the team sees theirs.
--     Only the admin sets it. The admin, "يشوف الشركة كلها" and managers see all the windows,
--     to spot crowding.
--   * A person's own switches for break and prayer reminders (both on by default).
--
-- Company-wide numbers (break minutes, warning before the end, prayer minutes, on/off) live in
-- the existing settings, edited on the settings page.

begin;

-- ---------------------------------------------------------------- religion

alter table employee_private add column if not exists religion text;
alter table employee_private drop constraint if exists employee_private_religion_check;
alter table employee_private add constraint employee_private_religion_check check (religion in ('muslim', 'christian', 'other'));

-- same as neon/024 plus religion (only for the admin / emp_docs and the person)
create or replace function hr_profile_get(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r employee_private; docs boolean; self boolean; mgr boolean; got boolean;
begin
  perform hr_need_identity();
  docs := hr_has('admin') or hr_has('emp_docs');
  self := p_code is not null and p_code is not distinct from hr_my_code();
  mgr := hr_manages(p_code);
  if not (docs or self or mgr) then return null; end if;
  select * into r from employee_private where code = p_code;
  got := found;
  return jsonb_build_object(
    'code', p_code, 'saved', got, 'phone', r.phone, 'birth_date', r.birth_date, 'has_photo', coalesce(r.photo is not null, false),
    'national_id', case when docs or self then r.national_id end,
    'religion', case when docs or self then r.religion end,
    'has_id_front', case when docs or self then coalesce(r.id_front is not null, false) end,
    'has_id_back', case when docs or self then coalesce(r.id_back is not null, false) end,
    'consented', coalesce(r.consent_at is not null, false), 'can_docs', docs, 'can_edit', docs or self);
end $$;

create or replace function hr_profile_religion_set(p_code text, p_religion text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('emp_docs')) then raise exception 'not allowed'; end if;
  if p_religion is not null and p_religion not in ('muslim', 'christian', 'other') then raise exception 'bad religion'; end if;
  if not exists (select 1 from employees where code = p_code) then raise exception 'no such employee'; end if;
  insert into employee_private as t (code, religion, updated_at, updated_by) values (p_code, p_religion, now(), coalesce(hr_my_code(), 'admin'))
  on conflict (code) do update set religion = excluded.religion, updated_at = now(), updated_by = excluded.updated_by;
end $$;

-- the lists of who is missing what now include religion
drop function if exists hr_profiles_status();
create function hr_profiles_status()
returns table (code text, name text, has_phone boolean, has_nid boolean, has_birth boolean, has_photo boolean, has_id boolean, consented boolean, has_religion boolean)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('emp_docs')) then raise exception 'not allowed'; end if;
  return query
    select e.code, coalesce(nullif(e.name, ''), e.code), p.phone is not null, p.national_id is not null, p.birth_date is not null,
           p.photo is not null, (p.id_front is not null), p.consent_at is not null, p.religion is not null
      from employees e left join employee_private p on p.code = e.code
     where coalesce(e.active, true)
     order by e.code;
end $$;

drop function if exists hr_new_staff();
create function hr_new_staff()
returns table (code text, first_seen timestamptz, last_punch timestamp, has_employee boolean, name text, job text, team_id int,
               has_name boolean, has_salary boolean, has_phone boolean, experience text, has_training boolean, active boolean, has_religion boolean)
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
           coalesce(e.active, true),
           coalesce(pr.religion is not null, false)
      from device_codes d
      left join employees e on e.code = d.code
      left join employee_pay pay on pay.code = d.code
      left join employee_private pr on pr.code = d.code
     where d.first_seen > now() - interval '60 days' and d.done_at is null
       and not (e.code is not null
                and coalesce(btrim(e.name) <> '' and e.name !~ '^موظف [0-9A-Za-z]+$', false)
                and coalesce(pay.salary, 0) > 0
                and pr.phone is not null
                and pr.religion is not null
                and (coalesce(e.experience = 'experienced', false) or exists (select 1 from training_plans t where t.code = d.code)))
     order by d.first_seen desc, d.code;
end $$;

-- ---------------------------------------------------------------- break windows per team

create table if not exists team_breaks (
  team_id    int primary key references teams(id) on delete cascade,
  start_time time not null,
  end_time   time not null,
  updated_at timestamptz not null default now(),
  updated_by text,
  check (end_time > start_time)
);
create table if not exists notify_prefs (
  code       text primary key references employees(code) on update cascade on delete cascade,
  prayer     boolean not null default true,
  brk        boolean not null default true,
  updated_at timestamptz not null default now()
);
do $$ declare t text; begin
  foreach t in array array['team_breaks', 'notify_prefs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from public', t);
    execute format('revoke all on %I from authenticated', t);
    if exists (select 1 from pg_roles where rolname = 'anonymous') then execute format('revoke all on %I from anonymous', t); end if;
  end loop;
end $$;

-- every team with its window (empty when none), for the admin, "يشوف الشركة كلها" and managers
create or replace function hr_team_breaks()
returns table (team_id int, team text, start_time text, end_time text, members int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('viewall') or hr_has('manager')) then raise exception 'not allowed'; end if;
  return query
    select t.id, t.name, to_char(b.start_time, 'HH24:MI'), to_char(b.end_time, 'HH24:MI'),
           (select count(*)::int from employees e where e.team_id = t.id and coalesce(e.active, true))
      from teams t left join team_breaks b on b.team_id = t.id
     order by t.sort, t.name;
end $$;

-- the caller's own team window, or null
create or replace function hr_my_break() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c text; r record;
begin
  perform hr_need_identity();
  c := hr_my_code();
  if c is null then return null; end if;
  select t.id, t.name, b.start_time, b.end_time into r
    from employees e join teams t on t.id = e.team_id join team_breaks b on b.team_id = t.id where e.code = c;
  if not found then return null; end if;
  return jsonb_build_object('team_id', r.id, 'team', r.name, 'start', to_char(r.start_time, 'HH24:MI'), 'end', to_char(r.end_time, 'HH24:MI'));
end $$;

create or replace function hr_break_set(p_team int, p_start text, p_end text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare s time; e time;
begin
  perform hr_need_identity();
  if not hr_has('admin') then raise exception 'not allowed'; end if;
  if not exists (select 1 from teams where id = p_team) then raise exception 'no such team'; end if;
  begin s := p_start::time; e := p_end::time; exception when others then raise exception 'bad times'; end;
  if e <= s then raise exception 'bad times'; end if;
  insert into team_breaks as t (team_id, start_time, end_time, updated_at, updated_by) values (p_team, s, e, now(), coalesce(hr_my_code(), 'admin'))
  on conflict (team_id) do update set start_time = excluded.start_time, end_time = excluded.end_time, updated_at = now(), updated_by = excluded.updated_by;
end $$;

create or replace function hr_break_clear(p_team int) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not hr_has('admin') then raise exception 'not allowed'; end if;
  delete from team_breaks where team_id = p_team;
end $$;

-- ---------------------------------------------------------------- a person's own reminder switches

create or replace function hr_my_notify() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c text; p notify_prefs; rel text;
begin
  perform hr_need_identity();
  c := hr_my_code();
  if c is null then return null; end if;
  select * into p from notify_prefs where code = c;
  select religion into rel from employee_private where code = c;
  return jsonb_build_object('prayer', coalesce(p.prayer, true), 'break', coalesce(p.brk, true), 'muslim', coalesce(rel = 'muslim', false));
end $$;

create or replace function hr_my_notify_set(p_prayer boolean, p_break boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  perform hr_need_identity();
  c := hr_my_code();
  if c is null then raise exception 'no employee'; end if;
  insert into notify_prefs as t (code, prayer, brk, updated_at) values (c, coalesce(p_prayer, true), coalesce(p_break, true), now())
  on conflict (code) do update set prayer = excluded.prayer, brk = excluded.brk, updated_at = now();
end $$;

revoke all on function hr_profile_get(text), hr_profile_religion_set(text, text), hr_profiles_status(), hr_new_staff(),
  hr_team_breaks(), hr_my_break(), hr_break_set(int, text, text), hr_break_clear(int), hr_my_notify(), hr_my_notify_set(boolean, boolean) from public;
grant execute on function hr_profile_get(text), hr_profile_religion_set(text, text), hr_profiles_status(), hr_new_staff(),
  hr_team_breaks(), hr_my_break(), hr_break_set(int, text, text), hr_break_clear(int), hr_my_notify(), hr_my_notify_set(boolean, boolean) to authenticated;

commit;

notify pgrst, 'reload schema';
