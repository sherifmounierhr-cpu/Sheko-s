import * as db from "./db.js?v=202612281341";
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "./engine.js?v=202612281341";
import { SECTIONS, CRITERIA } from "./applyForm.js?v=202612281341";
import { LANG, LOCALE, setLang, startTranslation, tr, loadEnglish } from "./i18n.js?v=202612281341";
import { readSheets } from "./xlsx.js?v=202612281341";
import { exportEmployees, readEmployeeSheet } from "./empsheet.js";
import { toEnglish } from "./names.js";
import * as P from "./punch.js?v=202612281341";
import { shrink } from "./photo.js?v=202612281341";
import { prayerTimes, PRAYER_NAMES } from "./prayer.js?v=202612281341";
import { dueAlerts, prayersOn, placeOf } from "./alerts.js?v=202612281341";
import { pushState, enablePush, disablePush, testPush, resyncPush } from "./push.js?v=202612281341";
import { scopeAs, scopeEval, scopeTodos, scopeLive, scopeCrm, decidesFor, bossesOf } from "./viewas.js?v=202612281341";
import { ST } from "./state.js";
import { loginIntro, slidePill, pageIn, popMotion, sheetOpen, sheetClose, dialogIn, foldClick, wireHands } from "./motion.js";

await loadEnglish();
export const MEET_KINDS = ["اجتماع مع عميل خارج المكتب", "معاينة موقع مع عميل", "اجتماع مع عميل في المكتب", "مأمورية عمل", "معرض / إيفنت"];
export const ROLES = [["admin", "مدير النظام"], ["viewall", "يشوف الشركة كلها"], ["approveall", "يوافق على الشركة كلها"], ["pay", "المرتبات"], ["leads_assign", "توزيع الليدز"], ["uploader", "رفع البصمة"], ["meetings", "الاجتماعات"], ["manager", "مدير"], ["recruiter", "التوظيف"], ["evaluator", "التقييم الأسبوعي"], ["org_view", "يشوف الهيكل"], ["emp_docs", "بيانات الموظفين"]];

// tab id, label, who sees it
// tab id, label, who sees it, icon, nav group, short label for the phone bar
export const TABS = [
  ["home", "لوحتي", (r) => !!r.code, "home", "me", "لوحتي"],
  ["leads", "عملائي", (r) => !!r.code && (r.crm || r.admin || r.leads_assign), "phone", "me", "عملائي"],
  ["inbox", "الإشعارات", (r) => !!r.code || r.admin || r.manager || r.viewall || r.approveall, "bell", "me", "الإشعارات"],
  ["field", "تواجدي واجتماعاتي", (r) => !!r.code, "map-pin", "me", "تواجدي"],
  ["mine", "طلباتي وحضوري", (r) => !!r.code, "calendar-event", "me", "طلباتي"],
  ["mycom", "عمولاتي", (r) => !!r.code && r.mycom, "cash", "me", "عمولاتي"],
  ["train", "تدريبي", (r) => r.trainee, "school", "me", "تدريبي"],
  ["org", "الهيكل الوظيفي", (r) => r.admin || r.viewall || r.org_view, "sitemap", "team", "الهيكل"],
  ["live", "الفريق مباشر", (r) => r.admin || r.manager || r.viewall || r.approveall, "broadcast", "team", "مباشر"],
  ["dash", "لوحة المتابعة", (r) => r.admin || r.manager || r.viewall || r.approveall || r.uploader, "chart-bar", "team", "المتابعة"],
  ["requests", "الأذونات والإجازات", (r) => r.admin || r.manager || r.viewall || r.approveall, "clipboard-check", "team", "الطلبات"],
  ["tasks", "مهام الفريق", (r) => r.admin || r.manager || r.viewall || r.approveall, "list-check", "team", "المهام"],
  ["actions", "الجزاءات والمنح", (r) => r.admin || r.manager || r.viewall || r.approveall, "gavel", "team", "الجزاءات"],
  ["daily", "الحضور اليومي", (r) => r.admin || r.manager || r.viewall || r.approveall || r.uploader, "clock", "team", "اليومي"],
  ["meet", "اجتماعات العملاء", (r) => r.admin || r.meetings || r.manager, "briefcase", "team", "الاجتماعات"],
  ["sum", "ملخص الحضور", (r) => r.admin || r.manager || r.viewall || r.approveall, "list-details", "team", "الملخص"],
  ["weekly", "التقييم الأسبوعي", (r) => r.admin || r.manager || r.viewall || r.approveall || r.evaluator, "star", "team", "التقييم"],
  ["trainees", "المتدربين", (r) => r.admin || r.manager || r.viewall || r.approveall || r.mentor, "school", "team", "المتدربين"],
  ["crm", "توزيع الليدز", (r) => r.admin || r.leads_assign, "inbox", "team", "التوزيع"],
  ["recruit", "التوظيف", (r) => r.admin || r.recruiter, "user-check", "admin", "التوظيف"],
  ["reports", "التقارير", (r) => r.admin || r.manager || r.viewall || r.approveall || r.recruiter || !!r.code, "file-text", "team", "التقارير"],
  ["upload", "رفع البصمة", (r) => r.uploader, "upload", "admin", "رفع البصمة"],
  ["com", "العمولات", (r) => (r.commissions || r.commissions_view) && !ST.VIEW, "receipt", "admin", "العمولات"],
  ["pay", "المرتبات", (r) => r.admin || r.pay, "cash", "admin", "المرتبات"],
  ["emp", "الموظفين", (r) => r.admin, "users", "admin", "الموظفين"],
  ["empdata", "بيانات الموظفين", (r) => r.admin || r.emp_docs, "lock", "admin", "بيانات الموظفين"],
  ["content", "محتوى التدريب", (r) => r.admin, "video", "admin", "التدريب"],
  ["set", "الإعدادات والفرق", (r) => r.admin, "settings", "admin", "الإعدادات"],
];
const GROUPS = [["me", "ليا"], ["team", "الفريق"], ["admin", "الإدارة"]];
export const icon = (n, cls = "") => `<svg class="ic${cls ? " " + cls : ""}" aria-hidden="true" focusable="false"><use href="icons.svg#${n}"/></svg>`;

const $ = (s) => document.querySelector(s);
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fmtMin = (m) => (m == null ? "" : String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"));
export const to12 = (m) => { if (m == null) return ""; let h = Math.floor(m / 60); const mm = String(m % 60).padStart(2, "0"), p = h >= 12 ? "م" : "ص"; h = h % 12 || 12; return `${h}:${mm} ${p}`; };
export const n2 = (v) => (Math.round(v * 100) / 100).toLocaleString("en-US");
export const today = () => db.cairoDay(Date.now());
export const nowHM = () => db.cairoTime(Date.now());
function locate() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error("الجهاز مش بيدعم تحديد الموقع"));
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }),
      (e) => rej(new Error(e.code === 1 ? "اسمح للموقع باستخدام الـ Location من إعدادات المتصفح" : "مقدرتش أحدد الموقع")),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}
export const empName = (e) => e?.name?.trim() || `بدون اسم - ${e?.code ?? ""}`;
export const empBy = (code) => ST.S.employees.find((e) => e.code === code);
export const nameOf = (code) => (empBy(code) ? empName(empBy(code)) : code);
export const N0 = (v) => Number(v) || 0;
export const opts = (list, sel, blank) => (blank != null ? `<option value="">${esc(blank)}</option>` : "") +
  list.map((v) => { const [val, lab] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(val)}"${String(val) === String(sel) ? " selected" : ""}>${esc(lab)}</option>`; }).join("");

// Success toasts are polite and fade; errors are alerts and stay until closed.
function toast(t, bad) {
  const box = $("#toasts"), el = document.createElement("div");
  el.className = `toast${bad ? " bad" : ""}`;
  el.setAttribute("role", bad ? "alert" : "status");
  el.innerHTML = `<span>${esc(t)}</span><button class="btn" type="button" aria-label="إغلاق">${icon("x")}</button>`;
  el.querySelector("button").onclick = () => el.remove();
  if (!bad) setTimeout(() => el.remove(), 4500);
  box.querySelectorAll(".toast:not(.bad)").forEach((x) => x.remove());
  box.append(el);
  while (box.children.length > 3) box.firstElementChild.remove();
}
const announce = (t) => { const a = $("#announce"); a.textContent = ""; setTimeout(() => (a.textContent = t), 50); };

// Accessible yes/no in a <dialog>; resolves true on تأكيد.
function ask(title, text = "", yes = "تأكيد", danger = false) {
  const d = $("#confirmDlg");
  $("#confirmTitle").textContent = title; $("#confirmText").textContent = text;
  const y = $("#confirmYes"); y.textContent = yes; y.className = `btn ${danger ? "danger" : "primary"}`;
  d.returnValue = "";
  return new Promise((res) => { d.addEventListener("close", () => res(d.returnValue === "yes"), { once: true }); d.showModal(); dialogIn(d); y.focus(); });
}
const CRM_ERR = [[/section hidden/, "الجزء ده مقفول عليك. المسؤول الأساسي للعمولات هو اللي يفتحه."], [/bad fee/, "مصاريف الإدارة والتحصيل لازم تكون واحدة من اللي في الإعدادات."], [/only the primary commissions owner/, "المسؤول الأساسي للعمولات بس هو اللي يغيّر ده."],
  [/shares over 100/, "مجموع نسب الموظفين في الصفقة دي هيعدّي 100%."], [/collected part locked/, "الدفعة دي اتحصّلت، فمبلغها ونوعها مقفولين."],
  [/already paid/, "فيه عمولة من الدفعة دي اتصرفت بالفعل. لو التسجيل غلط، ألغي الصرفية الأول من (سجل الصرف)."], [/deal cancelled/, "الصفقة دي اتلغت، فمفيش تعديل عليها."],
  [/not approved/, "لازم البنود تكون معتمدة الأول."], [/one employee per payment/, "سجّل الصرف لموظف واحد في المرة."], [/share has entitlements/, "الموظف ده ليه مستحقات من الصفقة دي، فمينفعش يتشال. عدّل النسبة بدل كده."],
  [/commissions permission is managed/, "صلاحيات العمولات بيديها مسؤول العمولات بس."], [/bad file/, "الملف لازم يكون PDF أو صورة JPG أو PNG."], [/too big/, "الملف أكبر من المسموح."],
  [/manager cycle/, "مينفعش: الشخص ده تحته في الهيكل، فمينفعش يبقى مديره."], [/bad manager/, "المدير ده مبقاش شغال."],
  [/position in use/, "فيه موظفين في المنصب ده، انقلهم الأول."], [/duplicate title/, "فيه منصب بالاسم ده بالفعل."], [/built-in position/, "ده منصب أساسي ومينفعش يتمسح."],
  [/duplicate:(\d+)/, "الرقم ده موجود كعميل مفتوح بالفعل (رقم $1)."], [/duplicate/, "الرقم ده عميل مفتوح مع زميل تاني. كلم المسؤول عن التوزيع."],
  [/bad phone/, "رقم الموبايل مش مظبوط."], [/name required/, "اكتب اسم العميل."], [/next within 24h/, "لو العميل مردّش، لازم تحدد المكالمة الجاية خلال 24 ساعة (اللائحة 4.6)."],
  [/next within 3 days/, "لو العميل بيفكر، لازم تحدد المتابعة الجاية خلال 3 أيام (اللائحة 4.6)."], [/next required/, "حدد ميعاد الخطوة الجاية."],
  [/note too short/, "اكتب إيه اللي حصل بالتفصيل (10 حروف على الأقل)."], [/reason required/, "اكتب السبب."], [/next in the past/, "ميعاد الخطوة الجاية لازم يكون في المستقبل."],
  [/outside office (\d+)/, "انت على بعد $1 متر من المكتب. بصمة الموبايل بتتقبل جوه المكتب بس."], [/poor accuracy/, "الموقع مش دقيق كفاية. اطلع جنب شباك أو شغّل الـ GPS وجرب تاني."],
  [/no location/, "مقدرتش أحدد موقعك."], [/no office/, "موقع المكتب لسه مش متسجل. كلم مدير النظام يسجله من الإعدادات."], [/too soon/, "انت لسه باصم من أقل من دقيقتين."],
  [/punch not allowed/, "بصمة الموبايل مش مفعّلة لحسابك. كلم الإدارة."], [/no device/, "موبايلك لسه مش متوافق عليه من الإدارة."], [/no consent/, "وافق على إشعار صورة السيلفي الأول."],
  [/bad challenge/, "الطلب اتأخر. دوس (ابصم دلوقتي) تاني."], [/not verified/, "الموبايل ماتأكدش منك. جرب تاني ببصمة الوش أو الإصبع."], [/bad signature|bad origin|bad key/, "الموبايل ده مش المتسجل لحسابك. سجّل موبايلك من جديد أو كلم الإدارة."],
  [/bad photo/, "صورة السيلفي ماتاخدتش. اسمح للكاميرا وجرب تاني."],
  [/lead closed/, "العميل ده اتقفل."], [/no such employee/, "الموظف ده مش موجود أو ساب الشغل."]];
CRM_ERR.push(
  [/no consent/, "لازم توافق على تسجيل البيانات الأول."], [/bad phone/, "رقم الموبايل مش مظبوط. اكتبه زي 01012345678."],
  [/bad national id/, "الرقم القومي مش مظبوط (لازم 14 رقم)."], [/birth mismatch/, "تاريخ الميلاد مش مطابق للرقم القومي."],
  [/bad birth date/, "تاريخ الميلاد مش مظبوط."], [/bad id photo/, "صورة البطاقة مش مقبولة. جرب صورة تانية."], [/bad photo/, "الصورة مش مقبولة. جرب صورة تانية."],
  [/bad times/, "وقت البداية والنهاية مش مظبوط (النهاية لازم تكون بعد البداية)."], [/bad religion/, "الديانة مش مقبولة."],
  [/employee_private_nid/, "الرقم القومي ده متسجل لموظف تاني."], [/no employee/, "حسابك مش مربوط بكود موظف."]);
function errMsg(e) { const m0 = String(e?.message || e); for (const [re, txt] of CRM_ERR) if (re.test(m0)) return m0.replace(new RegExp(".*?" + re.source + ".*", "s"), txt); if (e?.readOnly) return e.message; const m = String(e?.message || e); if (/not allowed|permission|policy|42501/i.test(m)) return "مالكش صلاحية تعمل ده."; return `حصلت مشكلة: ${m}`; }

// ---------------------------------------------------------------- boot / auth
// GitHub Pages lets browsers keep the page for up to 10 minutes. If a newer
// build is out, reload once so nobody has to press Ctrl+Shift+R.
const BUILD = "202612281341";
// A plain reload can come back from the browser's cache (GitHub Pages lets it keep
// pages for 10 minutes), still on the old build. Asking for the page under a new
// address skips that cache, so every file comes from the new build.
function newBuild(v) { const u = new URL(location.href); u.searchParams.set("v", v); location.replace(u.href); }
if (new URLSearchParams(location.search).has("v")) { const u = new URL(location.href); u.searchParams.delete("v"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
async function fresh() {
  try {
    const { v } = await (await fetch("version.json", { cache: "no-store" })).json();
    if (v && v !== BUILD && sessionStorage.getItem("hr-build") !== v) { sessionStorage.setItem("hr-build", v); newBuild(v); return false; }
  } catch { /* offline or blocked storage: carry on with this build */ }
  return true;
}

async function boot() {
  if (!(await fresh())) return;
  if (!db.configured) { show("setup"); return; }
  if (resetLanding()) return;
  const user = await db.currentUser().catch(() => null);
  if (!user) { show("login"); return; }
  // these two don't need the person's record, so they run while it loads
  const monthsP = Promise.all([db.months().catch(() => []), db.lastPunchDay().catch(() => "")]);
  try { ST.ME = await db.me(user); } catch (e) { show("login"); toast(errMsg(e), true); return; }
  ST.R = rolesFor(ST.ME);
  if (ST.ME.off) { show("pending"); $("#pendingEmail").textContent = ST.ME.email || ""; $("#pendingNote").textContent = "موقوف لأن الموظف المربوط بيه مبقاش شغال. لو ده غلط، كلّم الموارد البشرية."; $("#inviteForm").hidden = true; $("#claim").hidden = true; $("#pendingTitle").textContent = "الحساب موقوف"; return; }
  if (!TABS.some(([, , f]) => f(ST.R))) { show("pending"); $("#pendingEmail").textContent = ST.ME.email || ""; return; }
  show("app");
  $("#who").textContent = ST.ME.email || "";
  [ST.MONTHS, ST.LAST] = await monthsP;
  const cur = today().slice(0, 7);
  await refresh(ST.MONTHS.includes(cur) || !ST.MONTHS.length ? cur : ST.MONTHS[0]);
  pollNotifications();
  setInterval(tick, 1000);
  setInterval(() => { if (document.visibilityState === "visible") pollNotifications(); }, 60000);
  setInterval(() => { if (document.visibilityState === "visible" && ST.tab === "live") loadLive(); }, 30000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { pollNotifications(); if (ST.tab === "live") loadLive(); } });
  if (ST.R.admin) db.purgeLocations().catch(() => {});
}

function rolesFor(me) {
  const r = { admin: me.roles.includes("admin") };
  for (const [x] of ROLES) r[x] = r.admin || me.roles.includes(x);
  // commissions are never implied by admin (neon/014_commissions.sql)
  r.commissions = me.roles.includes("commissions"); r.commissions_view = me.roles.includes("commissions_view");
  r.code = me.code;
  return r;
}
// the identity reads are made with: the admin's own while previewing someone else
const loadR = () => (ST.VIEW ? ST.REAL.R : ST.R);

// live clock in Cairo time, updated in place
const clockFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit", second: "2-digit" });
function tick() {
  const d = new Date();
  brkTick(d);
  document.querySelectorAll("[data-clock]").forEach((el) => (el.textContent = timeFmt.format(d)));
  document.querySelectorAll("[data-date]").forEach((el) => (el.textContent = clockFmt.format(d)));
  document.querySelectorAll("[data-due]").forEach((el) => { const left = Number(el.dataset.due) - Date.now(); el.textContent = `${left < 0 ? "متأخر" : "فاضل"} ${hm(left)}`; el.classList.toggle("p-bad", left < 0); el.classList.toggle("p-warn", left >= 0); });
}

const unread = () => ST.NOTIF.filter((n) => !n.read_at).length;
async function pollNotifications() {
  try {
    ST.NOTIF = ST.VIEW ? await db.notificationsOf(ST.VIEW.id, 60) : await db.notifications(60);
    const ids = ST.NOTIF.filter((n) => !n.read_at).map((n) => n.id);
    if (ST.notifSeen && !ST.VIEW && ids.some((id) => !ST.notifSeen.has(id))) toast(`عندك ${unread()} إشعار جديد`);
    ST.notifSeen = new Set(ids);
    renderTabs();
    if (ST.tab === "inbox" && !typing()) render();
  } catch { /* the inbox is optional; the rest of the page still works */ }
}

const typing = () => { const a = document.activeElement; return a && $("#main").contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName); };
async function loadLive() {
  try {
    ST.LIVE = await db.live(today()); if (ST.VSCOPE) ST.LIVE = scopeLive(ST.LIVE, ST.VSCOPE); ST.LIVE_AT = timeFmt.format(new Date());
    ST.BRK = await db.teamBreaks().catch(() => null);
    await loadThreads("meetings", [...ST.LIVE.meetings.map((m) => m.id), ...ST.S.meetings.filter((m) => m.rawStatus === "pending").map((m) => m.id)]);
    if (ST.tab === "live" && !typing()) render();
  } catch (e) { toast(errMsg(e), true); }
}

async function loadThreads(table, ids) {
  ids = [...new Set(ids)];
  const rows = await db.comments(table, ids).catch(() => []);
  for (const id of ids) ST.CMT[`${table}|${id}`] = [];
  for (const c of rows) (ST.CMT[`${c.ref_table}|${c.ref_id}`] ??= []).push(c);
}

function show(view) { for (const v of ["setup", "login", "pending", "app"]) $(`#view-${v}`).hidden = v !== view; if (view === "login") loginIntro(); }
async function refresh(month = ST.S?.meta.month) {
  ST.busy = true; $("#main").setAttribute("aria-busy", "true");
  if (!ST.S) skeleton();
  try {
    const LR = loadR();
    // everything that doesn't depend on the page's own data is asked for in the same round
    const [s0, tr0, rec0, todo0, dev0, crm0, com0, mycom0, ns0, bm0, nt0, unk0] = await Promise.all([
      db.load(month, LR),
      db.loadTraining(LR).catch(() => null),
      (LR.admin || LR.recruiter) && (ST.R.admin || ST.R.recruiter) ? db.loadRecruit().catch(() => null) : null,
      db.loadTodos().catch(() => []),
      ST.R.admin || ST.R.uploader ? db.deviceStatus().catch(() => null) : null,
      db.loadCrm().catch(() => null),
      !ST.VIEW && (ST.R.commissions || ST.R.commissions_view) ? db.loadCom().catch(() => null) : null,
      !ST.VIEW && ST.ME.code ? db.myCommissions().catch(() => []) : [],
      !ST.VIEW && (ST.R.admin || ST.R.emp_docs) ? db.newStaff().catch(() => null) : null,
      !ST.VIEW && ST.ME.code ? db.myBreak().catch(() => null) : null,
      !ST.VIEW && ST.ME.code ? db.myNotify().catch(() => null) : null,
      !ST.VIEW && (ST.R.admin || ST.R.emp_docs) ? db.unknownPunches().catch(() => null) : null,
    ]);
    ST.UNKNOWN = unk0;
    ST.NEWSTAFF = ns0; ST.BRK_ME = bm0; ST.NOTIFY = nt0;
    ST.S = s0; ST.TR = tr0; ST.REC = rec0; ST.TODO = todo0;
    if (ST.ME.code && !ST.VIEW && !ST.RETRIED && !ST.S.employees.some((e) => e.code === ST.ME.code)) {
      ST.RETRIED = true;
      const st = await db.client.rpc("hr_my_state").then((r) => r.data ?? r.error?.message).catch((e) => e.message);
      const again = await db.client.from("employees").select("code").limit(1).then((r) => (r.error ? r.error.message : r.data.length)).catch((e) => e.message);
      ST.GLITCH = { at: new Date().toLocaleTimeString("en-GB"), employees: ST.S.employees.length, teams: ST.S.teams.length, punches: Object.keys(ST.S.punches).length, again, state: st,
        trace: db.TRACE.slice(-14).map((x) => `${x.what}:${x.st}:${x.range}:${x.sub}:${x.left}`) };
      try { sessionStorage.setItem("hr-glitch", JSON.stringify(ST.GLITCH)); } catch { /* storage blocked */ }
      await new Promise((r) => setTimeout(r, 800));
      ST.busy = false;
      return refresh(month);
    }
    ST.VSCOPE = null;
    if (ST.VIEW && !ST.R.admin) ({ S: ST.S, TR: ST.TR, REC: ST.REC, v: ST.VSCOPE } = scopeAs(ST.VIEW, ST.S, ST.TR, ST.REC, ST.VIEW.evalTeams));
    if (ST.VSCOPE) ST.TODO = scopeTodos(ST.TODO, ST.VSCOPE);
    ST.E = createEngine(ST.S, ST.LAST);
    ST.DEV = dev0;
    ST.CRM = crm0;
    if (ST.CRM && ST.VSCOPE) ST.CRM = scopeCrm(ST.CRM, ST.VSCOPE, ST.VIEW);
    ST.R.crm = !!ST.CRM && db.crmReady && (ST.CRM.leads.some((l) => l.owner === ST.ME.code) || ["sales", "lead"].includes(empBy(ST.ME.code)?.position));
    ST.COM = com0;
    if (ST.COM) comMe();
    ST.MYCOM = mycom0;
    ST.R.mycom = ST.MYCOM.length > 0;
    ST.R.trainee = !!ST.TR?.plans.some((p) => p.code === ST.ME.code);
    ST.R.mentor = !!ST.TR?.plans.some((p) => p.mentor && p.mentor === ST.ME.code && p.status === "active");
    ST.COMP = null;
    if (!ST.tab || !visibleTabs().some(([k]) => k === ST.tab)) ST.tab = visibleTabs()[0][0];
    // draw what we have now; the tab's own extra data follows and redraws the page
    render();
    await beforeTab();
    render();
    startTour();
  } catch (e) { toast(errMsg(e), true); }
  finally { ST.busy = false; $("#main").removeAttribute("aria-busy"); }
}

async function act(fn, okMsg) {
  // yield a task first so a Tab that triggered the save lands on the next field before we re-render
  try { await fn(); await new Promise((r) => setTimeout(r)); if (okMsg) toast(typeof okMsg === "function" ? okMsg() : okMsg); await refresh(); }
  catch (e) { toast(errMsg(e), true); render(); }
}

const visibleTabs = () => TABS.filter(([, , f]) => f(ST.R));

// data a tab needs beyond the month load
async function beforeTab() {
  // what this tab needs is asked for together, not one request after another
  const job = (on, fn) => (on ? fn() : null);
  await Promise.all([
    job(ST.tab === "field" && ST.ME.code, () => loadThreads("meetings", ST.S.meetings.filter((m) => m.code === ST.ME.code).map((m) => m.id))),
    job(ST.tab === "live", () => loadLive()),
    job(ST.tab === "org", async () => { await orgLoad(); if (ST.R.admin) await evalLoad(); }),
    job(ST.tab === "pay" && ST.R.admin, async () => { ST.NOPUNCH = await db.noPunch().catch(() => null); }),
    job(ST.tab === "reports" && ST.RLEVEL === "sales", async () => {
      const { srRange } = await import("./tabs/salesrep.js?v=202612281341"), [from, to] = srRange();
      ST.SR_ERR = "";
      ST.SR = await db.salesReportData(from, to).catch((e) => { ST.SR_ERR = String(e?.message || e); return null; });
    }),
    job(ST.tab === "upload" && (ST.R.admin || ST.R.uploader), async () => {
      const day = ST.PLOG_DAY || today(), t30 = new Date(Date.now() - 31 * 864e5).toISOString().slice(0, 16).slice(0, 10);
      const from = day < t30 ? day : t30, end = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
      ST.PLOG_ERR = "";
      ST.PLOG = await db.punchLog(from, end).catch((e) => { ST.PLOG_ERR = String(e?.message || e); return null; });
    }),
    job(ST.tab === "upload", async () => { ST.DEV = await db.deviceStatus().catch(() => null); if (ST.R.admin) { ST.NOPUNCH = await db.noPunch().catch(() => null); ST.PDEV = await db.punchDevices().catch(() => null); } }),
    job(ST.tab === "home" && ST.ME.code && !ST.VIEW, () => punchLoad()),
    job(ST.tab === "home" && ST.ME.code && !ST.VIEW, () => profileLoad()),
    job(ST.tab === "home" && ST.ME.code && !ST.VIEW, async () => { ST.BDAY = await db.birthdays(1).catch(() => null); }),
    job(ST.tab === "set", async () => { ST.BRK = await db.teamBreaks().catch(() => null); if (ST.R.admin) ST.PUSHST = await db.pushStatus().catch(() => null); }),
    job(ST.tab === "home" && ST.ME.code && !ST.VIEW, async () => { ST.PUSH = await pushState(); if (ST.PUSH === "on") resyncPush(); }),
    job(ST.tab === "empdata", async () => { ST.PSTAT = await db.profilesStatus().catch(() => null); if (ST.PROFSEL) await profileOpen(ST.PROFSEL); }),
    job(ST.tab === "daily", async () => { ST.PLIST = await db.punchList(ST.S.meta.month).catch(() => null); }),
    job(ST.tab === "weekly" || ST.tab === "reports" || ST.tab === "trainees" || (ST.tab === "home" && ST.ME.code), () => evalLoad()),
    job(ST.tab === "home" || ST.tab === "actions", () => loadThreads("actions", ST.S.actions.map((a) => a.id))),
  ]);
  if (ST.tab === "inbox" && unread() && !ST.VIEW) { const ids = ST.NOTIF.filter((n) => !n.read_at).map((n) => n.id); db.markRead(ids).then(() => { const t = new Date().toISOString(); ST.NOTIF.forEach((n) => (n.read_at ??= t)); renderTabs(); }).catch(() => {}); }
}
async function go(t) { ST.tab = t; render(); await beforeTab(); render(); }

// ---------------------------------------------------------------- render
// Desktop: grouped sidebar. Phone: the 4 most used places plus "المزيد".
function renderTabs() {
  if (!ST.S) return;
  const newApps = ST.REC?.apps.filter((a) => a.status === "new").length || 0;
  const badges = { recruit: newApps ? `<span class="badge" aria-label="${newApps} طلب جديد">${newApps}</span>` : "", requests: badge(), inbox: unread() ? `<span class="badge" aria-label="${unread()} جديد">${unread()}</span>` : "", actions: actBadge(), live: meetBadge(), empdata: ST.NEWSTAFF?.length && !ST.VIEW ? `<span class="badge" aria-label="${ST.NEWSTAFF.length} جديد">${ST.NEWSTAFF.length}</span>` : "" };
  const vis = visibleTabs();
  const item = ([k, l, , ic], short) => `<button class="nav-item" data-tab="${k}"${k === ST.tab ? ' aria-current="page"' : ""}>${icon(ic)}<span>${short || l}</span>${badges[k] || ""}</button>`;
  const groups = GROUPS.map(([g, gl]) => { const list = vis.filter((t) => t[4] === g); return list.length ? `<div class="nav-group" role="group" aria-label="${gl}"><h2>${gl}</h2>${list.map((t) => item(t)).join("")}</div>` : ""; }).join("");
  $("#side").innerHTML = `<i class="nav-pill" aria-hidden="true"></i>${groups}`;
  slidePill();
  $("#moreList").innerHTML = groups;
  const top = vis.slice(0, vis.length > 5 ? 4 : 5);
  const moreBadge = vis.slice(top.length).some(([k]) => badges[k]);
  $("#bottom").style.gridTemplateColumns = `repeat(${top.length + (vis.length > top.length ? 1 : 0)}, 1fr)`;
  $("#bottom").innerHTML = top.map((t) => item(t, t[5])).join("") +
    (vis.length > top.length ? `<button class="nav-item" id="moreBtn" aria-haspopup="dialog"${vis.slice(top.length).some(([k]) => k === ST.tab) ? ' aria-current="page"' : ""}>${icon("dots")}<span>المزيد</span>${moreBadge ? '<span class="badge" aria-label="فيه جديد">•</span>' : ""}</button>` : "");
}
// Re-rendering replaces the page, so remember which control had focus and put it back.
const focusKey = () => keyOf(document.activeElement);
function keyOf(a) {
  if (!a || a === document.body || !$("#main").contains(a)) return null;
  if (a.id) return `#${CSS.escape(a.id)}`;
  const attrs = [...a.attributes].filter((x) => x.name.startsWith("data-") || x.name === "name").map((x) => `[${x.name}="${CSS.escape(x.value)}"]`).join("");
  const form = a.form?.id ? `#${CSS.escape(a.form.id)} ` : "";
  return attrs ? `${form}${a.tagName.toLowerCase()}${attrs}` : null;
}
export function render() {
  if (VIEWS[ST.tab] && !TABV[ST.tab]) { loadTab(ST.tab); return; }
  const fk = focusKey();
  renderTabs();
  $("#who").textContent = ST.ME.code && empBy(ST.ME.code) ? `${nameOf(ST.ME.code)} · ${ST.ME.email || ""}` : ST.ME.email || "";
  const set = new Set([ST.S.meta.month, ...ST.MONTHS]);
  $("#roleChips").innerHTML = (ST.R.admin ? [["admin", "مدير النظام"]] : ROLES.filter(([r]) => ST.ME.roles.includes(r))).map(([, l]) => `<span class="pill p-acc">${l}</span>`).join("") + (ST.ME.code ? `<span class="pill p-mute">${esc(nameOf(ST.ME.code))}</span>` : "");
  const warn = !db.portalReady && ST.R.admin ? `<div class="banner">${icon("alert-triangle")}جداول بوابة الموظفين لسه مش ظاهرة. شغّل neon/002_portal.sql في Neon SQL Editor، وبعدين حدّث الـ schema cache من صفحة Data API.</div>` : "";
  const staleDev = ST.tab !== "upload" && (ST.R.admin || ST.R.uploader) && ST.DEV?.find(deviceStale);
  const devWarn = staleDev ? `<div class="banner bad">${icon("fingerprint")}<span class="spacer">جهاز البصمة مبعتش بصمات ${ago(staleDev.lastSeen)}. اتأكد إن كمبيوتر المكتب شغال.</span><button class="btn" data-go="upload">التفاصيل</button></div>` : "";
  const [, label, , ic] = TABS.find(([k]) => k === ST.tab);
  const title = ["home", "field", "live", "train"].includes(ST.tab) ? `<h2 class="sr-only">${label}</h2>` : `<div class="page-title">${icon(ic)}<h2>${label}</h2></div>`;
  const vbar = ST.VIEW ? `<div class="viewas" role="status">${icon("eye")}<span class="spacer">بتشوف البوابة زي <b>${esc(ST.VIEW.name || (ST.VIEW.code && nameOf(ST.VIEW.code)) || ST.VIEW.email)}</b> · عرض فقط<span class="wide-only">، مفيش أي تعديل بيتحفظ</span></span><button class="btn" id="viewExit">رجوع لحسابي</button></div>` : "";
  $("#main").innerHTML = `${vbar}<section class="panel" aria-label="${label}">${title}${MONTH_TABS.includes(ST.tab) ? monthBar() : ""}${warn}${devWarn}${TABV[ST.tab](ST.S.meta.month)}</section>`;
  document.title = `${label} | Everest Eco System`;
  pageIn(ST.tab);
  tick();
  labelControls();
  if (fk) { const el = document.querySelector(fk); if (el) el.focus({ preventScroll: true }); }
}
// Each page's code lives in its own file (js/tabs) and is fetched the first time the page is opened.
// VIEWS maps a tab key to its file and function; TABV keeps the functions already loaded.
const TABV = {}, MODP = {};
const VIEWS = {
  empdata: { load: () => import("./tabs/empdata.js?v=202612281341"), fn: "empdata" },
  com: { load: () => import("./tabs/com.js?v=202612281341"), fn: "com" },
  mycom: { load: () => import("./tabs/mycom.js?v=202612281341"), fn: "mycom" },
  leads: { load: () => import("./tabs/shared-crm-leads.js?v=202612281341"), fn: "leads" },
  crm: { load: () => import("./tabs/crm.js?v=202612281341"), fn: "crm" },
  org: { load: () => import("./tabs/org.js?v=202612281341"), fn: "org" },
  tasks: { load: () => import("./tabs/tasks.js?v=202612281341"), fn: "tasks" },
  reports: { load: () => import("./tabs/reports.js?v=202612281341"), fn: "reports" },
  home: { load: () => import("./tabs/home.js?v=202612281341"), fn: "home" },
  inbox: { load: () => import("./tabs/inbox.js?v=202612281341"), fn: "inbox" },
  field: { load: () => import("./tabs/field.js?v=202612281341"), fn: "field" },
  live: { load: () => import("./tabs/live.js?v=202612281341"), fn: "live" },
  actions: { load: () => import("./tabs/actions.js?v=202612281341"), fn: "actions" },
  dash: { load: () => import("./tabs/dash.js?v=202612281341"), fn: "dash" },
  mine: { load: () => import("./tabs/mine.js?v=202612281341"), fn: "mine" },
  train: { load: () => import("./tabs/train.js?v=202612281341"), fn: "train" },
  requests: { load: () => import("./tabs/requests.js?v=202612281341"), fn: "requests" },
  daily: { load: () => import("./tabs/daily.js?v=202612281341"), fn: "daily" },
  meet: { load: () => import("./tabs/meet.js?v=202612281341"), fn: "meet" },
  weekly: { load: () => import("./tabs/weekly.js?v=202612281341"), fn: "weekly" },
  recruit: { load: () => import("./tabs/recruit.js?v=202612281341"), fn: "recruit" },
  upload: { load: () => import("./tabs/upload.js?v=202612281341"), fn: "upload" },
  sum: { load: () => import("./tabs/sum.js?v=202612281341"), fn: "sum" },
  trainees: { load: () => import("./tabs/trainees.js?v=202612281341"), fn: "trainees" },
  pay: { load: () => import("./tabs/pay.js?v=202612281341"), fn: "pay" },
  emp: { load: () => import("./tabs/emp.js?v=202612281341"), fn: "emp" },
  content: { load: () => import("./tabs/content.js?v=202612281341"), fn: "content" },
  set: { load: () => import("./tabs/settings.js?v=202612281341"), fn: "settings" },
};
const viewMod = (t) => (MODP[t] ||= VIEWS[t].load());
function loadTab(t) {
  renderTabs(); skeleton();
  viewMod(t).then((m) => { TABV[t] = m[VIEWS[t].fn]; if (ST.tab === t) render(); })
    .catch(() => { MODP[t] = null; toast("مقدرتش أحمّل الصفحة دي. اتأكد من النت وجرّب تاني.", true); });
}
// the pages that show a month's figures have their own month picker (it used to sit in the header)
const MONTH_TABS = ["dash", "daily", "mine", "requests", "meet", "sum", "pay"];
function monthBar() {
  const set = new Set([ST.S.meta.month, ...ST.MONTHS]);
  return `<label class="month-pick"><span>الشهر</span><select data-month-pick aria-label="الشهر">${opts([...set].sort().reverse().map((m) => [m, m.split("-").reverse().join(" / ")]), ST.S.meta.month)}</select></label>`;
}
// Inputs inside table cells get their name from the column header and the row's first cell.
function labelControls() {
  for (const el of $("#main").querySelectorAll("td input, td select")) {
    if (el.getAttribute("aria-label") || el.labels?.length) continue;
    const td = el.closest("td"), tr = td.parentElement, table = tr.closest("table");
    const head = table.tHead?.rows[0]?.cells[td.cellIndex]?.textContent.trim() || "";
    const first = tr.cells[0] === td ? "" : (tr.cells[1] && tr.cells[0].textContent.trim().length < 6 ? `${tr.cells[0].textContent.trim()} ${tr.cells[1].querySelector("input")?.value || tr.cells[1].textContent.trim()}` : tr.cells[0].querySelector("input")?.value || tr.cells[0].textContent.trim());
    el.setAttribute("aria-label", [head, first].filter(Boolean).join(": ").slice(0, 80));
  }
  for (const th of $("#main").querySelectorAll("thead th:empty")) th.innerHTML = '<span class="sr-only">إجراء</span>';
  for (const box of $("#main").querySelectorAll(".tbl")) if (!box.querySelector("input,select,button,a")) { box.tabIndex = 0; box.setAttribute("role", "region"); box.setAttribute("aria-label", box.closest(".card")?.querySelector("h2")?.textContent || "جدول"); }
}
function skeleton() { $("#main").innerHTML = '<section class="panel"><div class="skel" aria-hidden="true"><i class="h"></i><i></i><i class="s"></i><i></i><i class="s"></i></div><p class="sr-only">جاري التحميل</p></section>'; }
const actBadge = () => { const n = ST.R.admin ? ST.S.actions.filter((a) => a.status === "pending" || (a.objection && !a.decisionNote)).length : 0; return n ? `<span class="badge">${n}</span>` : ""; };
export const canDecideMeet = (m) => ST.R.admin || (ST.R.meetings && m.code !== ST.ME.code) || decides(m.code);
const meetBadge = () => { const n = ST.S.meetings.filter((m) => m.rawStatus === "pending" && canDecideMeet(m)).length; return n ? `<span class="badge">${n}</span>` : ""; };
// Remembers which sections the user opened, so a re-render keeps them open.
export const OPEN = new Map();
document.addEventListener("toggle", (ev) => { const k = ev.target.dataset?.fold; if (k) OPEN.set(k, ev.target.open); }, true);
document.addEventListener("click", foldClick);
wireHands();
const BRK_SEEN = new Set();
const cairoHM = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const nowMin = (d = new Date()) => { const [h, m] = cairoHM.format(d).split(":").map(Number); return h * 60 + m; };
export const breakActive = () => !ST.VIEW && !!ST.ME?.code && !!ST.BRK_ME && !!ST.E && ST.E.st.breakOn !== false && ST.E.st.breakOn !== 0 && !!empBy(ST.ME.code) && ST.E.dayRow(empBy(ST.ME.code), today()).type === "يوم عمل";
export function brkStateText(d = new Date()) {
  const s = toMin(ST.BRK_ME.start), e = toMin(ST.BRK_ME.end), n = nowMin(d);
  return n < s ? `بعد ${s - n} دقيقة` : n < e ? `جاري، باقي ${e - n} دقيقة` : "خلص النهارده";
}
function alertBar(text) {
  document.getElementById("alertBar")?.remove();
  const el = document.createElement("div");
  el.id = "alertBar"; el.className = "alert-bar"; el.setAttribute("role", "alert");
  el.innerHTML = `${icon("bell")}<span class="grow">${esc(text)}</span><button type="button" class="btn ghost icon-only" data-alertx aria-label="إغلاق">${icon("x")}</button>`;
  document.body.appendChild(el);
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* not every phone vibrates */ }
  setTimeout(() => el.isConnected && el.remove(), 120000);
}
function brkTick(d) {
  const brk = breakActive(), pray = prayerActive();
  if (!brk && !pray) return;
  const n = nowMin(d);
  if (brk) {
    const live = document.querySelector("[data-brkstate]");
    if (live) live.textContent = brkStateText(d);
  }
  if (pray) {
    const live = document.querySelector("[data-praystate]");
    if (live) live.textContent = prayStateText(d);
  }
  const e = empBy(ST.ME.code);
  const person = { shiftIn: e?.in, shiftOut: e?.out, off: e?.off, brk: brk ? { start: ST.BRK_ME.start, end: ST.BRK_ME.end } : null, wantBreak: ST.NOTIFY?.break !== false, wantPrayer: ST.NOTIFY?.prayer !== false, muslim: pray };
  for (const a of dueAlerts({ st: ST.E.st, person, day: today(), nowMin: n })) {
    const key = `${today()}|${a.kind}`;
    if (!BRK_SEEN.has(key)) { BRK_SEEN.add(key); alertBar(a.text); }
  }
}
export const prayersToday = (e) => prayersOn(ST.E.st, { shiftIn: e?.in, shiftOut: e?.out }, today());
export const prayerActive = () => !ST.VIEW && !!ST.ME?.code && !!ST.NOTIFY?.muslim && !!ST.E && ST.E.st.prayerOn !== false && !!empBy(ST.ME.code) && ST.E.dayRow(empBy(ST.ME.code), today()).type === "يوم عمل";
export function prayStateText(d = new Date()) {
  const list = prayersToday(empBy(ST.ME.code)), n = nowMin(d), len = N0(ST.E.st.prayerMin) || 15;
  const cur = list.find((p) => n >= p.at && n < p.at + len);
  if (cur) return `وقت صلاة ${PRAYER_NAMES[cur.k]} دلوقتي، عندك لحد ${to12(cur.at + len)}`;
  const next = list.find((p) => p.at > n);
  return next ? `الصلاة الجاية: ${PRAYER_NAMES[next.k]} بعد ${next.at - n} دقيقة` : "خلصت صلوات النهارده";
}
function waText(name, token) {
  const url = location.origin + location.pathname.replace(/[^/]*$/, "");
  return ["أهلاً" + (name ? " " + name : "") + "،", "تم إضافتك على بوابة Everest Eco System.", "1) افتح الرابط: " + url, "2) اعمل حساب جديد بإيميلك", "3) ادخل كود التفعيل: " + token,
    "4) كمّل بياناتك وارفع صورتك وصورة بطاقتك."].join("\n");
}
async function nsWhatsApp(code) {
  const p = await db.profileGet(code);
  if (!p?.phone) { toast("سجّل رقم الموبايل الأول، وبعدين جهّز الرسالة", true); return; }
  const token = await db.createInvite(code, []);
  const e = empBy(code), name = e?.name?.trim() && !/^موظف [0-9A-Za-z]+$/.test(e.name.trim()) ? e.name.trim() : "";
  const text = waText(name || "", token);
  ST.NSWA = { code, text, url: `https://wa.me/20${p.phone.replace(/^0/, "")}?text=${encodeURIComponent(text)}` };
}
function nsSubmit(f, v) {
  const code = f.dataset.code, fresh = v.experience === "fresh", ex = ST.S.employees.find((x) => x.code === code);
  if (!v.name.trim()) { toast("اكتب الاسم", true); return; }
  if (fresh && !db.trainingReady) { toast("شغّل neon/003_training.sql الأول عشان التدريب يشتغل", true); return; }
  act(async () => {
    if (!ex) await db.addEmployee(code, v.name.trim(), v.teamId, { nameEn: (v.nameEn || "").trim(), hireDate: v.hireDate, experience: v.experience, job: v.job?.trim() });
    else for (const [field, val] of [["name", v.name.trim()], ["teamId", v.teamId], ["job", v.job?.trim()], ["hireDate", v.hireDate], ["experience", v.experience]]) if (val) await db.updateEmployee(code, field, val);
    if (v.salary !== "") await db.updateEmployee(code, "salary", v.salary);
    await db.updateEmployee(code, "pay", v.pay);
    if (v.phone.trim()) await db.profileAdminSave(code, { phone: v.phone.trim() });
    if (fresh && !ST.TR?.plans?.some((p) => p.code === code)) await db.startTraining(code, v.hireDate || today(), v.days, v.every, v.mentor, v.goals);
  }, fresh ? "اتكملت بيانات الموظف وبدأت فترة تدريبه" : "اتكملت بيانات الموظف");
}
export const bdayKey = () => `hr-bday-${ST.BDAY?.today || ""}`;
async function profileLoad() { try { ST.MYPROF = ST.ME.code ? await db.profileGet(ST.ME.code) : null; } catch { ST.MYPROF = null; } }
async function shrinkFiles(f) {
  const file = (n) => f.elements[n]?.files?.[0];
  const [photo, front, back] = await Promise.all([
    file("photo") ? shrink(file("photo"), 720, 140000) : null,
    file("front") ? shrink(file("front"), 1500, 340000) : null,
    file("back") ? shrink(file("back"), 1500, 340000) : null]);
  return { photo, front, back };
}
async function profileSubmit(f) {
  const msg = $("#profMsg"), btn = f.querySelector("button[type=submit]"); msg.textContent = "جاري الحفظ…"; btn.disabled = true;
  try {
    const imgs = await shrinkFiles(f);
    await db.profileSave({ phone: f.elements.phone.value.trim(), nid: f.elements.nid.value.trim(), ...imgs, consent: !!f.elements.consent?.checked });
    toast("اتسجلت بياناتك. شكراً");
    await profileLoad(); render();
  } catch (e) { msg.textContent = errMsg(e); btn.disabled = false; }
}
async function profileOpen(code) {
  ST.PROFSEL = code;
  try { ST.PROFV = await db.profileGet(code); } catch (e) { ST.PROFV = null; toast(errMsg(e), true); }
}
async function profileAdminSubmit(f) {
  const code = f.dataset.code, msg = $("#profAdminMsg"), btn = f.querySelector("button[type=submit]"); msg.textContent = "جاري الحفظ…"; btn.disabled = true;
  try {
    const imgs = await shrinkFiles(f);
    await db.profileAdminSave(code, { phone: f.elements.phone.value.trim(), nid: f.elements.nid.value.trim(), birth: f.elements.birth.value, ...imgs });
    for (const k of Object.keys(ST.PROFIMG)) if (k.startsWith(code + "|")) delete ST.PROFIMG[k];
    toast("اتحفظت البيانات");
    ST.PSTAT = await db.profilesStatus().catch(() => ST.PSTAT); await profileOpen(code); render();
  } catch (e) { msg.textContent = errMsg(e); btn.disabled = false; }
}

// A short walk through the home page, shown once on each device (and again if the browser forgets it).
const TOUR_KEY = "hr-tour-1";
const TOUR_STEPS = [
  "ده مكانك. هنا بتشوف مستحقك وأرقامك، والمرتب مخفي لحد ما تضغط إظهار.",
  "زرار سجّل تواجدي بيسجل حضورك. ولو عندك بصمة الموبايل، ابصم منها.",
  "لو محتاج إذن أو إجازة، اضغط اطلب إذن أو إجازة.",
  "الإشعارات وطلباتك في القايمة تحت، وباقي الصفحات في المزيد.",
];
const tourSeen = () => { try { return localStorage.getItem(TOUR_KEY) === "1"; } catch { return true; } };
const tourDone = () => { ST.TOUR = -1; document.getElementById("tour")?.remove(); try { localStorage.setItem(TOUR_KEY, "1"); } catch { /* storage blocked: it may show again */ } };
function startTour() {
  if (tourSeen() || ST.tab !== "home" || !ST.ME?.code || ST.VIEW || ST.TOUR >= 0) return;
  ST.TOUR = 0; drawTour();
}
function tourStep(what) {
  if (what === "skip") return tourDone();
  if (ST.TOUR < TOUR_STEPS.length - 1) { ST.TOUR++; drawTour(); } else tourDone();
}
function drawTour() {
  document.getElementById("tour")?.remove();
  const last = ST.TOUR === TOUR_STEPS.length - 1;
  const box = document.createElement("section");
  box.id = "tour"; box.className = "tour"; box.setAttribute("aria-label", "شرح سريع للصفحة");
  box.innerHTML = `<p class="tour-step">${ST.TOUR + 1} من ${TOUR_STEPS.length}</p><p class="tour-text">${esc(TOUR_STEPS[ST.TOUR])}</p>
    <div class="tour-nav"><button type="button" class="btn" data-tour="skip">تخطي</button><button type="button" class="btn primary" data-tour="next">${last ? "خلاص، فهمت" : "التالي"}</button></div>`;
  document.body.appendChild(box);
  box.querySelector("[data-tour='next']").focus({ preventScroll: true });
}

async function loadComparison() {
  const list = (ST.MONTHS.length ? ST.MONTHS : [ST.S.meta.month]).slice(0, 6);
  const out = [];
  for (const ym of list) {
    const S2 = await db.load(ym, loadR(), ST.ME.code), E2 = createEngine(S2, ST.LAST), e2 = S2.employees.find((x) => x.code === ST.ME.code);
    if (!e2) continue;
    const r = E2.payRow(e2, ym);
    out.push({ ym, abs: r.s.abs, latec: r.s.latec, latem: r.s.latem, days: r.days, pen: r.pen, bonus: r.bonus, rnd: r.rnd, sal: r.sal });
  }
  ST.COMP = out;
}
export const decides = (code) => { if (ST.DECS?.S !== ST.S || ST.DECS.me !== ST.ME) ST.DECS = { S: ST.S, me: ST.ME, f: decidesFor(ST.ME, ST.S) }; return ST.DECS.f(code); };
export const CAPS = [
  ["viewall", "يشوف الشركة كلها", "كل الموظفين والفرق، للمتابعة بس من غير موافقات"],
  ["approveall", "يوافق على الشركة كلها", "يوافق على الأذونات والاجتماعات ويقترح الجزاءات لأي حد، ما عدا نفسه"],
  ["manager", "مدير على اللي تحته", "يشوف الوحدات اللي هو رئيسها واللي تحتها، ويوافق على طلباتهم"],
  ["pay", "المرتبات", "المرتبات والحسابات البنكية وكشف الشهر"],
  ["leads_assign", "توزيع الليدز", "يشوف كل العملاء ويوزعهم على السيلز ويستورد من Excel"],
  ["recruiter", "التوظيف", "طلبات التوظيف والمقابلات والتعيين"],
  ["uploader", "رفع البصمة", "يرفع ملف جهاز البصمة"],
  ["meetings", "اجتماعات العملاء", "يشوف ويراجع اجتماعات الكل"],
  ["evaluator", "التقييم الأسبوعي", "يقيّم الأعمدة اللي تحت"],
  ["org_view", "يشوف الهيكل", "يشوف الهيكل الوظيفي كامل (الأسماء والمناصب ومين بيتبع مين) من غير تعديل"],
  ["emp_docs", "بيانات الموظفين", "يشوف ويسجّل الرقم القومي وصور البطاقات والصور الشخصية لكل الموظفين"],
];
async function orgLoad() { try { ST.ORG = await db.loadOrg(); if (LANG === "en" && ST.ORG) { const by = new Map((ST.S?.employees || []).map((e) => [e.code, e.name])); ST.ORG.people.forEach((p) => { p.name = by.get(p.code) || toEnglish(p.name); }); } } catch (e) { ST.ORG = null; toast(errMsg(e), true); } }
export const posOf = (k) => ST.ORG?.positions.find((p) => p.key === k);
export const normAr = (v) => String(v || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
export const unitById = (id) => ST.ORG?.units.find((u) => String(u.id) === String(id));
async function orgAct(fn, msg, full = false) {
  try { await fn(); if (msg) toast(typeof msg === "function" ? msg() : msg); if (full) await refresh(); await orgLoad(); if (ST.R.admin) await evalLoad(); render(); }
  catch (e) { toast(errMsg(e), true); render(); }
}
export const COMF = { status: "open", q: "" };
export const comDeal = (id) => ST.COM.deals.find((x) => x.id === Number(id));
export const comName = (code) => ST.COM?.people.find((p) => p.code === code)?.name || nameOf(code) || code;
const COM_ALIASES = {
  sale: ["date", "التاريخ", "تاريخ البيع"], contract: ["contract date", "تاريخ التعاقد", "تاريخ العقد"], register: ["السجل التجاري", "register", "commercial register"],
  client: ["client name", "اسم العميل", "العميل", "client"], phone: ["phone", "الموبايل", "التليفون", "رقم الهاتف"], developer: ["developer", "المطور"],
  project: ["project", "المشروع"], method: ["sales method", "طريقة البيع"], sales: ["sales name", "اسم السيلز", "السيلز"],
  team: ["team", "تيم ليدر", "التيم ليدر", "team leader"], unit: ["unit code", "كود الوحده", "كود الوحدة"],
  price: ["total price", "سعر الوحدة", "سعر الوحده", "price"], rate: ["commissin rate", "commission rate", "نسبة العمولة", "نسبه العموله", "النسبة"],
  resale: ["resale commission", "عمولة إعادة البيع"], status: ["deal status", "حالة الصفقة"], collection: ["collection status", "حالة التحصيل"],
  commText: ["الكوميشن"], claim: ["موعد و حالة المطالبة", "موعد وحالة المطالبة", "موعد المطالبة"], invoiced: ["الفاتورة الضريبية", "تم الإرسال"],
  received: ["موعد و استلام الكوميشن", "موعد واستلام الكوميشن"], sent: ["ميعاد ارسال الفاتورة", "ميعاد إرسال الفاتورة", "موعد ارسال الفاتورة", "invoice send date"],
  notes: ["ملاحظات", "notes"], type: ["نوع العمولة"], wht: ["ض5% في الفاتوره", "ض5% في الفاتورة"], collected: ["collected", "المحصّل", "المحصل"],
  collectedOn: ["collect date", "تاريخ التحصيل"],
};
const COM_ALIAS_IDX = (() => { const m = new Map(); for (const [k, arr] of Object.entries(COM_ALIASES)) for (const a of arr) m.set(normAr(a), k); return m; })();
function comDateAny(v) {
  if (v == null || v === "") return "";
  if (typeof v === "number" && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
  const s = String(v); let m = s.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/(\d{1,2})\s*[\\/\-.]\s*(\d{1,2})\s*[\\/\-.]\s*(\d{4})/);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
}
const comNum = (v) => { if (v == null || v === "") return ""; const n = Number(String(v).replace(/[^\d.\-]/g, "")); return Number.isFinite(n) ? n : ""; };
const comYes = (v) => v === true || /^(true|yes|نعم|تم|1|✓)$/i.test(String(v ?? "").trim());
function comMethod(v) { const s = String(v || "").toLowerCase(); return /nawy|ناوي/.test(s) ? "nawy" : /resale|ريسيل|اعاده|إعادة/.test(s) ? "resale" : /direct|مباشر/.test(s) ? "direct" : s ? (/developer|مطور/.test(s) ? "developer" : "other") : ""; }
// one sheet's rows -> deals; the header row is the one of the first 8 that matches the most known columns
function comRowsToDeals(rows) {
  let best = { i: -1, score: 0, map: {} };
  for (let i = 0; i < Math.min(8, rows.length); i++) {
    const map = {}; let score = 0;
    (rows[i] || []).forEach((h, c) => { const k = COM_ALIAS_IDX.get(normAr(h)); if (k && map[k] == null) { map[k] = c; score++; } });
    if (score > best.score) best = { i, score, map };
  }
  if (best.score < 3 || best.map.client == null) return [];
  const { map } = best, out = [];
  for (const r of rows.slice(best.i + 1)) {
    const g = (k) => (map[k] != null ? r[map[k]] : null), client = String(g("client") ?? "").trim();
    if (!client || /^-+$/.test(client)) continue;
    let price = comNum(g("price")), rate = comNum(g("rate"));
    if (rate !== "" && rate > 1) rate = rate / 100;
    const ct = g("commText");
    if (ct != null && ct !== "") { const m = String(ct).match(/([\d,.]+)\s*\(?\s*([\d.]+)\s*%?\s*\)?/); if (m) { const amt = comNum(m[1]), rr = m[2] ? comNum(m[2]) / 100 : ""; if (rate === "" && rr) rate = rr; if (price === "" && amt && rate) price = Math.round(amt / rate); } }
    const ds = String(g("status") ?? ""), cs = String(g("collection") ?? "");
    const d = { client, unit: String(g("unit") ?? "").trim(), phone: String(g("phone") ?? "").trim(), project: String(g("project") ?? "").trim(), developer: String(g("developer") ?? "").trim(),
      register: String(g("register") ?? "").trim(), notes: String(g("notes") ?? "").trim(), sales: String(g("sales") ?? "").trim(), team: String(g("team") ?? "").trim(),
      method: comMethod(g("method")), price, rate, resale: comNum(g("resale")), sale: comDateAny(g("sale")), contract: comDateAny(g("contract")),
      status: /contract|تعاقد/i.test(ds) ? "contract" : /reserv|حجز/i.test(ds) ? "reservation" : "",
      claim: comDateAny(g("claim")), sent: comDateAny(g("sent")), invoiced: comYes(g("invoiced")),
      collected: comNum(g("collected")), collectedOn: comDateAny(g("collectedOn")) || comDateAny(g("received")), fully: /^collected$|تم التحصيل/i.test(cs.trim()) || comYes(g("received")),
      type: String(g("type") ?? "").trim().toUpperCase() === "N" ? "N" : "G", wht: g("wht") == null ? true : !!comNum(g("wht")) || comYes(g("wht")) };
    out.push(d);
  }
  return out;
}
// rows for the same client and unit (across sheets) become one deal; later rows only fill blanks
function comMerge(list) {
  // a row with no unit (like the old claims sheet) joins the same client's deal
  const key = (d) => normAr(d.client) + "|" + normAr(d.unit), out = new Map();
  const fill = (m, d) => { for (const [f, v] of Object.entries(d)) if ((m[f] === "" || m[f] == null || m[f] === false) && v !== "" && v != null && v !== false) m[f] = v; };
  for (const d of [...list.filter((x) => x.unit), ...list.filter((x) => !x.unit)]) {
    const m = out.get(key(d)) || (!d.unit && [...out.values()].find((x) => normAr(x.client) === normAr(d.client)));
    if (m) fill(m, d); else out.set(key(d), { ...d });
  }
  return [...out.values()].map((d) => {
    const total = (Number(d.price) || 0) * (Number(d.rate) || 0) + (Number(d.resale) || 0);
    const collected = d.collected !== "" ? d.collected : d.fully && total ? Math.round(total * 100) / 100 : "";
    return { client: d.client, unit: d.unit, phone: d.phone, project: d.project, developer: d.developer, register: d.register, notes: d.notes, sales: d.sales, team: d.team,
      method: d.method, price: d.price, rate: d.rate, resale: d.resale, sale: d.sale, contract: d.contract, status: d.status, claim: d.claim, sent: d.sent,
      collected, collected_on: d.collectedOn, inv_type: d.type, wht: d.wht };
  });
}
async function comImportFile(file) {
  ST.COM_IMP = { name: file.name, busy: true }; render();
  try {
    const sheets = await readSheets(file);
    const rows = comMerge(sheets.flatMap((s) => comRowsToDeals(s.rows)));
    if (!rows.length) { ST.COM_IMP = null; toast("مش لاقي أعمدة معروفة في الملف (زي اسم العميل أو Client Name).", true); render(); return; }
    const res = await db.comImport(rows, false, true);
    ST.COM_IMP = { name: file.name, rows, res, paid: true };
  } catch (e) { ST.COM_IMP = null; toast(/not a zip|bad zip|unsupported/.test(e.message) ? "الملف مش Excel (xlsx) ولا CSV سليم." : errMsg(e), true); }
  render();
}
// which parts of a deal this person sees (neon/017_com_deductions.sql): the primary owner everything,
// anyone else what the primary owner opened for them
function comMe() {
  const primary = ST.R.commissions && (ST.COM.settings.owner ? ST.COM.settings.owner === ST.ME.id : true), a = ST.COM.access.find((x) => x.user === ST.ME.id);
  ST.COM.me = { primary, shares: primary || !!a?.shares, parts: primary || !!a?.parts };
}
async function comAct(fn, msg) {
  try { await fn(); if (msg) toast(msg); ST.COM = await db.loadCom(); if (ST.COM) comMe(); render(); }
  catch (e) { toast(errMsg(e), true); render(); }
}
async function comOpenFile(id) {
  try {
    const f = await db.comFile(id); if (!f) { toast("الملف مش موجود", true); return; }
    const bin = Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0)), url = URL.createObjectURL(new Blob([bin], { type: f.mime }));
    const a = document.createElement("a"); a.href = url; a.download = f.name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { toast(errMsg(e), true); }
}

// ---------------------------------------------------------------- "شوف شاشته" (admin preview, read-only)
async function startView(id) {
  const u = (ST.REAL ? [] : ST.S.users).find((x) => x.id === id);
  if (!u) return;
  const target = { id: u.id, email: u.email, roles: u.roles, code: u.code };
  if (!TABS.some(([, , f]) => f(rolesFor(target)))) { toast("الحساب ده لسه مالوش صلاحيات ولا مربوط بكود موظف، فمفيش حاجة يشوفها."); return; }
  ST.busy = true;
  let evalTeams = [];
  try { evalTeams = ((await db.loadEval(null))?.assignments || []).filter((a) => a.user === u.id).map((a) => a.team); } catch { /* evaluation not set up */ }
  ST.busy = false;
  ST.REAL = { ME: ST.ME, R: ST.R, tab: ST.tab };
  ST.VIEW = { ...target, name: u.name || (u.code && nameOf(u.code)) || "", evalTeams };
  ST.ME = target; ST.R = rolesFor(ST.ME);
  db.setReadOnly(true);
  ST.NOTIF = []; ST.notifSeen = null; ST.COMP = null; ST.CMT = {}; ST.LIVE = null; ST.QUIZ = null; ST.EV = null; ST.TODO_EMP = ""; ST.TODO_EDIT = 0; ST.tab = "";
  await refresh();
  await pollNotifications();
  window.scrollTo({ top: 0 });
  announce(`بتشوف البوابة زي ${ST.VIEW.name || ST.VIEW.email}`);
}
async function stopView() {
  if (!ST.REAL) return;
  ({ ME: ST.ME, R: ST.R } = ST.REAL); ST.tab = ST.REAL.tab;
  ST.VIEW = null; ST.REAL = null; ST.VSCOPE = null;
  db.setReadOnly(false);
  ST.NOTIF = []; ST.notifSeen = null; ST.COMP = null; ST.CMT = {}; ST.LIVE = null; ST.QUIZ = null; ST.EV = null; ST.TODO_EMP = ""; ST.TODO_EDIT = 0;
  await refresh();
  await pollNotifications();
  window.scrollTo({ top: 0 });
}

// ---------------------------------------------------------------- penalties and bonuses
function suggestStep(code, policyId, day) {
  const p = ST.S.policy.find((x) => String(x.id) === String(policyId)); if (!p || !p.steps.length || !code || !day) return null;
  const n = ST.S.actions.filter((a) => a.code === code && String(a.policyId) === String(policyId) && a.day.slice(0, 7) === day.slice(0, 7) && ["pending", "approved"].includes(a.status)).length;
  return { occ: n + 1, step: p.steps[Math.min(n, p.steps.length - 1)] };
}
export const stepText = (x) => (x.kind === "warning" ? "إنذار" : x.kind === "days" ? `${esc(x.value)} يوم` : `${esc(x.value)} جنيه`);

function badge() { const n = ST.S.perms.filter((p) => p.rawStatus === "pending" && canDecide(p)).length; return n ? `<span class="badge">${n}</span>` : ""; }
export const canDecide = (p) => ST.R.admin || decides(p.code);
export const staff = () => ST.S.employees.filter((e) => e.active !== false);

// ---------------------------------------------------------------- punching from the phone
async function punchLoad() {
  ST.PUNCH = await db.punchState().catch(() => null);
  if (!ST.PUNCH?.allowed) return;
  ST.PUNCH_LOCK = await P.hasLock();
  // the challenge is fetched ahead, so the tap goes straight to the phone's Face ID prompt
  if (ST.PUNCH.device?.status === "active" && ST.PUNCH_LOCK) ST.PUNCH_CH = await db.punchChallenge().then((c) => ({ ...c, at: Date.now() })).catch(() => null);
}
const punchSay = (m) => { ST.PUNCH_MSG = m; const el = $("#punchMsg"); if (el) el.textContent = tr(m); };
async function punchDo(what) {
  if (what === "consent") { try { await db.punchConsent(); ST.PUNCH_MSG = ""; await punchLoad(); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (what === "register") {
    try {
      punchSay("الموبايل هيطلب منك البصمة…");
      const k = await P.register(ST.PUNCH.rp_id || location.hostname, ST.ME.email || ST.ME.code, empName(empBy(ST.ME.code)));
      await db.punchRegister(k); ST.PUNCH_MSG = ""; toast("اتسجل الموبايل. مستني موافقة الإدارة"); await punchLoad(); render();
    } catch (e) { punchSay(punchErr(e)); }
    return;
  }
  const btn = $("[data-punch=go]"); if (btn?.disabled) return;
  if (btn) btn.disabled = true;
  try {
    if (!ST.PUNCH_CH || Date.now() - ST.PUNCH_CH.at > 100000) ST.PUNCH_CH = { ...(await db.punchChallenge()), at: Date.now() };
    punchSay("بص للموبايل…");
    const a = await P.assert(ST.PUNCH_CH); ST.PUNCH_CH = null;
    punchSay("باخد الصورة والموقع…");
    const cam = $("#punchCam"); if (cam) cam.hidden = false;
    const [photo, pos] = await Promise.all([P.selfie(cam || document.createElement("video")), locate()]);
    if (cam) cam.hidden = true;
    const r = await db.punchMobile(a, pos, photo);
    ST.PUNCH_MSG = `اتسجلت بصمتك ${to12(toMin(db.cairoTime(r.ts)))} · داخل المكتب`;
    toast("اتسجلت البصمة"); await refresh(); await punchLoad(); render();
  } catch (e) { ST.PUNCH_CH = null; punchSay(punchErr(e)); db.punchChallenge().then((c) => { ST.PUNCH_CH = { ...c, at: Date.now() }; }).catch(() => {}); }
  finally { const b2 = $("[data-punch=go]"); if (b2) b2.disabled = false; const cam = $("#punchCam"); if (cam) cam.hidden = true; }
}
// the browser's own refusals (the person cancelled, or blocked the camera) in plain words
function punchErr(e) {
  const n = e?.name || "";
  if (n === "NotAllowedError" && /camera|video|Permission|device/i.test(e.message || "")) return "اسمح للبوابة تستخدم الكاميرا من إعدادات المتصفح وجرب تاني.";
  if (n === "NotAllowedError" || n === "AbortError") return "البصمة ماكملتش. دوس تاني وبص للموبايل.";
  if (n === "NotFoundError" || n === "NotReadableError") return "الكاميرا مش متاحة. اقفل أي برنامج تاني بيستخدمها وجرب تاني.";
  if (n === "InvalidStateError") return "الموبايل ده متسجل قبل كده.";
  if (n === "SecurityError" || /unsupported phone/.test(e?.message || "")) return "الموبايل أو المتصفح ده مش بيدعم بصمة الموبايل.";
  return errMsg(e);
}

// minutes since a timestamp, in words
export function ago(ts) {
  if (!ts) return "لسه ما اتصلش";
  const m = Math.round((Date.now() - Date.parse(ts)) / 60000);
  return m < 2 ? "دلوقتي" : m < 60 ? `من ${m} دقيقة` : m < 1440 ? `من ${Math.round(m / 60)} ساعة` : `من ${Math.round(m / 1440)} يوم`;
}
// stale = a work day, after the shift start, and no word from the device for 30+ minutes
export function deviceStale(d) {
  const st = ST.E.st, td = today(), wd = new Date(td + "T12:00:00Z").getUTCDay();
  if (st.weekend.includes(wd) || (st.holidays || []).includes(td)) return false;
  if (toMin(nowHM()) < toMin(st.in || "09:00")) return false;
  // a device registered but never heard from is "waiting for setup", not an alarm
  return !!d.lastSeen && Date.now() - Date.parse(d.lastSeen) > 30 * 60000;
}

// freelancers are never paid here; someone marked as having left is paid up to the month they left
export const payRows = (ym) => ST.S.employees.filter((e) => !e.freelance && !(e.active === false && e.leftOn && e.leftOn.slice(0, 7) < ym && !ST.S.payroll?.[ym]?.[e.code])
  && (N0(e.salary) > 0 || ST.S.payroll?.[ym]?.[e.code])).map((e) => ST.E.payRow(e, ym));
// active staff who are left out of payroll only because no salary is entered yet
export const noSalary = (ym) => ST.S.employees.filter((e) => e.active !== false && !e.freelance && e.position !== "owner" && !N0(e.salary) && !ST.S.payroll?.[ym]?.[e.code]);
// "إنذار، 0.25 يوم، 200 جنيه" <-> [{kind:"warning"},{kind:"days",value:0.25},{kind:"amount",value:200}]
function parseSteps(t) {
  return String(t || "").split(/[,،\n]/).map((x) => x.trim()).filter(Boolean).map((x) => {
    if (/إنذار|انذار|لفت/.test(x)) return { kind: "warning" };
    const v = Number((x.match(/[\d.]+/) || [])[0]);
    if (!v) return null;
    return /جنيه|ج/.test(x) ? { kind: "amount", value: v } : { kind: "days", value: v };
  }).filter(Boolean);
}

// ---------------------------------------------------------------- csv
function saveCsv(name, rows) {
  const csv = "﻿" + rows.map((r) => r.map((c) => { c = String(c ?? ""); if (/^[=+\-@\t\r]/.test(c) && !/^[+-]?\d+([.,]\d+)?$/.test(c)) c = "'" + c; /* Excel would run a text cell starting with = + - @ as a formula */ return /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; }).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------------------------------------------------------------- settings writes
function settingsData() { const { ...d } = ST.E.st; return d; }
const saveSettings = (mut) => act(async () => { const d = settingsData(); mut(d); await db.saveSettings(d); }, "اتحفظ");

// ---------------------------------------------------------------- training: new hires without experience
export const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
export const quizOf = (videoId) => ST.TR.quizzes.find((q) => q.video === videoId);

// The prompt HR pastes into NotebookLM next to a training video.
export const NB_PROMPT = `انت مدرب مبيعات عقارية في شركة Everest Real Estate.
من الفيديو ده بس، اكتب 10 أسئلة اختيار من متعدد بالعامية المصرية لموظف مبيعات جديد، تقيس فهمه للمعلومات المهمة (المشروع، الأسعار، المساحات، أنظمة السداد، طريقة الكلام مع العميل).
القواعد:
- كل سؤال ليه 4 اختيارات، واحد بس صح، والاختيارات الغلط تكون منطقية.
- متكتبش أي سؤال إجابته مش موجودة في الفيديو.
- اكتب بالشكل ده بالظبط ومن غير أي كلام زيادة:

س1: نص السؤال
أ) اختيار
ب) اختيار
ج) اختيار
د) اختيار
الإجابة: ب
السبب: جملة قصيرة من الفيديو بتوضح ليه

وبعد الأسئلة اكتب سطر يبدأ بـ "ملخص:" فيه ملخص الفيديو في 3 جمل.`;
const LETTERS = { "أ": 0, "ا": 0, "إ": 0, "ب": 1, "ج": 2, "د": 3, "ه": 4, "هـ": 4, a: 0, b: 1, c: 2, d: 3, e: 4 };
// Reads NotebookLM's answer in the format above. Returns {questions, summary, errors}.
function parseQuiz(text) {
  const lines = String(text).replace(/\r/g, "").split("\n").map((l) => l.replace(/^[\s*#>-]+|[*]+/g, "").trim()).filter(Boolean);
  const qs = [], errors = []; let cur = null, summary = "";
  const qRe = /^(?:س|سؤال|q)\s*\d+\s*[:.)\-–]\s*(.+)$/i, oRe = /^([أاإبجدهـa-e])\s*[)\-.:]\s*(.+)$/i, aRe = /^(?:الإجابة|الاجابة|الإجابة الصحيحة|answer)\s*[:：]\s*\(?([أاإبجدهـa-e])/i, wRe = /^(?:السبب|التوضيح|why)\s*[:：]\s*(.+)$/i;
  for (const l of lines) {
    let m;
    if ((m = l.match(/^ملخص\s*[:：]\s*(.*)$/))) { summary = m[1]; cur = null; continue; }
    if ((m = l.match(qRe))) { cur = { q: m[1], options: [], answer: -1, why: "" }; qs.push(cur); continue; }
    if (!cur) { if (summary) summary += " " + l; continue; }
    if ((m = l.match(aRe))) { cur.answer = LETTERS[m[1].toLowerCase()] ?? -1; continue; }
    if ((m = l.match(wRe))) { cur.why = m[1]; continue; }
    if ((m = l.match(oRe)) && cur.answer < 0) { cur.options.push(m[2]); continue; }
    if (cur.why) cur.why += " " + l;
  }
  qs.forEach((q, i) => {
    if (q.options.length < 2) errors.push(`السؤال ${i + 1}: الاختيارات ناقصة`);
    if (q.answer < 0 || q.answer >= q.options.length) errors.push(`السؤال ${i + 1}: الإجابة الصح مش واضحة`);
  });
  if (!qs.length) errors.push("مالقيتش أسئلة. اتأكد إن كل سؤال بيبدأ بـ (س1:)");
  return { questions: qs, summary: summary.trim(), errors };
}
async function startQuiz(id) {
  try {
    const data = await db.quizGet(id);
    ST.QUIZ = { id, code: ST.ME.code, data, answers: {}, result: null, deadline: Date.now() + data.minutes * 60000 };
    clearInterval(ST.quizTimer);
    ST.quizTimer = setInterval(() => {
      if (!ST.QUIZ || ST.QUIZ.result) { clearInterval(ST.quizTimer); return; }
      const secs = Math.max(0, Math.round((ST.QUIZ.deadline - Date.now()) / 1000));
      const el = document.querySelector("[data-quizclock]"); if (el) el.textContent = `${fmtMin(Math.floor(secs / 60))}:${String(secs % 60).padStart(2, "0")}`;
      if (!secs) submitQuiz(true);
    }, 1000);
    render(); $("#quizCard")?.scrollIntoView({ block: "start" }); $("#quizForm input")?.focus();
  } catch (e) { toast(/no attempts/.test(e.message) ? "خلصت محاولاتك" : errMsg(e), true); }
}
async function submitQuiz(timeUp) {
  if (!ST.QUIZ || ST.QUIZ.result || ST.QUIZ.sending) return;
  const n = ST.QUIZ.data.questions.length;
  if (!timeUp && Object.keys(ST.QUIZ.answers).length < n && !(await ask("فيه أسئلة مجاوبتش عليها", "الأسئلة الفاضية بتتحسب غلط. تسلّم كده؟", "سلّم"))) return;
  ST.QUIZ.sending = true;
  try {
    ST.QUIZ.result = await db.quizSubmit(ST.QUIZ.id, Array.from({ length: n }, (_, i) => ST.QUIZ.answers[i] ?? null));
    clearInterval(ST.quizTimer);
    ST.TR = await db.loadTraining(ST.R);
    render(); $("#quizCard [role=status]")?.focus(); announce(`نتيجتك ${ST.QUIZ.result.score}%`);
    if (timeUp) toast("الوقت خلص واتسلمت الإجابات");
  } catch (e) { toast(errMsg(e), true); } finally { if (ST.QUIZ) ST.QUIZ.sending = false; }
}
export const APPLY_URL = new URL("apply.html", location.href).href;
export const cairoParts = (iso) => {
  const d = new Date(iso), z = { timeZone: "Africa/Cairo" };
  return { day: d.toLocaleDateString("ar-EG-u-nu-latn", { ...z, weekday: "long", day: "numeric", month: "long" }),
    time: d.toLocaleTimeString("ar-EG-u-nu-latn", { ...z, hour: "numeric", minute: "2-digit" }),
    ymd: d.toLocaleDateString("en-CA", z), hm: d.toLocaleTimeString("en-GB", { ...z, hour: "2-digit", minute: "2-digit" }) };
};
// a Cairo wall-clock day and time as an instant (handles summer time)
function cairoTime(day, hm) {
  const guess = Date.parse(`${day}T${hm}:00Z`); if (Number.isNaN(guess)) return new Date(NaN);
  const shown = cairoParts(new Date(guess).toISOString()), back = Date.parse(`${shown.ymd}T${shown.hm}:00Z`);
  return new Date(guess - (back - guess));
}
async function downloadCv(id) {
  try {
    const f = await db.appCv(id); if (!f) { toast("مفيش CV للطلب ده", true); return; }
    const bin = Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bin], { type: f.mime }));
    const a = document.createElement("a"); a.href = url; a.download = f.name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { toast(errMsg(e), true); }
}

// ---------------------------------------------------------------- CRM (neon/012_crm.sql)
export const SOURCES_CRM = [["whatsapp", "واتساب"], ["call", "مكالمة واردة"], ["walkin", "زيارة للمكتب"], ["referral", "ترشيح"], ["landing", "صفحة إنزال"], ["facebook", "فيسبوك"], ["excel", "ملف Excel"], ["manual", "يدوي"], ["other", "أخرى"]];
export const hm = (ms) => { const m = Math.max(0, Math.round(Math.abs(ms) / 60000)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
// "\t"-separated rows pasted from Excel -> import rows
function parseLeadRows(text) {
  const src = new Map(SOURCES_CRM.flatMap(([k, l]) => [[k, k], [l, k]]));
  return text.split(/\r?\n/).map((l) => l.split(/\t|,(?=\S)/).map((x) => x.trim())).filter((c) => c.some(Boolean))
    .map(([name, phone, source, campaign, project, owner, notes]) => ({ name, phone, source: src.get(source) || (source ? "other" : "excel"), campaign, project, owner, notes }));
}
export const entryOf = (code, week, cat) => ST.EV?.entries.find((x) => x.code === code && x.week === week && x.cat === cat);
export const thisFriday = () => { const t = today(); const dow = new Date(t + "T12:00:00Z").getUTCDay(); return addDays(t, -((dow - 5 + 7) % 7)); };

async function evalLoad() {
  try { ST.EV = await db.loadEval(ST.EWDAY); if (ST.VSCOPE) ST.EV = scopeEval(ST.VIEW, ST.EV, ST.S, ST.VSCOPE); ST.EVOPEN = ST.EV ? await db.evalOpen(ST.EV.week.id) : false; } catch (e) { ST.EV = null; if (db.evalReady) toast(errMsg(e), true); }
}

// ---------------------------------------------------------------- events
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button"); if (!t || ST.busy) return;
  const d = t.dataset;
  if (d.payEye !== undefined) { ST.SHOW_PAY = !ST.SHOW_PAY; render(); return; }
  if (d.bdayHide !== undefined) { try { localStorage.setItem(bdayKey(), "1"); } catch { /* storage blocked */ } render(); return; }
  if (d.ns) { ST.NSOPEN = d.ns; ST.NSWA = null; render(); $("#nsPanel")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (d.nsclose !== undefined) { ST.NSOPEN = ""; ST.NSWA = null; render(); return; }
  if (d.nsr) { act(async () => { await db.unknownRestore(d.nsr); }, "رجع للقايمة"); return; }
  if (d.nsx) { if (await ask(`تشيل الكود ${d.nsx} من القايمة؟`, "استخدمها لكود مش موظف (كود تجربة مثلاً). مش هتظهر القايمة دي تاني للكود ده.", "شيله")) act(async () => { await db.newStaffDismiss(d.nsx); if (ST.NSOPEN === d.nsx) ST.NSOPEN = ""; }, "اتشال من القايمة"); return; }
  if (d.nswa) { try { await nsWhatsApp(d.nswa); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (d.nscopy !== undefined) { try { await navigator.clipboard.writeText(ST.NSWA.text); toast("اتنسخت الرسالة"); } catch { toast("مقدرتش أنسخ. افتح واتساب من الزرار", true); } return; }
  if (d.alertx !== undefined) { $("#alertBar")?.remove(); return; }
  if (d.bsave) {
    const s = document.querySelector(`[data-bstart="${d.bsave}"]`)?.value, e = document.querySelector(`[data-bend="${d.bsave}"]`)?.value;
    if (!s || !e) { toast("اكتب بداية ونهاية البريك", true); return; }
    if (toMin(e) <= toMin(s)) { toast("نهاية البريك لازم تكون بعد بدايته", true); return; }
    act(async () => { await db.breakSet(Number(d.bsave), s, e); }, "اتحفظ بريك الفريق"); return;
  }
  if (d.push) {
    if (ST.PUSHBUSY) return;
    ST.PUSHBUSY = true; render();
    try {
      if (d.push === "on") { await enablePush(); toast("التنبيهات اتفعلت على الموبايل ده"); }
      else if (d.push === "off") { await disablePush(); toast("التنبيهات اتوقفت على الموبايل ده"); }
      else if (await testPush()) toast("بعتنا تنبيه تجريبي. اسحب شريط الإشعارات من فوق لو ما ظهرش قدامك.");
      else toast("الموبايل مخفّي التنبيه. فعّل إشعارات Chrome والتطبيق من إعدادات الموبايل وشيل وضع عدم الإزعاج.", true);
    } catch (e) { toast(errMsg(e), true); }
    ST.PUSH = await pushState(); ST.PUSHBUSY = false; render(); return;
  }
  if (d.bclear) { act(async () => { await db.breakClear(Number(d.bclear)); }, "اتمسح بريك الفريق"); return; }
  if (d.pf) { await profileOpen(d.pf); render(); return; }
  if (d.pimg) { try { ST.PROFIMG[d.pimg] = (await db.profileImage(...d.pimg.split("|"))) || ""; } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (d.tour) { tourStep(d.tour); return; }
  if (d.tab || d.go) {
    const sheet = $("#moreSheet"); sheetClose(sheet);
    await go(d.tab || d.go);
    if (d.tab) $("#main").focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    return;
  }
  if (d.person) { ST.ORG_SEL = ST.ORG_SEL === d.person ? "" : d.person; ST.ORG_UNIT = 0; render(); $("#orgPanel")?.scrollIntoView({ block: "nearest" }); $("#personForm select")?.focus(); return; }
  if (d.unit && !t.closest("form")) { ST.ORG_UNIT = Number(d.unit); ST.ORG_SEL = ""; render(); $("#orgPanel")?.scrollIntoView({ block: "nearest" }); $("#unitForm input")?.focus(); return; }
  if (t.id === "unitNew") { ST.ORG_UNIT = "new"; ST.ORG_SEL = ""; render(); $("#unitForm input")?.focus(); return; }
  if (t.id === "orgClose") { ST.ORG_SEL = ""; ST.ORG_UNIT = 0; render(); return; }
  if (d.comimport) {
    if (d.comimport === "cancel") { ST.COM_IMP = null; render(); return; }
    const x = ST.COM_IMP; if (!x?.rows) return;
    await comAct(async () => { const r = await db.comImport(x.rows, true, !!x.paid); if (!r.applied) throw new Error(r.errors?.[0]?.msg || "import failed"); ST.COM_IMP = null; }, `اتنقل الدفتر: ${x.res.new} صفقة جديدة و${x.res.update} اتملا فيها الفاضي`);
    return;
  }
  if (d.comv) { ST.COMV = d.comv; ST.COM_DEAL = 0; render(); return; }
  if (d.comdtab) { ST.COM_DTAB = d.comdtab; render(); return; }
  if (d.comdeal != null) { ST.COM_DTAB = "deal"; ST.COM_DEAL = d.comdeal === "new" ? "new" : Number(d.comdeal); ST.COMV = "deals"; render(); window.scrollTo({ top: 0 }); return; }
  if (d.copy) { try { await navigator.clipboard.writeText(d.copy); toast("اتنسخ"); } catch { toast(d.copy); } return; }
  if (d.comfile) { comOpenFile(Number(d.comfile)); return; }
  if (d.comperson != null) { ST.COM_PERSON = ST.COM_PERSON === d.comperson ? "" : d.comperson; render(); return; }
  if (d.comstep) {
    const [id, f] = d.comstep.split("|"), msg = { claim: "اتسجلت المطالبة", sent: "اتسجلت الفاتورة", collected: "اتسجل التحصيل، ونصيب الموظفين اتضاف للمستحقات" }[f];
    if (f === "collected" && !(await ask("الدفعة دي اتحصّلت؟", "نصيب كل موظف منها هيتحسب ويروح للمستحقات مستني اعتمادك.", "أيوه اتحصّلت"))) return;
    await comAct(() => db.comPartStep(Number(id), f, today()), msg); return;
  }
  if (d.compartdel) { if (await ask("تمسح الدفعة دي؟", "", "امسحها", true)) await comAct(() => db.comDropPart(Number(d.compartdel)), "اتمسحت الدفعة"); return; }
  if (d.comsharedel) { await comAct(() => db.comDropShare(Number(d.comsharedel)), "اتشال من الصفقة"); return; }
  if (d.combulk) {
    const ids = [...ST.COM_SEL], k = d.combulk;
    await comAct(async () => { if (k === "approve") await db.comApprove(ids); else await db.comPublish(ids, k === "publish"); ST.COM_SEL.clear(); },
      { approve: "اتعتمدت", publish: "بقت ظاهرة للموظف، وجاله إشعار من غير المبلغ", hide: "اتخفت عن الموظف" }[k]);
    return;
  }
  if (d.posdel) { const k = d.posdel; if (await ask(`تمسح منصب (${posOf(k)?.title})؟`, "محدش في المنصب ده دلوقتي.", "امسحه", true)) await orgAct(() => db.dropOrgPosition(k), "اتمسح المنصب", true); return; }
  if (d.apply) { const k = d.apply; await orgAct(async () => { const n = await db.applyTemplate(k); ST.ORG_DIRTY.delete(k); toast(`اتطبق قالب (${posOf(k)?.title}) على ${n} ${n === 1 ? "حساب" : "حسابات"}`); }, null, true); return; }
  if (d.punch) { punchDo(d.punch); return; }
  if (d.pdev) {
    const [id, status] = d.pdev.split("|"), dv = ST.PDEV?.find((x) => String(x.id) === id);
    if (status === "revoked" && !(await ask(dv?.status === "pending" ? "ترفض الموبايل ده؟" : "توقّف بصمة الموبايل على الموبايل ده؟", `${dv?.name || ""} · ${dv?.label || ""}`, dv?.status === "pending" ? "ارفض" : "وقّفه", true))) return;
    try { await db.punchDeviceSet(Number(id), status); ST.PDEV = await db.punchDevices().catch(() => null); toast(status === "active" ? "اتوافق على الموبايل ووصل للموظف إشعار" : "اتوقف الموبايل"); } catch (e) { toast(errMsg(e), true); }
    render(); return;
  }
  if (d.pphoto) { try { ST.PPHOTO[d.pphoto] = await db.punchPhoto(Number(d.pphoto)); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (d.nopunch) {
    const [code, choice] = d.nopunch.split("|"), who = empName(empBy(code)) || code;
    const Q = { left: [`${who} ساب الشغل؟`, "حسابه هيتقفل على طول ومش هيتحسب في الحضور. مرتب الشهر ده بيفضل، ومن الشهر الجاي مش هيظهر في المرتبات. بياناته بتفضل، ولو رجع علّمه (شغال) تاني من صفحة الموظفين.", "أيوه ساب", true],
      freelance: [`${who} فريلانس؟`, "هيتشال من الحضور والغياب والمرتبات، وحسابه يفضل شغال: يستلم ليدز ويشوف عمولاته ومهامه.", "أيوه فريلانس", false],
      exempt: [`${who} معفى من البصمة؟`, "مش هيتحسب عليه غياب ولا تأخير، وبيفضل في المرتبات عادي.", "أيوه معفى", false] }[choice];
    if (!Q || !(await ask(...Q))) return;
    act(async () => { await db.markNoPunch(code, choice, choice === "left" ? ((ST.NOPUNCH || []).find((x) => x.code === code)?.last_punch || "").slice(0, 10) || null : null); ST.NOPUNCH = await db.noPunch().catch(() => null); }, { left: "اتعلّم إنه ساب الشغل", freelance: "اتعلّم فريلانس", exempt: "اتعلّم معفى من البصمة" }[choice], true);
    return;
  }
  if (d.devdel) { if (await ask("تشيل الجهاز ده من البوابة؟", d.devdel, "شيله", true)) { try { await db.deviceRemove(d.devdel); ST.DEV = await db.deviceStatus(); toast("اتشال الجهاز"); } catch (e) { toast(errMsg(e), true); } render(); } return; }
  if (d.viewas) { await startView(d.viewas); return; }
  if (t.id === "viewExit") { await stopView(); return; }
  if (d.todoemp) { ST.TODO_EMP = ST.TODO_EMP === d.todoemp ? "" : d.todoemp; ST.TODO_EDIT = 0; render(); return; }
  if (d.todoedit != null) { ST.TODO_EDIT = Number(d.todoedit); render(); if (ST.TODO_EDIT) $(`#todoEdit${ST.TODO_EDIT} [name=title]`)?.focus(); return; }
  if (d.todocancel) { const x = ST.TODO.find((y) => y.id === Number(d.todocancel)); if (x && (await ask("تشيل المهمة دي؟", x.title, "شيلها", true))) await act(() => db.todoCancel(x.id), "اتشالت المهمة"); return; }
  if (t.id === "moreBtn") { sheetOpen($("#moreSheet")); $("#moreSheet .nav-item")?.focus(); return; }
  if (t.id === "menuBtn") { toggleMenu(); return; }
  if (d.themeSet) { setTheme(d.themeSet); return; }
  if (d.langSet) { if (d.langSet !== LANG) setLang(d.langSet); return; }
  if (d.tip != null) { const box = $("#calTip"); if (box) box.textContent = d.tip; return; }
  if (t.id === "pwToggle") { const i = $("#loginForm [name=password]"), on = i.type === "password"; i.type = on ? "text" : "password"; $("#loginForm [name=password2]").type = i.type; t.setAttribute("aria-pressed", String(on)); t.setAttribute("aria-label", on ? "إخفاء الباسورد" : "إظهار الباسورد"); t.innerHTML = icon(on ? "eye-off" : "eye"); return; }
  if (t.id === "loadComp") { t.disabled = true; t.textContent = "جاري التحميل…"; try { await loadComparison(); } catch (e) { toast(errMsg(e), true); ST.COMP = null; } render(); return; }
  if (t.id === "liveNow") { loadLive(); return; }
  if (t.id === "loadAudit") { try { ST.AUDIT = await db.audit(200); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (t.id === "invCopy") { navigator.clipboard?.writeText($("#invMsg").value).then(() => toast("اتنسخت")); return; }
  if (t.id === "setOffice") {
    t.disabled = true;
    try { const p = await locate(); saveSettings((s) => { s.office = { ...(s.office || {}), lat: p.lat, lng: p.lng, radius: s.office?.radius || 150 }; }); }
    catch (e) { toast(e.message, true); t.disabled = false; }
    return;
  }
  if (d.hirecancel) { ST.HIRE = null; render(); return; }
  if (t.id === "leadAddToggle") { ST.CRM_ADD = !ST.CRM_ADD; render(); if (ST.CRM_ADD) $("#leadAddForm [name=name]")?.focus(); return; }
  if (d.leadlog) { ST.LEAD_LOG = ST.LEAD_LOG === Number(d.leadlog) ? 0 : Number(d.leadlog); render(); $("#leadLogForm [name=result]")?.focus(); return; }
  if (d.lead) {
    const id = Number(d.lead); ST.LEAD = ST.LEAD === id ? 0 : id; render();
    if (ST.LEAD) { ST.LEAD_ACTS = { id, rows: await db.crmActivities(id).catch(() => []) }; render(); }
    return;
  }
  if (d.nx) { const i = t.closest("form")?.next; if (i) i.value = d.nx; return; }
  if (d.assign) { act(() => db.crmAssign(Number(d.assign), d.to), `اتوزع على ${nameOf(d.to)}`); return; }
  if (d.leadclose) { const r = prompt("ليه هتقفل الليد ده؟ (مكرر، رقم غلط، مش مناسب...)"); if (r && r.trim().length >= 3) act(() => db.crmClose(Number(d.leadclose), r.trim()), "اتقفل"); return; }
  if (d.appcv) { downloadCv(d.appcv); return; }
  if (d.rlevel) { ST.RLEVEL = d.rlevel; ST.SR = null; render(); if (d.rlevel === "sales") { await beforeTab(); render(); } return; }
  if (d.srmode) { ST.SR_MODE = d.srmode; await beforeTab(); render(); return; }
  if (t.id === "repPrint") { window.print(); return; }
  if (d.ewk) { ST.EWDAY = d.ewk === "now" ? "" : addDays(ST.EV.week.starts_on, Number(d.ewk)); if (ST.EWDAY && ST.EWDAY >= thisFriday()) ST.EWDAY = ""; await evalLoad(); render(); return; }
  if (d.ereopen) { if (await ask("تفتح الأسبوع ده 48 ساعة؟", "المقيمين هيقدروا يعدلوا تقييماته لحد ما المدة تخلص.", "افتحه")) { try { await db.evalReopen(Number(d.ereopen)); await evalLoad(); render(); toast("الأسبوع اتفتح 48 ساعة"); } catch (e) { toast(errMsg(e), true); } } return; }
  if (d.eremind) { try { const n = await db.evalRemind(Number(d.eremind)); toast(n ? `اتبعت تذكير لـ ${n}` : "كله مخلّص، مفيش حد يتفكّر"); } catch (e) { toast(errMsg(e), true); } return; }
  if (d.rate) {
    const [code, cat, n] = d.rate.split("|"), w = ST.EV.week.id, old = entryOf(code, w, cat), rating = Number(n);
    const note = old?.note || "", next = old?.rating === rating ? null : rating;
    ST.EV.entries = ST.EV.entries.filter((x) => !(x.code === code && x.week === w && x.cat === cat));
    if (next) ST.EV.entries.push({ code, week: w, cat, rating: next, note, at: new Date().toISOString() });
    render();
    try { await db.evalSave(code, w, cat, next, note); } catch (e) { toast(/locked/.test(e.message) ? "الأسبوع اتقفل" : errMsg(e), true); await evalLoad(); render(); }
    return;
  }
  if (d.app) { ST.APP = d.app; render(); window.scrollTo({ top: 0 }); $("#main h2")?.focus?.(); return; }
  if (d.appback) { ST.APP = null; render(); return; }
  if (d.rst) { ST.RF.status = ST.RF.status === d.rst ? "" : d.rst; ST.APP = null; render(); return; }
  if (t.id === "applyCopy") { navigator.clipboard?.writeText(APPLY_URL).then(() => toast("اتنسخ اللينك")); return; }
  if (t.id === "appPrint") { window.print(); return; }
  if (d.apphire) {
    const a = ST.REC.apps.find((x) => x.id === d.apphire);
    ST.HIRE = { id: a.id, name: a.nameAr ?? a.name, nameEn: a.nameEn || "", position: a.position.replace(/^أخرى: /, ""), auto: a.auto, interview: a.interview, decision: a.decision || "-" };
    ST.APP = null; await go("emp"); $("#empCard")?.scrollIntoView({ block: "start" }); $("#empForm [name=code]")?.focus();
    return;
  }
  if (t.id === "nbCopy") { navigator.clipboard?.writeText(NB_PROMPT).then(() => toast("اتنسخ البرومبت")); return; }
  if (d.watch) { act(() => db.markWatched(ST.ME.code, Number(d.watch)), "اتسجل إنك شفت الفيديو"); return; }
  if (d.quiz) { startQuiz(Number(d.quiz)); return; }
  if (d.quizclose) { if (!ST.QUIZ.result && !(await ask("تلغي الاختبار؟", "المحاولة مش هتتحسب طالما ماسلمتش.", "إلغاء الاختبار", true))) return; clearInterval(ST.quizTimer); ST.QUIZ = null; render(); return; }
  if (d.qzprev) { const text = $(`#qzText${d.qzprev}`).value; ST.PREVIEW = { video: Number(d.qzprev), text, ...parseQuiz(text) }; render(); return; }
  if (d.qzsave) {
    const pv = ST.PREVIEW, q = quizOf(pv.video), v = ST.TR.videos.find((x) => x.id === pv.video);
    act(async () => { await db.saveQuiz(pv.video, { questions: pv.questions, pass: q?.pass || 70, attempts: q?.attempts || 2, minutes: q?.minutes || Math.max(5, pv.questions.length * 1.5 | 0) }); if (pv.summary && !v.summary) await db.updateVideo(pv.video, { summary: pv.summary }); ST.PREVIEW = null; }, "اتحفظ الاختبار");
    return;
  }
  if (d.qzdel) { if (await ask("تحذف الاختبار ده؟", "نتايج المحاولات القديمة هتتمسح معاه.", "حذف", true)) act(() => db.deleteQuiz(Number(d.qzdel)), "اتحذف الاختبار"); return; }
  if (d.viddel) { if (await ask("تحذف الفيديو ده؟", "الاختبار ونتايجه هيتمسحوا معاه. لو عايز تخفيه بس، شيل علامة (ظاهر للمتدربين).", "حذف", true)) act(() => db.deleteVideo(Number(d.viddel)), "اتحذف الفيديو"); return; }
  if (t.id === "tplSave") {
    const parse = (txt, pre) => txt.split("\n").map((l) => l.trim()).filter(Boolean).map((l, i) => { const text = l.replace(/^نص\s*[:：]\s*/, ""); return { id: `${pre}${i + 1}`, text, type: text === l ? "scale" : "text" }; });
    const self = parse($("#tplSelf").value, "s"), mentor = parse($("#tplMentor").value, "m");
    if (!self.some((q) => q.type === "scale") || !mentor.some((q) => q.type === "scale")) { toast("كل استبيان محتاج سؤال تقييم واحد على الأقل", true); return; }
    act(async () => { await db.saveTemplate("self", self); await db.saveTemplate("mentor", mentor); }, "اتحفظت الأسئلة");
    return;
  }
  if (d.ack) { act(() => db.ackAction(Number(d.ack)), "تمام، اتسجل إنك اطلعت"); return; }
  if (d.obj) { const v = document.querySelector(`[data-objt="${d.obj}"]`)?.value.trim(); if (!v) { toast("اكتب سبب التظلم الأول", true); return; } act(() => db.ackAction(Number(d.obj), v), "اتبعت التظلم للإدارة"); return; }
  if (d.adec) { const note = document.querySelector(`[data-anote="${d.adec}"]`)?.value || ""; act(() => db.decideAction(Number(d.adec), d.s, note), d.s === "approved" ? "اتعتمد ووصل للموظف" : "اتسجل"); return; }
  if (d.mdec) { const note = document.querySelector(`[data-mnote="${d.mdec}"]`)?.value || ""; act(async () => { await db.decideMeeting(Number(d.mdec), d.s, note); ST.LIVE = null; }, d.s === "معتمد" ? "اتعتمد الاجتماع" : "اترفض الاجتماع"); return; }
  if (d.chkdel) { act(() => db.deleteCheckin(Number(d.chkdel)), "اتلغى التسجيل"); return; }
  if (d.mymdel) { act(() => db.deleteMeeting(Number(d.mymdel)), "اتسحب الاجتماع"); return; }
  if (d.poldel) { if (await ask("تحذف البند ده من اللائحة؟", "الجزاءات اللي اتسجلت عليه قبل كده هتفضل موجودة.", "حذف", true)) act(() => db.deletePolicy(Number(d.poldel)), "اتحذف البند"); return; }
  if (d.emp) { ST.dailyEmp = d.emp; ST.tab = "daily"; render(); return; }
  if (d.payf) { ST.payFilter = d.payf; render(); return; }
  if (t.id === "diag") {
    const box = $("#diagOut"); box.textContent = "جاري الفحص…";
    const rows = await db.diagnose(ST.S.meta.month);
    let g = ST.GLITCH; try { g ||= JSON.parse(sessionStorage.getItem("hr-glitch") || "null"); } catch { /* storage blocked */ }
    if (g) rows.push(["أول تحميل كان ناقص", JSON.stringify(g).slice(0, 1500)]);
    rows.push(["طلبات وصلت من غير تسجيل الدخول واتعادت", String(db.GLITCH_N)]);
    rows.push(["التوظيف في الصفحة", ST.REC ? `${ST.REC.apps.length} طلب، الجداول ${db.recruitReady ? "ظاهرة" : "مش ظاهرة"}` : "مش محمّل"]);
    rows.push(["محمّل في الصفحة", `موظفين ${ST.S.employees.length}، أكواد ليها بصمات ${Object.keys(ST.S.punches).length}، آخر يوم ${ST.LAST || "-"}، الشهور ${ST.MONTHS.join(",") || "-"}`]);
    box.innerHTML = `<div class="tbl flat"><table><tbody>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td class="wrap" dir="auto">${esc(v)}</td></tr>`).join("")}</tbody></table></div>`;
    return;
  }
  if (t.id === "refresh") { closeMenu(); ST.LAST = await db.lastPunchDay().catch(() => ST.LAST); await refresh(); toast("البيانات اتحدثت"); return; }
  if (t.id === "pwOpen") { closeMenu(); $("#pwMsg").textContent = ""; $("#pwForm").reset(); $("#pwDlg").showModal(); return; }
  if (t.id === "pwCancel") { $("#pwDlg").close(); return; }
  if (t.id === "forgotLink") { const em = $("#loginForm [name=email]").value.trim(); loginPanel("forgot"); if (em) $("#forgotForm [name=email]").value = em; return; }
  if (d.panel) { loginPanel(d.panel); return; }
  if (d.userreset) {
    const u = ST.S.users.find((x) => x.id === d.userreset); if (!u?.email) return;
    if (!(await ask("إرسال رابط تغيير الباسورد", `هيتبعت رابط على ${u.email}. الموظف هو اللي يختار الباسورد الجديد، وإنت مش بتشوفه.`, "ابعت الرابط"))) return;
    try { await db.requestReset(u.email); toast(`اتبعت الرابط على ${u.email}`); } catch (e) { toast(resetErr(e), true); }
    return;
  }
  if (d.userrelease) {
    const u = ST.S.users.find((x) => x.id === d.userrelease); if (!u?.code) return;
    if (!(await ask("حساب جديد للموظف", `الحساب القديم (${u.email}) هيتفصل عن ${nameOf(u.code)} ومش هيبقى ليه أي صلاحيات. وهتعمل كود تفعيل جديد يعمل بيه الموظف حساب بإيميل تاني، بنفس الصلاحيات.`, "اعمل كود جديد", true))) return;
    act(async () => {
      const old = await db.releaseAccount(u.id);
      const ok = old.roles.filter((r) => !["commissions"].includes(r)), dropped = old.roles.length - ok.length;
      const token = await db.createInvite(old.code, ok); ST.INVITE = { code: old.code, token };
      if (dropped) toast("صلاحية العمولات لازم يرجّعها مسؤول العمولات بنفسه.");
    }, "الكود الجديد جاهز في أول (دخول الموظفين)");
    return;
  }
  if (t.id === "logout" || t.id === "logout2") { await db.signOut(); location.reload(); return; }
  if (t.id === "claim") { try { const ok = await db.claimAdmin(); if (ok) location.reload(); else toast("فيه مدير نظام بالفعل. اطلب منه يفعّل حسابك.", true); } catch (e) { toast(errMsg(e), true); } return; }
  if (d.decide) { const note = document.querySelector(`[data-dnote="${d.decide}"]`)?.value || ""; act(() => db.decideRequest(Number(d.decide), d.s, note), d.s === "معتمد" ? "اتوافق على الطلب" : d.s === "مرفوض" ? "اترفض الطلب" : "رجع للمراجعة"); return; }
  if (d.rdel) { act(() => db.deleteRequest(Number(d.rdel)), "اتسحب الطلب"); return; }
  if (d.mdel) { act(() => db.deleteMeeting(Number(d.mdel)), "اتحذف"); return; }
  if (d.teamdel) { act(() => db.deleteTeam(Number(d.teamdel)), "اتحذف الفريق"); return; }
  if (d.userdel) { act(() => db.deleteUser(d.userdel), "اتحذف المستخدم"); return; }
  if (d.tadd) { saveSettings((s) => { const a = s[d.tadd]; a.push([(a.at(-1)?.[0] || 0) + 30, (a.at(-1)?.[1] || 0) + 0.25]); }); return; }
  if (d.tdel) { saveSettings((s) => s[d.tdel].splice(Number(d.i), 1)); return; }
  if (d.hdel) { saveSettings((s) => { s.holidays = (s.holidays || []).filter((h) => h !== d.hdel); }); return; }
  if (t.id === "hAdd") { const v = $("#hNew").value; if (v) saveSettings((s) => { s.holidays = [...new Set([...(s.holidays || []), v])]; }); return; }
  const ym = ST.S?.meta.month;
  if (t.id === "exportSum") { saveCsv(`ملخص-الحضور-${ym}.csv`, [["الكود", "الاسم", "أيام العمل", "حضور", "غياب", "إجازات", "مرات التأخير", "دقائق التأخير", "انصراف مبكر", "بصمة ناقصة", "ساعات الأذونات", "اجتماعات", "الالتزام %", "أيام الخصم"], ...staff().map((e) => { const s = ST.E.summary(e, ym); return [e.code, empName(e), s.req, s.pres, s.abs, s.lv, s.latec, s.latem, s.earlyc, s.miss, n2(s.permH), s.meetC, s.commit == null ? "" : Math.round(s.commit * 100), n2(s.ddays)]; })]); return; }
  if (t.id === "exportDaily") { const e = empBy(ST.dailyEmp), s = ST.E.summary(e, ym); saveCsv(`حضور-${e.code}-${ym}.csv`, [["التاريخ", "اليوم", "أول بصمة", "آخر بصمة", "تأخير", "انصراف مبكر", "الحالة", "الخصم"], ...s.rows.map((r) => [r.d, DAYS[r.w], fmtMin(r.pin), fmtMin(r.pout), r.nlate ?? "", r.nearly ?? "", r.status, r.fin])]); return; }
  if (t.id === "exportPay") { saveCsv(`مرتبات-${ym}.csv`, [["الكود", "الاسم", "الاسم بالكامل", "الوظيفة", "الراتب", "عمولات", "مردودات", "منح النظام", "الاستحقاقات", "أيام الخصم", "خصم التأخير", "إدارية", "خصم أيام", "لائحة", "سلف", "جزاءات النظام", "الاستقطاعات", "الصافي", "طريقة الصرف", "رقم الحساب", "ملاحظة"], ...payRows(ym).map((r) => [r.e.code, empName(r.e), r.e.fullName, r.e.job, r.sal, N0(r.p.commission), N0(r.p.ret), Math.round(r.bonus), Math.round(r.earn), n2(r.days), Math.round(r.late), N0(r.p.adminDed), N0(r.p.daysDed), N0(r.p.regDed), N0(r.p.advance), Math.round(r.pen), Math.round(r.ded), r.rnd, r.method === "bank" ? "بنك" : "نقدي", r.e.account, r.p.note || ""])]); return; }
  if (t.id === "empExport") {
    const docs = ST.R.admin || ST.R.emp_docs;
    const [phones, unk] = docs ? await Promise.all([db.profilesPhones().catch(() => ({})), db.unknownPunches().catch(() => [])]) : [{}, []];
    const { blob, fresh } = exportEmployees(ST.S, { phones, unknown: unk });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `الموظفين-${today()}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (fresh) toast(`في الشيت ${fresh} كود جديد من الجهاز في آخر الصفحات. اكتب أسماءهم وارفع الشيت`);
    return;
  }
  if (t.id === "empFixLeft") {
    const gone = ST.S.employees.filter((e) => e.active === false);
    act(async () => {
      const days = await db.lastPunchDays(gone.map((e) => e.code));
      let n = 0;
      for (const e of gone) { const d = days[e.code]; if (d && (!e.leftOn || e.leftOn > d)) { await db.updateEmployee(e.code, "leftOn", d); n++; } }
      toast(n ? `اتصحح آخر يوم شغل لـ ${n} موظف. راجعهم` : "كل التواريخ سليمة (مفيش تاريخ فاضي أو بعد آخر بصمة)");
    }, "");
    return;
  }
  if (t.id === "empFillHire") {
    const todo = ST.S.employees.filter((e) => !e.hireDate && e.active !== false).map((e) => e.code);
    if (!todo.length) { toast("كل الموظفين ليهم تاريخ التحاق"); return; }
    act(async () => {
      const days = await db.firstPunchDays(todo);
      for (const c of Object.keys(days)) await db.updateEmployeeRow(c, { hireDate: days[c] });
      toast(`اتملّى ${Object.keys(days).length} من ${todo.length}. اللي معندوش بصمة فضل فاضي`);
    }, "");
    return;
  }
  if (t.id === "empFillEn") {
    const todo = ST.S.employees.filter((e) => !e.nameEnRaw && e.nameAr?.trim());
    if (!todo.length) { toast("كل الأسماء ليها إنجليزي"); return; }
    act(async () => { for (const e of todo) await db.updateEmployeeRow(e.code, { nameEn: toEnglish(e.nameAr) }); }, `اتملّى ${todo.length} اسم. راجعهم وعدّل اللي مش عاجبك`);
    return;
  }
  if (d.linklead) {
    const boss = d.linklead, mgrs = new Set(ST.ORG.people.filter((p) => p.position === "salesmgr").map((p) => p.code)), loose = ST.ORG.people.filter((p) => p.position === "lead" && !mgrs.has(p.reports));   // only the ones nobody has taken yet: managers already under another sales manager stay there
    if (!loose.length) return;
    if (!(await ask(`نربط ${loose.length} مدير فريق بـ ${nameOf(boss)}؟`, "طلباتهم (أذونات وإجازات) هتروح له، وهو هيشوف فرقهم."))) return;
    await orgAct(async () => { for (const p of loose) await db.setReportsTo(p.code, boss); }, `اتربط ${loose.length} مدير فريق`);
    return;
  }
  if (d.plog) { ST.PLOG_DAY = d.plog; await beforeTab(); render(); return; }
  if (d.appdel) {
    const id = d.appdel;   // read it now: the screen can redraw while the confirm box is open
    const a = ST.REC?.apps.find((x) => String(x.id) === String(id));
    if (!(await ask("مسح الطلب نهائيا؟", `${a ? `طلب ${a.name || ""} (${a.ref || ""}). ` : ""}هيتمسح الطلب والـ CV والتقييم، ومش هتقدر ترجّعه.`, "امسح الطلب", true))) return;
    act(async () => { await db.appDelete(id); ST.APP = null; }, "اتمسح الطلب");
    return;
  }
  if (d.empimp) {
    if (d.empimp === "cancel") { ST.EMP_IMP = null; render(); return; }
    const x = ST.EMP_IMP; if (!x?.changes?.length || x.errors.length) return;
    act(async () => {
      let done = 0;
      for (const c of x.changes) {
        const f = c.fields;
        if (c.add) await db.addEmployee(c.code, f.name, f.teamId, { nameEn: f.nameEn, job: f.job, hireDate: f.hireDate, experience: f.experience });
        const rest = { ...f }; if (c.add) for (const k of ["name", "teamId", "nameEn", "job", "hireDate", "experience"]) delete rest[k];
        await db.updateEmployeeRow(c.code, rest);
        if (f.phone) await db.profileAdminSave(c.code, { phone: f.phone });
        done++;
      }
      ST.EMP_IMP = null;
    }, `اتطبقت التعديلات على ${x.changes.length} موظف${x.changes.some((c) => c.add) ? `، منهم ${x.changes.filter((c) => c.add).length} جديد` : ""}`);
    return;
  }
  if (t.id === "exportBank") { const b = payRows(ym).filter((r) => r.method === "bank" && r.rnd > 0); saveCsv(`تحويل-بنكي-${ym}.csv`, [["م", "الاسم", "رقم الحساب", "المبلغ"], ...b.map((r, i) => [i + 1, r.e.fullName || empName(r.e), r.e.account, r.rnd]), ["", "الإجمالي", "", b.reduce((a, r) => a + r.rnd, 0)]]); return; }
  if (t.id === "exportCash") { const c = payRows(ym).filter((r) => r.method === "cash" && r.rnd > 0); saveCsv(`صرف-نقدي-${ym}.csv`, [["م", "الكود", "الاسم", "المبلغ", "التوقيع"], ...c.map((r, i) => [i + 1, r.e.code, empName(r.e), r.rnd, ""]), ["", "", "الإجمالي", c.reduce((a, r) => a + r.rnd, 0), ""]]); return; }
});

document.addEventListener("change", async (ev) => {
  const t = ev.target, d = t.dataset; const picked = "monthPick" in d;
  if (ST.busy && t.id !== "month" && !picked) return;
  if (t.id === "month" || picked) { refresh(t.value); return; }
  if (d.assignsel && t.value) { const to = t.value; act(() => db.crmAssign(Number(d.assignsel), to), `اتوزع على ${nameOf(to)}`); return; }
  if (t.id === "empImpFile") {
    const f = t.files[0]; t.value = ""; if (!f) return;
    ST.EMP_IMP = { name: f.name, busy: true }; render();
    try { ST.EMP_IMP = await readEmployeeSheet(f, ST.S, (ST.R.admin || ST.R.emp_docs) ? await db.profilesPhones().catch(() => ({})) : {}); } catch (e) { ST.EMP_IMP = null; toast(/no code/.test(e.message) ? "مش لاقي عمود (كود البصمة) في الشيت. نزّل الشيت من هنا وعدّل عليه." : /not a zip|bad zip|unsupported/.test(e.message) ? "الملف مش Excel (xlsx) ولا CSV سليم." : errMsg(e), true); }
    render(); return;
  }
  if (t.id === "comImpFile") { const f = t.files[0]; t.value = ""; if (f) await comImportFile(f); return; }
  if (t.id === "comImpPaid") { if (ST.COM_IMP) ST.COM_IMP.paid = t.checked; return; }
  if (t.id === "comStatus") { COMF.status = t.value; render(); return; }
  if (d.compick) { t.checked ? ST.COM_SEL.add(Number(d.compick)) : ST.COM_SEL.delete(Number(d.compick)); render(); return; }
  if (d.comsharepct) { await comAct(() => db.comSetShare(Number(d.comsharepct), t.value), "اتغيرت النسبة"); return; }
  if (t.id === "comShow") { await comAct(() => db.comSaveSettings({ show: t.checked }), t.checked ? "العمولات المعلّمة (ظاهرة) بقت ظاهرة للموظفين" : "كل العمولات اتخفت عن الموظفين"); return; }
  if (d.comroletitle) { if (t.value.trim()) await comAct(() => db.comSaveRole(d.comroletitle, { title: t.value.trim() }), "اتحفظ"); return; }
  if (d.comrolepct) { await comAct(() => db.comSaveRole(d.comrolepct, { pct: Number(t.value) }), "اتحفظت النسبة. بتتطبق على اللي هيتضافوا من دلوقتي"); return; }
  if (d.comroleon) { await comAct(() => db.comSaveRole(d.comroleon, { active: t.checked }), "اتحفظ"); return; }
  if (d.comaccess) {
    const [uid, k] = d.comaccess.split("|"), p = ST.COM.people.find((x) => x.user === uid); if (!p) return;
    const next = { shares: !!p.shares, parts: !!p.parts, [k]: t.checked };
    await comAct(() => db.comAccess(uid, next.shares, next.parts), t.checked ? `${p.name} بقى يشوف ${k === "shares" ? "نصيب الموظفين" : "المطالبة والدفعات"}` : `اتقفل على ${p.name}`); return;
  }
  if (d.comgrant) {
    const [uid, r] = d.comgrant.split("|"), on = t.checked, who = ST.COM.people.find((p) => p.user === uid)?.name || "";
    if (on && !(await ask(`تدي ${who} صلاحية (${r === "commissions" ? "مسؤول العمولات" : "يشوف العمولات"})؟`, r === "commissions" ? "هيقدر يشوف ويعدل كل العمولات ويدي الصلاحية لغيره." : "هيقدر يشوف كل العمولات من غير تعديل.", "أيوه"))) { render(); return; }
    await comAct(() => db.comGrant(uid, r, on), on ? "اتضافت الصلاحية" : "اتشالت الصلاحية"); return;
  }
  if (t.id === "crmOwner" || t.id === "crmStage") { ST.CRMF[t.id === "crmOwner" ? "owner" : "stage"] = t.value; render(); return; }
  if (t.name === "result" && t.form?.id === "leadLogForm") {
    $("#leadRule").textContent = { no_answer: "لازم تحدد المكالمة الجاية خلال 24 ساعة.", busy: "لازم تحدد المكالمة الجاية خلال 24 ساعة.", thinking: "لازم تحدد المتابعة الجاية خلال 3 أيام.",
      visit_done: "الزيارة بتتأكد من تسجيل تواجدك (اجتماع أو موقع) في آخر 3 ساعات. سجّل تواجدك الأول لو لسه.", won: "مبروك! العميل هيتقفل كتعاقد.",
      not_interested: "اكتب السبب.", wrong_number: "اكتب السبب.", lost: "اكتب السبب." }[t.value] || (["answered", "interested", "visit_booked", "offer_sent"].includes(t.value) ? "حدد ميعاد الخطوة الجاية." : "");
    return;
  }
  if (d.captrack) { await orgAct(() => db.savePosition(d.captrack, { track: t.value }), "اتنقل المنصب"); return; }
  if (d.posnp) { await orgAct(() => db.savePosition(d.posnp, { noPunch: t.checked }), t.checked ? "المنصب ده من غير بصمة، واللي فيه اتعفى من البصمة" : "المنصب ده بيبصم تاني (اللي اتعفى قبل كده يفضل معفى لحد ما تشيله من صفحته)"); return; }
  if (d.postitle) { const v = t.value.trim(); if (!v) { render(); return; } await orgAct(() => db.savePosition(d.postitle, { title: v }), "اتغيّر اسم المنصب"); return; }
  if (d.cap || d.capcat || d.capscope) {
    const key = (d.cap || d.capcat || d.capscope).split("|")[0], p = posOf(key); if (!p) return;
    const f = {};
    if (d.cap) { const r = new Set(p.roles); t.checked ? r.add(d.cap.split("|")[1]) : r.delete(d.cap.split("|")[1]); f.roles = [...r]; if (!r.has("evaluator")) { f.evalCats = []; f.evalScope = "none"; } else if (p.evalScope === "none") f.evalScope = "below"; }
    if (d.capcat) { const c = new Set(p.evalCats); t.checked ? c.add(d.capcat.split("|")[1]) : c.delete(d.capcat.split("|")[1]); f.evalCats = [...c]; if (p.evalScope === "none") f.evalScope = "below"; }
    if (d.capscope) f.evalScope = t.value;
    ST.ORG_DIRTY.add(key);
    await orgAct(() => db.savePosition(key, f), "اتحفظ القالب. دوس (طبّق) عشان يوصل للي في المنصب ده");
    return;
  }
  if (d.todo) { const id = Number(d.todo), on = t.checked; let next = null; await act(async () => { next = await db.todoSet(id, on); }, () => (!on ? "رجعت مفتوحة" : next ? "برافو. ودي مهمة متكررة، فرجعت بميعادها الجاي" : "برافو، اتعلّمت إنها خلصت")); return; }
  if (t.id === "dailyEmp") { ST.dailyEmp = t.value; render(); return; }
  if (t.id === "dailyFilter") { ST.dailyFilter = t.value; render(); return; }
  if (t.id === "empFilter") { ST.empFilter = t.value; render(); return; }
  if (d.enote) {
    const [code, cat] = d.enote.split("|"), w = ST.EV.week.id, x = entryOf(code, w, cat); if (!x) return;
    x.note = t.value.trim();
    try { await db.evalSave(code, w, cat, x.rating, x.note); toast("اتحفظت الملاحظة"); } catch (e) { toast(errMsg(e), true); }
    return;
  }
  if (d.asg) { const [u, team, cat] = d.asg.split("|"); try { await db.setAssignment(u, Number(team), cat, t.checked); await evalLoad(); render(); toast("اتحفظ"); } catch (e) { toast(errMsg(e), true); render(); } return; }
  if (t.id === "evalVisible") { saveSettings((s) => { s.evalToEmployee = t.checked; }); return; }
  if (t.id === "repTeam") { ST.RTEAM = t.value; render(); return; }
  if (t.id === "rfStatus") { ST.RF.status = t.value; render(); return; }
  if (t.id === "rfPos") { ST.RF.position = t.value; render(); return; }
  if (t.id === "rfSort") { ST.RF.sort = t.value; render(); return; }
  if (t.id === "appSt") { act(() => db.appStatus(t.dataset.id, t.value), "اتنقل الطلب"); return; }
  if (t.form?.id === "intForm") { const tot = CRITERIA.reduce((s, _, i) => s + (Number(t.form[`s${i}`].value) || 0), 0); $("#intTotal").textContent = tot; return; }
  if (d.pos) { const v = t.type === "checkbox" ? t.checked : t.value.trim(); if (d.f === "title" && v.length < 2) { toast("اسم الوظيفة قصير", true); render(); return; } act(() => db.updatePosition(Number(d.pos), { [d.f]: v }), "اتحفظ"); return; }
  if (t.id === "srDay") { ST.SR_DAY = t.value; await beforeTab(); render(); return; }
  if (t.id === "plogCode") { ST.PLOG_CODE = t.value; setTimeout(render, 0); return; }
  if (t.id === "plogDay") { ST.PLOG_DAY = t.value; await beforeTab(); render(); return; }
  if (t.id === "payFilter") { ST.payFilter = t.value; render(); return; }
  if (t.id === "reqFilter") { ST.reqFilter = t.value; render(); return; }
  if (t.id === "imp" && t.files[0]) { importFile(t.files[0]); return; }
  if (d.e) {
    const v = t.type === "checkbox" ? t.checked : d.f === "salary" ? N0(t.value) : d.f === "teamId" || d.f === "off" ? (t.value === "" ? "" : Number(t.value)) : t.value.trim();
    act(async () => { await db.updateEmployee(d.e, d.f, v); if (d.f === "account" && v) await db.updateEmployee(d.e, "pay", "bank"); }, "اتحفظ");
    return;
  }
  if (d.pay) { act(() => db.setPayroll(ST.S.meta.month, d.pay, d.f, d.f === "note" ? t.value : t.value === "" ? "" : Number(t.value)), "اتحفظ"); return; }
  if (d.ov != null) { const o = ST.S.overrides[d.ov] || {}; const [code, day] = d.ov.split("|"); act(() => db.setOverride(code, day, t.value === "" ? "" : Number(t.value), o.note), "اتحفظ"); return; }
  if (d.ovn != null) { const o = ST.S.overrides[d.ovn] || {}; const [code, day] = d.ovn.split("|"); act(() => db.setOverride(code, day, o.ded ?? "", t.value), "اتحفظ"); return; }
  if (d.mres) { act(() => db.updateMeeting(Number(d.mres), "result", t.value), "اتحفظ"); return; }
  if (d.myres) { act(() => db.updateMeeting(Number(d.myres), "result", t.value), "اتحفظ"); return; }
  if (d.myto) { act(() => db.updateMeeting(Number(d.myto), "tTo", t.value), "اتحفظ"); return; }
  if (d.pol) {
    const v = d.f === "active" ? t.checked : d.f === "steps" ? parseSteps(t.value) : t.value.trim();
    if (d.f === "title" && !v) { toast("البند لازم يكون ليه اسم", true); render(); return; }
    act(() => db.updatePolicy(Number(d.pol), { [d.f]: v === "" ? null : v }), "اتحفظ"); return;
  }
  if (d.office) { saveSettings((s) => { s.office = { ...(s.office || {}), [d.office]: Number(t.value) }; }); return; }
  if (t.form?.id === "actForm" && ["code", "policyId", "day", "kind"].includes(t.name)) { actHint(t.form); return; }
  if (t.form?.id === "checkForm" && t.name === "kind") {
    const box = $("#meetBox"), on = t.value === "meeting";
    box.hidden = !on; box.disabled = !on;
    $("#checkBtn").textContent = on ? "سجل موقعي والاجتماع" : "سجل موقعي دلوقتي";
    if (on) $("#meetClient").focus();
    return;
  }
  if (t.form?.id === "empForm" && t.name === "experience") {
    const box = $("#trainBox"), on = t.value === "fresh";
    box.hidden = !on; box.disabled = !on;
    if (on) $("#empForm [name=days]").focus();
    return;
  }
  if (t.form?.id === "nsForm" && t.name === "experience") {
    const box = $("#nsTrainBox"), on = t.value === "fresh";
    box.hidden = !on; box.disabled = !on;
    if (on) $("#nsForm [name=days]").focus();
    return;
  }
  if (t.form?.id === "quizForm" && ST.QUIZ && !ST.QUIZ.result) { ST.QUIZ.answers[Number(t.name.slice(1))] = Number(t.value); const n = t.form.querySelector(".row .note"); if (n) n.textContent = `${Object.keys(ST.QUIZ.answers).length} من ${ST.QUIZ.data.questions.length} متجاوب`; return; }
  if (d.vid) { const v = t.type === "checkbox" ? t.checked : d.f === "period_n" ? Math.max(1, Number(t.value) || 1) : t.value.trim() || null; if (d.f === "title" && !v) { toast("الفيديو لازم يكون ليه اسم", true); render(); return; } act(() => db.updateVideo(Number(d.vid), { [d.f]: v }), "اتحفظ"); return; }
  if (d.qz) { const q = quizOf(Number(d.qz)); act(() => db.saveQuiz(q.video, { ...q, [d.f]: Number(t.value) }), "اتحفظ"); return; }
  if (d.mstat) { act(() => db.updateMeeting(Number(d.mstat), "status", t.value), "اتحفظ"); return; }
  if (d.team) { act(() => db.updateTeam(Number(d.team), { [d.f]: t.value }), "اتحفظ"); return; }
  if (d.user && d.f === "code") { act(() => db.updateUser(d.user, { code: t.value }), "اتحفظ"); return; }
  if (d.user && d.role) { const u = ST.S.users.find((x) => x.id === d.user); const roles = new Set(u.roles); t.checked ? roles.add(d.role) : roles.delete(d.role); act(() => db.updateUser(d.user, { roles: [...roles] }), "اتحفظ"); return; }
  if (d.sflag) { saveSettings((s) => { s[d.sflag] = t.checked; }); return; }
  if (d.bstart !== undefined) {
    const end = document.querySelector(`[data-bend="${d.bstart}"]`);
    if (end && !end.value && t.value) { const m = toMin(t.value) + (N0(ST.E.st.breakMin) || 30); end.value = `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }
    return;
  }
  if (d.notify) {
    const cur = ST.NOTIFY || { prayer: true, break: true };
    try { await db.myNotifySet(d.notify === "prayer" ? t.checked : cur.prayer, d.notify === "break" ? t.checked : cur.break); ST.NOTIFY = { ...cur, [d.notify]: t.checked }; toast("اتحفظ"); }
    catch (e) { toast(errMsg(e), true); }
    render(); return;
  }
  if (d.religion) {
    try { await db.profileReligionSet(d.religion, t.value || null); ST.PSTAT = await db.profilesStatus().catch(() => ST.PSTAT); await profileOpen(d.religion); toast("اتحفظت الديانة"); }
    catch (e) { toast(errMsg(e), true); }
    render(); return;
  }
  if (d.s) { saveSettings((s) => { s[d.s] = t.type === "time" ? t.value : Number(t.value); }); return; }
  if (d.wk != null) { const i = Number(d.wk); saveSettings((s) => { s.weekend = t.checked ? [...new Set([...s.weekend, i])] : s.weekend.filter((x) => x !== i); }); return; }
  if (d.tier) { saveSettings((s) => { s[d.tier][Number(d.i)][Number(d.j)] = Number(t.value); s[d.tier].sort((a, b) => a[0] - b[0]); }); return; }
});

document.addEventListener("submit", async (ev) => {
  if (ev.target.method === "dialog") return; // the confirm dialog closes itself with the button's value
  ev.preventDefault(); if (ST.busy) return;
  const f = ev.target, v = Object.fromEntries(new FormData(f));
  if (f.id === "loginForm") return login(v);
  if (f.id === "forgotForm") return forgotSubmit(v);
  if (f.id === "resetForm") return resetSubmit(v);
  if (f.id === "pwForm") return pwSubmit(v);
  if (f.id === "profForm") { await profileSubmit(f); return; }
  if (f.id === "profAdminForm") { await profileAdminSubmit(f); return; }
  if (f.id === "nsForm") { nsSubmit(f, v); return; }
  if (f.id === "inviteForm") {
    const err = $("#invErr"), btn = f.querySelector("button[type=submit]"); err.textContent = ""; btn.disabled = true;
    try { const name = await db.redeemInvite(v.token); if (name) { toast(`أهلاً ${name}، حسابك اتفعل`); setTimeout(() => location.reload(), 800); return; } err.textContent = "الكود غلط أو اتستخدم قبل كده أو انتهى. اطلب كود جديد من الإدارة."; }
    catch (e) { err.textContent = /too many/.test(e.message) ? "محاولات كتير غلط. استنى ساعة وجرب تاني." : /already/.test(e.message) ? "الموظف ده ليه حساب بالفعل. لو ده انت، كلم الإدارة." : errMsg(e); }
    btn.disabled = false; f.token.focus();
    return;
  }
  if (f.classList.contains("cform")) { const body = v.body.trim(); if (!body) return; const tbl = f.dataset.ct, id = Number(f.dataset.cid); try { await db.addComment(tbl, id, body); await loadThreads(tbl, [id]); render(); } catch (e) { toast(errMsg(e), true); } return; }
  if (f.id === "checkForm") return checkIn(v);
  if (f.id === "devForm") { try { await db.deviceAdd(v.serial.trim(), v.name.trim()); ST.DEV = await db.deviceStatus(); toast("اتسجل الجهاز. ركّب البرنامج على كمبيوتر المكتب بنفس الرقم"); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (f.id === "personForm") {
    const code = f.dataset.code, p = ST.ORG.people.find((x) => x.code === code), oldUnit = unitById(p.unit);
    return orgAct(async () => {
      if ((v.position || "") !== (p.position || "")) await db.setPosition(code, v.position);
      if (String(v.unit || "") !== String(p.unit ?? "")) await db.updateEmployee(code, "teamId", v.unit);
      if ((v.boss || "") !== (p.reports || "")) await db.setReportsTo(code, v.boss);
      const unit = unitById(v.unit);
      if (v.head && unit && unit.head !== code) await db.updateTeam(unit.id, { manager: code });
      if (!v.head && oldUnit && oldUnit.head === code) await db.updateTeam(oldUnit.id, { manager: "" });
      if (v.head && oldUnit && String(oldUnit.id) !== String(v.unit) && oldUnit.head === code) await db.updateTeam(oldUnit.id, { manager: "" });
      await db.syncEvalAll().catch(() => 0);
    }, `اتحفظ ${p.name}`, true);
  }
  if (f.id === "comBootForm") {
    const u = ST.S.users.find((x) => x.id === v.user); if (!u) return;
    if (!(await ask(`تخلّي ${nameOf(u.code) || u.name} مسؤول العمولات؟`, "دي خطوة مرة واحدة. بعدها انت مش هتقدر تغيّرها ولا تشوف العمولات.", "أيوه"))) return;
    return act(() => db.comGrant(u.id, "commissions", true), `بقى ${nameOf(u.code) || u.name} مسؤول العمولات`);
  }
  if (f.id === "comDealForm") {
    const id = Number(f.dataset.deal) || 0, fields = { ...v, rate: Number(v.rate) / 100, contract: v.contract || (v.status === "contract" ? today() : ""), vatIncl: !!v.vatIncl, whtOn: !!v.whtOn, adminFee: Number(v.fee || 0) };
    delete fields.fee;
    const proj = (ST.CRM?.projects || []).find((p) => p.name === v.project.trim());
    if (proj) { fields.projectId = proj.id; if (!v.developer) fields.developer = proj.developer; } else fields.projectId = "";
    let nid = id;
    await comAct(async () => { nid = await db.comSaveDeal(id, fields); }, id ? "اتحفظت الصفقة" : "اتسجلت الصفقة. ضيف الموظفين والدفعات تحت");
    if (!id && nid) { ST.COM_DEAL = nid; ST.COM_DTAB = ST.COM.me.shares ? "shares" : "deal"; render(); }
    return;
  }
  if (f.id === "comShareForm") {
    const pct = v.pct || ST.COM.roles.find((r) => r.key === v.role)?.pct;
    return comAct(() => db.comAddShare(Number(f.dataset.deal), v.code, v.role, pct), `اتضاف ${comName(v.code)}`);
  }
  if (f.id === "comPartForm") { const dd = comDeal(f.dataset.deal); return comAct(() => db.comAddPart(Number(f.dataset.deal), { ...v, type: dd.vatIncl ? "G" : "N", wht: dd.whtOn }), "اتضافت الدفعة"); }
  if (f.id === "comFileForm") { if (!v.file?.size) return; if (v.file.size > 5242880) { toast("الملف أكبر من 5 ميجا", true); return; } return comAct(() => db.comFileAdd(Number(f.dataset.deal), v.slot, v.file), "اترفع المستند"); }
  if (f.id === "comCancelForm") { if (!(await ask("تلغي الصفقة دي؟", "مفيش رجوع بعد الإلغاء.", "ألغيها", true))) return; return comAct(() => db.comCancel(Number(f.dataset.deal), v.reason.trim()), "الصفقة اتلغت"); }
  if (f.id === "comPayForm") {
    const ids = [...ST.COM_SEL];
    return comAct(async () => { await db.comPay(ids, v.date, v.method, v.ref.trim()); ST.COM_SEL.clear(); }, "اتسجل الصرف، والموظف هيشوفها اتصرفت لو ظاهرة له");
  }
  if (f.id === "comUnpayForm") { if (!(await ask("تلغي تسجيل الصرفية دي؟", "البنود هترجع معتمدة ومستنية صرف.", "ألغي التسجيل", true))) return; return comAct(() => db.comUnpay(Number(v.id), v.reason.trim()), "اتلغى التسجيل"); }
  if (f.id === "comSetForm") return comAct(() => db.comSaveSettings({ vat: Number(v.vat) / 100, wht: Number(v.wht) / 100, fee_low: Number(v.feeLow) / 100, fee_high: Number(v.feeHigh) / 100 }), "اتحفظت الضرايب والمصاريف");
  if (f.id === "comRoleForm") {
    const key = "r_" + Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 8).padEnd(4, "x");
    return comAct(() => db.comAddRole(key, v.title.trim(), v.pct, ST.COM.roles.length + 1), "اتضاف الدور");
  }
  if (f.id === "rolesForm") {
    const code = f.dataset.code, tpl = posOf(empBy(code)?.position)?.roles || [];
    const on = CAPS.map(([k]) => k).filter((k) => f.elements["cap_" + k].checked);
    const plus = on.filter((k) => !tpl.includes(k)), minus = tpl.filter((k) => !on.includes(k));
    return orgAct(() => db.setPersonRoles(code, plus, minus), `اتحفظت صلاحيات ${nameOf(code)}`, true);
  }
  if (f.id === "orgPosForm") {
    const title = v.title.trim(); if (!title) return;
    return orgAct(async () => { await db.addOrgPosition(title, v.track, []); }, `اتضاف منصب (${title}). اختار صلاحياته من الجدول`);
  }
  if (f.id === "unitForm") {
    const id = f.dataset.unit;
    return orgAct(async () => {
      if (!id) { const nid = await db.addUnit(v.name.trim(), v.parent, v.kind); if (v.head) await db.updateTeam(nid, { manager: v.head }); ST.ORG_UNIT = 0; }
      else await db.updateTeam(Number(id), { name: v.name.trim(), parent: v.parent, kind: v.kind, manager: v.head, sort: v.sort });
      await db.syncEvalAll().catch(() => 0);
    }, id ? "اتحفظت الوحدة" : "اتضافت الوحدة", true);
  }
  if (f.dataset.pend) {
    const uid = f.dataset.pend, e = empBy(v.code); if (!e) return;
    return orgAct(async () => {
      if (v.position && v.position !== e.position) await db.setPosition(e.code, v.position);
      await db.updateUser(uid, { code: e.code });
    }, () => `اتربط الحساب بـ ${empName(e)}${v.position || e.position ? ` وخد صلاحيات (${posOf(v.position || e.position)?.title})` : ""}`, true);
  }
  if (f.id === "todoForm" || f.id === "todoTeamForm") {
    const code = f.id === "todoForm" ? f.dataset.code : v.code;
    if (!code) return;
    return act(async () => { await db.todoAdd(code, v.title.trim(), "", v.due, v.priority, v.repeat); if (f.id === "todoTeamForm") ST.TODO_EMP = code; }, f.id === "todoForm" ? "اتضافت المهمة" : `اتبعتت المهمة لـ ${nameOf(code)}`);
  }
  if (f.dataset.todoform) { const id = Number(f.dataset.todoform); return act(async () => { await db.todoEdit(id, v); ST.TODO_EDIT = 0; }, "اتحفظ التعديل"); }
  if (f.id === "actForm") {
    if (!N0(v.days) && !N0(v.amount) && v.kind !== "warning") { toast("حدد عدد أيام أو مبلغ", true); return; }
    act(() => db.proposeAction(v), ST.R.admin ? "اتسجل ووصل للموظف" : "اتبعت لمدير النظام يعتمده"); return;
  }
  if (f.id === "polForm") { act(() => db.addPolicy({ ref: v.ref || null, category: v.category || null, title: v.title.trim(), body: v.body || null, steps: parseSteps(v.steps), sort: ST.S.policy.length + 1 }), "اتضاف البند"); return; }
  if (f.id === "invForm") {
    const roles = ROLES.map(([r]) => r).filter((r) => v[`role_${r}`]);
    try { const token = await db.createInvite(v.code, roles); ST.INVITE = { code: v.code, token }; await refresh(); } catch (e) { toast(errMsg(e), true); }
    return;
  }
  if (f.id === "myReqForm") {
    if (!v.type.startsWith("إجازة") && dur(v.tFrom, v.tTo) <= 0) { toast("الإذن محتاج ساعة بداية ونهاية", true); return; }
    act(() => db.addRequest({ ...v, code: ST.ME.code }), "اتبعت الطلب لمدير فريقك"); return;
  }
  if (f.id === "permForm") {
    if (!v.type.startsWith("إجازة") && dur(v.tFrom, v.tTo) <= 0) { toast("الإذن محتاج ساعة بداية ونهاية", true); return; }
    act(() => db.addRequest(v), "اتسجل"); return;
  }
  if (f.id === "meetForm") { if (dur(v.tFrom, v.tTo) <= 0) { toast("ميعاد النهاية لازم يكون بعد البداية", true); return; } act(() => db.addMeeting(v), "اتسجل الاجتماع"); return; }
  if (f.id === "empForm") {
    const code = v.code.trim(), fresh = v.experience === "fresh";
    if (ST.S.employees.some((e) => e.code === code)) { toast("الكود ده موجود لموظف تاني", true); f.code.focus(); return; }
    if (fresh && !db.trainingReady) { toast("شغّل neon/003_training.sql الأول عشان التدريب يشتغل", true); return; }
    act(async () => {
      await db.addEmployee(code, v.name.trim(), v.teamId, { hireDate: v.hireDate, experience: v.experience, job: v.job?.trim() });
      if (fresh) await db.startTraining(code, v.hireDate, v.days, v.every, v.mentor, v.goals);
      if (v.app) { await db.hireApplication(v.app, code); ST.HIRE = null; }
    }, fresh ? "اتضاف الموظف وبدأت فترة تدريبه" : "اتضاف الموظف");
    return;
  }
  if (f.classList.contains("plan")) { try { await db.teamPlanSave(Number(f.dataset.team), f.dataset.month, v.tasks, v.vision); await evalLoad(); render(); toast("اتحفظت الخطة"); } catch (e) { toast(errMsg(e), true); } return; }
  if (f.id === "intForm") {
    const scores = {}; CRITERIA.forEach((_, i) => { const n = Number(v[`s${i}`]); if (n) scores[i] = n; });
    if (!Object.keys(scores).length) { toast("اختار درجة لمعيار واحد على الأقل", true); return; }
    act(() => db.appReview(f.dataset.id, scores, v.date, v.by, v.notes), "اتحفظ تقييم المقابلة"); return;
  }
  if (f.id === "leadAddForm") {
    if (!v.name.trim() || !v.phone.trim()) { toast("اكتب الاسم والموبايل", true); return; }
    act(async () => { await db.crmAdd(v); ST.CRM_ADD = false; }, v.owner ? `اتضاف واتوزع على ${nameOf(v.owner)}` : (ST.R.admin || ST.R.leads_assign) && !v.owner && ST.tab === "crm" ? "اتضاف ومستني التوزيع" : "اتضاف العميل"); return;
  }
  if (f.id === "leadLogForm") {
    const next = v.next ? cairoTime(v.next.slice(0, 10), v.next.slice(11, 16)).toISOString() : null;
    // on a rule error keep the form as typed: just say what to fix
    try {
      ST.busy = true; const r = await db.crmLog(Number(f.dataset.id), v.kind, v.result, v.note.trim(), next); ST.busy = false;
      ST.LEAD_LOG = 0; if (ST.LEAD === Number(f.dataset.id)) ST.LEAD = 0;
      toast(r?.verified === false ? "اتسجلت، بس مفيش تسجيل تواجد في وقت الزيارة. مديرك هيوصله تنبيه." : "اتسجلت المتابعة", r?.verified === false);
      await refresh();
    } catch (e) { ST.busy = false; toast(errMsg(e), true); }
    return;
  }
  if (f.id === "leadImportForm") {
    const rows = parseLeadRows(v.rows || ""); if (!rows.length) { toast("الزق صفوف من Excel الأول", true); return; }
    try {
      const r = await db.crmImport(rows);
      if (!r.ok) { $("#importOut").innerHTML = `<div class="banner bad">مفيش حاجة اتضافت. صلّح دول وجرب تاني:<ul>${r.errors.map((x) => `<li>سطر ${x.row}: ${esc(x.msg)}</li>`).join("")}</ul></div>`; return; }
      toast(`اتضاف ${r.inserted} عميل`); await refresh();
    } catch (e) { toast(errMsg(e), true); }
    return;
  }
  if (f.id === "projForm") { act(() => db.crmAddProject(v.name.trim(), v.developer.trim(), v.area.trim()), "اتضاف المشروع"); return; }
  if (f.id === "aboutForm") { act(() => db.appAbout(f.dataset.id, v.about, v.match, v.note), "اتحفظت النبذة"); return; }
  if (f.id === "appInviteForm") {
    const at = cairoTime(v.day, v.time);
    if (Number.isNaN(at.getTime())) { toast("اختار اليوم والساعة", true); return; }
    act(() => db.appInvite(f.dataset.id, at.toISOString(), v.place.trim()), "اتحفظ الميعاد. ابعت الدعوة من الزرار الأخضر"); return;
  }
  if (f.id === "decAppForm") {
    if (v.decision === "رفض" && !(await ask("ترفض الطلب ده؟", "الطلب هيتقفل. تقدر ترجعه بعدين من (نقل إلى).", "رفض", true))) return;
    act(() => db.appDecide(f.dataset.id, v.decision, v.note), "اتسجل القرار"); return;
  }
  if (f.id === "posForm") { act(() => db.addPosition(v.title.trim(), ST.REC.positions.length + 1), "اتضافت الوظيفة"); return; }
  if (f.id === "planForm") { act(() => db.startTraining(v.code, v.start, v.days, v.every, v.mentor, v.goals), "بدأت فترة التدريب"); return; }
  if (f.id.startsWith("surveyForm")) {
    const { plan, n, side } = f.dataset;
    act(() => db.submitSurvey(Number(plan), Number(n), side, v), side === "self" ? "اتبعت الاستبيان، شكرًا" : "اتسجل التقييم ووصل للمتدرب");
    return;
  }
  if (f.id.startsWith("decForm")) {
    const label = { passed: "تثبيت الموظف بعد التدريب", extend: `مد التدريب ${v.extend} يوم`, ended: "إنهاء التدريب" }[v.status];
    if (await ask(`${label}؟`, `${nameOf(ST.TR.plans.find((p) => p.id === Number(f.dataset.plan))?.code)} هيوصله إشعار بالقرار والسبب.`, "تأكيد", v.status === "ended")) act(() => db.decideTraining(Number(f.dataset.plan), v.status, v.note, v.extend), "اتسجل القرار");
    return;
  }
  if (f.id === "vidForm") { act(() => db.addVideo({ title: v.title.trim(), drive_url: v.drive.trim(), notebooklm_url: v.notebook.trim() || null, period_n: Number(v.period) || 1, sort: ST.TR.videos.length + 1 }), "اتضاف الفيديو"); return; }
  if (f.id === "quizForm") { submitQuiz(false); return; }
  if (f.id === "teamForm") { act(() => db.addTeam(v.name.trim()), "اتضاف الفريق"); return; }
});

function actHint(form) {
  const v = Object.fromEntries(new FormData(form)), box = $("#actHint");
  const sg = v.kind === "penalty" || v.kind === "warning" ? suggestStep(v.code, v.policyId, v.day) : null;
  if (!sg) { box.textContent = ""; return; }
  box.textContent = `دي المرة رقم ${sg.occ} الشهر ده، والجزاء حسب اللائحة: ${stepText(sg.step)}.`;
  form.days.value = sg.step.kind === "days" ? sg.step.value : 0;
  form.amount.value = sg.step.kind === "amount" ? sg.step.value : 0;
  form.kind.value = sg.step.kind === "warning" ? "warning" : "penalty";
  const p = ST.S.policy.find((x) => String(x.id) === String(v.policyId));
  if (p && !form.reason.value) form.reason.value = `مخالفة بند ${p.ref ? p.ref + ": " : ""}${p.title}`;
}

// one check-in; a client meeting also files a pending meeting for the manager
async function checkIn(v) {
  if (ST.VIEW) { toast(db.READ_ONLY_MSG, true); return; }
  const btn = $("#checkBtn"); btn.disabled = true; btn.textContent = "بحدد موقعك…";
  let pos = null;
  try { pos = await locate(); } catch (e) { if (!(await ask("مقدرتش أحدد موقعك", `${e.message}. تحب تسجل من غير موقع؟`, "سجل من غير موقع"))) { btn.disabled = false; btn.textContent = "سجل موقعي دلوقتي"; return; } }
  try {
    let meetingId = null;
    if (v.kind === "meeting" && v.client.trim()) {
      const from = nowHM(), to = v.tTo && v.tTo > from ? v.tTo : fmtMin(Math.min(23 * 60 + 59, toMin(from) + 60));
      meetingId = await db.addMeeting({ code: ST.ME.code, date: today(), tFrom: from, tTo: to, kind: MEET_KINDS[0], client: v.client, phone: v.phone, project: v.project,
        place: v.place, source: v.source, result: v.result, note: v.note, status: "قيد المراجعة", ...(pos || {}) });
    }
    await db.addCheckin({ code: ST.ME.code, kind: v.kind, place: v.place, note: v.note, meetingId, ...(pos || {}) });
    toast(meetingId ? "اتسجل تواجدك والاجتماع راح لمديرك" : `اتسجل تواجدك${pos ? "" : " (من غير موقع)"}`);
    await refresh();
  } catch (e) { toast(errMsg(e), true); btn.disabled = false; btn.textContent = "سجل موقعي دلوقتي"; }
}

// ---- forgotten password: the emailed link comes back here as ?token=... (or ?error=...)
let RESET_TOKEN = "";
function loginPanel(name, note = "") {
  for (const [id, n] of [["loginForm", "login"], ["forgotForm", "forgot"], ["resetForm", "reset"]]) $(`#${id}`).hidden = n !== name;
  for (const id of ["loginErr", "forgotMsg", "resetMsg"]) $(`#${id}`).textContent = "";
  if (note) $(name === "login" ? "#loginErr" : name === "forgot" ? "#forgotMsg" : "#resetMsg").textContent = note;
  $(`#${name === "login" ? "loginForm" : name === "forgot" ? "forgotForm" : "resetForm"} input:not([type=radio])`)?.focus();
}
function resetLanding() {
  const u = new URL(location.href), tok = u.searchParams.get("token"), bad = u.searchParams.get("error");
  if (!tok && !bad) return false;
  u.searchParams.delete("token"); u.searchParams.delete("error"); history.replaceState(null, "", u.pathname + u.search + u.hash);
  show("login");
  if (tok) { RESET_TOKEN = tok; loginPanel("reset"); }
  else loginPanel("forgot", "الرابط ده منتهي أو اتستخدم قبل كده. اطلب رابط جديد.");
  return true;
}
const resetErr = (e) => /rate|too many|429/i.test(`${e?.status} ${e?.message}`) ? "محاولات كتير. استنى دقيقة وجرب تاني." : /token|expired|invalid/i.test(`${e?.code} ${e?.message}`) ? "الرابط ده منتهي أو اتستخدم قبل كده. اطلب رابط جديد." : `حصلت مشكلة: ${e?.message || e}`;

async function forgotSubmit(v) {
  const btn = $("#forgotBtn"), msg = $("#forgotMsg"), label = btn.textContent; msg.textContent = "";
  if (!/^\S+@\S+\.\S+$/.test((v.email || "").trim())) { msg.textContent = "اكتب إيميل صحيح."; return; }
  btn.disabled = true; btn.textContent = "لحظة...";
  try { await db.requestReset(v.email.trim()); loginPanel("login", "لو الإيميل ده مسجل، هيوصله رابط تغيير الباسورد خلال دقايق. شوف الـ Spam كمان."); $("#loginErr").classList.add("okmsg"); }
  catch (e) { msg.textContent = resetErr(e); }
  finally { btn.disabled = false; btn.textContent = label; }
}
async function resetSubmit(v) {
  const btn = $("#resetBtn"), msg = $("#resetMsg"), label = btn.textContent; msg.textContent = "";
  if ((v.password || "").length < 8) { msg.textContent = "الباسورد لازم يكون 8 حروف أو أكتر."; return; }
  if (v.password !== v.password2) { msg.textContent = "الباسورد والتأكيد مش زي بعض. اكتبهم تاني."; return; }
  btn.disabled = true; btn.textContent = "لحظة...";
  try { await db.setNewPassword(RESET_TOKEN, v.password); RESET_TOKEN = ""; loginPanel("login", "الباسورد اتغير. ادخل بيه دلوقتي."); $("#loginErr").classList.add("okmsg"); }
  catch (e) { msg.textContent = resetErr(e); }
  finally { btn.disabled = false; btn.textContent = label; }
}
async function pwSubmit(v) {
  const btn = $("#pwSave"), msg = $("#pwMsg"), label = btn.textContent; msg.textContent = "";
  if ((v.password || "").length < 8) { msg.textContent = "الباسورد الجديد لازم يكون 8 حروف أو أكتر."; return; }
  if (v.password !== v.password2) { msg.textContent = "الباسورد والتأكيد مش زي بعض."; return; }
  if (v.password === v.current) { msg.textContent = "الباسورد الجديد لازم يختلف عن الحالي."; return; }
  btn.disabled = true; btn.textContent = "لحظة...";
  try { await db.changePassword(v.current, v.password); $("#pwDlg").close(); $("#pwForm").reset(); toast("الباسورد اتغير"); }
  catch (e) { msg.textContent = /password|invalid|credential/i.test(`${e?.code} ${e?.message}`) && !/short|length/i.test(e?.message) ? "الباسورد الحالي غلط." : resetErr(e); }
  finally { btn.disabled = false; btn.textContent = label; }
}

async function login(v) {
  const btn = $("#loginBtn"), err = $("#loginErr"), label = btn.textContent;
  err.textContent = ""; err.classList.remove("okmsg");
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) { err.textContent = "اكتب إيميل صحيح."; $("#loginForm [name=email]").focus(); return; }
  if (v.password.length < 8) { err.textContent = "الباسورد لازم يكون 8 حروف أو أكتر."; $("#loginForm [name=password]").focus(); return; }
  if (v.mode === "signup" && v.password !== v.password2) { err.textContent = "الباسورد والتأكيد مش زي بعض. اكتبهم تاني."; $("#loginForm [name=password2]").value = ""; $("#loginForm [name=password2]").focus(); return; }
  btn.disabled = true; btn.textContent = "لحظة…";
  try {
    if (v.mode === "signup") { await db.signUp(v.email.trim(), v.password, v.name?.trim() || ""); }
    await db.signIn(v.email.trim(), v.password);
    location.reload();
  } catch (e) {
    err.classList.remove("okmsg");
    err.textContent = v.mode === "signup" ? `مقدرتش أعمل الحساب: ${e.message || e}` : /rate|too many|429/i.test(`${e?.status} ${e?.message}`) ? "محاولات كتير. استنى دقيقة وجرب تاني." : "الإيميل أو الباسورد غلط. لو نسيته دوس (نسيت الباسورد؟).";
  } finally { btn.disabled = false; btn.textContent = label; }
}
document.addEventListener("input", (ev) => {
  if (ev.target.id === "comQ") { COMF.q = ev.target.value; const pos = ev.target.selectionStart; render(); const el = $("#comQ"); el.focus(); el.setSelectionRange(pos, pos); return; }
  if (ev.target.id === "crmQ") { ST.CRMF.q = ev.target.value; const pos = ev.target.selectionStart; render(); const el = $("#crmQ"); el.focus(); el.setSelectionRange(pos, pos); return; }
  if (ev.target.id === "rfQ") { ST.RF.q = ev.target.value; const pos = ev.target.selectionStart; render(); const el = $("#rfQ"); el.focus(); el.setSelectionRange(pos, pos); return; }
  if (ev.target.name === "mode") {
    const signup = ev.target.value === "signup";
    $("#nameRow").hidden = !signup; $("#pwHint").hidden = !signup; $("#pw2Row").hidden = !signup; $("#loginForm [name=password2]").required = signup;
    $("#loginBtn").textContent = signup ? "إنشاء الحساب" : "دخول"; $("#forgotLink").hidden = signup;
    $("#loginForm [name=password]").autocomplete = signup ? "new-password" : "current-password";
  }
});

// header menu: theme, refresh, sign out
function toggleMenu(force) {
  const pop = $("#menuPop"), b = $("#menuBtn"), open = force ?? b.getAttribute("aria-expanded") !== "true";
  b.setAttribute("aria-expanded", String(open));
  if (open) { pop.hidden = false; popMotion(pop, true); syncTheme(); pop.querySelector("button")?.focus(); }
  else popMotion(pop, false, () => { pop.hidden = true; });
}
const menuOpen = () => $("#menuBtn").getAttribute("aria-expanded") === "true";
const closeMenu = () => { if (menuOpen()) toggleMenu(false); };
function setTheme(t) {
  try { if (t === "auto") localStorage.removeItem("hr-theme"); else localStorage.setItem("hr-theme", t); } catch { /* storage blocked: applies for this visit only */ }
  if (t === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  syncTheme();
}
function syncTheme() { const cur = document.documentElement.dataset.theme || "auto"; document.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === cur))); document.querySelectorAll("[data-lang-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.langSet === LANG))); }
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && menuOpen()) { toggleMenu(false); $("#menuBtn").focus(); } });
document.addEventListener("click", (ev) => { if (!ev.target.closest(".menu")) closeMenu(); });
$("#moreSheet").addEventListener("click", (ev) => { if (ev.target === ev.currentTarget) sheetClose(ev.currentTarget); });
$("#moreSheet").addEventListener("cancel", (ev) => { ev.preventDefault(); sheetClose(ev.currentTarget); });


async function importFile(file) {
  const msg = $("#impMsg");
  let res;
  try { res = await readExport(file); } catch (e) { msg.textContent = e.message === "ole" ? "الملف ده بصيغة Excel أحدث. افتحه واحفظه CSV وارفعه تاني." : "مقدرتش أقرا الملف."; return; }
  if (!res.punches.length) { msg.textContent = "مفيش بصمات في الملف."; return; }
  const known = new Set(ST.S.employees.map((e) => e.code));
  const newCodes = Object.keys(res.names).filter((c) => !known.has(c));
  try {
    ST.busy = true;
    await db.addPunches(res.punches, (n, all) => (msg.textContent = `جاري الرفع ${n} من ${all}...`));
    if (ST.R.admin) for (const c of newCodes) { const nm = res.names[c]; await db.addEmployee(c, nm && nm !== c ? nm : `موظف ${c}`, ""); }
    ST.busy = false;
    ST.MONTHS = await db.months().catch(() => ST.MONTHS); ST.LAST = await db.lastPunchDay().catch(() => ST.LAST);
    const target = res.punches.map((p) => p[1].slice(0, 7)).sort().pop();
    toast(`اترفع ${res.punches.length} بصمة.${newCodes.length ? ` فيه ${newCodes.length} كود جديد${ST.R.admin ? " اتضاف للموظفين" : "، مدير النظام هيضيفهم"}.` : ""}`);
    await refresh(target);
  } catch (e) { ST.busy = false; msg.textContent = errMsg(e); }
}

startTranslation();
boot();

// Keeps the versioned files on the phone so the next visit opens fast (sw.js). Failure just means no speed-up.
if ("serviceWorker" in navigator) window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); }, { once: true });
