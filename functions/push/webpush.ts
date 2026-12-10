// Web Push (RFC 8030) with VAPID (RFC 8292) and aes128gcm encryption (RFC 8291), using only node:crypto.
// Small on purpose: the function bundle stays tiny and there is nothing else to trust.
import { createCipheriv, createECDH, createPrivateKey, createSign, generateKeyPairSync, hkdfSync, randomBytes } from "node:crypto";

const b64u = (b: Buffer | Uint8Array) => Buffer.from(b).toString("base64url");
const unb64u = (s: string) => Buffer.from(s, "base64url");

// a fresh VAPID key pair: the public key as the 65-byte point (what browsers want), the private key as the raw 32 bytes
export function makeVapidKeys() {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk: any = privateKey.export({ format: "jwk" });
  const pub = Buffer.concat([Buffer.from([4]), unb64u(jwk.x), unb64u(jwk.y)]);
  return { publicKey: b64u(pub), privateKey: jwk.d as string };
}

function vapidJwt(audience: string, subject: string, publicKey: string, privateKey: string) {
  const pub = unb64u(publicKey);
  const key = createPrivateKey({ key: { kty: "EC", crv: "P-256", x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)), d: privateKey }, format: "jwk" });
  const head = b64u(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(Buffer.from(JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const sig = createSign("sha256").update(`${head}.${body}`).sign({ key, dsaEncoding: "ieee-p1363" });
  return `${head}.${body}.${b64u(sig)}`;
}

// the message body, encrypted for one phone (its p256dh public key and auth secret)
export function encrypt(payload: Buffer, p256dh: string, auth: string, saltIn?: Buffer, ephemeral?: ReturnType<typeof createECDH>) {
  const uaPub = unb64u(p256dh), authSecret = unb64u(auth);
  const as = ephemeral ?? createECDH("prime256v1");
  if (!ephemeral) as.generateKeys();
  const asPub = as.getPublicKey();
  const shared = as.computeSecret(uaPub);
  const salt = saltIn ?? randomBytes(16);
  const prk = Buffer.from(hkdfSync("sha256", shared, authSecret, Buffer.concat([Buffer.from("WebPush: info\0"), uaPub, asPub]), 32));
  const cek = Buffer.from(hkdfSync("sha256", prk, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(hkdfSync("sha256", prk, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const c = createCipheriv("aes-128-gcm", cek, nonce);
  const data = Buffer.concat([c.update(Buffer.concat([payload, Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPub.length]), asPub, data]);
}

export type Sub = { endpoint: string; p256dh: string; auth: string };
export type Vapid = { publicKey: string; privateKey: string; subject: string };

// returns "ok", "gone" (the phone dropped this address: 404 or 410) or "fail"
export async function sendPush(sub: Sub, message: unknown, vapid: Vapid, opts: { ttl?: number } = {}): Promise<"ok" | "gone" | "fail"> {
  try {
    const url = new URL(sub.endpoint);
    if (url.protocol !== "https:") return "gone";
    const body = encrypt(Buffer.from(JSON.stringify(message)), sub.p256dh, sub.auth);
    const jwt = vapidJwt(url.origin, vapid.subject, vapid.publicKey, vapid.privateKey);
    const res = await fetch(sub.endpoint, {
      method: "POST",
      headers: {
        Authorization: `vapid t=${jwt}, k=${vapid.publicKey}`,
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(opts.ttl ?? 300),
        Urgency: "high",
      },
      body,
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404 || res.status === 410) return "gone";
    return res.ok ? "ok" : "fail";
  } catch {
    return "fail";
  }
}
