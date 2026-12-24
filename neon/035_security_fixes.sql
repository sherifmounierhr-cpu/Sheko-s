-- Everest Eco System, part 35: security fixes from the December 2026 review.
--
-- Run in the Neon SQL Editor AFTER neon/034_profiles_phones.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';  (the file sends it at the end too)
--
-- Each part is its own transaction, so one part failing leaves the others in place.
-- What changes for staff and managers, and the deployment order, are in docs/SECURITY-FIXES-2026-12.md.
--
--   1. Commission permissions can no longer be handed out by a request that arrived without its user.
--   2. A deal's tax and fee factor is shown only to people who can see commissions.
--   3. A phone's push address must belong to a real push service (Google, Mozilla, Apple, Microsoft).
--   4. The two Neon Functions get logins of their own (passwords are set by the owner, see the end of part 4).
--   5. Mobile number, birth date and personal photo: only the managers who decide on that person (not see-only viewall).
--   6. The landing-page lead form: checks on what is sent, a much lower limit without a captcha, and a captcha gate.

-- ================================================================ 1. commissions grant fails closed (finding 3)
--
-- hr_com_grant and the guard on app_users skipped every check when there was no signed-in user,
-- meaning "the SQL Editor". But the Data API can deliver an `authenticated` request with no user
-- (see neon/016_identity.sql), and that request was then let through as if it were the SQL Editor.
-- Now "no user" counts as the SQL Editor only when the request is not from the Data API roles or
-- one of the service logins.

begin;

create or replace function hr_sql_editor() returns boolean
language sql stable set search_path = public, pg_temp as $$
  select auth.user_id() is null
     and coalesce(nullif(nullif(current_setting('role', true), ''), 'none'), session_user::text)
         not in ('authenticated', 'anonymous', 'hr_apply_gate', 'hr_push', 'hr_device', 'hr_report')
$$;
revoke all on function hr_sql_editor() from public;

create or replace function hr_com_grant(p_user text, p_role text, p_on boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare me text := auth.user_id();
begin
  perform hr_need_identity();
  if me is null and not hr_sql_editor() then raise exception 'not allowed'; end if;
  if p_role not in ('commissions', 'commissions_view') then raise exception 'bad role'; end if;
  -- the same rule as the guard below: the primary owner, or the admin naming the very first owner (never themself)
  if me is not null and not (hr_com_primary() or (
      hr_has('admin') and p_on and p_role = 'commissions' and p_user is distinct from me
      and not exists (select 1 from app_users where 'commissions' = any(roles)))) then
    raise exception 'commissions permission is managed by the commissions owner';
  end if;
  update app_users set roles = case when p_on then array(select distinct r from unnest(roles || array[p_role]) r order by r)
                                    else array_remove(roles, p_role) end
   where user_id = p_user;
  if not found then raise exception 'no such user'; end if;
end $$;

-- same as neon/017_com_deductions.sql, but "no user" is trusted only from the SQL Editor
create or replace function hr_com_role_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  o text[] := case when tg_op = 'INSERT' then '{}' else array(select r from unnest(old.roles) r where r in ('commissions', 'commissions_view') order by r) end;
  n text[] := case when tg_op = 'DELETE' then '{}' else array(select r from unnest(new.roles) r where r in ('commissions', 'commissions_view') order by r) end;
  boot boolean;
  who text := coalesce(case when tg_op = 'DELETE' then old.user_id else new.user_id end, '');
begin
  if o = n then return case when tg_op = 'DELETE' then old else new end; end if;
  if auth.user_id() is null and not hr_sql_editor() then
    raise exception 'commissions permission is managed by the commissions owner';
  end if;
  boot := tg_op = 'UPDATE' and n = array['commissions'] and o = '{}' and new.user_id is distinct from auth.user_id()
          and not exists (select 1 from app_users where 'commissions' = any(roles));
  if auth.user_id() is not null and not (hr_com_primary() or (hr_has('admin') and boot)) then
    raise exception 'commissions permission is managed by the commissions owner';
  end if;
  if boot then update com_settings set owner_user = who where id = 1; end if;
  if not ('commissions' = any(n)) then update com_settings set owner_user = null where id = 1 and owner_user = who; end if;
  if auth.user_id() is not null then
    insert into notifications (user_id, kind, title, body, ref_table)
    select u.user_id, 'commissions', 'تغيير في صلاحيات العمولات',
           coalesce((select coalesce(nullif(display_name, ''), email) from app_users where user_id = who), 'حساب')
             || case when cardinality(n) > cardinality(o) then ': اتضافت له صلاحية العمولات' else ': اتشالت منه صلاحية العمولات' end,
           'com'
    from app_users u where 'commissions' = any(u.roles) and u.user_id is distinct from auth.user_id();
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

-- the same pattern in the section and cancel guards (017) and the mentor-rating guard (010):
-- these were covered by row level security, but a definer path would have skipped them too
create or replace function hr_com_section_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare sec text := tg_argv[0];
begin
  if not hr_sql_editor() and pg_trigger_depth() = 1 and not hr_com_sees(sec) then raise exception 'section hidden'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create or replace function hr_com_cancel_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' and not hr_sql_editor()
     and not (hr_com_sees('shares') and hr_com_sees('parts')) then
    raise exception 'section hidden';
  end if;
  return new;
end $$;

create or replace function hr_survey_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  -- the SQL Editor isn't limited
  if new.side = 'mentor' and not hr_sql_editor() then
    select code into c from training_plans where id = new.plan_id;
    if not (hr_has('admin') or hr_decides(c) or (hr_mentors(c) and c is distinct from hr_my_code())) then
      raise exception 'not allowed';
    end if;
  end if;
  return new;
end $$;

revoke all on function hr_com_grant(text, text, boolean), hr_com_role_guard(), hr_com_section_guard(), hr_com_cancel_guard(), hr_survey_guard() from public;
grant execute on function hr_com_grant(text, text, boolean) to authenticated;

commit;

-- ================================================================ 2. deal factor only for commissions readers (finding 6)
--
-- hr_com_factor(deal) was open to every login and returned each deal's VAT, withholding and fee
-- factor. It now answers only people with `commissions` or `commissions_view` (and the SQL Editor);
-- anyone else gets null. The portal works the factor out on screen itself (hr/js/tabs/com.js).

begin;

create or replace function hr_com_factor(p_deal bigint) returns numeric
language sql stable security definer set search_path = public, pg_temp as $$
  select (case when d.vat_incl then 1 / (1 + s.vat) else 1 end) * (1 - case when d.wht_on then s.wht else 0 end) * (1 - d.admin_fee)
  from com_deals d cross join com_settings s where d.id = p_deal and s.id = 1 and (hr_com_read() or hr_sql_editor())
$$;
revoke all on function hr_com_factor(bigint) from public;
grant execute on function hr_com_factor(bigint) to authenticated;

commit;

-- ================================================================ 3. push addresses: real push services only (finding 2)
--
-- The push function POSTs to whatever address a phone registered. Any employee could register
-- any https address and make Neon's network send requests to it. Now the address must be on one
-- of the browser push services, with no user name, password or port in it:
--   Chrome, Edge (new), Samsung, Opera: fcm.googleapis.com
--   Firefox:                            updates.push.services.mozilla.com
--   Safari (macOS, iPhone, iPad):       *.push.apple.com   (web.push.apple.com today)
--   Edge (old) / Windows:               *.notify.windows.com
-- functions/push/webpush.ts checks the same list again and does not follow redirects.
-- Phones already saved under any other address stay in the table but are no longer sent to.

begin;

create or replace function hr_push_endpoint_ok(p text) returns boolean
language sql immutable set search_path = public, pg_temp as $$
  select p is not null and length(p) <= 1200 and p ~ (
    '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com'
    || '|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/\S*$')
$$;
revoke all on function hr_push_endpoint_ok(text) from public;

create or replace function hr_push_register(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  perform hr_need_identity();
  c := hr_my_code();
  if c is null then raise exception 'no employee'; end if;
  if not hr_push_endpoint_ok(p_endpoint) then raise exception 'bad push address'; end if;
  if p_p256dh is null or length(p_p256dh) not between 80 and 100 or p_auth is null or length(p_auth) not between 20 and 30 then raise exception 'bad push keys'; end if;
  insert into push_subscriptions as t (code, endpoint, p256dh, auth, ua) values (c, p_endpoint, p_p256dh, p_auth, left(p_ua, 200))
  on conflict (endpoint) do update set code = excluded.code, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, failures = 0;
  -- keep at most 5 phones per person: the oldest go first
  delete from push_subscriptions where id in (select id from push_subscriptions where code = c order by created_at desc, id desc offset 5);
end $$;

-- same as neon/027_push.sql, but only addresses on a push service are handed to the function
create or replace function hr_push_audience()
returns table (endpoint text, p256dh text, auth text, code text, shift_in text, shift_out text, off_day int,
               brk_start text, brk_end text, want_break boolean, want_prayer boolean, muslim boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.endpoint, s.p256dh, s.auth, s.code,
         to_char(e.shift_in, 'HH24:MI'), to_char(e.shift_out, 'HH24:MI'), e.off_day,
         to_char(b.start_time, 'HH24:MI'), to_char(b.end_time, 'HH24:MI'),
         coalesce(n.brk, true), coalesce(n.prayer, true), coalesce(p.religion = 'muslim', false)
    from push_subscriptions s
    join employees e on e.code = s.code and coalesce(e.active, true)
    left join team_breaks b on b.team_id = e.team_id
    left join notify_prefs n on n.code = s.code
    left join employee_private p on p.code = s.code
   where hr_push_endpoint_ok(s.endpoint)
$$;

revoke all on function hr_push_register(text, text, text, text), hr_push_audience() from public;
grant execute on function hr_push_register(text, text, text, text) to authenticated;
grant execute on function hr_push_audience() to hr_push;

commit;

-- ================================================================ 4. the functions' own logins (finding 1)
--
-- functions/applygate and functions/push connect with DATABASE_URL, which Neon fills in with the project
-- owner's login (neondb_owner) unless it is set by hand. They then "set role" to hr_apply_gate / hr_push.
-- That limits honest code only: code that runs inside a function could "reset role" and read every
-- salary, ID number and CV. The fix is for each function to log in as its restricted role directly.
--
-- This part makes sure both roles exist with no extra powers and with a few safety limits. They stay
-- unable to log in until the owner gives each a password (a password can't be kept in this repository).
-- push now also stops when the switch to hr_push fails (it used to carry on as the owner).

begin;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'hr_apply_gate') then create role hr_apply_gate nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'hr_push') then create role hr_push nologin; end if;
end $$;
-- they were made with "create role ... nologin", so they have no superuser, create-role, create-database,
-- replication or bypass-RLS power; say so loudly if someone changed that
do $$ begin
  if exists (select 1 from pg_roles where rolname in ('hr_apply_gate', 'hr_push')
               and (rolsuper or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls)) then
    raise exception 'hr_apply_gate / hr_push have extra powers: recreate them with create role ... nologin';
  end if;
end $$;
alter role hr_apply_gate connection limit 10;
alter role hr_push       connection limit 5;
alter role hr_apply_gate set statement_timeout = '20s';
alter role hr_push       set statement_timeout = '50s';
alter role hr_apply_gate set idle_in_transaction_session_timeout = '30s';
alter role hr_push       set idle_in_transaction_session_timeout = '30s';

-- the schema and the functions they need (same as 027 and 030; repeated so this part stands on its own)
grant usage on schema public to hr_apply_gate, hr_push;
grant execute on function hr_apply(jsonb), hr_apply_cv(text, text, text, text, text) to hr_apply_gate;
grant execute on function hr_push_keys(), hr_push_keys_set(text, text), hr_push_ping(), hr_push_settings(), hr_push_audience(),
  hr_push_claim(text, date, text), hr_push_result(text, text) to hr_push;
-- and nothing else: no table, no sequence
do $$ declare r text; begin
  foreach r in array array['hr_apply_gate', 'hr_push'] loop
    execute format('revoke all on all tables in schema public from %I', r);
    execute format('revoke all on all sequences in schema public from %I', r);
  end loop;
end $$;

commit;

-- AFTER running this file, the owner does these steps once (see docs/SECURITY-FIXES-2026-12.md):
--
--   a) In the Neon SQL Editor, give each login a password. Make each one long and random (at least 24 letters and
--      digits; Neon refuses weak ones), keep them out of chats and out of this repository:
--        alter role hr_apply_gate login password '<long random password 1>';
--        alter role hr_push       login password '<long random password 2>';
--      (Create them here in SQL, not in the Console's Roles page: a role made in the Console joins neon_superuser
--      and could read every table.)
--
--   b) Build each connection string from the Console's Connect dialog (pooled host, database neondb), with the
--      user and password swapped in, e.g.  postgresql://hr_push:<password 2>@<pooled host>/neondb?sslmode=require
--      Deploy each function with BOTH variables set to its own string, so the owner's login is not handed to it:
--        neon functions deploy applygate ... --env DATABASE_URL=<gate string> --env DATABASE_URL_UNPOOLED=<gate string>
--        neon functions deploy push      ... --env DATABASE_URL=<push string> --env DATABASE_URL_UNPOOLED=<push string>
--      The function logs say "logs in as neondb_owner" while this step is missing.
--
--   c) Once both work (a test application goes through; hr_push_status() shows a fresh last_run), take away the
--      owner's switch into the two roles, which 027 and 033 added:
--        revoke hr_apply_gate from neondb_owner;
--        revoke hr_push from neondb_owner;

-- ================================================================ 5. personal data for deciding managers only (finding 4)
--
-- neon/024 says the mobile number, date of birth and personal photo go to "every manager above the
-- employee (the same people who decide on their requests)". The code used hr_manages(), which is also
-- true for anyone holding the see-only permission `viewall`, so a viewall holder read them for the
-- whole company. They now use hr_decides(), matching the text:
--   * still see them: the admin, `emp_docs`, the employee themself, every manager above the employee,
--     and `approveall`;
--   * no longer: someone whose only reach is `viewall` (they still see everything else viewall shows).
-- Birthdays on the home page follow the same rule. The ID number, ID card photos and religion were
-- already limited to the admin, emp_docs and the person, and stay so.

begin;

-- same as neon/026_break_prayer.sql, with hr_decides
create or replace function hr_profile_get(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r employee_private; docs boolean; self boolean; mgr boolean; got boolean;
begin
  perform hr_need_identity();
  docs := hr_has('admin') or hr_has('emp_docs');
  self := p_code is not null and p_code is not distinct from hr_my_code();
  mgr := hr_decides(p_code);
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

-- same as neon/024_employee_data.sql, with hr_decides
create or replace function hr_profile_image(p_code text, p_kind text) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare docs boolean; self boolean; mgr boolean; v bytea;
begin
  perform hr_need_identity();
  docs := hr_has('admin') or hr_has('emp_docs');
  self := p_code is not null and p_code is not distinct from hr_my_code();
  if p_kind = 'photo' then
    mgr := hr_decides(p_code);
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

-- same as neon/024_employee_data.sql, with hr_decides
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
           where coalesce(e.active, true) and p.birth_date is not null and e.code is distinct from me and hr_decides(e.code)) x
   where x.days between 0 and ahead;
  return jsonb_build_object('today', today, 'me', coalesce(mine is not null and hr_next_birthday(mine, today) = today, false), 'team', team);
end $$;

revoke all on function hr_profile_get(text), hr_profile_image(text, text), hr_birthdays(int) from public;
grant execute on function hr_profile_get(text), hr_profile_image(text, text), hr_birthdays(int) to authenticated;

commit;

-- ================================================================ 6. landing-page leads (finding 5)
--
-- hr_lead_capture is open to visitors with no login and no captcha; a script could add 300 fake leads an
-- hour and ping the distributors. The job form already goes through a Turnstile gate (functions/applygate);
-- that gate now has a /lead route too, but the landing pages live outside this repository and still call
-- the Data API directly, so the public door can't be closed yet. Until it is:
--   * basic checks: a real-looking name (2 to 80 characters, at least one letter, no links or < >), a phone of
--     10 to 15 digits that isn't one digit repeated, no links in the message, and a hidden "website" field that
--     people leave empty (if a bot fills it, the answer is "ok" and nothing is saved);
--   * straight from the browser (role anonymous): at most 60 new leads an hour and 20 in any 10 minutes
--     (the owner can change both, see below). Through the gate: 300 an hour, as before.
--   * a lead from the same phone again still just adds a note (once per 10 minutes), as in 029.
-- To change the limits without a new file (SQL Editor), e.g. for a big campaign day:
--   update settings set data = data || '{"leadAnonPerHour": 120, "leadAnonPer10Min": 40}' where id = 1;
-- The lock (closing the public door) is at the end of this part, commented out: run it only after every
-- landing page sends its leads through the gate.

begin;

create or replace function hr_lead_capture(p jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare ph text; nm text; msg text; pid int; lid bigint; camp text; l crm_leads;
        via text := coalesce(nullif(nullif(current_setting('role', true), ''), 'none'), session_user::text);
        st jsonb := coalesce((select data from settings where id = 1), '{}');
        per_hour int; per_10 int;
begin
  if p is null or jsonb_typeof(p) <> 'object' or length(p::text) > 4000 then raise exception 'bad form'; end if;
  -- the hidden field a person never fills in
  if coalesce(btrim(p->>'website'), '') <> '' then return 'ok'; end if;
  ph := hr_phone(p->>'phone'); nm := left(btrim(regexp_replace(coalesce(p->>'name', ''), '\s+', ' ', 'g')), 120);
  msg := nullif(btrim(coalesce(p->>'message', '')), '');
  if ph !~ '^[0-9]{10,15}$' or ph ~ '^(.)\1+$' then raise exception 'bad phone'; end if;
  if nm = '' then raise exception 'name required'; end if;
  -- "a letter" without depending on the database locale: something is left once digits, spaces and ASCII signs are removed
  if length(nm) not between 2 and 80 or translate(nm, E'0123456789 \t.,;:!?@#%&*()_+=-/\\|"''`~^$<>{}[]', '') = '' or nm ~* '(https?:|www\.|://|[<>]|\.(com|net|org|ru|xyz|top|io)\M)' then
    raise exception 'bad name';
  end if;
  if msg ~* '(https?:|www\.|://|<[a-z/])' then raise exception 'bad message'; end if;
  perform pg_advisory_xact_lock(hashtext('hr_lead_capture'));
  select id into pid from crm_projects where name = btrim(coalesce(p->>'project', '')) and active;
  camp := left(concat_ws(' / ', nullif(btrim(coalesce(p->>'campaign', '')), ''), nullif(btrim(coalesce(p->>'utm_source', '')), ''),
                         nullif(btrim(coalesce(p->>'utm_campaign', '')), ''), nullif(btrim(coalesce(p->>'page', '')), '')), 120);
  select * into l from crm_leads where phone = ph and stage not in ('won', 'lost');
  if l.id is not null then
    -- the same person pressing the button again: one note and one ping per 10 minutes
    if exists (select 1 from crm_activities where lead_id = l.id and kind = 'system'
                 and note like 'سجّل تاني%' and at > now() - interval '10 minutes') then
      return 'ok';
    end if;
    insert into crm_activities (lead_id, kind, note) values (l.id, 'system', left('سجّل تاني من صفحة الإنزال' || coalesce(' (' || camp || ')', ''), 1000));
    if l.owner_code is not null then
      perform hr_notify(l.owner_code, null, 'lead', l.name || ' سجّل تاني من الإعلان', 'العميل مهتم. كلّمه دلوقتي.', 'crm_leads', l.id);
    end if;
    return 'ok';
  end if;
  if via = 'anonymous' then
    -- straight from the browser, no captcha: a much lower ceiling
    per_hour := coalesce(case when st->>'leadAnonPerHour' ~ '^[0-9]{1,4}$' then (st->>'leadAnonPerHour')::int end, 60);
    per_10 := coalesce(case when st->>'leadAnonPer10Min' ~ '^[0-9]{1,4}$' then (st->>'leadAnonPer10Min')::int end, 20);
    if (select count(*) from crm_leads where source = 'landing' and created_at > now() - interval '1 hour') >= least(per_hour, 300)
       or (select count(*) from crm_leads where source = 'landing' and created_at > now() - interval '10 minutes') >= per_10 then
      raise exception 'busy';
    end if;
  elsif (select count(*) from crm_leads where source = 'landing' and created_at > now() - interval '1 hour') >= 300 then
    raise exception 'busy';
  end if;
  insert into crm_leads (name, phone, source, campaign, project_id, notes)
  values (nm, ph, 'landing', nullif(camp, ''), pid, left(msg, 2000))
  returning id into lid;
  insert into crm_activities (lead_id, kind, note) values (lid, 'system', 'وصل من صفحة الإنزال');
  -- a flood doesn't ping the distributors without end: past 20 an hour, leads still save quietly
  if (select count(*) from crm_leads where source = 'landing' and created_at > now() - interval '1 hour') <= 20 then
    perform hr_lead_notify_distributors(lid, 'ليد جديد من الإعلانات: ' || nm, 'مستني توزيع.');
  end if;
  return 'ok';
end $$;

revoke all on function hr_lead_capture(jsonb) from public;
-- the gate may file leads too (functions/applygate, POST /lead)
grant execute on function hr_lead_capture(jsonb) to hr_apply_gate;
-- still open to the public form until the landing pages use the gate (see the lock below)
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anonymous') then
    execute 'grant execute on function hr_lead_capture(jsonb) to anonymous';
  end if;
end $$;

commit;

-- THE LOCK, for later. Run it only after (1) functions/applygate is redeployed with LEAD_ORIGINS set, and
-- (2) every landing page sends its leads to <gate URL>/lead with a Turnstile token (see the doc). Before that,
-- it would stop every lead from the ads.
--   revoke execute on function hr_lead_capture(jsonb) from anonymous;
-- To undo: grant execute on function hr_lead_capture(jsonb) to anonymous;

notify pgrst, 'reload schema';
