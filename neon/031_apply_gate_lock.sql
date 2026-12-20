-- 031: close the two public doors. After this, hr_apply and hr_apply_cv can only be reached through the gate
-- function (which checks Cloudflare Turnstile first), not straight from the browser.
-- Run it LAST: after neon/030, after functions/applygate is deployed, and after the form on the site uses it
-- (hr/js/config.js APPLY_GATE_URL is set). Before that, running it would stop all applications.
-- To undo: grant execute on function hr_apply(jsonb), hr_apply_cv(text, text, text, text, text) to anonymous;
revoke execute on function hr_apply(jsonb) from public;
revoke execute on function hr_apply_cv(text, text, text, text, text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anonymous') then
    execute 'revoke execute on function hr_apply(jsonb) from anonymous';
    execute 'revoke execute on function hr_apply_cv(text, text, text, text, text) from anonymous';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke execute on function hr_apply(jsonb) from authenticated';
    execute 'revoke execute on function hr_apply_cv(text, text, text, text, text) from authenticated';
  end if;
end $$;
