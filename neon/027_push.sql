-- Everest Eco System, part 27: alerts on the phone when the portal is closed (step 3 of 4).
--
-- Run in the Neon SQL Editor AFTER neon/026_break_prayer.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';
--
-- How it works: a person turns on "تنبيهات الجهاز" in the portal; their phone gets a push address
-- (a subscription) that is saved here. A Neon Function (functions/push in this repository) runs every
-- minute, works out who is due an alert (break start, a warning, break end, a prayer), and sends it to
-- their phones. This file holds the tables and the functions it uses.
--
--   * push_subscriptions: one row per phone (up to 5 per person). No direct access.
--   * push_config: the key pair that signs the alerts (made by the function on its first run, never
--     shown to the portal) and the time of its last run. No direct access.
--   * push_log: what was already sent today, so nothing is sent twice. No direct access.
--   * The function connects with the project's own connection and then switches to the role hr_push,
--     which can run only the hr_push_* functions below and read no table.

begin;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'hr_push') then create role hr_push nologin; end if;
end $$;
-- the connection the function uses may switch to it
do $$ begin
  execute format('grant hr_push to %I', current_user);
exception when others then raise notice 'could not let % switch to hr_push: %', current_user, sqlerrm;
end $$;
grant usage on schema public to hr_push;

create table if not exists push_subscriptions (
  id         bigserial primary key,
  code       text not null references employees(code) on update cascade on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  ua         text,
  created_at timestamptz not null default now(),
  last_ok    timestamptz,
  failures   int not null default 0
);
create index if not exists push_subscriptions_code on push_subscriptions (code);

create table if not exists push_config (
  id          int primary key default 1 check (id = 1),
  public_key  text,
  private_key text,
  created_at  timestamptz not null default now(),
  last_run    timestamptz
);
insert into push_config (id) values (1) on conflict do nothing;

create table if not exists push_log (
  code    text not null,
  day     date not null,
  kind    text not null,
  sent_at timestamptz not null default now(),
  primary key (code, day, kind)
);

do $$ declare t text; begin
  foreach t in array array['push_subscriptions', 'push_config', 'push_log'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from public', t);
    execute format('revoke all on %I from authenticated', t);
    if exists (select 1 from pg_roles where rolname = 'anonymous') then execute format('revoke all on %I from anonymous', t); end if;
  end loop;
end $$;

-- ---------------------------------------------------------------- what the portal calls

-- the public half of the signing key (null until the function has run once)
create or replace function hr_push_public_key() returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  return (select public_key from push_config where id = 1);
end $$;

-- saves (or moves to this person) the push address of the phone they are using
create or replace function hr_push_register(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  perform hr_need_identity();
  c := hr_my_code();
  if c is null then raise exception 'no employee'; end if;
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 1200 then raise exception 'bad push address'; end if;
  if p_p256dh is null or length(p_p256dh) not between 80 and 100 or p_auth is null or length(p_auth) not between 20 and 30 then raise exception 'bad push keys'; end if;
  insert into push_subscriptions as t (code, endpoint, p256dh, auth, ua) values (c, p_endpoint, p_p256dh, p_auth, left(p_ua, 200))
  on conflict (endpoint) do update set code = excluded.code, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, failures = 0;
  -- keep at most 5 phones per person: the oldest go first
  delete from push_subscriptions where id in (select id from push_subscriptions where code = c order by created_at desc, id desc offset 5);
end $$;

create or replace function hr_push_unregister(p_endpoint text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  delete from push_subscriptions where endpoint = p_endpoint and code = hr_my_code();
end $$;

-- for the admin: is it working, and for how many people
create or replace function hr_push_status() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not hr_has('admin') then raise exception 'not allowed'; end if;
  return jsonb_build_object(
    'keys', (select public_key is not null from push_config where id = 1),
    'last_run', (select last_run from push_config where id = 1),
    'people', (select count(distinct code) from push_subscriptions),
    'devices', (select count(*) from push_subscriptions),
    'sent_today', (select count(*) from push_log where day = (now() at time zone 'Africa/Cairo')::date));
end $$;

-- ---------------------------------------------------------------- what the Neon Function calls (role hr_push only)

create or replace function hr_push_keys() returns table (public_key text, private_key text)
language sql stable security definer set search_path = public, pg_temp as $$
  select c.public_key, c.private_key from push_config c where c.id = 1 and c.public_key is not null and c.private_key is not null
$$;

-- stores the key pair the first time only; true when this call stored it
create or replace function hr_push_keys_set(p_public text, p_private text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  update push_config set public_key = p_public, private_key = p_private, created_at = now() where id = 1 and public_key is null;
  get diagnostics n = row_count;
  return n > 0;
end $$;

create or replace function hr_push_ping() returns void
language sql security definer set search_path = public, pg_temp as $$
  update push_config set last_run = now() where id = 1
$$;

create or replace function hr_push_settings() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select data from settings where id = 1), '{}'::jsonb)
$$;

-- one row per phone of every working employee, with what the alert rules need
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
$$;

-- true the first time an alert of that kind is claimed for that person and day
create or replace function hr_push_claim(p_code text, p_day date, p_kind text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  insert into push_log (code, day, kind) values (p_code, p_day, p_kind) on conflict do nothing;
  get diagnostics n = row_count;
  if n > 0 and random() < 0.02 then delete from push_log where day < p_day - 7; end if;
  return n > 0;
end $$;

-- what happened when the alert was sent to one phone: ok, gone (the phone dropped the address), or fail
create or replace function hr_push_result(p_endpoint text, p_status text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_status = 'ok' then update push_subscriptions set last_ok = now(), failures = 0 where endpoint = p_endpoint;
  elsif p_status = 'gone' then delete from push_subscriptions where endpoint = p_endpoint;
  else
    update push_subscriptions set failures = failures + 1 where endpoint = p_endpoint;
    delete from push_subscriptions where endpoint = p_endpoint and failures >= 8;
  end if;
end $$;

revoke all on function hr_push_public_key(), hr_push_register(text, text, text, text), hr_push_unregister(text), hr_push_status(),
  hr_push_keys(), hr_push_keys_set(text, text), hr_push_ping(), hr_push_settings(), hr_push_audience(),
  hr_push_claim(text, date, text), hr_push_result(text, text) from public;
grant execute on function hr_push_public_key(), hr_push_register(text, text, text, text), hr_push_unregister(text), hr_push_status() to authenticated;
grant execute on function hr_push_keys(), hr_push_keys_set(text, text), hr_push_ping(), hr_push_settings(), hr_push_audience(),
  hr_push_claim(text, date, text), hr_push_result(text, text) to hr_push;

commit;

notify pgrst, 'reload schema';
