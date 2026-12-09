-- Everest Eco System, part 24: personal data of each employee, and birthdays.
--
-- Run in the Neon SQL Editor AFTER neon/023_positions.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';
--
-- What is kept per employee (table employee_private): mobile number, national ID
-- number, date of birth, a personal photo, and photos of the national ID card
-- (front and back). The table has no direct access at all: everything goes through
-- the functions below, which check who is asking.
--
-- Who sees what:
--   * ID number and ID card photos: the system admin, anyone given the new permission
--     "بيانات الموظفين" (emp_docs), and the employee themself. Nobody else.
--   * Mobile number, date of birth and personal photo: the same people, plus every
--     manager above the employee (the same people who decide on their requests).
--   * Opening someone else's ID card photo is logged (profile_access_log).
--   * An employee entering their own ID data ticks a consent box once; it is kept.
--
-- Birthdays: hr_birthdays() tells a manager whose birthday is today or tomorrow
-- among the people they manage, and tells an employee when today is their own.

begin;

-- ---------------------------------------------------------------- tables (no direct access)

create table if not exists employee_private (
  code        text primary key references employees(code) on update cascade on delete cascade,
  phone       text check (phone ~ '^01[0-9]{9}$'),
  national_id text check (national_id ~ '^[23][0-9]{13}$'),
  birth_date  date,
  photo       bytea check (photo is null or length(photo) <= 153600),
  id_front    bytea check (id_front is null or length(id_front) <= 358400),
  id_back     bytea check (id_back is null or length(id_back) <= 358400),
  consent_at  timestamptz,
  updated_at  timestamptz not null default now(),
  updated_by  text
);
create unique index if not exists employee_private_nid on employee_private (national_id) where national_id is not null;

create table if not exists profile_access_log (
  id      bigserial primary key,
  code    text not null,
  kind    text not null,
  by_code text,
  by_user text,
  at      timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['employee_private', 'profile_access_log'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from public', t);
    execute format('revoke all on %I from authenticated', t);
    if exists (select 1 from pg_roles where rolname = 'anonymous') then execute format('revoke all on %I from anonymous', t); end if;
  end loop;
end $$;

-- ---------------------------------------------------------------- the new permission

create or replace function hr_grantable() returns text[]
language sql immutable set search_path = public, pg_temp as $$
  select array['viewall', 'approveall', 'manager', 'pay', 'leads_assign', 'recruiter', 'uploader', 'meetings', 'evaluator', 'org_view', 'emp_docs']
$$;

-- activation codes can carry it too (same as neon/018_org_view.sql plus emp_docs)
create or replace function hr_create_invite(emp_code text, emp_roles text[] default '{}')
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare tok text;
begin
  if not hr_has('admin') then raise exception 'not allowed'; end if;
  if not exists (select 1 from employees where code = emp_code and coalesce(active, true)) then raise exception 'no such employee'; end if;
  if exists (select 1 from unnest(emp_roles) r where r not in ('admin', 'uploader', 'meetings', 'manager', 'recruiter', 'evaluator',
       'viewall', 'approveall', 'pay', 'leads_assign', 'org_view', 'emp_docs')) then
    raise exception 'bad role';
  end if;
  tok := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  delete from invites where employee_code = emp_code and used_at is null;
  insert into invites (token_hash, employee_code, roles)
  values (encode(sha256(convert_to(tok, 'UTF8')), 'hex'), emp_code, emp_roles);
  return tok;
end $$;

-- ---------------------------------------------------------------- helpers

-- the next time the birthday `b` falls on or after `today` (29 Feb counts as 28 Feb in other years)
create or replace function hr_next_birthday(b date, today date) returns date
language sql immutable set search_path = public, pg_temp as $$
  select case when d1 >= today then d1 else d2 end
  from (select
    make_date(extract(year from today)::int, extract(month from b)::int,
      case when extract(month from b) = 2 and extract(day from b) = 29
                and not (extract(year from today)::int % 4 = 0 and (extract(year from today)::int % 100 <> 0 or extract(year from today)::int % 400 = 0))
           then 28 else extract(day from b)::int end) as d1,
    make_date(extract(year from today)::int + 1, extract(month from b)::int,
      case when extract(month from b) = 2 and extract(day from b) = 29
                and not ((extract(year from today)::int + 1) % 4 = 0 and ((extract(year from today)::int + 1) % 100 <> 0 or (extract(year from today)::int + 1) % 400 = 0))
           then 28 else extract(day from b)::int end) as d2) x
$$;

-- one writer for both the employee and the people who enter data for them.
-- A value left empty keeps what is already saved.
create or replace function hr_profile_write(p_code text, p_phone text, p_nid text, p_birth date, p_photo text, p_front text, p_back text,
                                            p_consent boolean, p_need_consent boolean, p_by text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_phone text; v_nid text; v_birth date; v_photo bytea; v_front bytea; v_back bytea; old employee_private; v_digits text := '٠١٢٣٤٥٦٧٨٩';
  v_century int;
begin
  if not exists (select 1 from employees where code = p_code) then raise exception 'no such employee'; end if;
  select * into old from employee_private where code = p_code;

  if p_phone is not null and btrim(p_phone) <> '' then
    v_phone := regexp_replace(translate(p_phone, v_digits, '0123456789'), '[^0-9+]', '', 'g');
    v_phone := regexp_replace(v_phone, '^(\+20|0020|20)(1[0-9]{9})$', '0\2');
    if v_phone !~ '^01[0-9]{9}$' then raise exception 'bad phone'; end if;
  end if;

  if p_nid is not null and btrim(p_nid) <> '' then
    v_nid := regexp_replace(translate(p_nid, v_digits, '0123456789'), '\s', '', 'g');
    if v_nid !~ '^[23][0-9]{13}$' then raise exception 'bad national id'; end if;
    v_century := case left(v_nid, 1) when '2' then 1900 else 2000 end;
    begin
      v_birth := make_date(v_century + substr(v_nid, 2, 2)::int, substr(v_nid, 4, 2)::int, substr(v_nid, 6, 2)::int);
    exception when others then raise exception 'bad national id';
    end;
    if p_birth is not null and p_birth <> v_birth then raise exception 'birth mismatch'; end if;
  elsif p_birth is not null then
    v_birth := p_birth;
  end if;
  if v_birth is not null and (v_birth > current_date or v_birth < date '1940-01-01') then raise exception 'bad birth date'; end if;

  if p_photo is not null and p_photo <> '' then
    begin v_photo := decode(p_photo, 'base64'); exception when others then raise exception 'bad photo'; end;
    if length(v_photo) < 500 or length(v_photo) > 153600 or substring(v_photo from 1 for 3) <> '\xffd8ff' then raise exception 'bad photo'; end if;
  end if;
  if p_front is not null and p_front <> '' then
    begin v_front := decode(p_front, 'base64'); exception when others then raise exception 'bad id photo'; end;
    if length(v_front) < 500 or length(v_front) > 358400 or substring(v_front from 1 for 3) <> '\xffd8ff' then raise exception 'bad id photo'; end if;
  end if;
  if p_back is not null and p_back <> '' then
    begin v_back := decode(p_back, 'base64'); exception when others then raise exception 'bad id photo'; end;
    if length(v_back) < 500 or length(v_back) > 358400 or substring(v_back from 1 for 3) <> '\xffd8ff' then raise exception 'bad id photo'; end if;
  end if;

  if p_need_consent and old.consent_at is null and not coalesce(p_consent, false)
     and (v_nid is not null or v_photo is not null or v_front is not null or v_back is not null) then
    raise exception 'no consent';
  end if;

  insert into employee_private as t (code, phone, national_id, birth_date, photo, id_front, id_back, consent_at, updated_at, updated_by)
  values (p_code, v_phone, v_nid, v_birth, v_photo, v_front, v_back, case when coalesce(p_consent, false) then now() end, now(), p_by)
  on conflict (code) do update set
    phone = coalesce(excluded.phone, t.phone), national_id = coalesce(excluded.national_id, t.national_id),
    birth_date = coalesce(excluded.birth_date, t.birth_date), photo = coalesce(excluded.photo, t.photo),
    id_front = coalesce(excluded.id_front, t.id_front), id_back = coalesce(excluded.id_back, t.id_back),
    consent_at = coalesce(t.consent_at, excluded.consent_at), updated_at = now(), updated_by = excluded.updated_by;
end $$;

-- ---------------------------------------------------------------- what the app calls

-- the employee enters (or completes) their own data
create or replace function hr_profile_save(p_phone text, p_national_id text, p_birth date, p_photo text, p_id_front text, p_id_back text, p_consent boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  c := hr_my_code();
  if c is null then raise exception 'no employee'; end if;
  perform hr_profile_write(c, p_phone, p_national_id, p_birth, p_photo, p_id_front, p_id_back, p_consent, true, c);
end $$;

-- the admin / emp_docs enters data for someone
create or replace function hr_profile_admin_save(p_code text, p_phone text, p_national_id text, p_birth date, p_photo text, p_id_front text, p_id_back text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('emp_docs')) then raise exception 'not allowed'; end if;
  perform hr_profile_write(p_code, p_phone, p_national_id, p_birth, p_photo, p_id_front, p_id_back, false, false, coalesce(hr_my_code(), 'admin'));
end $$;

-- the text data of one employee, as much as the caller may see (no photos here)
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
    'has_id_front', case when docs or self then coalesce(r.id_front is not null, false) end,
    'has_id_back', case when docs or self then coalesce(r.id_back is not null, false) end,
    'consented', coalesce(r.consent_at is not null, false), 'can_docs', docs, 'can_edit', docs or self);
end $$;

-- one photo as base64: the personal photo for the people allowed to see data, the ID card for fewer
create or replace function hr_profile_image(p_code text, p_kind text) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare docs boolean; self boolean; mgr boolean; v bytea;
begin
  perform hr_need_identity();
  docs := hr_has('admin') or hr_has('emp_docs');
  self := p_code is not null and p_code is not distinct from hr_my_code();
  if p_kind = 'photo' then
    mgr := hr_manages(p_code);
    if not (docs or self or mgr) then raise exception 'not allowed'; end if;
  elsif p_kind in ('id_front', 'id_back') then
    if not (docs or self) then raise exception 'not allowed'; end if;
  else raise exception 'bad kind';
  end if;
  select case p_kind when 'photo' then photo when 'id_front' then id_front else id_back end into v from employee_private where code = p_code;
  if v is null then return null; end if;
  if p_kind <> 'photo' and not self then
    insert into profile_access_log (code, kind, by_code, by_user) values (p_code, p_kind, hr_my_code(), auth.user_id());
  end if;
  return replace(encode(v, 'base64'), E'\n', '');
end $$;

-- who has completed their data (admin / emp_docs): one row per working employee
create or replace function hr_profiles_status()
returns table (code text, name text, has_phone boolean, has_nid boolean, has_birth boolean, has_photo boolean, has_id boolean, consented boolean)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('emp_docs')) then raise exception 'not allowed'; end if;
  return query
    select e.code, coalesce(nullif(e.name, ''), e.code), p.phone is not null, p.national_id is not null, p.birth_date is not null,
           p.photo is not null, (p.id_front is not null), p.consent_at is not null
      from employees e left join employee_private p on p.code = e.code
     where coalesce(e.active, true)
     order by e.code;
end $$;

-- birthdays: whether today is the caller's own, and who among the people they manage has
-- one today or in the next p_ahead days (0 to 7)
create or replace function hr_birthdays(p_ahead int default 1) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare today date := (now() at time zone 'Africa/Cairo')::date; me text; mine date; team jsonb; ahead int := least(greatest(coalesce(p_ahead, 1), 0), 7);
begin
  perform hr_need_identity();
  me := hr_my_code();
  if me is not null then select birth_date into mine from employee_private where code = me; end if;
  select coalesce(jsonb_agg(jsonb_build_object('code', x.code, 'name', x.name, 'days', x.days, 'date', x.nxt) order by x.days, x.name), '[]'::jsonb) into team
    from (select e.code, coalesce(nullif(e.name, ''), e.code) as name, hr_next_birthday(p.birth_date, today) as nxt,
                 hr_next_birthday(p.birth_date, today) - today as days
            from employees e join employee_private p on p.code = e.code
           where coalesce(e.active, true) and p.birth_date is not null and e.code is distinct from me and hr_manages(e.code)) x
   where x.days between 0 and ahead;
  return jsonb_build_object('today', today, 'me', coalesce(mine is not null and hr_next_birthday(mine, today) = today, false), 'team', team);
end $$;

revoke all on function hr_grantable(), hr_create_invite(text, text[]), hr_next_birthday(date, date),
  hr_profile_write(text, text, text, date, text, text, text, boolean, boolean, text),
  hr_profile_save(text, text, date, text, text, text, boolean), hr_profile_admin_save(text, text, text, date, text, text, text),
  hr_profile_get(text), hr_profile_image(text, text), hr_profiles_status(), hr_birthdays(int) from public;
grant execute on function hr_grantable(), hr_create_invite(text, text[]),
  hr_profile_save(text, text, date, text, text, text, boolean), hr_profile_admin_save(text, text, text, date, text, text, text),
  hr_profile_get(text), hr_profile_image(text, text), hr_profiles_status(), hr_birthdays(int) to authenticated;

commit;

notify pgrst, 'reload schema';
