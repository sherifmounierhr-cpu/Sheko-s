# Security fixes, December 2026

Fixes for the findings in the December 2026 review of the Eco System (Agent Skills pack: security and hardening,
code review). Every finding was checked again against the code on `claude/merge-motion` before it was fixed.
The database changes are in one file, `neon/035_security_fixes.sql`, in six parts (each its own transaction).

Nothing in this change holds a password, key or connection string. The steps that need one are for the owner,
in the Neon Console, and are listed under "Deploying" below.

## What changed

| # | Finding | Fix | Where |
|---|---------|-----|-------|
| 3 | `hr_com_grant` let a request with no user hand out the commissions permission | `hr_com_grant` checks the identity and the primary owner itself. "No user" counts as the SQL Editor only when the request is not from `authenticated`, `anonymous` or a service login (new `hr_sql_editor()`); the same rule is used in the app_users guard, the commission section and cancel guards, and the mentor-rating guard | 035 part 1 |
| 6 | `hr_com_factor` gave any login each deal's tax and fee factor | Returns null unless the caller has `commissions` or `commissions_view` | 035 part 2 |
| 2 | Push addresses could point anywhere (server-side requests from Neon) | Only `https` addresses on `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `*.push.apple.com`, `*.notify.windows.com`, with no user, password or port, are stored or sent to. The sender checks the same list and never follows a redirect | 035 part 3, `functions/push/webpush.ts` |
| 8 | Anyone could start the push job | See the note below: the trigger header can't be faked on Neon. Added an optional `PUSH_TRIGGER_SECRET` on top | `functions/push/gate.ts` |
| 1 | The functions log in as the project owner; push carried on as the owner if `set role` failed | push stops if it can't switch to `hr_push`; both functions check who they run as and warn while they still log in as the owner. 035 part 4 prepares both roles to log in on their own (the owner sets the passwords) | 035 part 4, `functions/*/index.ts` |
| 4 | See-only `viewall` read every employee's mobile, birth date and photo | These follow `hr_decides` (managers above the person, `approveall`), as the 024 header always said | 035 part 5 |
| 5 | The landing-page lead form had no captcha | Input checks, a hidden honeypot field, and a much lower limit for leads sent straight from the browser. The job-form gate gets a `POST /lead` route with Turnstile. The public door stays open until the landing pages move to the gate | 035 part 6, `functions/applygate/index.ts` |
| 7 | No anti-framing or transport headers | `vercel.json` (CSP `frame-ancestors 'none'`, `X-Frame-Options`, HSTS, `nosniff`, `Referrer-Policy`); a frame-buster in `hr/js/theme.js` for GitHub Pages | `vercel.json`, `hr/js/theme.js` |

About finding 8: Neon's documentation says Neon strips every `X-Neon-*` header a caller sends, so a request that
carries `X-Neon-Trigger-Invocation-Id` really comes from a trigger. The old check was therefore sound. A Neon
trigger also can't send custom headers, only a path. So the extra secret works like this: when
`PUSH_TRIGGER_SECRET` is set, a trigger call must arrive on the path `/<secret>` (the trigger's "function path"),
and a manual run must send the header `x-push-secret: <secret>`. When the variable isn't set, nothing changes.

## What changes for people

- **Employees:** nothing visible. Their own data, birthday, alerts and commissions page work as before.
  A phone whose browser uses an unusual push service can't turn on alerts (all common browsers are covered).
- **Managers who decide on requests** (managers above the person, `approveall`): no change. They still see the
  team's mobile numbers, birth dates, photos and birthdays.
- **People whose only wide permission is `viewall`** (see the whole company, decide nothing): they no longer get
  other people's mobile number, birth date, personal photo or the birthday reminders for people they don't
  manage. Everything else `viewall` shows is unchanged. The portal only shows this data on the "بيانات الموظفين"
  page (admin and `emp_docs`) and the birthday card, so no screen breaks; the card just lists fewer people.
- **Admin and `emp_docs`:** no change.
- **Commissions:** no change for the owner, `commissions_view` or the admin naming the first owner. Other logins
  get null from `hr_com_factor` (the portal doesn't use it; the commissions page computes the factor itself).
- **Landing-page leads:** as soon as 035 runs, leads sent straight from the browser are limited to 60 new leads an
  hour and 20 in any 10 minutes, across all landing pages. Over that, the form gets "busy". Names that are only
  digits or contain links, messages with links, and phones of one repeated digit are refused. International
  numbers (Gulf, abroad) still work. Before a big campaign, raise the limit in the SQL Editor:
  `update settings set data = data || '{"leadAnonPerHour": 150, "leadAnonPer10Min": 50}' where id = 1;`
  Through the gate the limit is 300 an hour, as before.
- **Visitors:** the portal and the job form can no longer be shown inside another site's frame.

## Deploying (in this order)

1. **Run `neon/035_security_fixes.sql`** in the Neon SQL Editor. Safe to run more than once. Nothing stops
   working: the functions keep their current logins until step 3, and the lead form stays open (with the new
   limits).
2. **Give the two function logins passwords**, in the SQL Editor (not on the Console's Roles page: a role made
   there joins `neon_superuser` and could read every table). Use two long random passwords (24+ letters and
   digits), and keep them out of chats and out of this repository:
   ```sql
   alter role hr_apply_gate login password '<long random password 1>';
   alter role hr_push       login password '<long random password 2>';
   ```
3. **Set the functions' environment and redeploy them.** Build each with `npm install && npm run build` in its
   folder, then deploy `dist/index.mjs`. Each connection string is the pooled one from the Console's Connect
   dialog with the user and password swapped in, e.g.
   `postgresql://hr_push:<password 2>@<pooled host>/neondb?sslmode=require`.
   Set BOTH `DATABASE_URL` and `DATABASE_URL_UNPOOLED`: Neon fills both in with the owner's login unless they
   are set.
   - `applygate`: `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (the `hr_apply_gate` string), `TURNSTILE_SECRET` (as
     today). Later, for landing pages: `LEAD_ORIGINS` (comma-separated `https://` origins of the landing pages)
     and, if they use their own Turnstile widget, `LEAD_TURNSTILE_SECRET`.
   - `push`: `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (the `hr_push` string). Optionally `PUSH_TRIGGER_SECRET`
     (a long random value): first change the schedule trigger's function path to `/<that value>` (ignored while
     the variable is unset), then deploy with the variable. In the other order the alerts stop until the path is
     changed.
4. **Check:** send a test job application; in Settings > "البريك والصلاة" the sender's last run is fresh; the
   function logs no longer say "logs in as neondb_owner".
5. **Take away the owner's switch** into the two roles (optional, once step 4 is fine):
   ```sql
   revoke hr_apply_gate from neondb_owner;
   revoke hr_push from neondb_owner;
   ```
6. **Release the site:** `cd tools/build && npm run release`, commit `hr/` and push (GitHub Pages). This gives a
   new version stamp, so phones fetch the new `theme.js`. Redeploy on Vercel so `vercel.json` takes effect. If the
   Vercel project's Root Directory is `hr`, move `vercel.json` into `hr/` first.
7. **Later, the landing pages:** add a Turnstile widget (add the landing hostnames to the widget in Cloudflare),
   send leads to the gate, set `LEAD_ORIGINS`, and only then close the public door (the commented lock at the end
   of 035 part 6): `revoke execute on function hr_lead_capture(jsonb) from anonymous;`
   A landing page sends:
   ```js
   // <div class="cf-turnstile" data-sitekey="SITE KEY"></div> and Cloudflare's api.js on the page,
   // plus a hidden, empty <input name="website"> that people never fill in
   await fetch(APPLY_GATE_URL + "lead", {
     method: "POST",
     headers: { "content-type": "application/json" },
     body: JSON.stringify({ token: turnstile.getResponse(), lead: { name, phone, project, message, campaign, utm_source, utm_campaign, page, website } }),
   }); // 200 {ok: true}; 400 {error: "bad phone" | "bad name" | "captcha" | "busy" | ...}
   ```
   The page's own CSP must allow `https://challenges.cloudflare.com` (script and frame) and the gate's host
   (connect).

## Tests

`tools/sqltest/` applies `neon/schema.sql` and every migration to PGlite (Postgres 17 in WebAssembly) with small
stubs for what Neon provides (the `authenticated`, `anonymous` and `neondb_owner` roles, and `auth.user_id()`
reading a session setting). PGlite is not a dependency of this repository; install it outside the repo and set
`PGLITE` to its `dist/index.js`.

- `node tools/sqltest/security.test.mjs . before` (up to 034): every hole is shown open (28 checks).
- `node tools/sqltest/security.test.mjs . after` (with 035): every hole is closed, and the normal paths still work
  for employees, team managers, `approveall`, admin, the commissions owner, the admin naming the first owner, the
  SQL Editor, `hr_push` and `hr_apply_gate` (44 checks). 035 also runs twice without errors.
- `node --experimental-strip-types tools/sqltest/push.test.mjs .`: push host list, `redirect: "manual"`, a 3xx
  counted as a failure, foreign hosts never fetched, and the trigger gate with and without the secret.
- `node tools/sqltest/framebuster.test.mjs .`: the `theme.js` frame-buster.

Limits of these tests: PGlite runs as a superuser and has no Data API, so they don't show how Neon's Data API sets
the role, and they can't catch a permission error that `neondb_owner` might get on `alter role` (part 4 uses only
`connection limit` and `set` on roles the owner created; if Neon refuses one, that part rolls back alone and the
passwords in step 2 are what matter). The functions weren't built (their npm packages weren't installed), only
syntax-checked and unit-tested without `pg`.

## Not done, and why

- **Closing the anonymous lead door:** the landing pages aren't in this repository, so they can't be moved to the
  gate here. Revoking now would stop every lead from the ads. The gate route, the lower limit and the commented
  lock are ready.
- **The function passwords and connection strings:** they can't be in the repository, and nothing here connects
  to the real database. Steps 2 and 3 are for the owner.
- **A header-only secret for the push trigger:** Neon triggers can't send headers (and Neon already strips forged
  `X-Neon-*` headers), so the secret is a path for the trigger and a header for manual runs.
- **The site release** (`npm run release`) and any deploy: not run, as asked. The version stamp is unchanged.
- **Other notes in the review**, not part of this task: `com_insert` lets see-only `viewall` comment on requests;
  the job-form draft stays in `localStorage` for 24 hours; the gate only accepts the github.io origin (the job form
  would fail from Vercel); the phone-punch distance is taken from the phone. Performance suggestions were not
  touched.
