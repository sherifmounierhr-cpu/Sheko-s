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
--   (more parts follow below)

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
