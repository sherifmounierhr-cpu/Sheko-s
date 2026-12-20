-- 030: the restricted role the job-form gate (functions/applygate) uses. Safe to run any time, safe to re-run.
-- It can run exactly two functions and reads no table. Run 031 (the lock) only after the gate is live.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'hr_apply_gate') then create role hr_apply_gate nologin; end if;
end $$;
grant usage on schema public to hr_apply_gate;
grant execute on function hr_apply(jsonb) to hr_apply_gate;
grant execute on function hr_apply_cv(text, text, text, text, text) to hr_apply_gate;
