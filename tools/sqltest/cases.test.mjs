// 037: meeting outcomes and booking cases. PGLITE=/path/to/pglite/dist/index.js node tools/sqltest/cases.test.mjs .
import { fresh, as } from './harness.mjs';
const db = await fresh(process.argv[2] ?? '.');
let bad = 0;
const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  -- ' + x)); if (!c) bad++; };
const tryq = async (role, uid, sql, p) => { try { return { rows: (await as(db, role, uid, sql, p)).rows }; } catch (e) { return { err: e.message }; } };
await db.exec(`
insert into teams (id, name) values (1,'A'), (2,'B');
insert into employees (code, name, team_id) values ('M1','Mgr',1), ('S1','Sales1',1), ('S2','Sales2',2), ('M2','Mgr2',2), ('A1','Admin',null);
update teams set manager_code = 'M1' where id = 1; update teams set manager_code = 'M2' where id = 2;
insert into app_users (user_id, employee_code, roles) values ('u_m1','M1','{manager}'), ('u_s1','S1','{}'), ('u_s2','S2','{}'), ('u_m2','M2','{manager}'), ('u_a','A1','{admin}');
insert into crm_leads (id, name, phone, owner_code, stage) values (1,'Lead1','01011112222','S1','qualified'), (2,'Lead2','01033334444','S2','qualified');
`);
const meet = (uid, code, extra) => tryq('authenticated', uid, `insert into meetings (code,date,time_from,time_to,kind,status ${extra.cols || ''}) values ('${code}', current_date, '10:00','11:00','زووم','pending' ${extra.vals || ''}) returning id`);
// outcomes
let r = await meet('u_s1', 'S1', { cols: ',outcome,outcome_reason', vals: ",'changed_mind',''" }); ok('changed_mind without a reason is refused', /reason required/.test(r.err || ''), r.err);
r = await meet('u_s1', 'S1', { cols: ',outcome,outcome_reason,redirect_to', vals: ",'redirected','price',''" }); ok('redirected without the other project is refused', /other project/.test(r.err || ''), r.err);
r = await meet('u_s1', 'S1', { cols: ',outcome', vals: ",'rebook'" }); ok('rebook without a next date is refused', /next meeting/.test(r.err || ''), r.err);
r = await meet('u_s1', 'S1', { cols: ',outcome,outcome_reason', vals: ",'changed_mind','price too high'" }); ok('changed_mind with a reason is saved (zoom kind)', !r.err, r.err);
r = await meet('u_s1', 'S1', { cols: ',lead_id', vals: ',2' }); ok("a meeting can't point at someone else's lead", /not your lead/.test(r.err || ''), r.err);
r = await meet('u_s1', 'S1', { cols: ',lead_id,outcome', vals: ",1,'booked'" }); ok('booked meeting on own lead is saved', !r.err, r.err);
const mid = r.rows?.[0]?.id;
// cases
const cs = (uid, mid_, extra = '') => tryq('authenticated', uid, `insert into meeting_cases (meeting_id, developer, client_name, client_phone, blocker, expected_close ${extra}) values (${mid_}, 'Dev - Project', 'Client', '01099998888', 'cheaper unit', current_date + 7 ${extra ? ",'approved'" : ''}) returning id`);
r = await cs('u_s2', mid); ok("another sales person can't file a case on my meeting", !!r.err, JSON.stringify(r.rows));
r = await cs('u_s1', mid, ',decision'); const cid0 = r.rows?.[0]?.id; ok('case inserted as approved is forced to pending', !r.err && (await db.query(`select decision from meeting_cases where id=${cid0}`)).rows[0].decision === 'pending', r.err);
const cid = cid0;
ok('case code comes from the meeting', (await db.query(`select code from meeting_cases where id=${cid}`)).rows[0].code === 'S1');
r = await tryq('authenticated', 'u_s1', `update meeting_cases set decision='approved' where id=${cid}`); ok('owner cannot approve own case', !!r.err, JSON.stringify(r.rows));
r = await tryq('authenticated', 'u_s1', `update meeting_cases set summary='updated' where id=${cid} returning id`); ok('owner edits details while pending', !r.err && r.rows.length === 1, r.err);
r = await tryq('authenticated', 'u_s1', `select hr_case_decide(${cid}, 'approved')`); ok('owner cannot call decide', /not allowed/.test(r.err || ''), r.err);
r = await tryq('authenticated', 'u_m2', `select count(*)::int n from meeting_cases`); ok("another team's manager sees no case", r.rows?.[0]?.n === 0, JSON.stringify(r));
r = await tryq('authenticated', 'u_m2', `select hr_case_decide(${cid}, 'approved')`); ok("another team's manager cannot decide", !!r.err, r.err);
r = await tryq('authenticated', 'u_m1', `select count(*)::int n from meeting_cases`); ok('own manager sees the case', r.rows?.[0]?.n === 1, JSON.stringify(r));
r = await tryq('authenticated', 'u_m1', `select hr_case_fix(${cid})`); ok('manager marks the request as provided', !r.err && (await db.query(`select blocker_fixed_at is not null f from meeting_cases where id=${cid}`)).rows[0].f, r.err);
r = await tryq('authenticated', 'u_s1', `update meeting_cases set blocker_fixed_at = null where id=${cid}`); ok('owner cannot clear the mark directly', !!r.err, JSON.stringify(r.rows));
r = await tryq('authenticated', 'u_m1', `select hr_case_decide(${cid}, 'approved', 'ok')`); ok('own manager approves', !r.err, r.err);
r = await tryq('authenticated', 'u_s1', `update meeting_cases set summary='late edit' where id=${cid} returning id`); ok('owner cannot edit after the decision', !r.err && r.rows.length === 0, JSON.stringify(r));
ok('the person was told about the decision', (await db.query(`select count(*)::int n from notifications where code='S1' and title like 'اتعتمد%'`)).rows[0].n === 1);
ok('the manager was told about the new case', (await db.query(`select count(*)::int n from notifications where code='M1' and title like 'حالة جديدة%'`)).rows[0].n === 1);
r = await tryq('authenticated', 'u_a', `select count(*)::int n from meeting_cases`); ok('admin sees all', r.rows?.[0]?.n === 1, JSON.stringify(r));
r = await meet('u_s1', 'S1', { cols: ',outcome', vals: ",'changed_mind'" }); 
const mid2 = (await tryq('authenticated', 'u_s1', `insert into meetings (code,date,time_from,time_to,kind,status,outcome,outcome_reason) values ('S1',current_date,'12:00','13:00','في المكتب','pending','changed_mind','x y z') returning id`)).rows?.[0]?.id;
r = await cs('u_s1', mid2); ok('no case on a meeting that did not end in a booking or a new meeting', /did not end/.test(r.err || ''), r.err);
r = await tryq('anonymous', null, `select * from meeting_cases`); ok('anonymous cannot read cases', !!r.err, JSON.stringify(r.rows));
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
