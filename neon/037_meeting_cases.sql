-- Everest Eco System, part 37: meeting outcomes and booking case details (the sales report and the case study).
--
-- Run in the Neon SQL Editor AFTER neon/036_device_backfill.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';  (the file sends it at the end too) and refresh the Data API schema cache.
--
-- What it adds (nothing existing is changed or removed):
--   1. meetings: lead_id (the CRM client the meeting was with), outcome (booked / rebook / changed_mind / redirected),
--      outcome_reason, redirect_to. A trigger checks them: changed_mind needs a reason, redirected needs a reason and the
--      other project, rebook needs the next meeting date (follow_up), and the lead must be the person's own.
--      The meeting kind is free text, so "زووم" needs no change here.
--   2. meeting_cases: one row per meeting that ended in a booking or a new meeting, with the fields of the booking form
--      (developer and project, developer's sales, client, source, first contact, meeting date, the request the deal
--      depends on, the meeting summary, expected closing date, meeting type). The sales person fills it in and can edit it
--      while it is pending; the manager above them (or admin) approves or rejects it; either marks the request as provided.
--   3. hr_case_decide(id, status, note) and hr_case_fix(id): the only ways to change the decision or the "provided" mark.
--
-- Who sees what: the sales person sees their own cases, a manager sees the cases of the people under them (hr_manages),
-- admin sees all. Nobody else. No salary or commission data is touched.

begin;

-- ================================================================ 1. meetings

alter table meetings add column if not exists lead_id bigint references crm_leads(id) on delete set null;
alter table meetings add column if not exists outcome text;
alter table meetings add column if not exists outcome_reason text;
alter table meetings add column if not exists redirect_to text;
alter table meetings drop constraint if exists meetings_outcome_check;
alter table meetings add constraint meetings_outcome_check check (outcome is null or outcome in ('booked', 'rebook', 'changed_mind', 'redirected'));
alter table meetings drop constraint if exists meetings_outcome_reason_len;
alter table meetings add constraint meetings_outcome_reason_len check (length(outcome_reason) <= 300 and length(redirect_to) <= 120);
create index if not exists meetings_lead on meetings (lead_id) where lead_id is not null;

create or replace function hr_meeting_outcome_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.lead_id is not null and (tg_op = 'INSERT' or new.lead_id is distinct from old.lead_id)
     and not hr_has('admin')
     and not exists (select 1 from crm_leads l where l.id = new.lead_id and l.owner_code = new.code) then
    raise exception 'not your lead';
  end if;
  if new.outcome in ('changed_mind', 'redirected') and length(btrim(coalesce(new.outcome_reason, ''))) < 3 then
    raise exception 'reason required';
  end if;
  if new.outcome = 'redirected' and length(btrim(coalesce(new.redirect_to, ''))) < 2 then
    raise exception 'other project required';
  end if;
  if new.outcome = 'rebook' and new.follow_up is null then
    raise exception 'next meeting date required';
  end if;
  return new;
end $$;
drop trigger if exists meetings_outcome_guard on meetings;
create trigger meetings_outcome_guard before insert or update of lead_id, outcome, outcome_reason, redirect_to, follow_up on meetings
  for each row execute function hr_meeting_outcome_guard();

-- ================================================================ 2. meeting_cases

create table if not exists meeting_cases (
  id               bigserial primary key,
  meeting_id       bigint not null unique references meetings(id) on delete cascade,
  code             text not null references employees(code) on update cascade on delete cascade,   -- the sales person, taken from the meeting
  developer        text not null check (length(btrim(developer)) between 1 and 120),                  -- developer and project
  developer_sales  text check (length(developer_sales) <= 80),
  client_name      text not null check (length(btrim(client_name)) between 1 and 120),
  client_phone     text not null check (client_phone ~ '^[0-9]{8,15}$'),
  lead_source      text check (length(lead_source) <= 60),
  first_contact    date,
  meeting_date     date,
  blocker          text check (length(blocker) <= 500),    -- the request the deal depends on
  blocker_fixed_at timestamptz,                             -- set when that request was provided
  summary          text check (length(summary) <= 1500),
  expected_close   date,
  meeting_kind     text check (length(meeting_kind) <= 60),
  decision         text not null default 'pending' check (decision in ('pending', 'approved', 'rejected')),
  decided_by       text,
  decided_at       timestamptz,
  decision_note    text check (length(decision_note) <= 300),
  created_at       timestamptz not null default now()
);
create index if not exists meeting_cases_code on meeting_cases (code, created_at desc);

-- the sales person comes from the meeting; a new case starts pending; the decision and the "provided" mark change only through the functions below
create or replace function hr_case_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare m meetings;
begin
  if tg_op = 'INSERT' then
    select * into m from meetings where id = new.meeting_id;
    if m.id is null then raise exception 'no such meeting'; end if;
    if m.outcome is null or m.outcome not in ('booked', 'rebook') then raise exception 'the meeting did not end in a booking or a new meeting'; end if;
    new.code := m.code;
    new.decision := 'pending'; new.decided_by := null; new.decided_at := null; new.decision_note := null; new.blocker_fixed_at := null;
  elsif coalesce(current_setting('hr.case_fn', true), '') <> '1'
        and (new.decision, new.decided_by, new.decided_at, new.decision_note, new.blocker_fixed_at, new.code, new.meeting_id)
            is distinct from (old.decision, old.decided_by, old.decided_at, old.decision_note, old.blocker_fixed_at, old.code, old.meeting_id) then
    raise exception 'use the decision functions';
  end if;
  return new;
end $$;
drop trigger if exists meeting_cases_guard on meeting_cases;
create trigger meeting_cases_guard before insert or update on meeting_cases for each row execute function hr_case_guard();

alter table meeting_cases enable row level security;
drop policy if exists case_read on meeting_cases;
create policy case_read on meeting_cases for select to authenticated
  using (code = hr_my_code() or hr_has('admin') or hr_manages(code));
drop policy if exists case_insert on meeting_cases;
create policy case_insert on meeting_cases for insert to authenticated
  with check (exists (select 1 from meetings m where m.id = meeting_id and m.code = hr_my_code()));
drop policy if exists case_update on meeting_cases;
create policy case_update on meeting_cases for update to authenticated
  using (code = hr_my_code() and decision = 'pending')
  with check (code = hr_my_code() and decision = 'pending');
grant select, insert, update on meeting_cases to authenticated;
grant usage, select on sequence meeting_cases_id_seq to authenticated;

-- a manager above the person (or admin) decides; never the person themself
create or replace function hr_case_decide(p_id bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  if p_status not in ('approved', 'rejected') then raise exception 'bad status'; end if;
  select code into c from meeting_cases where id = p_id;
  if c is null then raise exception 'not found'; end if;
  if not (hr_has('admin') or hr_decides(c)) then raise exception 'not allowed'; end if;
  perform set_config('hr.case_fn', '1', true);
  update meeting_cases set decision = p_status, decided_by = auth.user_id(), decided_at = now(), decision_note = nullif(btrim(coalesce(p_note, '')), '')
   where id = p_id;
end $$;

-- the request the deal depends on was provided: the sales person or the one who decides marks it
create or replace function hr_case_fix(p_id bigint, p_fixed boolean default true)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  select code into c from meeting_cases where id = p_id;
  if c is null then raise exception 'not found'; end if;
  if not (c = hr_my_code() or hr_has('admin') or hr_decides(c)) then raise exception 'not allowed'; end if;
  perform set_config('hr.case_fn', '1', true);
  update meeting_cases set blocker_fixed_at = case when p_fixed then now() end where id = p_id;
end $$;

revoke all on function hr_case_decide(bigint, text, text), hr_case_fix(bigint, boolean), hr_case_guard(), hr_meeting_outcome_guard() from public;
grant execute on function hr_case_decide(bigint, text, text), hr_case_fix(bigint, boolean) to authenticated;

-- the manager is told about a new case, and the person about the decision (through the meeting row, as meetings do)
create or replace function hr_case_notify() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare what text := new.client_name || ' - ' || new.developer;
begin
  if tg_op = 'INSERT' then
    perform hr_notify(hr_manager_of(new.code), null, 'meeting', 'حالة جديدة من الفريق',
      (select name from employees where code = new.code) || ': ' || what, 'meetings', new.meeting_id);
  elsif new.decision is distinct from old.decision and new.decision in ('approved', 'rejected') then
    perform hr_notify(new.code, null, 'meeting', case new.decision when 'approved' then 'اتعتمد الحجز' else 'اترفض الحجز' end,
      what || coalesce(' - ' || new.decision_note, ''), 'meetings', new.meeting_id);
  end if;
  return new;
end $$;
drop trigger if exists meeting_cases_notify on meeting_cases;
create trigger meeting_cases_notify after insert or update of decision on meeting_cases for each row execute function hr_case_notify();
revoke all on function hr_case_notify() from public;

do $$ begin
  if exists (select 1 from pg_proc where proname = 'hr_audit') then
    drop trigger if exists audit on meeting_cases;
    create trigger audit after insert or update or delete on meeting_cases for each row execute function hr_audit();
  end if;
end $$;

commit;

notify pgrst, 'reload schema';
