// node --experimental-strip-types --no-warnings push.test.mjs <repo>
import { resolve } from 'node:path';
const repo = resolve(process.argv[2] ?? '.');
const { pushHostOk, sendPush, makeVapidKeys } = await import(repo + '/functions/push/webpush.ts');
let f = 0; const ok = (n, c) => { if (!c) f++; console.log(c ? 'PASS' : 'FAIL', n); };
for (const u of ['https://fcm.googleapis.com/fcm/send/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/Q', 'https://wns2-par02p.notify.windows.com/w/?token=1'])
  ok('allowed ' + u, pushHostOk(new URL(u)));
for (const u of ['http://fcm.googleapis.com/x', 'https://169.254.169.254/x', 'https://fcm.googleapis.com.evil.com/x', 'https://a:b@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'https://evilpush.apple.com/x', 'https://push.apple.com.evil.io/x'])
  ok('refused ' + u, !pushHostOk(new URL(u)));
// redirect handling: stub fetch to check the options and answer a 302
const k = makeVapidKeys(); const ecdh = (await import('node:crypto')).createECDH('prime256v1'); ecdh.generateKeys();
const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/x', p256dh: ecdh.getPublicKey().toString('base64url'), auth: Buffer.alloc(16, 1).toString('base64url') };
let seen; globalThis.fetch = async (url, opts) => { seen = opts; return new Response(null, { status: 302, headers: { location: 'http://10.0.0.1/' } }); };
const r = await sendPush(sub, { t: 1 }, { ...k, subject: 'https://example.org' });
ok('fetch called with redirect: manual', seen?.redirect === 'manual');
ok('a 3xx answer counts as fail (not followed)', r === 'fail');
let called = false; globalThis.fetch = async () => { called = true; return new Response(null, { status: 201 }); };
const r2 = await sendPush({ ...sub, endpoint: 'https://10.0.0.1/x' }, {}, { ...k, subject: 'https://example.org' });
ok('a foreign host is never fetched', !called && r2 === 'gone');

// ---- who may start a run (functions/push/gate.ts)
const { allowed } = await import(repo + '/functions/push/gate.ts');
const R = (path, h = {}) => new Request('https://push.example' + path, { method: 'POST', headers: h });
const inv = { 'x-neon-trigger-invocation-id': 'abc' }, body = { invocation_id: 'abc' };
ok('no secret set: trigger header is enough (unchanged)', allowed(R('/', inv), body, ''));
ok('no secret set: no header refused', !allowed(R('/'), null, ''));
ok('mismatched body invocation refused', !allowed(R('/', inv), { invocation_id: 'zzz' }, ''));
const S = 'Kx9longRandomSecret0123456789';
ok('secret set: trigger without the path secret refused', !allowed(R('/', inv), body, S));
ok('secret set: trigger with wrong path refused', !allowed(R('/nope', inv), body, S));
ok('secret set: trigger with /<secret> path allowed', allowed(R('/' + S, inv), body, S));
ok('secret set: path secret without the Neon header refused', !allowed(R('/' + S), null, S));
ok('secret set: manual run with x-push-secret allowed', allowed(R('/', { 'x-push-secret': S }), null, S));
ok('secret set: wrong x-push-secret refused', !allowed(R('/', { 'x-push-secret': S + 'x' }), null, S));
ok('malformed path refused', !allowed(R('/%E0%A4%A', inv), body, S));
console.log(f ? `${f} failed` : 'all passed'); process.exit(f ? 1 : 0);
