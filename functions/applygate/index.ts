// The gate in front of the public job form. The form sends the answers (and the CV, if any) here together with a
// Cloudflare Turnstile token. We check the token with Cloudflare, then call hr_apply / hr_apply_cv as the restricted
// role hr_apply_gate (neon/030), which can run only those functions (and hr_lead_capture, neon/035).
// That limit holds for this code; it is a real boundary only once the function also LOGS IN as hr_apply_gate
// (DATABASE_URL and DATABASE_URL_UNPOOLED set to that login, see docs/SECURITY-FIXES-2026-12.md). While it logs in
// as the project owner, code that ran here (a bad dependency, say) could "reset role" and read everything.
import { Pool } from "pg";
import { attachDatabasePool } from "@neon/functions";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
attachDatabasePool(pool);

const HOST = "sherifmounierhr-cpu.github.io";
const ALLOWED_ORIGINS = new Set([`https://${HOST}`]);
const MAX_BODY = 6 * 1024 * 1024;
// the only database messages the form understands; anything else is reported as a generic failure
const KNOWN = /^(bad form|missing \w+|bad (mobile|email|dob|position|file)|already applied|busy|too big|not found|already uploaded)/;

const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ALLOWED_ORIGINS.has(origin) ? origin : "null",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "600",
  Vary: "Origin",
});
const reply = (origin: string | null, status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...cors(origin) } });

async function humanOk(token: string, ip: string | null) {
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) throw new Error("not configured");
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form, signal: AbortSignal.timeout(8000) });
  const j: any = await r.json();
  return j.success === true && (!j.hostname || j.hostname === HOST);
}

let warned = false;
async function asGate<T>(fn: (q: (sql: string, v?: any[]) => Promise<any[]>) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("set local role hr_apply_gate");
    // fail closed: never run a query as anything but the gate role
    const who = (await client.query("select current_user::text as cur, session_user::text as ses")).rows[0];
    if (who?.cur !== "hr_apply_gate") throw new Error("not running as hr_apply_gate");
    if (who.ses !== "hr_apply_gate" && !warned) { warned = true; console.warn(`applygate logs in as ${who.ses}, not hr_apply_gate: set DATABASE_URL to hr_apply_gate's own login`); }
    const out = await fn(async (sql, v = []) => (await client.query(sql, v)).rows);
    await client.query("commit");
    return out;
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

const handler = {
  async fetch(request: Request) {
    const origin = request.headers.get("origin");
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== "POST") return reply(origin, 405, { error: "method" });
    if (!origin || !ALLOWED_ORIGINS.has(origin)) return reply(origin, 403, { error: "origin" });
    if (Number(request.headers.get("content-length") || 0) > MAX_BODY) return reply(origin, 413, { error: "too big" });

    let body: any;
    try { body = JSON.parse(await request.text()); } catch { return reply(origin, 400, { error: "bad form" }); }
    const { answers, token, cv } = body ?? {};
    if (!answers || typeof answers !== "object" || Array.isArray(answers)) return reply(origin, 400, { error: "bad form" });
    if (typeof token !== "string" || !token || token.length > 2048) return reply(origin, 400, { error: "captcha" });
    if (cv != null && (typeof cv !== "object" || [cv.name, cv.mime, cv.b64].some((x) => typeof x !== "string") || cv.b64.length > 4_200_000)) {
      return reply(origin, 400, { error: "bad file" });
    }

    try {
      const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
      if (!(await humanOk(token, ip))) return reply(origin, 400, { error: "captcha" });
    } catch (e: any) {
      console.error("turnstile check failed:", e?.message);
      return reply(origin, 503, { error: "unavailable" });
    }

    let ref: string;
    try {
      ref = await asGate(async (q) => (await q("select hr_apply($1::jsonb) as r", [JSON.stringify(answers)]))[0].r);
    } catch (e: any) {
      const m = String(e?.message || "");
      if (!KNOWN.test(m)) console.error("hr_apply failed:", m);
      return reply(origin, 400, { error: KNOWN.test(m) ? m : "failed" });
    }

    let cvOk: boolean | null = null;
    if (cv) {
      try {
        await asGate((q) => q("select hr_apply_cv($1, $2, $3, $4, $5)", [ref, String(answers.mobile ?? ""), cv.name, cv.mime, cv.b64]));
        cvOk = true;
      } catch (e: any) { cvOk = false; console.warn("hr_apply_cv failed:", e?.message); }
    }
    return reply(origin, 200, { ref, cv: cvOk });
  },
};

export default handler;
