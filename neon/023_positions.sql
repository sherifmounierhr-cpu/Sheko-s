-- Everest Eco System, part 23: sales manager and company owner positions.
--
-- Run in the Neon SQL Editor AFTER neon/022_fast_months.sql. Safe to re-run.
-- Then: notify pgrst, 'reload schema';
--
--   * New position "مدير مبيعات" (sales manager). Any number of people can hold it.
--     It carries the manager permission. To follow the team managers under a sales
--     manager, set the sales manager as their direct manager (reports_to) or head
--     the unit above theirs: the existing tree already lets a manager see and
--     decide for everyone below, team managers included.
--   * "صاحب عمل" is renamed "صاحب الشركة" (only if nobody renamed it already). Any
--     number of people can hold it.
--   * A position can be marked "من غير بصمة" (no_punch). Anyone given that position is
--     set as exempt from the fingerprint automatically, and ticking it on a position
--     applies it to the people already holding it. Owners are marked this way.
--     Unticking it later changes nobody (untick "مرفوع عنه البصمة" per person).

begin;

alter table org_positions add column if not exists no_punch boolean not null default false;

-- a person given a no-punch position is exempt from the fingerprint
create or replace function hr_position_no_punch() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.position is not null
     and (tg_op = 'INSERT' or new.position is distinct from old.position)
     and exists (select 1 from org_positions p where p.key = new.position and p.no_punch) then
    new.exempt := true;
  end if;
  return new;
end $$;
drop trigger if exists employees_no_punch on employees;
create trigger employees_no_punch before insert or update of position on employees
  for each row execute function hr_position_no_punch();

-- ticking no_punch on a position also covers the people already in it
create or replace function hr_position_no_punch_now() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.no_punch and (tg_op = 'INSERT' or not coalesce(old.no_punch, false)) then
    update employees set exempt = true where position = new.key and not coalesce(exempt, false);
  end if;
  return null;
end $$;
drop trigger if exists org_positions_no_punch on org_positions;
create trigger org_positions_no_punch after insert or update of no_punch on org_positions
  for each row execute function hr_position_no_punch_now();

revoke all on function hr_position_no_punch(), hr_position_no_punch_now() from public;

-- the positions
update org_positions set title = 'صاحب الشركة' where key = 'owner' and title = 'صاحب عمل';
update org_positions set no_punch = true where key = 'owner';

insert into org_positions (key, title, rank, roles, eval_cats, eval_scope, track, sort)
values ('salesmgr', 'مدير مبيعات', 3, '{manager}', '{}', 'none', 'sales', 6)
on conflict (key) do nothing;

commit;

notify pgrst, 'reload schema';
