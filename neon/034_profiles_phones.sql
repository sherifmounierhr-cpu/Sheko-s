-- Everest Eco System, part 34: the mobile numbers, for the employees Excel sheet.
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

commit;

notify pgrst, 'reload schema';
