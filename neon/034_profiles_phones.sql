-- Everest Eco System, part 34: (1) the mobile numbers for the employees Excel sheet, (2) deleting a test application.
--
-- Run in the Neon SQL Editor AFTER neon/024_employee_data.sql. Safe to re-run.
-- Only the admin and people with "بيانات الموظفين" (emp_docs) can call it: the same people who can
-- already open every employee's data page. It returns code and mobile number only (no national ID,
-- no birth date, no photos). The sheet uses it to show the numbers, so the sign-up link can be sent.

begin;

create or replace function hr_profiles_phones()
returns table (code text, phone text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not (hr_has('admin') or hr_has('emp_docs')) then raise exception 'not allowed'; end if;
  return query select p.code, p.phone from employee_private p where p.phone is not null order by p.code;
end $$;

revoke all on function hr_profiles_phones() from public;
grant execute on function hr_profiles_phones() to authenticated;

-- (2) The admin deletes one application (for test applications). Nobody else can, and a hired person's
-- application can't be deleted. Its CV and its review go with it. 
create or replace function hr_app_delete(p_app uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform hr_need_identity();
  if not hr_has('admin') then raise exception 'not allowed'; end if;
  if exists (select 1 from applications where id = p_app and status = 'hired') then raise exception 'hired application'; end if;
  delete from applications where id = p_app;
  if not found then raise exception 'not found'; end if;
end $$;

revoke all on function hr_app_delete(uuid) from public;
grant execute on function hr_app_delete(uuid) to authenticated;

commit;

notify pgrst, 'reload schema';
