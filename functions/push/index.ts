// Sends the break and prayer alerts to people's phones. Runs every minute (a schedule trigger), works out who is
// due an alert with the SAME rules the portal uses (hr/js/alerts.js), and sends it once per person per day per kind.
import { Pool } from "pg";
import { attachDatabasePool } from "@neon/functions";
import { dueAlerts } from "../../hr/js/alerts.js";
import { makeVapidKeys, sendPush } from "./webpush";
import { allowed } from "./gate";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
attachDatabasePool(pool);

const SUBJECT = "https://sherifmounierhr-cpu.github.io/Sheko-s/hr/";
const DEFAULTS = { in: "11:00", out: "19:00", weekend: [5], holidays: [], breakOn: true, breakMin: 30, breakWarn: 5, prayerOn: true, prayerMin: 15 };

// the Cairo date and the minute of the day, with summer time handled by the time zone database
function cairoNow(d = new Date()) {
  const p: Record<string, string> = {};
  for (const x of new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d)) p[x.type] = x.value;
  return { day: `${p.year}-${p.month}-${p.day}`, nowMin: Number(p.hour) * 60 + Number(p.minute) };
}

export async function run(now = new Date()) {
  const client = await pool.connect();
  const out = { people: 0, alerts: 0, sent: 0, gone: 0, failed: 0 };
  try {
    // from here on the connection can only run the hr_push_* functions. If the switch fails, nothing runs:
    // carrying on would run the job as whatever login DATABASE_URL holds (by default the project owner).
    await client.query("set role hr_push");
    const who = (await client.query("select current_user::text as cur, session_user::text as ses")).rows[0];
    if (who?.cur !== "hr_push") throw new Error(`not running as hr_push (${who?.cur})`);
    // the login itself should be hr_push too (DATABASE_URL set to hr_push's own connection string; see docs/SECURITY-FIXES-2026-12.md)
    if (who.ses !== "hr_push") console.warn(`push logs in as ${who.ses}, not hr_push: set DATABASE_URL and DATABASE_URL_UNPOOLED to hr_push's own login`);
    const q = async (text: string, values: any[] = []) => (await client.query(text, values)).rows;

    let keys = (await q("select * from hr_push_keys()"))[0];
    if (!keys) {
      const k = makeVapidKeys();
      await q("select hr_push_keys_set($1, $2)", [k.publicKey, k.privateKey]);
      keys = (await q("select * from hr_push_keys()"))[0];
    }
    await q("select hr_push_ping()");
    const vapid = { publicKey: keys.public_key, privateKey: keys.private_key, subject: SUBJECT };

    const st = { ...DEFAULTS, ...((await q("select hr_push_settings() as s"))[0]?.s ?? {}) } as any;
    const { day, nowMin } = cairoNow(now);

    const people = new Map<string, { person: any; phones: { endpoint: string; p256dh: string; auth: string }[] }>();
    for (const r of await q("select * from hr_push_audience()")) {
      let p = people.get(r.code);
      if (!p) people.set(r.code, p = {
        person: {
          shiftIn: r.shift_in, shiftOut: r.shift_out, off: r.off_day,
          brk: r.brk_start && r.brk_end ? { start: r.brk_start, end: r.brk_end } : null,
          wantBreak: r.want_break, wantPrayer: r.want_prayer, muslim: r.muslim,
        },
        phones: [],
      });
      p.phones.push({ endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth });
    }
    out.people = people.size;

    for (const [code, { person, phones }] of people) {
      for (const a of dueAlerts({ st, person, day, nowMin })) {
        out.alerts++;
        if (!(await q("select hr_push_claim($1, $2::date, $3) as ok", [code, day, a.kind]))[0].ok) continue;
        const msg = { title: a.title, body: a.body, tag: a.kind, url: SUBJECT };
        const results = await Promise.all(phones.map((ph) => sendPush(ph, msg, vapid)));
        for (let i = 0; i < phones.length; i++) {
          await q("select hr_push_result($1, $2)", [phones[i].endpoint, results[i]]);
          if (results[i] === "ok") out.sent++; else if (results[i] === "gone") out.gone++; else out.failed++;
        }
      }
    }
  } finally {
    try { await client.query("reset role"); } catch {}
    client.release();
  }
  return out;
}

// only the schedule trigger (or the owner, with the secret) may call this: see ./gate.ts
export default {
  async fetch(req: Request): Promise<Response> {
    const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
    if (req.method !== "POST") return json({ error: "method" }, 405);
    let body: any = null;
    try { const t = await req.text(); body = t ? JSON.parse(t) : null; } catch { body = null; }
    if (!allowed(req, body)) return json({ error: "not allowed" }, 403);
    try { return json(await run()); } catch (e: any) { console.error(e); return json({ error: "failed" }, 500); }
  },
};
