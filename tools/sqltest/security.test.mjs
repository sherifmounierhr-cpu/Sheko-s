// node security.test.mjs <repo> before|after
// "before" applies schema.sql..034 and expects the holes to be OPEN; "after" also applies 035 and expects them CLOSED.
import { fresh, as } from './harness.mjs';
const repo = process.argv[2] ?? '.';
const mode = process.argv[3] ?? 'after';
const db = await fresh(repo, mode === 'before' ? { upTo: 34 } : {});
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { (cond ? pass++ : fail++); console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -- ' + extra : ''}`); };
const tryq = async (role, uid, sql, p) => { try { return { rows: (await as(db, role, uid, sql, p)).rows }; } catch (e) { return { err: e.message }; } };
const open = mode === 'before';

await db.exec(`
insert into teams (id, name) values (1, 'Sales A');
insert into employees (code, name, team_id) values ('M1','Mgr',1), ('E1','Emp',1), ('V1','Viewer',null), ('C1','ComOwner',null), ('A1','Admin',null), ('X1','Other',null);
update teams set manager_code = 'M1' where id = 1;
insert into app_users (user_id, employee_code, roles) values
  ('u_admin','A1','{admin}'), ('u_com','C1','{commissions}'), ('u_view','V1','{viewall}'), ('u_mgr','M1','{manager}'),
  ('u_emp','E1','{}'), ('u_target','X1','{}'), ('u_nobody',null,'{}'), ('u_appr', null, '{approveall}');
update com_settings set owner_user = 'u_com' where id = 1;
insert into employee_private (code, phone, birth_date, photo) values ('E1', '01012345678', (now() at time zone 'Africa/Cairo')::date - interval '30 years', '\\x01020304');
insert into com_deals (client, price, rate) values ('Client', 1000000, 0.03);
`);

// ---- 3. hr_com_grant with no identity
{
  const r = await tryq('authenticated', null, `select hr_com_grant('u_target','commissions',true)`);
  const got = (await db.query(`select 'commissions' = any(roles) as has from app_users where user_id='u_target'`)).rows[0].has;
  ok('3 hr_com_grant as authenticated with no user', open ? (!r.err && got) : (!!r.err && !got), r.err ?? `granted=${got}`);
  await db.exec(`update app_users set roles='{}' where user_id='u_target'`);
  const r2 = await tryq('authenticated', 'u_emp', `select hr_com_grant('u_target','commissions_view',true)`);
  ok('3 hr_com_grant by a plain employee is refused (both)', !!r2.err, r2.err);
  const r3 = await tryq('authenticated', 'u_com', `select hr_com_grant('u_target','commissions_view',true)`);
  ok('3 hr_com_grant by the primary owner still works (both)', !r3.err, r3.err);
  await db.exec(`update app_users set roles='{}' where user_id='u_target'`);
  const r4 = await tryq(null, null, `update app_users set roles = '{commissions_view}' where user_id='u_target'`);
  ok('3 SQL Editor (no role, no user) may still change commissions roles (both)', !r4.err, r4.err);
  await db.exec(`update app_users set roles='{}' where user_id='u_target'`);
  const r5 = await tryq('anonymous', null, `select hr_com_grant('u_target','commissions',true)`);
  ok('3 anonymous cannot call hr_com_grant (both)', !!r5.err, r5.err);
  // a definer path that skips hr_need_identity (stands in for any future SECURITY DEFINER function)
  await db.exec(`create function t_definer_grant(u text) returns void language sql security definer as $$ update app_users set roles = roles || '{commissions}' where user_id = u $$;
                 grant execute on function t_definer_grant(text) to authenticated`);
  const r6 = await tryq('authenticated', null, `select t_definer_grant('u_target')`);
  const got6 = (await db.query(`select 'commissions' = any(roles) as has from app_users where user_id='u_target'`)).rows[0].has;
  ok('3 role guard: definer path with no user', open ? got6 : (!!r6.err && !got6), r6.err ?? `granted=${got6}`);
  await db.exec(`update app_users set roles='{}' where user_id='u_target'`);
  // admin bootstrap: nobody holds commissions, the admin names the first owner
  await db.exec(`update app_users set roles='{}' where user_id='u_com'; update com_settings set owner_user = null`);
  const r7 = await tryq('authenticated', 'u_admin', `select hr_com_grant('u_target','commissions',true)`);
  const own = (await db.query(`select owner_user from com_settings`)).rows[0].owner_user;
  ok('3 admin can still name the first commissions owner (both)', !r7.err && own === 'u_target', r7.err ?? own);
  const r8 = await tryq('authenticated', 'u_admin', `select hr_com_grant('u_admin','commissions',true)`);
  ok('3 admin cannot name a second owner / themself (both)', !!r8.err, r8.err);
  await db.exec(`update app_users set roles='{}' where user_id='u_target'; update app_users set roles='{commissions}' where user_id='u_com'; update com_settings set owner_user = 'u_com'`);
}
// ---- 6. hr_com_factor for any login
{
  const id = (await db.query(`select id from com_deals limit 1`)).rows[0].id;
  const r = await tryq('authenticated', 'u_nobody', `select hr_com_factor($1) f`, [id]);
  ok('6 hr_com_factor for a login with no commissions permission', open ? r.rows?.[0]?.f != null : (r.rows?.[0]?.f == null), r.err ?? JSON.stringify(r.rows));
  const r2 = await tryq('authenticated', 'u_com', `select hr_com_factor($1) f`, [id]);
  ok('6 hr_com_factor for the commissions owner still works (both)', r2.rows?.[0]?.f != null, r2.err ?? JSON.stringify(r2.rows));
}
// ---- 2. SSRF via push endpoints
{
  const k = 'B'.repeat(87), a = 'a'.repeat(22);
  const bad = ['https://169.254.169.254/latest', 'https://internal.example.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://evil@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x'];
  for (const u of bad) {
    const r = await tryq('authenticated', 'u_emp', `select hr_push_register($1,$2,$3)`, [u, k, a]);
    ok(`2 push endpoint ${u}`, open ? (u.includes('169.254') ? !r.err : true) : !!r.err, r.err ?? 'stored');
  }
  const good = ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/abc', 'https://web.push.apple.com/QAbc', 'https://wns2-par02p.notify.windows.com/w/?token=abc'];
  for (const u of good) {
    const r = await tryq('authenticated', 'u_emp', `select hr_push_register($1,$2,$3)`, [u, k, a]);
    ok(`2 real push service accepted (both): ${new URL(u).host}`, !r.err, r.err);
  }
  if (!open) {
    await db.exec(`insert into push_subscriptions (code, endpoint, p256dh, auth) values ('E1', 'https://10.0.0.5/old', '${k}', '${a}')`);
    const n = (await db.query(`select count(*)::int n from hr_push_audience() where endpoint !~ '^https://(fcm|updates|web|wns)'`)).rows[0].n;
    ok('2 hr_push_audience hands out no foreign endpoints', n === 0, `n=${n}`);
  }
}
// ---- 4. viewall reads phone / birth date / photo
{
  const r = await tryq('authenticated', 'u_view', `select hr_profile_get('E1') p`);
  ok('4 viewall: hr_profile_get(E1)', open ? r.rows?.[0]?.p?.phone === '01012345678' : r.rows?.[0]?.p == null, r.err ?? JSON.stringify(r.rows?.[0]?.p?.phone ?? null));
  const r2 = await tryq('authenticated', 'u_view', `select hr_profile_image('E1','photo') i`);
  ok('4 viewall: hr_profile_image(E1, photo)', open ? !!r2.rows?.[0]?.i : !!r2.err, r2.err ?? 'returned photo');
  const r3 = await tryq('authenticated', 'u_view', `select hr_birthdays(1) b`);
  const t3 = r3.rows?.[0]?.b?.team ?? [];
  ok('4 viewall: hr_birthdays lists E1', open ? t3.length === 1 : t3.length === 0, r3.err ?? JSON.stringify(t3.map((x) => x.code)));
  for (const [who, label] of [['u_mgr', 'team manager'], ['u_appr', 'approveall'], ['u_admin', 'admin']]) {
    const g = await tryq('authenticated', who, `select hr_profile_get('E1') p`);
    ok(`4 ${label} still reads E1 phone (both)`, g.rows?.[0]?.p?.phone === '01012345678', g.err ?? JSON.stringify(g.rows?.[0]?.p ?? null));
  }
  const m = await tryq('authenticated', 'u_mgr', `select hr_profile_image('E1','photo') i, hr_birthdays(1) b`);
  ok('4 team manager still gets photo + birthday (both)', !!m.rows?.[0]?.i && m.rows[0].b.team.length === 1, m.err);
  const s = await tryq('authenticated', 'u_emp', `select hr_profile_get('E1') p, hr_birthdays(1) b`);
  ok('4 the employee still reads their own data and birthday (both)', s.rows?.[0]?.p?.phone === '01012345678' && s.rows[0].b.me === true, s.err);
}
// ---- 5. anonymous lead form
{
  let firstErr = null, n = 0;
  for (let i = 0; i < 80; i++) {
    const r = await tryq('anonymous', null, `select hr_lead_capture($1::jsonb)`, [JSON.stringify({ name: 'Lead ' + i, phone: '0100000' + String(1000 + i), project: '' })]);
    if (r.err) { firstErr ??= `${i}: ${r.err}`; } else n++;
  }
  ok('5 anonymous lead flood (80 in a row)', open ? n === 80 : n < 80 && n >= 10, `saved=${n} ${firstErr ?? ''}`);
  if (!open) {
    const g1 = await tryq('hr_apply_gate', null, `select hr_lead_capture($1::jsonb) r`, [JSON.stringify({ name: 'Gate during flood', phone: '01009999001' })]);
    ok('5 while the anonymous door is busy, the gate still files leads', g1.rows?.[0]?.r === 'ok', g1.err);
    await db.exec(`insert into settings (id, data) values (1, '{}') on conflict (id) do nothing; update settings set data = data || '{"leadAnonPer10Min": 200, "leadAnonPerHour": 200}' where id = 1`);
    const s1 = await tryq('anonymous', null, `select hr_lead_capture($1::jsonb) r`, [JSON.stringify({ name: 'After raise', phone: '01009999002' })]);
    ok('5 the owner can raise the anonymous limit in settings', s1.rows?.[0]?.r === 'ok', s1.err);
    await db.exec(`update settings set data = data - 'leadAnonPer10Min' - 'leadAnonPerHour' where id = 1`);
    await db.exec(`delete from crm_activities; delete from crm_leads`);
    const intl = await tryq('anonymous', null, `select hr_lead_capture($1::jsonb) r`, [JSON.stringify({ name: 'John Smith', phone: '+971 50 123 4567' })]);
    ok('5 a Gulf number and a Latin name still save', intl.rows?.[0]?.r === 'ok', intl.err);
    const one = await tryq('anonymous', null, `select hr_lead_capture($1::jsonb) r`, [JSON.stringify({ name: 'أحمد علي', phone: '+20 100 123 4567', utm_source: 'fb' })]);
    ok('5 a normal lead still saves', one.rows?.[0]?.r === 'ok', one.err);
    for (const [label, body] of [['name with a link', { name: 'visit http://spam.x', phone: '01001234568' }], ['name of digits only', { name: '12345', phone: '01001234569' }],
                                 ['fake phone (one digit repeated)', { name: 'Ali', phone: '999999999999999' }], ['message with a link', { name: 'Ali', phone: '01001234570', message: 'buy www.spam.x' }]]) {
      const r = await tryq('anonymous', null, `select hr_lead_capture($1::jsonb) r`, [JSON.stringify(body)]);
      ok(`5 rejects ${label}`, !!r.err, r.err ?? 'saved');
    }
    const hp = await tryq('anonymous', null, `select hr_lead_capture($1::jsonb) r`, [JSON.stringify({ name: 'Bot', phone: '01001234571', website: 'x' })]);
    const saved = (await db.query(`select count(*)::int n from crm_leads where phone='01001234571'`)).rows[0].n;
    ok('5 honeypot field: answers ok, saves nothing', hp.rows?.[0]?.r === 'ok' && saved === 0, hp.err ?? `saved=${saved}`);
    const gate = await tryq('hr_apply_gate', null, `select hr_lead_capture($1::jsonb) r`, [JSON.stringify({ name: 'Via gate', phone: '01001234572' })]);
    ok('5 the gate role can file a lead', gate.rows?.[0]?.r === 'ok', gate.err);
  }
}
// ---- 1. login roles are not owners
if (!open) {
  const r = (await db.query(`select rolname, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls from pg_roles where rolname in ('hr_push','hr_apply_gate') order by 1`)).rows;
  ok('1 hr_push / hr_apply_gate exist with no superuser/createrole/bypassrls', r.length === 2 && r.every((x) => !x.rolsuper && !x.rolcreaterole && !x.rolcreatedb && !x.rolbypassrls), JSON.stringify(r));
  const t = await tryq('hr_push', null, `select count(*) from employees`);
  ok('1 hr_push cannot read tables', !!t.err, t.err);
  const g = await tryq('hr_apply_gate', null, `select count(*) from employee_private`);
  ok('1 hr_apply_gate cannot read tables', !!g.err, g.err);
  const pj = await tryq('hr_push', null, `select hr_push_ping(), (select count(*) from hr_push_audience()) n, hr_push_claim('E1', current_date, 'test') c`);
  ok('1 hr_push can still run its job functions', !pj.err, pj.err);
  const gp = (await db.query(`select has_function_privilege('hr_apply_gate','hr_apply(jsonb)','execute') a, has_function_privilege('hr_apply_gate','hr_apply_cv(text,text,text,text,text)','execute') b`)).rows[0];
  ok('1 hr_apply_gate can still run hr_apply / hr_apply_cv', gp.a && gp.b, JSON.stringify(gp));
}
console.log(`\n${mode}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
