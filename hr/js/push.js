// Phone alerts when the portal is closed (step 3): turning them on, off, and testing them on this phone.
// The phone gets a push address from its browser, which the portal saves (neon/027_push.sql); a Neon Function then
// sends the break and prayer alerts to it (functions/push). Nothing here sends anything on its own.
import * as db from "./db.js?v=202612201213";

const toKey = (b64) => { const s = atob(b64.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64.length / 4) * 4, "=")); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
const enc = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const isInstalled = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const capable = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

// "unsupported" | "install" (iPhone, not added to the Home Screen) | "denied" | "off" | "on"
export async function pushState() {
  if (!capable()) return isIos() && !isInstalled() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  try {
    const reg = await navigator.serviceWorker.getRegistration("sw.js");
    if (Notification.permission === "granted" && reg && (await reg.pushManager.getSubscription())) return "on";
  } catch { /* fall through */ }
  return "off";
}

async function registration() {
  await navigator.serviceWorker.register("sw.js");
  return navigator.serviceWorker.ready;
}
const save = (sub) => { const j = sub.toJSON(); return db.pushRegister(j.endpoint, j.keys.p256dh, j.keys.auth); };

// a step that never answers would leave the button stuck, so each one has a time limit and names itself
const step = (name, p, ms = 20000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`التنبيهات وقفت عند خطوة (${name}). اقفل البوابة وافتحها تاني وجرّب، ولو اتكررت ابعت الخطوة دي للدعم.`)), ms))]);

const PERM_STUCK_APP = "الموبايل مش بيعرض طلب الإذن للتطبيق. افتح إعدادات الموبايل، التطبيقات، اختار بوابة إيفرست، الإشعارات، وفعّلها. بعدها اقفل التطبيق وافتحه وجرّب تاني.";

export async function enablePush() {
  // permission first, straight after the tap: the browser only shows its prompt while the tap is still "fresh"
  let perm = Notification.permission;
  if (perm === "default") {
    try { perm = await step("إذن المتصفح", Notification.requestPermission(), 25000); }
    catch (e) { throw new Error(isInstalled() ? PERM_STUCK_APP : e.message); }
  }
  if (perm !== "granted") throw new Error("مسموحش بالتنبيهات. فعّلها من إعدادات الإشعارات للتطبيق أو للموقع وجرّب تاني.");
  const key = await step("جلب مفتاح السيرفر", db.pushPublicKey());
  if (!key) throw new Error("التنبيهات لسه بتتجهز على السيرفر. جرّب كمان دقيقة.");
  const reg = await step("تشغيل خدمة التنبيهات", registration());
  let sub = await step("قراءة العنوان الحالي", reg.pushManager.getSubscription());
  // an address made with another key can't be used any more
  if (sub && enc(sub.options?.applicationServerKey || new ArrayBuffer(0)) !== key) { await sub.unsubscribe(); sub = null; }
  sub ||= await step("تسجيل الجهاز عند خدمة التنبيهات", reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(key) }), 30000);
  await step("حفظ الجهاز", save(sub));
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration("sw.js");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe();
  await db.pushUnregister(endpoint).catch(() => {});
}

// shows a notification on this phone right now, to prove it works (the server isn't involved)
export async function testPush() {
  const reg = await registration();
  await reg.showNotification("تنبيه تجريبي", { body: "كده التنبيهات شغالة على جهازك.", tag: "test", dir: "rtl", lang: "ar", icon: "img/apple-touch-icon.png", vibrate: [200, 100, 200] });
  // true when the phone really holds the notification; false means the system is hiding it
  return (await reg.getNotifications({ tag: "test" })).length > 0;
}

// when the phone is already on, tell the server again quietly: it keeps the address attached to whoever is signed in
export async function resyncPush() {
  try {
    if ((await pushState()) !== "on") return;
    const reg = await navigator.serviceWorker.getRegistration("sw.js");
    await save(await reg.pushManager.getSubscription());
  } catch { /* try again next time */ }
}
