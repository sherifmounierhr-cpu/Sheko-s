// Applies the Eco System migrations to PGlite (Postgres 17 in WASM) with minimal stubs for what Neon provides:
// the roles authenticated / anonymous / neondb_owner, and auth.user_id() reading the session setting test.uid.
// Nothing here talks to Neon. Needs @electric-sql/pglite, which is not a dependency of this repository: install it
// somewhere outside the repo and point PGLITE at its dist/index.js, e.g.
//   PGLITE=/tmp/pg/node_modules/@electric-sql/pglite/dist/index.js node tools/sqltest/security.test.mjs . after
// Tests: security.test.mjs <repo> before|after  ("before" = up to 034, holes expected open; "after" = with 035)
//        node --experimental-strip-types push.test.mjs <repo>   (functions/push gate + webpush host checks, no DB)
//        framebuster.test.mjs <repo>                            (hr/js/theme.js)
const { PGlite } = await import(process.env.PGLITE || '@electric-sql/pglite');
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const PRELUDE = `
create role authenticated nologin;
create role anonymous nologin;
create role neondb_owner nologin;
create schema auth;
-- Neon Auth stub: the signed-in user comes from a session setting in tests
create function auth.user_id() returns text language sql stable as $$ select nullif(current_setting('test.uid', true), '') $$;
grant usage on schema auth to public;
grant execute on function auth.user_id() to public;
`;

export async function fresh(repo, { upTo = 999, extra = [] } = {}) {
  const db = new PGlite();
  await db.exec(PRELUDE);
  const dir = join(repo, 'neon');
  const files = ['schema.sql', ...readdirSync(dir).filter((f) => /^\d{3}_.*\.sql$/.test(f)).sort()]
    .filter((f) => f === 'schema.sql' || Number(f.slice(0, 3)) <= upTo);
  for (const f of [...files, ...extra]) {
    try { await db.exec(readFileSync(f.startsWith('/') ? f : join(dir, f), 'utf8')); }
    catch (e) { throw new Error(`${f}: ${e.message}`); }
  }
  return db;
}

// run fn as role (authenticated / anonymous / ...) with user id uid (null = none), always reset afterwards
export async function as(db, role, uid, sql, params = []) {
  await db.exec(`reset role; select set_config('test.uid', '${uid ?? ''}', false);`);
  if (role) await db.exec(`set role ${role}`);
  try { return await db.query(sql, params); }
  finally { await db.exec('reset role'); await db.exec(`select set_config('test.uid', '', false)`); }
}
