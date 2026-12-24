# Everest Eco System

Attendance, requests, client meetings and payroll for Everest Real Estate,
with a login per person and permissions enforced by the database.
Plain static site (no build step) backed by Neon: Neon Auth for sign-in and
the Neon Data API for queries, with row level security on every table.

## Who can do what

| Role (app_users.roles) | Can |
| --- | --- |
| `admin` | everything: employees, salaries, payroll, settings, teams, users |
| `uploader` | upload the fingerprint device export; view attendance |
| `meetings` | record client meetings for any employee |
| `manager` | approve or reject requests from the team they manage; see the team's attendance |
| *(no role)* | an employee: send excuse/leave requests, see their own attendance, pay to date, penalties and bonuses, compare months, check in with location, file client meetings |

Salaries and bank accounts are readable by `admin` only; an employee gets
their own pay through `hr_my_pay()`, with the bank account masked to the last
4 digits. A manager can never decide their own request, meeting or penalty.
Penalties and bonuses: a manager proposes for their team, an admin approves,
and only then the employee is notified with the value and the reason; the
employee confirms or files an objection. Location is taken once, when the
employee presses the button, with the server's time; coordinates are dropped
after 90 days. Money, people, roles and rules changes are written to
`audit_log`. All of this lives in `neon/schema.sql` and `neon/002_portal.sql`,
not in the UI.

## Training for new hires (`neon/003_training.sql`)

When an admin adds an employee they answer "experienced or not". A hire
without experience gets a training plan: 30 days by default, split into
periods of 7 days (both set per person; defaults under محتوى التدريب).

- Each period ends with a self survey from the trainee and an evaluation from
  their mentor or team manager (1-5 ratings plus notes). Questions are editable
  and never ask about health or feelings.
- Training videos live on Google Drive and open by period. HR turns each video
  into a quiz with NotebookLM: the prompt is on the محتوى التدريب page; paste
  NotebookLM's answer back, preview, save.
- The answer key is admin-only. Trainees get questions through `hr_quiz_get()`
  and are scored on the server by `hr_quiz_submit()`; right answers and
  explanations show only after they pass or run out of attempts.
- The trainee sees their plan, surveys, videos, scores and the mentor's notes;
  the mentor, team manager and admin see the trainee's card and late surveys.
  Only an admin confirms, extends (up to 180 days in total) or ends training,
  and the trainee is notified with the reason.

## Recruitment (`neon/004_recruitment.sql`)

Applicants fill in `hr/apply.html` from a public link, with no account. They
reach the database as the Data API's `anonymous` role, which may only read
the open positions and call `hr_apply()`. That function keeps known fields
only, checks required ones, limits one application per mobile per 30 days,
computes the preliminary score on the server and notifies HR. No national ID
or health questions are asked.

The `recruiter` role (and admins) see applications under التوظيف: filters,
the full answers, the 9-criteria interview score, the decision, and the
"تعيين" button that adds the employee (with the experience question) and
links the application. Rejected or withdrawn applications can be purged
after 12 months with `hr_purge_applications()`.

## Weekly sales evaluation (`neon/005_sales_eval.sql`)

Replaces the Sales Hub sheet. Every week (Friday to Thursday) each
salesperson gets a 1-5 rating and a note in four columns: media, leads,
attitude, development. The admin assigns each `evaluator` to teams and
columns; evaluators only see and rate those people. The week locks on Thursday
23:59 Cairo time and an admin can reopen it for 48 hours. Managers follow
their team, see who has finished, send reminders and write the team's monthly
plan. Employees see their own last four weeks (the admin can turn that off).
The page also flags two low weeks in a row, sharp drops, strong/weak gaps,
low attitude with attendance problems, and people with nothing last week.

## Initial evaluation and reports

Each trainee card shows a 0-100 initial evaluation built from the quizzes,
mentor surveys, attendance, weekly sales ratings and self surveys (weights in
محتوى التدريب; a missing part gives its weight to the rest), with the
recruitment scores as the baseline and a suggested next step. التقارير has a
printable report for senior management, HR, team managers and each employee.

Every Thursday the "Eco System weekly email" Action (`tools/report/weekly.mjs`) logs in
as `hr_report`, which may only call `hr_weekly_report()`
(`neon/006_weekly_report.sql`), and emails the company summary to admins and
each manager their team's figures through Resend. Secrets: `NEON_REPORT_URL`,
`RESEND_API_KEY`, `MAIL_FROM`. Scheduled Actions run from the default branch.

## To-do lists (`neon/007_todos.sql`)

لوحتي opens with مهامي: the person's own tasks (due date, عاجل, repeat daily
or weekly, overdue in red) under a short list of things the portal knows are
waiting on them (requests to decide, ratings due before Thursday, a training
survey, unwatched videos, new applications). مهام الفريق lets a manager or
admin assign tasks and see each person's open, overdue and done counts. The
person, their team manager and the admin can add tasks; the assignee is
notified, and so is whoever assigned it when it is done. Finishing a
repeating task brings it back with the next date. Tasks are never deleted,
only marked cancelled.

## Company structure and permissions (`neon/008_org.sql`)

Teams are units in a tree: a department (قسم) holds teams. Each employee has a
position (صاحب عمل، المدير العام، مدير التشغيل، مدير الموارد البشرية، مدير
تطوير الأعمال، مدير السوشيال ميديا، مدير فريق مبيعات، فرد مبيعات، موظف), and
each position carries a template of roles. Linking an account to an employee
gives it the position's template; editing a template and pressing طبّق
updates everyone in that position, including their weekly-evaluation columns.

Visibility follows the tree: `hr_manages` is true for every unit at or below
one the caller heads (with the `manager` role), and for everyone with the new
`viewall` role. Salaries open to the new `pay` role. Only the admin edits the
structure, positions and templates, from the الهيكل الوظيفي tab, which also
lists accounts waiting to be linked (with a best-guess employee) and warns
about units without a head, people without a position and sales teams
missing an evaluator. Since `neon/018_org_view.sql` the chart itself (names,
titles and who reports to whom, `hr_org_chart`) is seen only by the admin,
`viewall`, and anyone given "يشوف الهيكل" (`org_view`); everyone else has no
الهيكل tab and the function returns nothing.

## Punches straight from the device (`neon/009_device.sql`, `tools/device/`)

The ZKTeco IN01-A has no cloud option, and the cloud can't reach the office
network, so `tools/device/sync.py` runs on an office PC (Task Scheduler, every
5 minutes and at sign-in). It reads the device over TCP 4370 with pyzk, never
writes to it, and hands new punches to `hr_device_punches` as the `hr_device`
login, which can do nothing else. A PC switched off at night catches up in the
morning; duplicates are skipped. رفع البصمة shows each device's last contact,
today's count and last error, and admins and uploaders get a red banner when a
device is silent for 30+ minutes after the shift start on a work day. Manual
upload stays as the fallback. Setup steps in Arabic: `tools/device/README.md`.

## Security hardening (`neon/010_security.sql`)

- **Seeing and deciding are separate.** `hr_manages` (all read policies) is
  the tree, or the whole company with `viewall` or `approveall`. `hr_decides`
  (every decision: requests, meetings, penalty proposals, other people's
  to-dos, mentor surveys) is the tree or `approveall`, and never oneself.
  Owners and the general manager get `approveall` in their templates; HR keeps
  `viewall` (sees, doesn't approve). The UI mirrors this in `decidesFor`
  (`hr/js/viewas.js`).
- **Pay:** the `pay` role reads every salary but can't change its own salary
  or payroll line.
- **Punches:** the device login only adds punches for codes in `employees`,
  from the last 3 days (or since just before its last punch). Unknown codes
  show on the device card. An uploader's own punches are skipped and can't be
  deleted by them; `uploaded_by` is stamped by the server; punches, requests,
  meetings, check-ins, comments and surveys are in the audit log.
- **Meetings:** the meetings role can't approve its own.
- **Unlinked logins** (no employee, no role) read nothing: teams, settings,
  rules, positions, videos, templates and the org chart need `hr_member()`.
- **Admin claim** works only on a brand-new system, never again later.
- **Comments** on a penalty or bonus aren't shown to the employee until it's
  approved; `hr_ref_code` only answers for rows the caller can see;
  `hr_manager_of` is internal.
- **Quiz time** is checked by the server (`quiz_starts`); late answers score 0.
- **Repeating to-dos** spawn their next copy once only.
- **Apply form:** cap of 300 an hour; past 20 an hour, applications save
  without notifying.
- **Logins' emails** come from Neon Auth (`neon_auth."user"` or the JWT), not
  the browser.
- No `hr_*` function is executable by PUBLIC; every definer function uses
  `search_path = public, pg_temp`.
- The pages carry a strict Content-Security-Policy limited to this project's
  Neon hosts, and admin-entered links open only if they are `https://`.

## CVs, interview invitations and leavers (`neon/011_cv_leavers.sql`)

- **CV:** the public form takes an optional CV (PDF, Word, JPG or PNG, up to
  3 MB). It's sent right after the application through `hr_apply_cv`, which
  needs the reference number and mobile, works within two hours and once, and
  checks the file's real type. Files live in `application_files`, readable
  only through `hr_app_cv` (recruiters and admins). The audit log records the
  upload without its contents.
- **Profile:** in the application, HR writes a short profile and marks whether
  the CV matches the answers (`hr_app_about`). Once hired, the profile shows
  on the person in الهيكل الوظيفي for admins, HR and the managers above them
  (`hr_emp_profile`); only admins and HR can download the CV.
- **Interview invitation:** HR sets the day, time and place
  (`hr_app_invite`, stored in Cairo time). The portal builds the message and
  opens WhatsApp on the applicant's number, or an email, ready to send.
- **Leavers:** unticking "شغال" on an employee locks their login at once:
  `hr_my_code()` and `hr_roles()` return nothing for them (an admin keeps
  admin), and the sign-in screen says the account is stopped. Ticking it
  again restores everything. No invite can be made for someone who left.
- **Sign-up** asks for the password twice, and the show-password eye sits on
  the far side of the typed password.

## CRM, phase 1 (`neon/012_crm.sql`)

- **Leads** (`crm_leads`) come in by hand (WhatsApp, calls, walk-ins, referrals),
  from rows pasted from Excel (`hr_lead_import`, all or nothing with a per-row
  report), or from a landing page with no login (`hr_lead_capture`, rate
  limited; it always answers "ok", and a repeat sign-up only notifies the owner).
  One open lead per phone number; numbers are normalised to `01xxxxxxxxx`.
- **Distribution:** new leads wait unassigned. The admin and the new
  permission `leads_assign` (توزيع الليدز, on the operations template) assign
  them from the توزيع الليدز tab, which suggests salespeople: present today by
  fingerprint first, then the fewest open leads, then the best conversion.
- **Who sees what:** a salesperson sees their own leads, managers their tree,
  distributors everything. The phone column isn't readable directly; only the
  owner and distributors get numbers (`hr_lead_contacts`).
- **Follow-up** (`hr_lead_log`) is structured and enforces the policy:
  no answer → next call within 24 hours; thinking → within 3 days; a call that
  got through needs a real note; lost needs a reason. A "visit done" is checked
  against the owner's field check-ins in the last 3 hours; if none, the
  manager is told.
- **6-hour clock** (policy 4.2) runs from assignment to the first follow-up;
  عملائي shows a live countdown, and the team table shows breaches.
- When an employee leaves, their open leads go back to the unassigned pool.

## The administration (`neon/013_admin.sql`)

- Every position belongs to a track: الإدارة (administration), المبيعات
  (sales) or عام (general). The owner, the GM, department heads and admin staff
  (accountant, reception, office, IT) are on the administration track; the
  org chart draws them in their own الإدارة section by who reports to whom,
  not inside a team.
- **Direct manager** (`employees.reports_to`): anyone can have one. That
  manager, and everyone above them, sees the person and decides on their
  requests (with the `manager` permission), and requests are sent to them.
  People without one fall back to their unit's head, as before. A manager
  can't be someone below the person.
- **Personal permissions:** a person gets their position's template plus
  their own additions, minus their own removals (`roles_plus` /
  `roles_minus`, set from the person's panel). Applying a template keeps them.
- The admin adds positions from the templates card (`hr_add_position`), can
  move one to another track, rename an added one, and delete an added one
  nobody holds.

## Commissions (`neon/014_commissions.sql`)

- **Confidential by design.** Only `commissions` (the commissions owner: full
  access) and `commissions_view` (read-only) see anything. Being system admin
  doesn't let you in, and neither do `manager`, `viewall` or `approveall`.
  The admin can name the first owner (never themself) while nobody holds the
  permission; after that only an owner grants or removes it, and every change
  notifies the owners. Changes are logged in `com_audit`, not the shared
  `audit_log`.
- **Deals** record the client, project, unit, price and the company's rate;
  the commission is worked out by the database. Each deal names the staff
  who share in it and their percentage of the commission before VAT (role
  defaults in settings, editable per deal, never above 100% in total).
- **Parts** are the claims/invoices to the developer: G (includes VAT) or N
  (VAT on top), with or without withholding. Marking a part collected creates
  everyone's share of it (an entitlement); a collected part is locked.
- **Entitlements** are approved, shown to the employee when the owner chooses
  (plus a master switch), and marked paid with date and method. Payroll is
  not involved. A payment recorded by mistake can be undone with a reason.
- **Cancelling** a deal voids unpaid shares and claws back paid ones as a
  negative line against the employee's next payment.
- Employees see only their own published lines in **عمولاتي**
  (`hr_my_commissions`); their notification never carries an amount.
- **The old ledger** comes in once from its Excel export (`neon/015_com_import.sql`,
  `hr/js/xlsx.js` reads .xlsx/.csv in the browser with no library). A preview
  shows new deals, deals whose empty fields get filled, errors per row and
  unmatched names; then everything is imported or nothing. Money already
  collected becomes a collected part whose staff shares are marked paid
  (optional) and never shown to staff by the import.
- **Deductions before the split** (`neon/017_com_deductions.sql`, then
  `neon/020_com_vat.sql`): each deal says whether its commission includes the
  14% VAT (taken out by ÷ 1.14, as in the accounts sheet's type G) and whether
  5% is withheld at source (taken off the amount before VAT); then an
  admin/collection fee of 11% or 21% comes off what's left. Staff shares come
  from that net. The deal shows each amount on its own, and the invoice net.
  Parts not collected yet follow the deal's two ticks.
- **Who sees which part of a deal:** the owner named first is the primary
  owner. Only they grant or remove the commissions permissions, and they open
  "نصيب الموظفين" and "المطالبة والدفعات" person by person; everyone else,
  other owners included, starts with the deal only. The database enforces it.
- **The first owner:** while nobody holds `commissions`, the admin sees a card in
  الإعدادات to name one (never themself). It disappears after that.

## English

Each person picks عربي or English in the menu; the choice is kept on their
device. The portal is written in Arabic: with English on, `hr/js/i18n.js`
swaps every Arabic text the page shows (text, placeholders, labels, tooltips,
toasts, dialogs, the tab title) for its line in `hr/js/en.js`, and the page
reads left to right. A key is the Arabic exactly as shown; `{}` stands for a
part that varies and `{#}` for a number, time or date. Text without an
English line stays Arabic, and data people typed (names, notes) is never
touched. The WhatsApp invitation to applicants always stays Arabic.
When a whole text has no line, a list joined with " · " or Arabic commas, and a
"label: value" text, are translated piece by piece. The public apply form
(`apply.html`) and the messages sent to applicants and new staff stay Arabic.

## People who stopped punching (`neon/019_no_punch.sql`)

On رفع البصمة the admin sees everyone working with no punch in the 14 days
before the last day the device sent (new hires and exempt people left out),
with three choices: ساب الشغل (locked out, `left_on` set, paid through that
month), فريلانس (`work_type = freelance`: out of attendance and payroll, the
account keeps working) and معفى من البصمة. The employees table shows the work
type, so a choice can be undone there.

## Punching from the phone (`neon/021_mobile_punch.sql`)

For employees the admin ticks "بصمة موبايل" on the employees page. The
fingerprint device keeps working for everyone.

- **Once:** the employee accepts the selfie notice and registers their phone
  from their home page (a passkey, so the phone's own Face ID / fingerprint).
  The admin approves the phone on رفع البصمة. One phone per employee:
  approving a new one stops the old one.
- **Each punch:** one tap on "ابصم دلوقتي". The phone asks for the face or
  finger, a selfie frame and the location are taken, and the database accepts
  the punch only if the phone's signature over a fresh challenge verifies with
  its "user verified" flag set, the location is inside the office radius
  (accuracy 100 m or better), and the selfie is a small JPEG. It then lands in
  `punches` with `source = 'mobile'`.
- **Review:** الحضور اليومي lists the month's phone punches with the distance
  and, on demand, the selfie, for the admin and the managers above the person.
  Selfies are deleted after 90 days.
- **No face data is stored:** the phone checks the face; `hr_p256_verify`
  checks its ES256 signature in SQL, so no server was added.
- **Limits:** on Android the phone may use a fingerprint or screen lock, not
  the face. A mock-location app can fake the location, and a technical person
  could register a software key; the selfie is the check against both. The
  passkey is tied to the site address (`punch_config`): after a move to a
  custom domain, update that row and everyone registers again.
- A home-screen shortcut (`manifest.webmanifest`, "بصمة") opens the portal on
  the punch button.

## Employee personal data (`neon/024_employee_data.sql`)

Each employee has a mobile number, national ID number, date of birth, a personal photo and photos of
the national ID card (front, back). They are kept in `employee_private`, a table nobody can read
directly: every read and write goes through functions that check who is asking.

- **Who sees what.** ID number and ID card photos: the admin, anyone with the permission
  "بيانات الموظفين" (`emp_docs`), and the employee. Mobile number, birth date and personal photo: the
  same people plus every manager above the employee. Opening someone else's ID card photo is logged in
  `profile_access_log`.
- **The employee completes their own data** from a card on the home page ("كمّل بياناتك"). Photos are
  shrunk on the phone first (`hr/js/photo.js`) to about 120 KB (personal) and 320 KB (ID card). They tick a
  consent box once. The birth date is read from the national ID number; if both are given they must match.
- **The data page** ("بيانات الموظفين", admin and `emp_docs`) lists who has completed what, and opens
  one employee's data and photos, with a form to enter or change them.
- **Birthdays.** `hr_birthdays()` returns whether today is the caller's own birthday and which of the
  people they manage have one today or tomorrow. On the home page the employee gets a greeting card on their
  birthday (hidden for the rest of the day with the x), and a manager sees "بكره عيد ميلاد ..." and
  "النهارده عيد ميلاد ..." among their tasks. The birth date comes from the national ID number or is entered
  by the admin or a person with "بيانات الموظفين".

## Unregistered codes that keep punching (`neon/028_unknown_punches.sql`)

In the Employee data tab, under the new-people list: every device code that punched on two or more days and has no employee (or only a placeholder name). It shows how regular it is (days out of the last 30), the punch count and the first and last punch. The admin taps Complete to register the owner (same form as new people); people with the employee-data permission see the list. Dismiss hides a test code, Restore brings it back.

## New people on the fingerprint device (`neon/025_new_staff.sql`)

The first time a punch code is seen, the date is kept (`device_codes`). Codes already there when the file
is run count as old, so nobody existing is flagged. A new code stays on the list for 60 days, until its data is
complete or someone dismisses it.

- **The alert.** The admin and people with "بيانات الموظفين" see "فيه N موظفين جداد على جهاز البصمة محتاج
  استكمال بياناته" among their tasks on the home page, and a number on the "بيانات الموظفين" tab.
- **What counts as complete:** an employee row with a real name (not the default "موظف 123"), a salary, a
  mobile number, and either experience or a training period.
- **Completing (admin).** "استكمال" opens one form: name, job, team, hire date, salary, payment method,
  mobile number, experience, and for no experience the training period (it starts the existing training plan).
- **The registration link.** After the mobile number is saved, "جهّز رسالة واتساب" makes a fresh activation code
  and a WhatsApp message with the portal link, the steps and the code. The admin taps "افتح واتساب" and sends it
  (nothing is sent by the portal itself). The employee makes an account, enters the code, and completes their
  own data from the card on the home page.

## Break time and prayer reminders (`neon/026_break_prayer.sql`, steps 1 to 3 of 4)

The plan: every employee gets a reminder on their own phone at break start and end and at prayer times, with each
team's break at a different time so the break room is not crowded. This step is the data and the in-app part.

- **Religion** is read from the national ID card photo and set by the admin or a person with "بيانات الموظفين"
  (a selector next to the photos on the data page). The employee cannot change it and managers do not see it. It
  decides who gets prayer reminders (step 2) and is part of "who is missing what".
- **Break windows.** Settings > "البريك والصلاة": the company numbers (break on/off, default length, warning minutes
  before the end, prayer length) and, per team, a start and an end. Only the admin sets them. The admin,
  "يشوف الشركة كلها" and managers can read all the windows.
- **For the employee:** a "البريك" card on the home page with the team's window and a live "in N minutes / N minutes
  left" line, and a switch for the alerts. While the portal is open, an alert bar appears when the break starts,
  five minutes before it ends (configurable) and when it ends. No card and no alerts on weekly days off or holidays.
- **Prayer reminders (step 2).** For people marked Muslim who keep the switch on ("ذكّرني بمواعيد الصلاة" on the
  prayer card). Dhuhr, Asr and Maghrib, and only those that fall inside the person's own work hours. An alert comes
  when the prayer time starts: "حان وقت صلاة ...، عندك 15 دقيقة". The prayer minutes are counted as work time and
  never touch the punch or the deduction. No card and no alert on weekly days off or holidays.
- **Where the times come from.** `hr/js/prayer.js` works them out in the browser from the office location (set in the
  settings; Alexandria is used until it is), by the method of the Egyptian General Authority of Survey, in Cairo time
  with summer time. Nothing is sent anywhere. It was checked against the open-source `adhan` library on 1,080 sample
  times (six places across Egypt, all months): never more than two minutes apart, and mostly within one. Real
  timetables differ a minute or two from each other too; the settings page shows today's times to compare.
- **Alerts on the phone when the portal is closed (step 3).** A "تنبيهات الجهاز" card on the home page: the person
  turns it on once per phone (the browser asks for permission), can send themselves a test, and can turn it off.
  On iPhone the portal must first be added to the Home Screen (iOS 16.4 or later). The portal keeps its own alert bar
  while it is open. See "Sending the alerts" below.
- **Next:** a break overview for managers (step 4).

### Sending the alerts (`neon/027_push.sql`, `functions/push`, `hr/sw.js`)

- `neon/027_push.sql` adds the tables (each phone's push address, the signing key, what was already sent today),
  all locked down, and the `hr_push_*` functions. The sender can only use a role (`hr_push`) that runs those
  functions and reads no table, and stops if it can't switch to it. Run it in the Neon SQL Editor after 026.
  Since `neon/035` only addresses on the browser push services are kept and sent to, and the sender should log in
  as `hr_push` itself, with an optional `PUSH_TRIGGER_SECRET` (see `docs/SECURITY-FIXES-2026-12.md`).
- `hr/sw.js` is the service worker. It shows each alert, and opens the portal when it is tapped. If the portal is
  open and visible the alert is shown silently, so a push is never dropped (iPhone cancels the address otherwise).
- `functions/push` is a Neon Function (a plain fetch handler, no framework) that a schedule trigger runs every minute (`* * * * *`). It uses the same
  rules as the portal (`hr/js/alerts.js`), takes a claim per person, day and kind so nothing is sent twice,
  encrypts the message for each phone (Web Push with VAPID, written with `node:crypto`, checked against the
  `http_ece` decryptor), and removes phones that no longer exist. The signing key is made by the function on its
  first run and kept in the database; no secret is ever put in the repository or in the portal.
- Build: `cd functions/push && npm install && npm run build` gives `dist/index.mjs` (about 95 KB), which is what gets
  deployed. Settings > "البريك والصلاة" shows the admin when the sender last ran, how many phones are signed up and
  how many alerts went out today.

### The job form gate (`functions/applygate`, `neon/030`, `neon/031`)

- The public job form asks Cloudflare Turnstile (free) for a token, then sends the answers and the CV to the
  `applygate` Neon Function. The function checks the token with Cloudflare, then calls `hr_apply` and `hr_apply_cv`
  as the restricted role `hr_apply_gate` (`neon/030`), which can run those two functions (and, since `neon/035`,
  `hr_lead_capture` for the landing pages' `POST /lead`) and read nothing. It should also log in as that role:
  see `docs/SECURITY-FIXES-2026-12.md`.
- `neon/031` takes the two functions away from the public (anonymous) role, so nothing but the gate can file an
  application. Run it last, only after the gate is deployed and `APPLY_GATE_URL` is set in `hr/js/config.js`.
- The Turnstile site key is public (`hr/js/config.js`). The secret key lives only in the function's environment as
  `TURNSTILE_SECRET`; it is never in the repository.
- Deploy: `cd functions/applygate && npm install && npm run build`, then deploy `dist/index.mjs` with slug
  `applygate` and `--env TURNSTILE_SECRET=...`. The function answers only requests from the portal's own site.
- While `APPLY_GATE_URL` is empty the form still talks to the database directly (the old way).

## "شوف شاشته" (admin preview)

In الإعدادات, each user has a "شوف شاشته" button. The portal then shows
exactly that person's tabs and data, read-only: `hr/js/db.js` refuses every
write while the preview is on, and `hr/js/viewas.js` trims the admin's data
with the same rules as the database policies (keep the two in step when a
policy changes). The person's inbox comes from `hr_peek_notifications`
(admin only).

## Set up

1. In the Neon Console create a project, then enable **Neon Auth** and the
   **Data API** (choose Neon Auth as the Data API's auth provider).
2. Open the SQL Editor and run `neon/schema.sql`, then `neon/002_portal.sql`,
   then `neon/003_training.sql`, `neon/004_recruitment.sql`,
   `neon/005_sales_eval.sql`, `neon/006_weekly_report.sql`,
   `neon/007_todos.sql`, `neon/008_org.sql`, `neon/009_device.sql` and
   `neon/010_security.sql`, `neon/011_cv_leavers.sql`, `neon/012_crm.sql`,
   `neon/013_admin.sql`, `neon/014_commissions.sql`, `neon/015_com_import.sql`,
   `neon/016_identity.sql`, `neon/017_com_deductions.sql`, `neon/018_org_view.sql`, `neon/019_no_punch.sql`, `neon/020_com_vat.sql`, `neon/021_mobile_punch.sql`, `neon/022_fast_months.sql`, `neon/023_positions.sql`, `neon/024_employee_data.sql`, `neon/025_new_staff.sql` and `neon/026_break_prayer.sql`
   (all safe to re-run).
   For the public application form, allow anonymous access in the Data API
   settings so the `anonymous` role exists, then re-run 004.
3. Run the private `seed.sql` generated by `tools/attendance/make_seed.py`
   (it contains real salaries and punches; never commit it).
4. Put the Auth URL and the Data API URL in `hr/js/config.js`.
5. Publish the repository with GitHub Pages and add the Pages domain to
   Neon Auth's trusted domains.
6. Sign up at `/hr/` with the admin email and press "انا أول مدير للنظام".
   That works once, on a brand-new system only.
7. For each employee the admin makes an activation code under الإعدادات
   (دخول الموظفين) and sends it on WhatsApp. The employee signs up with their
   email, types the code, and is linked to their employee record. A code
   works once, for 14 days; five wrong tries lock it for an hour.

## Releasing a change

Bump the same build stamp in `hr/version.json`, `BUILD` in `hr/js/app.js` and
`hr/js/apply.js`, and every `?v=` in the HTML and module imports. Open pages
compare `version.json` (fetched without cache) to their `BUILD` and reload
once when a newer build is out, so nobody needs Ctrl+Shift+R.

## Files

```
hr/index.html        login, pending and app views, styles
hr/js/config.js      Neon Auth URL + Data API URL (public; RLS protects the data)
hr/js/db.js          sign-in, loading per month, every write
hr/js/engine.js      attendance and payroll rules, device export parsing
hr/js/app.js         role-based tabs and screens
hr/js/viewas.js      "شوف شاشته": the database's read rules, applied in the browser
hr/js/vendor/neon.js @neondatabase/neon-js 0.7.0-beta bundled with esbuild
neon/schema.sql      tables, helper functions, RLS policies, grants
neon/002_portal.sql  employee portal: invites, rules, penalties/bonuses,
                     notifications, check-ins, comments, audit log
neon/003_training.sql new-hire training: plans, surveys, videos, quizzes
neon/004_recruitment.sql job applications, interview scores, hiring
neon/005_sales_eval.sql  weekly 1-5 ratings per column, evaluators, team plans
neon/006_weekly_report.sql  figures for the Thursday email, hr_report login
neon/007_todos.sql     to-do lists per person, admin read of an inbox for "شوف شاشته"
neon/008_org.sql       units in a tree, positions with role templates, viewall/pay roles
neon/009_device.sql    devices, hr_device login: punches from the office sync program
neon/010_security.sql  see vs decide (approveall), pay, punches, audit, tighter grants
neon/011_cv_leavers.sql  CV upload, HR profile, interview invitation, lock out leavers
neon/012_crm.sql       CRM: leads, distribution, structured follow-up, landing-page capture
neon/013_admin.sql     the administration: tracks, direct manager, personal permissions
neon/014_commissions.sql  commissions: deals, invoices, staff shares, payouts (confidential)
neon/015_com_import.sql   one-time import of the old commissions ledger from Excel
neon/016_identity.sql     a signed-in request without its identity fails (and is retried) instead of coming back empty
neon/017_com_deductions.sql  taxes and admin fee before the staff split; per-person access to shares and parts
neon/018_org_view.sql        the company structure only for admin, viewall and the new org_view permission
neon/019_no_punch.sql        people with no punch in 14 days: left / freelance / exempt, chosen by the admin on the upload page
neon/020_com_vat.sql         each deal: commission includes VAT (÷ 1.14) and 5% withheld, as in the accounts sheet
neon/021_mobile_punch.sql    punching from the phone: passkey (Face ID / fingerprint), office location, selfie
neon/022_fast_months.sql     faster list of months with punches
neon/023_positions.sql       sales manager and company owner positions; positions can be marked no-punch
neon/024_employee_data.sql   mobile number, national ID, photos and birth date per employee; birthdays
neon/025_new_staff.sql       new codes on the fingerprint device, to complete their data
neon/028_unknown_punches.sql codes that punch regularly but belong to nobody yet
neon/026_break_prayer.sql    religion, break windows per team, reminder switches (prayer times and push come next)
neon/035_security_fixes.sql  December 2026 review fixes (see docs/SECURITY-FIXES-2026-12.md)
tools/sqltest/         PGlite harness: applies every migration and tests the 035 fixes
tools/device/          office PC program that reads the fingerprint device (pyzk)
tools/report/weekly.mjs     builds and sends the Thursday emails
hr/apply.html        public job application (no login)
hr/js/applyForm.js   the application's sections and fields
```

To rebuild the vendor bundle:
`npx esbuild entry.js --bundle --format=esm --platform=browser --minify --outfile=hr/js/vendor/neon.js`
with `entry.js` exporting `createClient` and `SupabaseAuthAdapter` from `@neondatabase/neon-js`.

## Speed (fonts, preloading, kept files)

- Fonts are served from `hr/fonts` (IBM Plex Sans Arabic and Readex Pro, SIL Open Font License) instead of Google Fonts, so the page no longer waits on two outside hosts, and the content security policy no longer allows them. `css/fonts.css` declares them.
- `index.html` preloads the main script chain (`modulepreload`) and the two most used font files so they download in parallel.
- `sw.js` keeps every file whose address has a version stamp (`?v=...`), plus fonts and images, on the phone and serves them at once on the next visit. Pages always ask the network first. A new release has new addresses, so nothing stale is shown. Login and database calls are never touched.

## Code layout and build step

```
hr/js/app.js        entry: just loads core.js
hr/js/core.js       always loaded: login, data loading, navigation, the click/change/submit handlers, shared helpers
hr/js/state.js      ST: every value the pages share and change (the old top-level variables)
hr/js/tabs/<tab>.js one file per page (home, com, org, settings ...): its screen code, fetched the first time the page is opened
hr/js/tabs/common.js and shared-*.js  helpers used by several pages
```

`core.js` has the map `VIEWS` (tab key to file and function). To add a page: write `tabs/<name>.js` exporting the function, add it to `VIEWS` and to `TABS`, then release (no build settings to change). Shared values: read and write them as `ST.name` (import `{ ST }` from `state.js`).

The pages load the bundled, minified copy in `hr/dist` (generated, never edit it by hand). After ANY change in `hr/js`, `hr/css`, `hr/index.html` or `hr/apply.html`, release with:

```
cd tools/build
npm install        # first time only
npm run release    # new version stamp everywhere, rebuild hr/dist, update the preload hints
```

Then commit `hr/` as usual (dist included, GitHub Pages serves the branch as it is).

Measured on a simulated slow phone (4G, CPU 4x slower), time to the first screen: 3.3 s as plain files, 2.9 s bundled, 2.6 s with the pages split (36 requests became 29, 461 KB became 383 KB). The always-loaded code dropped from 381 KB to 158 KB (118 KB to 55 KB compressed); each page's own code comes in when it is first opened.
