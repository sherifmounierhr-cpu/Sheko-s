// 036: the device keeps punches of codes that are not employees yet, and the last 45 days only.
// PGLITE=/path/to/pglite/dist/index.js node tools/sqltest/device.test.mjs .
import { fresh } from './harness.mjs';
const repo = process.argv[2] || '.';
const db = await fresh(repo);
let bad = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  -- ' + x)); if (!c) bad++; };
await db.exec(`insert into devices (serial, name) values ('ZK1','test') on conflict do nothing;
  insert into employees (code, name) values ('E1','Known One') on conflict do nothing;`);
const cairoNow = (await db.query(`select (now() at time zone 'Africa/Cairo')::text t`)).rows[0].t; // Cairo wall clock, as the function sees it
const d = (n) => new Date(new Date(cairoNow.replace(' ', 'T') + 'Z').getTime() - n * 864e5 - 3600e3).toISOString().slice(0, 16).replace('T', ' ');
const rows = [['E1', d(1)], ['E1', d(30)], ['1000', d(2)], ['1000', d(2)], ['429', d(30)], ['719', d(60)], ['bad code!', d(1)], ['E1', 'not a date']];
const n = (await db.query(`select hr_device_punches('ZK1', $1::jsonb) n`, [JSON.stringify(rows)])).rows[0].n;
const got = (await db.query(`select code, count(*)::int c from punches group by code order by code`)).rows;
const m = Object.fromEntries(got.map((r) => [r.code, r.c]));
ok('known employee: recent punch stored, 30-day-old one refused', m.E1 === 1, JSON.stringify(m));
ok('unknown code 1000 stored, duplicate skipped', m['1000'] === 1, JSON.stringify(m));
ok('unknown code 429 (30 days old) stored', m['429'] === 1, JSON.stringify(m));
ok('60-day-old punch refused', !m['719'], JSON.stringify(m));
ok('malformed code / date refused', !m['bad code!'] && n === 3, 'n=' + n);
let err = ''; try { await db.query(`select hr_device_punches('NOPE', '[]'::jsonb)`); } catch (e) { err = e.message; }
ok('unknown device refused', /unknown device/.test(err), err);
const r = await db.query(`select uploaded_by from punches where code='1000'`);
ok('stamped as device', r.rows[0].uploaded_by === 'device:ZK1', JSON.stringify(r.rows));
await db.exec('reset role; set role hr_device');
try { await db.query(`select * from punches limit 1`); ok('hr_device cannot read punches', false, 'it can'); } catch (e) { ok('hr_device cannot read punches', true); }
await db.exec('reset role');
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
