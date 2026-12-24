import { createHash, timingSafeEqual } from "node:crypto";

// Who may start a run.
//  * Neon's schedule trigger: its calls carry X-Neon-Trigger-Invocation-Id, and Neon strips any X-Neon-* header a
//    caller sends itself, so that header alone already proves the call came from a trigger.
//  * On top of that, when the environment variable PUSH_TRIGGER_SECRET is set (Neon Console > Functions > push >
//    environment variables), the call must also carry that secret. A Neon trigger can't send custom headers, only a
//    path, so the trigger's "function path" is set to "/<the secret>". A person running it by hand sends the header
//    "x-push-secret: <the secret>" instead (the X-Neon header is then not needed).
//    The secret is never in this repository; pick a long random one (letters and digits).
const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function allowed(req: Request, body: any, secret = process.env.PUSH_TRIGGER_SECRET || "") {
  const inv = req.headers.get("x-neon-trigger-invocation-id");
  if (secret) {
    const hdr = req.headers.get("x-push-secret");
    if (hdr && same(hdr, secret)) return true;
    let path = "";
    try { path = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+|\/+$/g, ""); } catch { return false; }
    if (!inv || !path || !same(path, secret)) return false;
  } else if (!inv) return false;
  // the body names the same invocation as the header (a consistency check, not a secret)
  return !body?.invocation_id || body.invocation_id === inv;
}
