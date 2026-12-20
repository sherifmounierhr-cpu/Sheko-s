import * as db from "./db.js?v=202612201103";
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "./engine.js?v=202612201103";
import { SECTIONS, CRITERIA } from "./applyForm.js?v=202612201103";
import { LANG, LOCALE, setLang, startTranslation, tr, loadEnglish } from "./i18n.js?v=202612201103";
await loadEnglish(); // English lines first, so nothing is drawn in Arabic and then swapped
import { readSheets } from "./xlsx.js?v=202612201103";
import * as P from "./punch.js?v=202612201103";
import { shrink } from "./photo.js?v=202612201103";
import { prayerTimes, PRAYER_NAMES } from "./prayer.js?v=202612201103";
import { dueAlerts, prayersOn, placeOf } from "./alerts.js?v=202612201103";
import { pushState, enablePush, disablePush, testPush, resyncPush } from "./push.js?v=202612201103";
import { scopeAs, scopeEval, scopeTodos, scopeLive, scopeCrm, decidesFor, bossesOf } from "./viewas.js?v=202612201103";

const PERM_TYPES = ["إذن تأخير", "إذن انصراف مبكر", "إذن خلال اليوم", "إجازة اعتيادية", "إجازة عارضة", "إجازة مرضية", "إجازة بدون مرتب"];
const STATUSES = ["معتمد", "قيد المراجعة", "مرفوض"];
const MEET_KINDS = ["اجتماع مع عميل خارج المكتب", "معاينة موقع مع عميل", "اجتماع مع عميل في المكتب", "مأمورية عمل", "معرض / إيفنت"];
const RESULTS = ["حجز / تعاقد", "مهتم", "متابعة لاحقة", "غير مهتم", "لم يحضر العميل"];
const SOURCES = ["فيسبوك", "إنستجرام", "جوجل", "تيك توك", "واتساب", "ترشيح (ريفرال)", "مكالمة واردة", "زيارة مباشرة", "معرض"];
const ROLES = [["admin", "مدير النظام"], ["viewall", "يشوف الشركة كلها"], ["approveall", "يوافق على الشركة كلها"], ["pay", "المرتبات"], ["leads_assign", "توزيع الليدز"], ["uploader", "رفع البصمة"], ["meetings", "الاجتماعات"], ["manager", "مدير"], ["recruiter", "التوظيف"], ["evaluator", "التقييم الأسبوعي"], ["org_view", "يشوف الهيكل"], ["emp_docs", "بيانات الموظفين"]];
const KIND_AR = { penalty: "جزاء", warning: "إنذار", bonus: "منحة استثنائية" };
const ACT_ST = { pending: "قيد المراجعة", approved: "معتمد", rejected: "مرفوض", cancelled: "ملغي" };
const CHECK_KINDS = [["office", "في المكتب"], ["meeting", "اجتماع مع عميل"], ["site", "معاينة / موقع مشروع"], ["other", "مأمورية / أخرى"], ["leave", "مغادرة"]];
const checkKind = (k) => CHECK_KINDS.find(([v]) => v === k)?.[1] || k;

// tab id, label, who sees it
// tab id, label, who sees it, icon, nav group, short label for the phone bar
const TABS = [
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
  ["com", "العمولات", (r) => (r.commissions || r.commissions_view) && !VIEW, "receipt", "admin", "العمولات"],
  ["pay", "المرتبات", (r) => r.admin || r.pay, "cash", "admin", "المرتبات"],
  ["emp", "الموظفين", (r) => r.admin, "users", "admin", "الموظفين"],
  ["empdata", "بيانات الموظفين", (r) => r.admin || r.emp_docs, "lock", "admin", "بيانات الموظفين"],
  ["content", "محتوى التدريب", (r) => r.admin, "video", "admin", "التدريب"],
  ["set", "الإعدادات والفرق", (r) => r.admin, "settings", "admin", "الإعدادات"],
];
const GROUPS = [["me", "ليا"], ["team", "الفريق"], ["admin", "الإدارة"]];
const icon = (n, cls = "") => `<svg class="ic${cls ? " " + cls : ""}" aria-hidden="true" focusable="false"><use href="icons.svg#${n}"/></svg>`;
const empty = (ic, title, text = "") => `<div class="empty">${icon(ic)}<b>${esc(title)}</b>${text ? `<span>${text}</span>` : ""}</div>`;

let ME = null, R = {}, S = null, E = null, MONTHS = [], LAST = "";
let tab = "", dailyEmp = "", dailyFilter = "", empFilter = "", payFilter = "", reqFilter = "pending", meetPrefill = null, busy = false;
let EV = null, EVOPEN = false, EWDAY = "", RLEVEL = "", RTEAM = "";
let TR = null, QUIZ = null, PREVIEW = null, HIRE = null, REC = null, APP = null, RF = { status: "", position: "", sort: "date", q: "" };
let NOTIF = [], LIVE = null, LIVE_AT = "", COMP = null, CMT = {}, AUDIT = null, INVITE = null;
// to-do lists; "شوف شاشته" keeps the admin's own identity in REAL while VIEW is someone else
let TODO = [], TODO_EMP = "", TODO_EDIT = 0, VIEW = null, REAL = null, VSCOPE = null;
let ORG = null, ORG_SEL = "", ORG_UNIT = 0, ORG_DIRTY = new Set(), DEV = null, NOPUNCH = null;
// punching from the phone (neon/021_mobile_punch.sql)
let PUNCH = null, PUNCH_CH = null, PUNCH_MSG = "", PUNCH_LOCK = true, PDEV = null, PLIST = null, PPHOTO = {};
const WANT_PUNCH = new URLSearchParams(location.search).has("punch");

const $ = (s) => document.querySelector(s);
// links stored by an admin open only when they are plain https
const safeUrl = (u) => (/^https:\/\/[^\s"'<>]+$/i.test(String(u || "").trim()) ? String(u).trim() : "");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtMin = (m) => (m == null ? "" : String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"));
const to12 = (m) => { if (m == null) return ""; let h = Math.floor(m / 60); const mm = String(m % 60).padStart(2, "0"), p = h >= 12 ? "م" : "ص"; h = h % 12 || 12; return `${h}:${mm} ${p}`; };
const n2 = (v) => (Math.round(v * 100) / 100).toLocaleString("en-US");
const money = (v) => Math.round(v).toLocaleString("en-US");
const fmtDate = (d) => { const [, m, dd] = d.split("-"); return `${dd}/${m}`; };
const today = () => db.cairoDay(Date.now());
const nowHM = () => db.cairoTime(Date.now());
const mapLink = (lat, lng) => (lat == null ? "" : `<a href="https://maps.google.com/?q=${Number(lat)},${Number(lng)}" target="_blank" rel="noopener noreferrer">الخريطة</a>`);
// metres between two points
function dist(a, b) {
  const R = 6371000, r = (x) => (x * Math.PI) / 180, dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function officeTag(c) {
  const o = E?.st.office; if (!o?.lat || c.lat == null) return "";
  const m = Math.round(dist(o, c));
  return m <= (N0(o.radius) || 150) ? '<span class="pill p-ok">داخل المكتب</span>' : `<span class="pill p-mute">${m >= 1000 ? (m / 1000).toFixed(1) + " كم" : m + " م"} من المكتب</span>`;
}
const fmtTs = (ts) => `${fmtDate(db.cairoDay(ts))} ${to12(toMin(db.cairoTime(ts)))}`;
function locate() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error("الجهاز مش بيدعم تحديد الموقع"));
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }),
      (e) => rej(new Error(e.code === 1 ? "اسمح للموقع باستخدام الـ Location من إعدادات المتصفح" : "مقدرتش أحدد الموقع")),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}
const empName = (e) => e?.name?.trim() || `بدون اسم - ${e?.code ?? ""}`;
const empBy = (code) => S.employees.find((e) => e.code === code);
const nameOf = (code) => (empBy(code) ? empName(empBy(code)) : code);
const teamOf = (id) => S.teams.find((t) => String(t.id) === String(id));
const has = (v) => v !== "" && v != null;
const N0 = (v) => Number(v) || 0;
const opts = (list, sel, blank) => (blank != null ? `<option value="">${esc(blank)}</option>` : "") +
  list.map((v) => { const [val, lab] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(val)}"${String(val) === String(sel) ? " selected" : ""}>${esc(lab)}</option>`; }).join("");
const empOpts = (sel, blank, list = S.employees) => opts(list.map((e) => [e.code, `${e.code} - ${empName(e)}`]), sel, blank);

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
  return new Promise((res) => { d.addEventListener("close", () => res(d.returnValue === "yes"), { once: true }); d.showModal(); y.focus(); });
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
const BUILD = "202612201103";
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
  const user = await db.currentUser().catch(() => null);
  if (!user) { show("login"); return; }
  // these two don't need the person's record, so they run while it loads
  const monthsP = Promise.all([db.months().catch(() => []), db.lastPunchDay().catch(() => "")]);
  try { ME = await db.me(user); } catch (e) { show("login"); toast(errMsg(e), true); return; }
  R = rolesFor(ME);
  if (ME.off) { show("pending"); $("#pendingEmail").textContent = ME.email || ""; $("#pendingNote").textContent = "موقوف لأن الموظف المربوط بيه مبقاش شغال. لو ده غلط، كلّم الموارد البشرية."; $("#inviteForm").hidden = true; $("#claim").hidden = true; $("#pendingTitle").textContent = "الحساب موقوف"; return; }
  if (!TABS.some(([, , f]) => f(R))) { show("pending"); $("#pendingEmail").textContent = ME.email || ""; return; }
  show("app");
  $("#who").textContent = ME.email || "";
  [MONTHS, LAST] = await monthsP;
  const cur = today().slice(0, 7);
  await refresh(MONTHS.includes(cur) || !MONTHS.length ? cur : MONTHS[0]);
  pollNotifications();
  setInterval(tick, 1000);
  setInterval(() => { if (document.visibilityState === "visible") pollNotifications(); }, 60000);
  setInterval(() => { if (document.visibilityState === "visible" && tab === "live") loadLive(); }, 30000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { pollNotifications(); if (tab === "live") loadLive(); } });
  if (R.admin) db.purgeLocations().catch(() => {});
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
const loadR = () => (VIEW ? REAL.R : R);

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

const unread = () => NOTIF.filter((n) => !n.read_at).length;
let notifSeen = null;
async function pollNotifications() {
  try {
    NOTIF = VIEW ? await db.notificationsOf(VIEW.id, 60) : await db.notifications(60);
    const ids = NOTIF.filter((n) => !n.read_at).map((n) => n.id);
    if (notifSeen && !VIEW && ids.some((id) => !notifSeen.has(id))) toast(`عندك ${unread()} إشعار جديد`);
    notifSeen = new Set(ids);
    renderTabs();
    if (tab === "inbox" && !typing()) render();
  } catch { /* the inbox is optional; the rest of the page still works */ }
}

const typing = () => { const a = document.activeElement; return a && $("#main").contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName); };
async function loadLive() {
  try {
    LIVE = await db.live(today()); if (VSCOPE) LIVE = scopeLive(LIVE, VSCOPE); LIVE_AT = timeFmt.format(new Date());
    await loadThreads("meetings", [...LIVE.meetings.map((m) => m.id), ...S.meetings.filter((m) => m.rawStatus === "pending").map((m) => m.id)]);
    if (tab === "live" && !typing()) render();
  } catch (e) { toast(errMsg(e), true); }
}

async function loadThreads(table, ids) {
  ids = [...new Set(ids)];
  const rows = await db.comments(table, ids).catch(() => []);
  for (const id of ids) CMT[`${table}|${id}`] = [];
  for (const c of rows) (CMT[`${c.ref_table}|${c.ref_id}`] ??= []).push(c);
}

function show(view) { for (const v of ["setup", "login", "pending", "app"]) $(`#view-${v}`).hidden = v !== view; }

// Sometimes the very first load right after opening comes back without the
// signed-in person's own employee row (see GLITCH in the connection check).
// Retry once, quietly, and keep what the first answer looked like.
let RETRIED = false, GLITCH = null;
async function refresh(month = S?.meta.month) {
  busy = true; $("#main").setAttribute("aria-busy", "true");
  if (!S) skeleton();
  try {
    const LR = loadR();
    // everything that doesn't depend on the page's own data is asked for in the same round
    const [s0, tr0, rec0, todo0, dev0, crm0, com0, mycom0, ns0, bm0, nt0, unk0] = await Promise.all([
      db.load(month, LR),
      db.loadTraining(LR).catch(() => null),
      (LR.admin || LR.recruiter) && (R.admin || R.recruiter) ? db.loadRecruit().catch(() => null) : null,
      db.loadTodos().catch(() => []),
      R.admin || R.uploader ? db.deviceStatus().catch(() => null) : null,
      db.loadCrm().catch(() => null),
      !VIEW && (R.commissions || R.commissions_view) ? db.loadCom().catch(() => null) : null,
      !VIEW && ME.code ? db.myCommissions().catch(() => []) : [],
      !VIEW && (R.admin || R.emp_docs) ? db.newStaff().catch(() => null) : null,
      !VIEW && ME.code ? db.myBreak().catch(() => null) : null,
      !VIEW && ME.code ? db.myNotify().catch(() => null) : null,
      !VIEW && (R.admin || R.emp_docs) ? db.unknownPunches().catch(() => null) : null,
    ]);
    UNKNOWN = unk0;
    NEWSTAFF = ns0; BRK_ME = bm0; NOTIFY = nt0;
    S = s0; TR = tr0; REC = rec0; TODO = todo0;
    if (ME.code && !VIEW && !RETRIED && !S.employees.some((e) => e.code === ME.code)) {
      RETRIED = true;
      const st = await db.client.rpc("hr_my_state").then((r) => r.data ?? r.error?.message).catch((e) => e.message);
      const again = await db.client.from("employees").select("code").limit(1).then((r) => (r.error ? r.error.message : r.data.length)).catch((e) => e.message);
      GLITCH = { at: new Date().toLocaleTimeString("en-GB"), employees: S.employees.length, teams: S.teams.length, punches: Object.keys(S.punches).length, again, state: st,
        trace: db.TRACE.slice(-14).map((x) => `${x.what}:${x.st}:${x.range}:${x.sub}:${x.left}`) };
      try { sessionStorage.setItem("hr-glitch", JSON.stringify(GLITCH)); } catch { /* storage blocked */ }
      await new Promise((r) => setTimeout(r, 800));
      busy = false;
      return refresh(month);
    }
    VSCOPE = null;
    if (VIEW && !R.admin) ({ S, TR, REC, v: VSCOPE } = scopeAs(VIEW, S, TR, REC, VIEW.evalTeams));
    if (VSCOPE) TODO = scopeTodos(TODO, VSCOPE);
    E = createEngine(S, LAST);
    DEV = dev0;
    CRM = crm0;
    if (CRM && VSCOPE) CRM = scopeCrm(CRM, VSCOPE, VIEW);
    R.crm = !!CRM && db.crmReady && (CRM.leads.some((l) => l.owner === ME.code) || ["sales", "lead"].includes(empBy(ME.code)?.position));
    COM = com0;
    if (COM) comMe();
    MYCOM = mycom0;
    R.mycom = MYCOM.length > 0;
    R.trainee = !!TR?.plans.some((p) => p.code === ME.code);
    R.mentor = !!TR?.plans.some((p) => p.mentor && p.mentor === ME.code && p.status === "active");
    COMP = null;
    if (!tab || !visibleTabs().some(([k]) => k === tab)) tab = visibleTabs()[0][0];
    // draw what we have now; the tab's own extra data follows and redraws the page
    render();
    await beforeTab();
    render();
    startTour();
  } catch (e) { toast(errMsg(e), true); }
  finally { busy = false; $("#main").removeAttribute("aria-busy"); }
}

async function act(fn, okMsg) {
  // yield a task first so a Tab that triggered the save lands on the next field before we re-render
  try { await fn(); await new Promise((r) => setTimeout(r)); if (okMsg) toast(typeof okMsg === "function" ? okMsg() : okMsg); await refresh(); }
  catch (e) { toast(errMsg(e), true); render(); }
}

const visibleTabs = () => TABS.filter(([, , f]) => f(R));

// data a tab needs beyond the month load
async function beforeTab() {
  // what this tab needs is asked for together, not one request after another
  const job = (on, fn) => (on ? fn() : null);
  await Promise.all([
    job(tab === "field" && ME.code, () => loadThreads("meetings", S.meetings.filter((m) => m.code === ME.code).map((m) => m.id))),
    job(tab === "live", () => loadLive()),
    job(tab === "org", async () => { await orgLoad(); if (R.admin) await evalLoad(); }),
    job(tab === "upload", async () => { DEV = await db.deviceStatus().catch(() => null); if (R.admin) { NOPUNCH = await db.noPunch().catch(() => null); PDEV = await db.punchDevices().catch(() => null); } }),
    job(tab === "home" && ME.code && !VIEW, () => punchLoad()),
    job(tab === "home" && ME.code && !VIEW, () => profileLoad()),
    job(tab === "home" && ME.code && !VIEW, async () => { BDAY = await db.birthdays(1).catch(() => null); }),
    job(tab === "set", async () => { BRK = await db.teamBreaks().catch(() => null); if (R.admin) PUSHST = await db.pushStatus().catch(() => null); }),
    job(tab === "home" && ME.code && !VIEW, async () => { PUSH = await pushState(); if (PUSH === "on") resyncPush(); }),
    job(tab === "empdata", async () => { PSTAT = await db.profilesStatus().catch(() => null); if (PROFSEL) await profileOpen(PROFSEL); }),
    job(tab === "daily", async () => { PLIST = await db.punchList(S.meta.month).catch(() => null); }),
    job(tab === "weekly" || tab === "reports" || tab === "trainees" || (tab === "home" && ME.code), () => evalLoad()),
    job(tab === "home" || tab === "actions", () => loadThreads("actions", S.actions.map((a) => a.id))),
  ]);
  if (tab === "inbox" && unread() && !VIEW) { const ids = NOTIF.filter((n) => !n.read_at).map((n) => n.id); db.markRead(ids).then(() => { const t = new Date().toISOString(); NOTIF.forEach((n) => (n.read_at ??= t)); renderTabs(); }).catch(() => {}); }
}
async function go(t) { tab = t; render(); await beforeTab(); render(); }

// ---------------------------------------------------------------- render
// Desktop: grouped sidebar. Phone: the 4 most used places plus "المزيد".
function renderTabs() {
  if (!S) return;
  const newApps = REC?.apps.filter((a) => a.status === "new").length || 0;
  const badges = { recruit: newApps ? `<span class="badge" aria-label="${newApps} طلب جديد">${newApps}</span>` : "", requests: badge(), inbox: unread() ? `<span class="badge" aria-label="${unread()} جديد">${unread()}</span>` : "", actions: actBadge(), live: meetBadge(), empdata: NEWSTAFF?.length && !VIEW ? `<span class="badge" aria-label="${NEWSTAFF.length} جديد">${NEWSTAFF.length}</span>` : "" };
  const vis = visibleTabs();
  const item = ([k, l, , ic], short) => `<button class="nav-item" data-tab="${k}"${k === tab ? ' aria-current="page"' : ""}>${icon(ic)}<span>${short || l}</span>${badges[k] || ""}</button>`;
  const groups = GROUPS.map(([g, gl]) => { const list = vis.filter((t) => t[4] === g); return list.length ? `<div class="nav-group" role="group" aria-label="${gl}"><h2>${gl}</h2>${list.map((t) => item(t)).join("")}</div>` : ""; }).join("");
  $("#side").innerHTML = groups;
  $("#moreList").innerHTML = groups;
  const top = vis.slice(0, vis.length > 5 ? 4 : 5);
  const moreBadge = vis.slice(top.length).some(([k]) => badges[k]);
  $("#bottom").style.gridTemplateColumns = `repeat(${top.length + (vis.length > top.length ? 1 : 0)}, 1fr)`;
  $("#bottom").innerHTML = top.map((t) => item(t, t[5])).join("") +
    (vis.length > top.length ? `<button class="nav-item" id="moreBtn" aria-haspopup="dialog"${vis.slice(top.length).some(([k]) => k === tab) ? ' aria-current="page"' : ""}>${icon("dots")}<span>المزيد</span>${moreBadge ? '<span class="badge" aria-label="فيه جديد">•</span>' : ""}</button>` : "");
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
function render() {
  const fk = focusKey();
  renderTabs();
  $("#who").textContent = ME.code && empBy(ME.code) ? `${nameOf(ME.code)} · ${ME.email || ""}` : ME.email || "";
  const set = new Set([S.meta.month, ...MONTHS]);
  $("#roleChips").innerHTML = (R.admin ? [["admin", "مدير النظام"]] : ROLES.filter(([r]) => ME.roles.includes(r))).map(([, l]) => `<span class="pill p-acc">${l}</span>`).join("") + (ME.code ? `<span class="pill p-mute">${esc(nameOf(ME.code))}</span>` : "");
  const views = { empdata, com, mycom, leads, crm, org, tasks, reports, home, inbox, field, live, actions, dash, mine, train, requests, daily, meet, weekly, recruit, upload, sum, trainees, pay, emp, content, set: settings };
  const warn = !db.portalReady && R.admin ? `<div class="banner">${icon("alert-triangle")}جداول بوابة الموظفين لسه مش ظاهرة. شغّل neon/002_portal.sql في Neon SQL Editor، وبعدين حدّث الـ schema cache من صفحة Data API.</div>` : "";
  const staleDev = tab !== "upload" && (R.admin || R.uploader) && DEV?.find(deviceStale);
  const devWarn = staleDev ? `<div class="banner bad">${icon("fingerprint")}<span class="spacer">جهاز البصمة مبعتش بصمات ${ago(staleDev.lastSeen)}. اتأكد إن كمبيوتر المكتب شغال.</span><button class="btn" data-go="upload">التفاصيل</button></div>` : "";
  const [, label, , ic] = TABS.find(([k]) => k === tab);
  const title = ["home", "field", "live", "train"].includes(tab) ? `<h2 class="sr-only">${label}</h2>` : `<div class="page-title">${icon(ic)}<h2>${label}</h2></div>`;
  const vbar = VIEW ? `<div class="viewas" role="status">${icon("eye")}<span class="spacer">بتشوف البوابة زي <b>${esc(VIEW.name || (VIEW.code && nameOf(VIEW.code)) || VIEW.email)}</b> · عرض فقط<span class="wide-only">، مفيش أي تعديل بيتحفظ</span></span><button class="btn" id="viewExit">رجوع لحسابي</button></div>` : "";
  $("#main").innerHTML = `${vbar}<section class="panel" aria-label="${label}">${title}${MONTH_TABS.includes(tab) ? monthBar() : ""}${warn}${devWarn}${views[tab](S.meta.month)}</section>`;
  document.title = `${label} | Everest Eco System`;
  tick();
  labelControls();
  if (fk) { const el = document.querySelector(fk); if (el) el.focus({ preventScroll: true }); }
}
// the pages that show a month's figures have their own month picker (it used to sit in the header)
const MONTH_TABS = ["dash", "daily", "mine", "requests", "meet", "sum", "pay"];
function monthBar() {
  const set = new Set([S.meta.month, ...MONTHS]);
  return `<label class="month-pick"><span>الشهر</span><select data-month-pick aria-label="الشهر">${opts([...set].sort().reverse().map((m) => [m, m.split("-").reverse().join(" / ")]), S.meta.month)}</select></label>`;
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
const actBadge = () => { const n = R.admin ? S.actions.filter((a) => a.status === "pending" || (a.objection && !a.decisionNote)).length : 0; return n ? `<span class="badge">${n}</span>` : ""; };
const canDecideMeet = (m) => R.admin || (R.meetings && m.code !== ME.code) || decides(m.code);
const meetBadge = () => { const n = S.meetings.filter((m) => m.rawStatus === "pending" && canDecideMeet(m)).length; return n ? `<span class="badge">${n}</span>` : ""; };

// a comment thread under a meeting or an action
function thread(table, id) {
  const list = CMT[`${table}|${id}`];
  if (!list) return "";
  return `<div class="thread">${list.map((c) => `<div class="cm${c.author_code && c.author_code === ME.code ? " me" : ""}"><b>${esc(c.author_code ? nameOf(c.author_code) : "الإدارة")}</b> <span class="note">${fmtTs(c.created_at)}</span><div>${esc(c.body)}</div></div>`).join("")}
    <form class="row cform" data-ct="${table}" data-cid="${id}"><input type="text" name="body" maxlength="2000" placeholder="اكتب تعليق أو رد" required class="grow" aria-label="تعليق"><button class="btn" type="submit">إرسال</button></form></div>`;
}

const kindPill = (k) => `<span class="pill ${k === "bonus" ? "p-ok" : k === "warning" ? "p-warn" : "p-bad"}">${KIND_AR[k] || k}</span>`;
const actValue = (a, rate) => [a.days ? `${n2(a.days)} يوم` : "", a.amount ? `${money(a.amount)} جنيه` : ""].filter(Boolean).join(" + ") + (rate && a.days ? ` <span class="note">(${money(a.days * rate)} ج)</span>` : "");

// ---------------------------------------------------------------- employee home
// status -> heatmap tone
const tone = (st) => /حاضر|مهمة|معفى/.test(st) ? "ok" : /تأخير|انصراف|ناقصة/.test(st) ? "warn" : st === "غياب" ? "bad" : st === "إجازة" ? "info" : "";
function monthCal(e, ym) {
  const rows = E.summary(e, ym).rows, first = rows[0].w, td = today();
  const head = [0, 1, 2, 3, 4, 5, 6].map((i) => `<span class="dn" aria-hidden="true">${"حنثرخجس"[i]}</span>`).join("");
  const blanks = Array.from({ length: first }, () => '<span class="d blank" aria-hidden="true"></span>').join("");
  const cells = rows.map((r) => {
    const t = r.type !== "يوم عمل" ? "" : r.future ? "" : tone(r.status);
    // built in pieces so each one finds its English line
    const tip = [`${DAYS[r.w]} ${fmtDate(r.d)}: ${r.status}`, r.pin != null && `دخول ${to12(r.pin)}`, r.pout != null && `خروج ${to12(r.pout)}`, r.fin && `خصم ${n2(r.fin)} يوم`]
      .filter(Boolean).map(tr).join(LANG === "en" ? ", " : "، ");
    return `<button type="button" class="d ${t}${r.d === td ? " today" : ""}" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${Number(r.d.slice(8))}</button>`;
  }).join("");
  return `<div class="cal" role="group" aria-label="حضور الشهر يوم بيوم">${head}${blanks}${cells}</div>
    <p class="cal-tip note" id="calTip" aria-live="polite">اضغط على أي يوم تشوف تفاصيله.</p>
    <div class="legend"><span><i style="background:var(--ok)"></i>في الميعاد</span><span><i style="background:var(--warn)"></i>تأخير أو ناقصة</span><span><i style="background:var(--bad)"></i>غياب</span><span><i style="background:var(--info)"></i>إجازة</span></div>`;
}
// Remembers which sections the user opened, so a re-render keeps them open.
const OPEN = new Map();
document.addEventListener("toggle", (ev) => { const k = ev.target.dataset?.fold; if (k) OPEN.set(k, ev.target.open); }, true);
const fold = (ik, title, body, open = false, extra = "") => { const [ic, key = ic] = ik.split("#"); return `<details class="fold" data-fold="${key}"${OPEN.get(key) ?? open ? " open" : ""}><summary>${icon(ic)}<span>${title}</span>${extra}${icon("chevron-down", "chev")}</summary><div class="body">${body}</div></details>`; };

// Personal data (neon/024_employee_data.sql). An employee completes their own from the home page;
// the admin and anyone with "بيانات الموظفين" see everyone's on their own page.
// Break time (neon/026_break_prayer.sql): each team has a window; the person sees theirs on the home page and
// is alerted when it starts, shortly before it ends, and when it ends. Not on weekly days off or holidays.
let BRK_ME = null, NOTIFY = null, BRK = null, PUSH = null, PUSHST = null, PUSHBUSY = false;
const BRK_SEEN = new Set();
const cairoHM = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const nowMin = (d = new Date()) => { const [h, m] = cairoHM.format(d).split(":").map(Number); return h * 60 + m; };
const breakActive = () => !VIEW && !!ME?.code && !!BRK_ME && !!E && E.st.breakOn !== false && E.st.breakOn !== 0 && !!empBy(ME.code) && E.dayRow(empBy(ME.code), today()).type === "يوم عمل";
function brkStateText(d = new Date()) {
  const s = toMin(BRK_ME.start), e = toMin(BRK_ME.end), n = nowMin(d);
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
  const e = empBy(ME.code);
  const person = { shiftIn: e?.in, shiftOut: e?.out, off: e?.off, brk: brk ? { start: BRK_ME.start, end: BRK_ME.end } : null, wantBreak: NOTIFY?.break !== false, wantPrayer: NOTIFY?.prayer !== false, muslim: pray };
  for (const a of dueAlerts({ st: E.st, person, day: today(), nowMin: n })) {
    const key = `${today()}|${a.kind}`;
    if (!BRK_SEEN.has(key)) { BRK_SEEN.add(key); alertBar(a.text); }
  }
}
function breakCard() {
  if (!breakActive()) return "";
  return `<div class="card"><h2>${icon("clock")}البريك</h2>
    <p>فريقك: <b>${esc(BRK_ME.team)}</b>. بريكك من <b class="tabnum">${to12(toMin(BRK_ME.start))}</b> لـ <b class="tabnum">${to12(toMin(BRK_ME.end))}</b>
      <span class="pill p-acc" data-brkstate>${brkStateText()}</span></p>
    <label class="row" for="ntBreak"><input id="ntBreak" type="checkbox" data-notify="break"${NOTIFY?.break === false ? "" : " checked"}> نبّهني عند بداية البريك ونهايته</label></div>`;
}
// Prayer reminders (step 2): for people marked Muslim who keep the switch on. The times come from prayer.js for
// the office location (Alexandria until it is set). Only the prayers that fall inside the person's work hours.
function prayerTimesToday() { const [y, m, d] = today().split("-").map(Number), [lat, lng] = placeOf(E.st); return prayerTimes(y, m, d, lat, lng); }
const prayersToday = (e) => prayersOn(E.st, { shiftIn: e?.in, shiftOut: e?.out }, today());
const prayerActive = () => !VIEW && !!ME?.code && !!NOTIFY?.muslim && !!E && E.st.prayerOn !== false && !!empBy(ME.code) && E.dayRow(empBy(ME.code), today()).type === "يوم عمل";
function prayStateText(d = new Date()) {
  const list = prayersToday(empBy(ME.code)), n = nowMin(d), len = N0(E.st.prayerMin) || 15;
  const cur = list.find((p) => n >= p.at && n < p.at + len);
  if (cur) return `وقت صلاة ${PRAYER_NAMES[cur.k]} دلوقتي، عندك لحد ${to12(cur.at + len)}`;
  const next = list.find((p) => p.at > n);
  return next ? `الصلاة الجاية: ${PRAYER_NAMES[next.k]} بعد ${next.at - n} دقيقة` : "خلصت صلوات النهارده";
}
function prayerCard() {
  if (!prayerActive()) return "";
  const list = prayersToday(empBy(ME.code)), n = nowMin(), len = N0(E.st.prayerMin) || 15;
  return `<div class="card"><h2>${icon("clock")}الصلاة</h2>
    ${list.length ? `<div class="row">${list.map((p) => `<span class="pill ${p.at + len <= n ? "p-mute" : "p-acc"}">${PRAYER_NAMES[p.k]} <b class="tabnum">${to12(p.at)}</b></span>`).join(" ")}</div>
      <p class="note" data-praystate>${prayStateText()}</p>` : '<p class="note">مفيش صلاة جوه ساعات شغلك النهارده.</p>'}
    <p class="note">مدة الصلاة ${len} دقيقة، ومحسوبة من وقت الشغل ومش بتأثر على بصمتك.</p>
    <label class="row" for="ntPrayer"><input id="ntPrayer" type="checkbox" data-notify="prayer"${NOTIFY?.prayer === false ? "" : " checked"}> ذكّرني بمواعيد الصلاة</label></div>`;
}

// Alerts on the phone when the portal is closed (step 3). Shown to people who have a break or prayer alert.
function phoneAlertsCard() {
  if (VIEW || !ME?.code || !PUSH || PUSH === "unsupported" || !(breakActive() || prayerActive())) return "";
  const body = {
    on: `<p>التنبيهات شغالة على الموبايل ده. هتوصلك حتى لو البوابة مقفولة.</p>
      <div class="row"><button type="button" class="btn" data-push="test"${PUSHBUSY ? " disabled" : ""}>${icon("bell")}جرّب تنبيه</button><button type="button" class="btn" data-push="off"${PUSHBUSY ? " disabled" : ""}>إيقاف</button></div>`,
    off: `<p>فعّل التنبيهات عشان البريك والصلاة توصلك على الموبايل حتى لو البوابة مقفولة. هيطلب منك المتصفح الإذن.</p>
      <div class="row"><button type="button" class="btn primary" data-push="on"${PUSHBUSY ? " disabled" : ""}>${icon("bell")}فعّل التنبيهات</button></div>`,
    denied: `<p class="note">التنبيهات مقفولة من إعدادات المتصفح للموقع ده. افتح إعدادات الموقع، اسمح بالإشعارات، وارجع جرّب تاني.</p>`,
    install: `<p>على الأيفون لازم تضيف البوابة لشاشة الرئيسية الأول: دوس زرار المشاركة، اختار (إضافة إلى الشاشة الرئيسية)، افتح البوابة من الأيقونة الجديدة، وبعدين فعّل التنبيهات من هنا.</p>`,
  }[PUSH];
  return body ? `<div class="card"><h2>${icon("bell")}تنبيهات الجهاز</h2>${body}</div>` : "";
}
function pushStatusLine() {
  if (PUSHST === null) return '<p class="note">تنبيهات الموبايل: شغّل neon/027_push.sql في Neon عشان تتفعل.</p>';
  const ago = PUSHST.last_run ? Math.max(0, Math.round((Date.now() - new Date(PUSHST.last_run)) / 60000)) : null;
  const run = ago == null ? "المرسل لسه ما اشتغلش" : ago <= 3 ? "المرسل شغال دلوقتي" : `آخر تشغيل للمرسل من ${ago} دقيقة`;
  return `<p class="note">تنبيهات الموبايل: ${run}. ${PUSHST.devices} جهاز عند ${PUSHST.people} موظف، واتبعت النهارده ${PUSHST.sent_today} تنبيه.</p>`;
}
function breakSettingsCard() {
  const rows = (BRK || []).map((b) => `<tr><td>${esc(b.team)}</td><td class="num">${b.members}</td>
    <td><input type="time" data-bstart="${b.team_id}" value="${esc(b.start_time || "")}" aria-label="بداية بريك ${esc(b.team)}"></td>
    <td><input type="time" data-bend="${b.team_id}" value="${esc(b.end_time || "")}" aria-label="نهاية بريك ${esc(b.team)}"></td>
    <td><div class="row nowrap"><button type="button" class="btn sm primary" data-bsave="${b.team_id}">حفظ</button>${b.start_time ? `<button type="button" class="btn sm" data-bclear="${b.team_id}">مسح</button>` : ""}</div></td></tr>`).join("");
  return `<div class="card"><h2>${icon("clock")}البريك والصلاة</h2>
    <p class="note">البريك لكل فريق في وقت مختلف عشان الزحمة تتوزع. كل موظف بيشوف بريك فريقه في صفحته، وبيتنبه في بدايته ونهايته. مفيش تنبيه في الإجازات الأسبوعية والرسمية.</p>
    <form class="add">
      <label class="row" for="sBreakOn"><input id="sBreakOn" type="checkbox" data-sflag="breakOn"${E.st.breakOn !== false ? " checked" : ""}> تفعيل تنبيه البريك</label>
      <label>مدة البريك الافتراضية (دقيقة)<input type="number" min="5" max="180" step="5" data-s="breakMin" value="${esc(E.st.breakMin)}"></label>
      <label>تنبيه قبل نهاية البريك بـ (دقيقة، 0 = من غير)<input type="number" min="0" max="30" step="1" data-s="breakWarn" value="${esc(E.st.breakWarn)}"></label>
      <label class="row" for="sPrayerOn"><input id="sPrayerOn" type="checkbox" data-sflag="prayerOn"${E.st.prayerOn !== false ? " checked" : ""}> تفعيل تذكير الصلاة</label>
      <label>مدة الصلاة (دقيقة)<input type="number" min="5" max="60" step="5" data-s="prayerMin" value="${esc(E.st.prayerMin)}"></label></form>
    <p class="note">تذكير الصلاة بيوصل للموظفين المسلمين (الديانة بتتحدد من صفحة بيانات الموظفين) في الظهر والعصر والمغرب، لو الصلاة جوه ساعات شغل الموظف. المواعيد بتتحسب على موقع المكتب${E.st.office?.lat ? "" : " (لسه مش متسجل، فبنستخدم الإسكندرية: سجّله من نطاق المكتب)"}.
      مواعيد النهارده: ${(() => { const t = prayerTimesToday(); return ["dhuhr", "asr", "maghrib"].map((k) => `<span>${PRAYER_NAMES[k]} <b class="tabnum">${to12(t[k])}</b></span>`).join(" · "); })()}</p>
    ${BRK === null ? '<p class="note">شغّل neon/026_break_prayer.sql في Neon الأول عشان تحدد بريك الفرق.</p>'
      : `<div class="tbl flat"><table><thead><tr><th>الفريق</th><th>عدد الأفراد</th><th>بداية البريك</th><th>نهاية البريك</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`}
    ${pushStatusLine()}</div>`;
}

// New people on the fingerprint device (neon/025_new_staff.sql): the list, completing their data, and
// the registration link sent on WhatsApp. Completing (salary, training, invite) is the admin's; the
// people with "بيانات الموظفين" see the list and fill the personal data.
let NEWSTAFF = null, NSOPEN = "", NSWA = null, UNKNOWN = null;
function newStaffCard() {
  if (NEWSTAFF === null) return "";
  if (!NEWSTAFF.length) return `<div class="card"><h2>${icon("fingerprint")}موظفين جدد على جهاز البصمة</h2><p class="note">مفيش موظف جديد محتاج استكمال دلوقتي.</p></div>`;
  const miss = (x) => [!x.has_employee ? "لسه مش موظف" : "", x.has_employee && !x.has_name ? "الاسم" : "", !x.has_salary ? "المرتب" : "", !x.has_phone ? "الموبايل" : "", x.has_employee && !x.has_religion ? "الديانة" : "",
    x.has_employee && x.experience !== "experienced" && !x.has_training ? "الخبرة أو التدريب" : ""].filter(Boolean).map((t) => `<span class="pill p-warn">${t}</span>`).join(" ");
  const rows = NEWSTAFF.map((x) => `<tr><td>${esc(x.code)}</td><td>${esc(x.has_name ? x.name : "-")}</td><td>${fmtDate(String(x.first_seen).slice(0, 10))}</td><td>${miss(x)}</td>
    <td><div class="row nowrap">${R.admin ? `<button type="button" class="btn sm primary" data-ns="${esc(x.code)}">${icon("pencil")}استكمال</button>` : ""}<button type="button" class="btn sm" data-nsx="${esc(x.code)}">تجاهل</button></div></td></tr>`).join("");
  return `<div class="card"><h2>${icon("fingerprint")}موظفين جدد على جهاز البصمة <span class="pill p-warn">${NEWSTAFF.length}</span></h2>
    <p class="note">النظام اكتشف أكواد جديدة على الجهاز. ${R.admin ? "دوس (استكمال) وكمّل الاسم والمرتب والموبايل، ولو مفيش خبرة حدد مدة التدريب، وبعدها ابعتله رابط التسجيل على واتساب." : "الأدمن هو اللي بيكمّل المرتب ومدة التدريب. تقدر تسجل الموبايل والبيانات الشخصية من الجدول اللي تحت."} (كود مش موظف؟ دوس تجاهل.)</p>
    <div class="tbl flat"><table><thead><tr><th>الكود</th><th>الاسم</th><th>ظهر على الجهاز</th><th>الناقص</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}
// Codes that punch regularly on the device but belong to nobody yet (neon/028_unknown_punches.sql).
// Completing one reuses the same panel as the new-staff list (data-ns).
function unknownCard() {
  if (UNKNOWN === null) return "";
  const seen = new Set((NEWSTAFF || []).map((x) => x.code));
  const all = UNKNOWN.filter((x) => !seen.has(x.code)), live = all.filter((x) => !x.ignored), hid = all.length - live.length;
  const head = `<h2>${icon("fingerprint")}بصمات متكررة لأكواد مش متسجلة${live.length ? ` <span class="pill p-warn">${live.length}</span>` : ""}</h2>`;
  if (!all.length) return `<div class="card">${head}<p class="note">مفيش كود بيبصم بشكل متكرر من غير ما يكون ليه موظف.</p></div>`;
  const day = (t) => fmtDate(String(t).slice(0, 10));
  const row = (x) => `<tr${x.ignored ? ' class="muted"' : ""}><td>${esc(x.code)}</td><td>${x.has_employee ? `<span class="pill p-mute">اسم مؤقت</span>` : `<span class="pill p-warn">مش موظف</span>`}</td>
    <td>${esc(x.days_30)} يوم من آخر 30</td><td>${esc(x.punches)}</td><td>${day(x.first_ts)}</td><td>${day(x.last_ts)}</td>
    <td><div class="row nowrap">${x.ignored ? `<button type="button" class="btn sm" data-nsr="${esc(x.code)}">رجّعه</button>`
      : `${R.admin ? `<button type="button" class="btn sm primary" data-ns="${esc(x.code)}">${icon("pencil")}استكمال</button>` : ""}<button type="button" class="btn sm" data-nsx="${esc(x.code)}">تجاهل</button>`}</div></td></tr>`;
  return `<div class="card">${head}
    <p class="note">أكواد بتبصم في يومين أو أكتر ومفيش موظف مسجل بيها. دوس (استكمال) وسجّل صاحب الكود، أو (تجاهل) لو كود تجربة.${hid ? ` فيه ${hid} متجاهل، ظاهرين تحت لو عايز ترجّعهم.` : ""}</p>
    <div class="tbl flat"><table><thead><tr><th>الكود</th><th>الحالة</th><th>الانتظام</th><th>عدد البصمات</th><th>أول بصمة</th><th>آخر بصمة</th><th></th></tr></thead>
    <tbody>${all.map(row).join("")}</tbody></table></div></div>`;
}
function nsPanel() {
  if (!R.admin || !NSOPEN) return "";
  const code = NSOPEN, row = (NEWSTAFF || []).find((x) => x.code === code), e = empBy(code);
  const name = e?.name?.trim() && !/^موظف [0-9A-Za-z]+$/.test(e.name.trim()) ? e.name.trim() : "";
  const fresh = (e?.experience || row?.experience) === "fresh";
  const since = row ? String(row.first_seen).slice(0, 10) : today();
  const wa = NSWA?.code === code ? `<div class="banner ok">${icon("check")}<span class="spacer">الرسالة جاهزة. دوس (افتح واتساب) وابعتها بنفسك.</span>
    <a class="btn primary" href="${esc(NSWA.url)}" target="_blank" rel="noopener">${icon("external-link")}افتح واتساب</a><button type="button" class="btn" data-nscopy>${icon("copy")}نسخ الرسالة</button></div>` : "";
  return `<section class="card" id="nsPanel" aria-label="استكمال بيانات ${esc(code)}"><h2>${icon("user-check")}استكمال بيانات ${esc(name || code)} <span class="note">(${esc(code)})</span></h2>
    <form class="add" id="nsForm" data-code="${esc(code)}" autocomplete="off">
      <label>الاسم<input type="text" name="name" required value="${esc(name)}"></label>
      <label>الوظيفة<input type="text" name="job" value="${esc(e?.job || "")}"></label>
      <label>الفريق<select name="teamId">${opts(S.teams.map((t) => [t.id, t.name]), e?.teamId ?? "", "بدون فريق")}</select></label>
      <label>تاريخ التعيين<input type="date" name="hireDate" value="${esc(e?.hireDate || since)}"></label>
      <label>المرتب<input type="number" name="salary" min="0" step="50" placeholder="${row?.has_salary ? "متسجل" : ""}"></label>
      <label>طريقة الصرف<select name="pay">${opts([["bank", "بنك"], ["cash", "نقدي"]], e?.pay || "bank")}</select></label>
      <label>رقم الموبايل<input type="tel" name="phone" inputmode="tel" placeholder="01012345678"></label>
      <fieldset class="wide choice"><legend>عنده خبرة في المبيعات العقارية؟</legend>
        <label><input type="radio" name="experience" value="experienced" required${(e?.experience || row?.experience) === "experienced" ? " checked" : ""}> أيوة، خبرة</label>
        <label><input type="radio" name="experience" value="fresh"${fresh ? " checked" : ""}> لأ، بدون خبرة (يدخل فترة تدريب)</label></fieldset>
      <fieldset class="wide meetbox" id="nsTrainBox"${fresh && !row?.has_training ? "" : " hidden disabled"}><legend>فترة التدريب</legend><div class="add">
        <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${esc(N0(E.st.trainDays) || 30)}" required></label>
        <label>استبيان متابعة كل (يوم)<input type="number" name="every" min="3" max="31" value="${esc(N0(E.st.trainEvery) || 7)}" required></label>
        <label>المدرب<select name="mentor">${empOpts("", "من غير مدرب", S.employees.filter((x) => x.active !== false && x.code !== code))}</select></label>
        <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يحفظ مشاريع الساحل ويقفل أول حجز"></label></div></fieldset>
      <div><button class="btn primary" type="submit">حفظ البيانات</button> <button type="button" class="btn" data-nsclose>إغلاق</button></div></form>
    <div class="row"><button type="button" class="btn" data-nswa="${esc(code)}">${icon("phone")}جهّز رسالة واتساب برابط التسجيل</button>
      <span class="note">بعد ما تحفظ الموبايل. الكود بيتعمل جديد في كل مرة.</span></div>${wa}</section>`;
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
  NSWA = { code, text, url: `https://wa.me/20${p.phone.replace(/^0/, "")}?text=${encodeURIComponent(text)}` };
}
function nsSubmit(f, v) {
  const code = f.dataset.code, fresh = v.experience === "fresh", ex = S.employees.find((x) => x.code === code);
  if (!v.name.trim()) { toast("اكتب الاسم", true); return; }
  if (fresh && !db.trainingReady) { toast("شغّل neon/003_training.sql الأول عشان التدريب يشتغل", true); return; }
  act(async () => {
    if (!ex) await db.addEmployee(code, v.name.trim(), v.teamId, { hireDate: v.hireDate, experience: v.experience, job: v.job?.trim() });
    else for (const [field, val] of [["name", v.name.trim()], ["teamId", v.teamId], ["job", v.job?.trim()], ["hireDate", v.hireDate], ["experience", v.experience]]) if (val) await db.updateEmployee(code, field, val);
    if (v.salary !== "") await db.updateEmployee(code, "salary", v.salary);
    await db.updateEmployee(code, "pay", v.pay);
    if (v.phone.trim()) await db.profileAdminSave(code, { phone: v.phone.trim() });
    if (fresh && !TR?.plans?.some((p) => p.code === code)) await db.startTraining(code, v.hireDate || today(), v.days, v.every, v.mentor, v.goals);
  }, fresh ? "اتكملت بيانات الموظف وبدأت فترة تدريبه" : "اتكملت بيانات الموظف");
}

// Birthdays: the person's own greeting, and the reminder for their managers (the day before and the day itself)
let BDAY = null;
const bdayKey = () => `hr-bday-${BDAY?.today || ""}`;
function bdayCard() {
  if (VIEW || !BDAY?.me || !ME?.code) return "";
  try { if (localStorage.getItem(bdayKey()) === "1") return ""; } catch { /* storage blocked: it just shows */ }
  return `<div class="card bday" role="status">${icon("gift")}<div class="grow"><b>كل سنة وانت طيب يا ${esc(empName(empBy(ME.code)))}</b>
    <p>النهارده عيد ميلادك. الشركة كلها بتتمنالك سنة حلوة ومليانة نجاح.</p></div>
    <button type="button" class="btn ghost icon-only" data-bday-hide aria-label="إخفاء">${icon("x")}</button></div>`;
}
let MYPROF, PSTAT = null, PROFSEL = "", PROFV = null, PROFIMG = {};
async function profileLoad() { try { MYPROF = ME.code ? await db.profileGet(ME.code) : null; } catch { MYPROF = null; } }
const profileDone = (p) => !!p && !!p.phone && !!p.national_id && p.has_photo && p.has_id_front;
function profileCard() {
  const p = MYPROF;
  if (VIEW || !ME?.code || !p || profileDone(p)) return "";
  const saved = (has_, label) => (has_ ? `<span class="pill p-ok">${label} اتسجلت</span>` : "");
  return `<form class="card" id="profForm" autocomplete="off"><h2>كمّل بياناتك</h2>
    <p class="note">الإدارة محتاجة بياناتك دي لملفك في الشركة. بتتشاف من الإدارة (والموبايل والصورة وتاريخ الميلاد من مديرك كمان)، ومحدش غيرهم.</p>
    <div class="grid-form">
      <label for="pfPhone">رقم الموبايل ${saved(p.phone, "الرقم")}</label><input id="pfPhone" type="tel" name="phone" inputmode="tel" autocomplete="tel" placeholder="01012345678" value="${esc(p.phone || "")}"${p.phone ? "" : " required"}>
      <label for="pfNid">الرقم القومي (14 رقم) ${saved(p.national_id, "الرقم")}</label><input id="pfNid" type="text" name="nid" inputmode="numeric" maxlength="14" autocomplete="off" value="${esc(p.national_id || "")}"${p.national_id ? "" : " required"}>
      <label for="pfPhoto">صورتك الشخصية ${saved(p.has_photo, "الصورة")}</label><input id="pfPhoto" type="file" name="photo" accept="image/*"${p.has_photo ? "" : " required"}>
      <label for="pfFront">صورة البطاقة (الوش) ${saved(p.has_id_front, "الصورة")}</label><input id="pfFront" type="file" name="front" accept="image/*"${p.has_id_front ? "" : " required"}>
      <label for="pfBack">صورة البطاقة (الضهر) ${saved(p.has_id_back, "الصورة")}</label><input id="pfBack" type="file" name="back" accept="image/*">
    </div>
    ${p.consented ? "" : '<label class="row" for="pfConsent"><input id="pfConsent" type="checkbox" name="consent" required> بوافق إن الشركة تسجّل بياناتي دي وتستخدمها في شؤون الشغل بس.</label>'}
    <div class="row"><button type="submit" class="btn primary">حفظ بياناتي</button></div><p class="note" id="profMsg" role="status"></p></form>`;
}
async function shrinkFiles(f) {
  const file = (n) => f.elements[n]?.files?.[0];
  const [photo, front, back] = await Promise.all([
    file("photo") ? shrink(file("photo"), 720, 140000) : null,
    file("front") ? shrink(file("front"), 1500, 340000) : null,
    file("back") ? shrink(file("back"), 1500, 340000) : null]);
  return { photo, front, back };
}
async function profileSubmit(f) {
  const msg = $("#profMsg"), btn = f.querySelector("button[type=submit]"); msg.textContent = "جاري الحفظ..."; btn.disabled = true;
  try {
    const imgs = await shrinkFiles(f);
    await db.profileSave({ phone: f.elements.phone.value.trim(), nid: f.elements.nid.value.trim(), ...imgs, consent: !!f.elements.consent?.checked });
    toast("اتسجلت بياناتك. شكراً");
    await profileLoad(); render();
  } catch (e) { msg.textContent = errMsg(e); btn.disabled = false; }
}
async function profileOpen(code) {
  PROFSEL = code;
  try { PROFV = await db.profileGet(code); } catch (e) { PROFV = null; toast(errMsg(e), true); }
}
async function profileAdminSubmit(f) {
  const code = f.dataset.code, msg = $("#profAdminMsg"), btn = f.querySelector("button[type=submit]"); msg.textContent = "جاري الحفظ..."; btn.disabled = true;
  try {
    const imgs = await shrinkFiles(f);
    await db.profileAdminSave(code, { phone: f.elements.phone.value.trim(), nid: f.elements.nid.value.trim(), birth: f.elements.birth.value, ...imgs });
    for (const k of Object.keys(PROFIMG)) if (k.startsWith(code + "|")) delete PROFIMG[k];
    toast("اتحفظت البيانات");
    PSTAT = await db.profilesStatus().catch(() => PSTAT); await profileOpen(code); render();
  } catch (e) { msg.textContent = errMsg(e); btn.disabled = false; }
}
function profPanel() {
  if (!PROFSEL || !PROFV) return "";
  const p = PROFV, e = empBy(PROFSEL), name = e ? empName(e) : PROFSEL;
  const shot = (kind, label, has_) => {
    const k = `${PROFSEL}|${kind}`;
    if (!has_) return `<span class="note">${label}: مش متسجلة</span>`;
    return PROFIMG[k] ? `<figure class="prof-fig"><img class="prof-img" alt="${label}" src="data:image/jpeg;base64,${PROFIMG[k]}"><figcaption>${label}</figcaption></figure>`
      : `<button type="button" class="btn sm" data-pimg="${esc(k)}">${icon("eye")}${label}</button>`;
  };
  return `<section class="card" aria-label="بيانات ${esc(name)}"><h2>${esc(name)} <span class="note">(${esc(PROFSEL)})</span></h2>
    <table class="kv"><tbody><tr><th>الموبايل</th><td dir="ltr">${esc(p.phone || "-")}</td></tr><tr><th>الرقم القومي</th><td dir="ltr">${esc(p.national_id || "-")}</td></tr>
    <tr><th>تاريخ الميلاد</th><td>${p.birth_date ? esc(String(p.birth_date).slice(0, 10).split("-").reverse().join("/")) : "-"}</td></tr>
    <tr><th>الديانة (من صورة البطاقة)</th><td><select data-religion="${esc(PROFSEL)}" aria-label="الديانة">${opts([["muslim", "مسلم"], ["christian", "مسيحي"], ["other", "غير ذلك"]], p.religion || "", "لسه ما اتحددتش")}</select></td></tr><tr><th>موافقة الموظف على تسجيل بياناته</th><td>${p.consented ? "موافق" : "لسه"}</td></tr></tbody></table>
    <div class="row">${shot("photo", "الصورة الشخصية", p.has_photo)}${shot("id_front", "البطاقة (الوش)", p.has_id_front)}${shot("id_back", "البطاقة (الضهر)", p.has_id_back)}</div>
    <form id="profAdminForm" data-code="${esc(PROFSEL)}" autocomplete="off"><h3>تسجيل أو تعديل</h3><p class="note">اللي تسيبه فاضي بيفضل زي ما هو.</p>
      <div class="grid-form">
        <label for="paPhone">الموبايل</label><input id="paPhone" type="tel" name="phone" inputmode="tel" placeholder="01012345678">
        <label for="paNid">الرقم القومي</label><input id="paNid" type="text" name="nid" inputmode="numeric" maxlength="14">
        <label for="paBirth">تاريخ الميلاد (لو مفيش رقم قومي)</label><input id="paBirth" type="date" name="birth">
        <label for="paPhoto">الصورة الشخصية</label><input id="paPhoto" type="file" name="photo" accept="image/*">
        <label for="paFront">البطاقة (الوش)</label><input id="paFront" type="file" name="front" accept="image/*">
        <label for="paBack">البطاقة (الضهر)</label><input id="paBack" type="file" name="back" accept="image/*">
      </div>
      <div class="row"><button type="submit" class="btn primary">حفظ</button></div><p class="note" id="profAdminMsg" role="status"></p></form></section>`;
}
function empdata() {
  const staff = newStaffCard() + unknownCard() + nsPanel();
  if (PSTAT === null) return staff + empty("lock", "الصفحة دي لسه مش جاهزة", "شغّل neon/024_employee_data.sql في Neon الأول، وبعدين حدّث الصفحة.");
  const ok = (b) => (b ? '<span class="pill p-ok">متسجل</span>' : '<span class="pill p-mute">ناقص</span>');
  const done = PSTAT.filter((x) => x.has_phone && x.has_nid && x.has_birth && x.has_photo && x.has_id && x.has_religion).length;
  const rows = PSTAT.map((x) => `<tr${PROFSEL === x.code ? ' class="dirty"' : ""}><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td>${ok(x.has_phone)}</td><td>${ok(x.has_nid)}</td><td>${ok(x.has_birth)}</td><td>${ok(x.has_religion)}</td><td>${ok(x.has_photo)}</td><td>${ok(x.has_id)}</td>
    <td><button type="button" class="btn sm" data-pf="${esc(x.code)}">${icon("pencil")}فتح</button></td></tr>`).join("");
  return `${staff}<p class="note">${done} من ${PSTAT.length} موظف كملوا بياناتهم. الرقم القومي وصور البطاقات بتتشاف من الصفحة دي بس، وكل مرة حد يفتح صورة بطاقة بتتسجل.</p>
    <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الموبايل</th><th>الرقم القومي</th><th>تاريخ الميلاد</th><th>الديانة</th><th>الصورة الشخصية</th><th>صورة البطاقة</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>${profPanel()}`;
}

// A short walk through the home page, shown once on each device (and again if the browser forgets it).
const TOUR_KEY = "hr-tour-1";
const TOUR_STEPS = [
  "ده مكانك. هنا بتشوف مستحقك وأرقامك، والمرتب مخفي لحد ما تضغط إظهار.",
  "زرار سجّل تواجدي بيسجل حضورك. ولو عندك بصمة الموبايل، ابصم منها.",
  "لو محتاج إذن أو إجازة، اضغط اطلب إذن أو إجازة.",
  "الإشعارات وطلباتك في القايمة تحت، وباقي الصفحات في المزيد.",
];
let TOUR = -1;
const tourSeen = () => { try { return localStorage.getItem(TOUR_KEY) === "1"; } catch { return true; } };
const tourDone = () => { TOUR = -1; document.getElementById("tour")?.remove(); try { localStorage.setItem(TOUR_KEY, "1"); } catch { /* storage blocked: it may show again */ } };
function startTour() {
  if (tourSeen() || tab !== "home" || !ME?.code || VIEW || TOUR >= 0) return;
  TOUR = 0; drawTour();
}
function tourStep(what) {
  if (what === "skip") return tourDone();
  if (TOUR < TOUR_STEPS.length - 1) { TOUR++; drawTour(); } else tourDone();
}
function drawTour() {
  document.getElementById("tour")?.remove();
  const last = TOUR === TOUR_STEPS.length - 1;
  const box = document.createElement("section");
  box.id = "tour"; box.className = "tour"; box.setAttribute("aria-label", "شرح سريع للصفحة");
  box.innerHTML = `<p class="tour-step">${TOUR + 1} من ${TOUR_STEPS.length}</p><p class="tour-text">${esc(TOUR_STEPS[TOUR])}</p>
    <div class="tour-nav"><button type="button" class="btn" data-tour="skip">تخطي</button><button type="button" class="btn primary" data-tour="next">${last ? "خلاص، فهمت" : "التالي"}</button></div>`;
  document.body.appendChild(box);
  box.querySelector("[data-tour='next']").focus({ preventScroll: true });
}

// the salary figures on the home page stay hidden until the person asks to see them (each time the app opens)
let SHOW_PAY = false;
const hMoney = (v) => (SHOW_PAY ? money(v) : '<span class="hidden-amt" aria-label="مخفي">•••••</span>');
function home(ym) {
  const e = empBy(ME.code);
  if (!e) return R.admin
    ? `${empty("alert-triangle", `حسابك مربوط بالكود ${esc(ME.code)} ومفيش موظف بالكود ده`, "اختار الكود الصح لحسابك من (الإعدادات والفرق) في جدول المستخدمين.")}<div class="row" style="justify-content:center"><button class="btn primary" data-go="set">افتح الإعدادات</button></div>`
    : empty("alert-triangle", "حسابك مربوط بكود موظف مش ظاهر", "كلم مدير النظام يراجع ربط حسابك.");
  const r = E.toDate(e, ym), s = r.s, st = E.st;
  const used = E.permUsed(ME.code, ym), allow = N0(st.permAllowH) * 60;
  const acts = S.actions.filter((a) => a.code === ME.code && a.status === "approved").sort((a, b) => b.day.localeCompare(a.day));
  const fresh = acts.filter((a) => !a.ackAt);
  const offDays = [...new Set([...st.weekend, ...(has(e.off) ? [Number(e.off)] : [])])].map((i) => DAYS[i]).join(" و ");
  const lastCheck = S.checkins.find((c) => c.code === ME.code);
  const grace = (st.lateTiers.find((t) => t[1] > 0)?.[0] ?? 1) - 1;
  const pct = Math.round((r.elapsed / r.total) * 100);
  return `
  ${bdayCard()}
  <div class="card hero"><img class="wm" src="img/mark-white.png" alt="">
    <div class="row"><div class="spacer"><h2>أهلاً ${esc(empName(e))}</h2><div class="note" data-date></div></div><b class="clock tabnum" data-clock aria-hidden="true"></b></div>
    <div><div class="note">المستحق لحد ${r.upTo ? fmtDate(r.upTo) : "دلوقتي"} (تقديري)</div><div class="big tabnum">${hMoney(r.netToDate)} <small>جنيه</small></div>
      <button type="button" class="btn sm pay-eye" data-pay-eye aria-pressed="${SHOW_PAY}">${icon("eye")}${SHOW_PAY ? "إخفاء المرتب" : "إظهار المرتب"}</button></div>
    <div><span class="track" role="progressbar" aria-label="أيام الشهر اللي عدت" aria-valuemin="0" aria-valuemax="${r.total}" aria-valuenow="${r.elapsed}"><i style="width:${pct}%"></i></span>
      <div class="note">${r.elapsed} من ${r.total} يوم في الشهر · صافي الشهر المتوقع ${hMoney(r.rnd)}</div></div>
    <div class="hero-stats">
      <div><span>خصم الحضور</span><b class="tabnum">${hMoney(r.late)}</b></div>
      <div><span>جزاءات</span><b class="tabnum">${hMoney(r.pen)}</b></div>
      <div><span>منح وعمولات</span><b class="tabnum">${hMoney(r.bonus + N0(r.p.commission) + N0(r.p.ret))}</b></div>
      <div><span>رصيد الأذونات</span><b class="tabnum">${fmtMin(Math.max(0, allow - used))}</b></div>
    </div>
    <div class="row"><button class="btn primary" data-go="field">${icon("map-pin")}سجل تواجدي</button><button class="btn" data-go="mine">${icon("calendar-event")}اطلب إذن أو إجازة</button>
    ${lastCheck ? `<span class="note">آخر تسجيل: ${esc(checkKind(lastCheck.kind))} ${fmtTs(lastCheck.ts)}</span>` : ""}</div></div>
  ${profileCard()}
  ${breakCard()}
  ${prayerCard()}
  ${phoneAlertsCard()}
  ${punchCard()}
  ${todoCard()}
  ${fresh.length ? `<div class="banner">${icon("bell")}عندك ${fresh.length} ${fresh.length === 1 ? "إجراء جديد" : "إجراءات جديدة"} من الإدارة. راجعها في (الجزاءات والمنح) تحت وأكد إنك اطلعت.</div>` : ""}
  ${myEvalCard()}
  <div class="grid2">
    <div class="card"><h2>${icon("calendar-event")}حضوري الشهر ده</h2>${monthCal(e, ym)}
      <div class="kpis">
        <div class="kpi"><span>حضور</span><b>${s.pres}<small class="note"> / ${s.req}</small></b></div>
        <div class="kpi ${s.abs ? "bad" : ""}"><span>غياب</span><b>${s.abs}</b></div>
        <div class="kpi"><span>تأخير</span><b>${s.latec}<small class="note"> مرة</small></b></div>
        <div class="kpi"><span>الالتزام</span><b>${s.commit == null ? "-" : Math.round(s.commit * 100) + "%"}</b></div>
      </div>
      <div><button class="btn" data-go="mine">التفاصيل يوم بيوم</button></div></div>
    <div class="card"><h2>${icon("clock")}مواعيدي</h2><table class="kv"><tbody>
      <tr><th>الحضور</th><td>${e.exempt ? '<span class="pill p-info">معفى من البصمة</span>' : to12(toMin(e.in || st.in))}</td></tr>
      <tr><th>الانصراف</th><td>${e.exempt ? "-" : to12(toMin(e.out || st.out))}</td></tr>
      <tr><th>الإجازة الأسبوعية</th><td>${offDays || "-"}</td></tr>
      <tr><th>رصيد الأذونات</th><td>${fmtMin(Math.max(0, allow - used))} من ${n2(st.permAllowH)} ساعة</td></tr>
      <tr><th>السماح في التأخير</th><td>${grace} دقيقة</td></tr>
      <tr><th>آخر يوم بصمة متسجل</th><td>${LAST ? fmtDate(LAST) : "-"}</td></tr></tbody></table></div>
  </div>
  ${fold("gavel", "الجزاءات والمنح", acts.length ? acts.map((a) => `<div class="act">
    <div class="row">${kindPill(a.kind)}<b>${actValue(a, r.rate)}</b><span class="note">${fmtDate(a.day)}</span>${a.ackAt ? '<span class="pill p-mute">اطلعت</span>' : ""}</div>
    <div>${esc(a.reason)}${a.policyId ? ` <span class="note">(${esc(S.policy.find((p) => p.id === a.policyId)?.title || "بند لائحة")}${a.occurrence ? ` - مرة ${a.occurrence}` : ""})</span>` : ""}</div>
    ${a.objection ? `<div class="note">تظلمك: ${esc(a.objection)}</div>` : ""}
    ${a.ackAt ? "" : `<div class="row"><button class="btn ok" data-ack="${a.id}">اطلعت</button><input type="text" data-objt="${a.id}" placeholder="عندك اعتراض؟ اكتبه هنا" class="grow" aria-label="تظلم"><button class="btn" data-obj="${a.id}">إرسال تظلم</button></div>`}
    ${thread("actions", a.id)}</div>`).join("") + (r.penCapped ? `<p class="note">الجزاءات اتحددت بحد أقصى ${n2(st.maxPenaltyDays)} يوم في الشهر.</p>` : "")
    : empty("check", "مفيش جزاءات أو منح الشهر ده"), fresh.length > 0, fresh.length ? `<span class="badge">${fresh.length}</span>` : "")}
  ${fold("cash", `تفاصيل الراتب (${ym.split("-").reverse().join("/")})`, `<table class="kv"><tbody>
    <tr><th>الراتب</th><td>${hMoney(r.sal)}</td></tr><tr><th>المستحق عن ${r.elapsed} من ${r.total} يوم</th><td>${hMoney(r.earned)}</td></tr>
    ${N0(r.p.commission) ? `<tr><th>عمولات</th><td>${hMoney(r.p.commission)}</td></tr>` : ""}${N0(r.p.ret) ? `<tr><th>مردودات</th><td>${hMoney(r.p.ret)}</td></tr>` : ""}
    ${r.bonus ? `<tr><th>منح استثنائية</th><td>${hMoney(r.bonus)}</td></tr>` : ""}
    <tr><th>خصم الحضور (${n2(r.days)} يوم × ${n2(r.rate)})</th><td>- ${hMoney(r.late)}</td></tr>
    ${r.pen ? `<tr><th>جزاءات</th><td>- ${hMoney(r.pen)}</td></tr>` : ""}
    ${["adminDed", "daysDed", "regDed", "advance"].map((k) => (N0(r.p[k]) ? `<tr><th>${{ adminDed: "خصومات إدارية", daysDed: "خصم أيام", regDed: "تطبيق اللائحة", advance: "سلف" }[k]}</th><td>- ${hMoney(r.p[k])}</td></tr>` : "")).join("")}
    <tr><th>طريقة الصرف</th><td>${r.method === "bank" ? `بنك <span dir="ltr">${esc(e.account)}</span>` : "نقدي"}</td></tr></tbody></table>
    <p class="note">الأرقام تقديرية لحد ما الإدارة تعتمد كشف المرتبات.</p>`)}
  ${fold("chart-bar", "مقارنة الشهور", compareView(), !!COMP)}
  ${S.policy.some((p) => p.active) ? fold("file-text", "لائحة الشركة", `<div class="tbl flat"><table><thead><tr><th>رقم</th><th>البند</th><th>التفاصيل</th><th>الجزاء بالتكرار في الشهر</th></tr></thead><tbody>
    ${S.policy.filter((p) => p.active).map((p) => `<tr><td>${esc(p.ref)}</td><td>${esc(p.title)}${p.category ? ` <span class="note">(${esc(p.category)})</span>` : ""}</td><td class="wrap">${esc(p.body)}</td><td>${p.steps.map((x, i) => `${i + 1}: ${stepText(x)}`).join("، ")}</td></tr>`).join("")}
  </tbody></table></div>`) : ""}`;
}

// Net pay per month as direct-labelled bars, with the same numbers in a table for screen readers and detail.
function compareView() {
  if (!COMP) return `<div><button class="btn" id="loadComp">${icon("chart-bar")}اعرض مقارنة الشهور</button></div>`;
  if (!COMP.length) return empty("chart-bar", "مفيش شهور سابقة لسه");
  const max = Math.max(1, ...COMP.map((c) => Math.max(c.sal, c.rnd)));
  const lab = (ym) => ym.split("-").reverse().join("/");
  return `<div class="bars" aria-hidden="true">${COMP.map((c) => `<div class="b"><span>${lab(c.ym)}</span><span class="track"><i class="${c.days > 2 ? "low" : c.days > 0.5 ? "mid" : ""}" style="width:${Math.max(2, Math.min(100, Math.round((c.rnd / max) * 100)))}%"></i></span><b class="tabnum">${money(c.rnd)}</b></div>`).join("")}</div>
  <div class="legend" aria-hidden="true"><span><i style="background:var(--accent)"></i>خصم أقل من نص يوم</span><span><i style="background:var(--warn)"></i>لحد يومين</span><span><i style="background:var(--bad)"></i>أكتر من يومين</span></div>
  <div class="tbl flat"><table><caption class="sr-only">مقارنة صافي المرتب والخصومات بالشهور</caption><thead><tr><th>الشهر</th><th>غياب</th><th>تأخير (مرات / د)</th><th>أيام الخصم</th><th>جزاءات</th><th>منح</th><th>الصافي</th></tr></thead><tbody>
  ${COMP.map((c) => `<tr><td>${lab(c.ym)}</td><td class="num">${c.abs}</td><td class="num">${c.latec} / ${c.latem}</td><td class="num">${n2(c.days)}</td><td class="num">${c.pen ? money(c.pen) : "-"}</td><td class="num">${c.bonus ? money(c.bonus) : "-"}</td><td class="num"><b>${money(c.rnd)}</b></td></tr>`).join("")}
  </tbody></table></div>`;
}

async function loadComparison() {
  const list = (MONTHS.length ? MONTHS : [S.meta.month]).slice(0, 6);
  const out = [];
  for (const ym of list) {
    const S2 = await db.load(ym, loadR(), ME.code), E2 = createEngine(S2, LAST), e2 = S2.employees.find((x) => x.code === ME.code);
    if (!e2) continue;
    const r = E2.payRow(e2, ym);
    out.push({ ym, abs: r.s.abs, latec: r.s.latec, latem: r.s.latem, days: r.days, pen: r.pen, bonus: r.bonus, rnd: r.rnd, sal: r.sal });
  }
  COMP = out;
}

// ---------------------------------------------------------------- to-do lists
const REPEAT = [["none", "مرة واحدة"], ["daily", "كل يوم شغل"], ["weekly", "كل أسبوع"]];

const todoMine = (code = ME.code) => TODO.filter((t) => t.code === code);
const isLate = (t) => t.status === "open" && t.due && t.due < today();
// may the signed-in user decide for `code`? (hr_decides in neon/010_security.sql)
let DECS = null;
const decides = (code) => { if (DECS?.S !== S || DECS.me !== ME) DECS = { S, me: ME, f: decidesFor(ME, S) }; return DECS.f(code); };
const manages = (code) => R.admin || decides(code);
const canManageTodo = (t) => (t.by === ME.id && t.code === ME.code) || manages(t.code);
function dueTxt(t) {
  if (!t.due) return "";
  const d = t.due, td = today();
  if (t.status === "open" && d < td) return `<span class="pill p-bad">متأخرة من ${fmtDate(d)}</span>`;
  return `<span class="note">${d === td ? "النهارده" : d === addDays(td, 1) ? "بكرة" : `${DAYS[new Date(d + "T12:00:00Z").getUTCDay()]} ${fmtDate(d)}`}</span>`;
}
function todoItem(t) {
  if (TODO_EDIT === t.id) return `<form class="todo-edit add" id="todoEdit${t.id}" data-todoform="${t.id}">
    <label class="wide">المهمة<input type="text" name="title" value="${esc(t.title)}" maxlength="200" required></label>
    <label>التسليم<input type="date" name="due" value="${esc(t.due)}"></label>
    <label>الأولوية<select name="priority">${opts([["normal", "عادي"], ["high", "عاجل"]], t.priority)}</select></label>
    <label>التكرار<select name="repeat">${opts(REPEAT, t.repeat)}</select></label>
    <label class="wide">ملاحظة<input type="text" name="note" value="${esc(t.note)}" maxlength="1000"></label>
    <div class="row"><button class="btn primary" type="submit">حفظ</button><button class="btn" type="button" data-todoedit="0">إلغاء</button></div></form>`;
  const done = t.status === "done", from = t.byCode && t.byCode !== t.code ? nameOf(t.byCode) : t.byCode ? "" : t.by && t.by !== ME.id ? "الإدارة" : "";
  return `<div class="todo-item${isLate(t) ? " late" : ""}${done ? " done" : ""}">
    <input type="checkbox" id="td${t.id}" data-todo="${t.id}"${done ? " checked" : ""}>
    <label for="td${t.id}" class="grow"><span class="t">${t.priority === "high" ? '<span class="pill p-warn">عاجل</span> ' : ""}${esc(t.title)}</span>
      <span class="meta">${dueTxt(t)}${t.repeat !== "none" ? `<span class="pill p-mute">${icon("repeat")}${t.repeat === "daily" ? "يومي" : "أسبوعي"}</span>` : ""}${from ? `<span class="note">من: ${esc(from)}</span>` : ""}${done && t.doneAt ? `<span class="note">خلصت ${fmtTs(t.doneAt)}</span>` : ""}</span>
      ${t.note ? `<span class="note">${esc(t.note)}</span>` : ""}</label>
    ${canManageTodo(t) && !done ? `<button class="btn ghost icon-only" type="button" data-todoedit="${t.id}" aria-label="تعديل: ${esc(t.title)}">${icon("pencil")}</button><button class="btn ghost icon-only" type="button" data-todocancel="${t.id}" aria-label="شيل: ${esc(t.title)}">${icon("x")}</button>` : ""}</div>`;
}
const todoList = (list) => list.map(todoItem).join("");
const sortTodo = (a, b) => (a.due || "9999").localeCompare(b.due || "9999") || (a.priority === "high" ? -1 : 0) - (b.priority === "high" ? -1 : 0) || a.id - b.id;
const todoForm = (id, code, pick = "") => `<form class="todo-add" id="${id}" data-code="${esc(code)}">
  ${pick}<input type="text" name="title" maxlength="200" required placeholder="مهمة جديدة، مثلًا: اتصل بـ 10 عملاء" aria-label="المهمة" class="grow">
  <input type="date" name="due" value="${today()}" aria-label="ميعاد التسليم">
  <select name="priority" aria-label="الأولوية">${opts([["normal", "عادي"], ["high", "عاجل"]], "normal")}</select>
  <select name="repeat" aria-label="التكرار">${opts(REPEAT, "none")}</select>
  <button class="btn primary" type="submit">${icon("plus")}إضافة</button></form>`;

// Things the portal already knows are waiting on this person.
function autoTasks() {
  const out = [], add = (ic, text, go) => out.push({ ic, text, go });
  if (!VIEW) for (const b of BDAY?.team || []) add("gift", b.days === 0 ? `النهارده عيد ميلاد ${b.name}، ابعتله تهنئة` : `بكره عيد ميلاد ${b.name}، جهّز له تهنئة`);
  if (!VIEW && NEWSTAFF?.length) add("fingerprint", `${NEWSTAFF.length === 1 ? "فيه موظف جديد" : `فيه ${NEWSTAFF.length} موظفين جداد`} على جهاز البصمة محتاج استكمال بياناته`, "empdata");
  if (R.admin || R.manager) {
    const n = S.perms.filter((p) => p.rawStatus === "pending" && canDecide(p)).length;
    if (n) add("clipboard-check", `${n} ${n === 1 ? "طلب إذن أو إجازة مستني" : "طلبات أذونات وإجازات مستنية"} قرارك`, "requests");
    const m = S.meetings.filter((x) => x.rawStatus === "pending" && canDecideMeet(x)).length;
    if (m) add("briefcase", `${m} ${m === 1 ? "اجتماع عميل مستني" : "اجتماعات عملاء مستنية"} مراجعتك`, "meet");
  }
  if (R.admin) {
    const a = S.actions.filter((x) => x.status === "pending" || (x.objection && !x.decisionNote)).length;
    if (a) add("gavel", `${a} ${a === 1 ? "جزاء أو منحة أو تظلم مستني" : "جزاءات ومنح وتظلمات مستنية"} قرارك`, "actions");
  }
  if (EV && EVOPEN && EV.week.starts_on === thisFriday()) {
    let miss = 0;
    for (const s of evalScope().filter((x) => x.edit && !R.admin)) for (const mm of membersOf(s.team.id)) for (const c of s.cats) if (!entryOf(mm.code, EV.week.id, c)) miss++;
    if (miss) add("star", `باقي ${miss} تقييم الأسبوع ده، آخر ميعاد الخميس 12 بالليل`, "weekly");
  }
  const p = TR && myPlan();
  if (p && p.status === "active") {
    const st = planStats(p);
    if (st.ps.some((x) => x.from <= today() && !respOf(p, x.n, "self"))) add("clipboard-check", "استبيان فترة التدريب مستنيك", "train");
    const vids = TR.videos.filter((v) => v.active && v.period <= Math.max(st.cur, 1));
    const unseen = vids.filter((v) => !TR.views.some((x) => x.code === p.code && x.video === v.id)).length;
    if (unseen) add("video", `${unseen} ${unseen === 1 ? "فيديو تدريب لسه متشافش" : "فيديوهات تدريب لسه متشافتش"}`, "train");
    const q = vids.map((v) => quizOf(v.id)).filter(Boolean).filter((z) => !TR.attempts.some((a) => a.code === p.code && a.quiz === z.id && a.passed)).length;
    if (q) add("checklist", `${q} ${q === 1 ? "اختبار" : "اختبارات"} تدريب لسه محتاج تنجح فيها`, "train");
  }
  if (TR && ME.code) {
    const due = TR.plans.filter((x) => x.status === "active" && x.mentor === ME.code && planStats(x).ps.some((y) => y.from <= today() && !respOf(x, y.n, "mentor"))).length;
    if (due) add("school", `تقييم المدرب مستني لـ ${due} ${due === 1 ? "متدرب" : "متدربين"}`, "trainees");
  }
  if (REC && (R.admin || R.recruiter)) {
    const n = REC.apps.filter((a) => a.status === "new").length;
    if (n) add("user-check", `${n} ${n === 1 ? "طلب توظيف جديد" : "طلبات توظيف جديدة"} محتاجة فرز`, "recruit");
  }
  const fresh = S.actions.filter((a) => a.code === ME.code && a.status === "approved" && !a.ackAt).length;
  if (fresh) add("bell", `${fresh} ${fresh === 1 ? "إجراء من الإدارة محتاج" : "إجراءات من الإدارة محتاجة"} تأكيد إنك اطلعت`, "");
  return out;
}

function todoCard() {
  if (!db.todoReady) return R.admin ? `<div class="banner">${icon("alert-triangle")}قائمة المهام لسه مش متفعلة. شغّل neon/007_todos.sql في Neon SQL Editor، وبعدين notify pgrst.</div>` : "";
  const auto = autoTasks(), mine = todoMine(), open = mine.filter((t) => t.status === "open").sort(sortTodo);
  const done = mine.filter((t) => t.status === "done" && t.doneAt && Date.now() - Date.parse(t.doneAt) < 7 * 864e5).sort((a, b) => b.doneAt.localeCompare(a.doneAt));
  const late = open.filter(isLate).length;
  return `<div class="card todo"><h2>${icon("list-check")}مهامي <span class="note">${open.length ? `${open.length} مفتوحة${late ? ` · <b class="bad-txt">${late} متأخرة</b>` : ""}` : "مفيش مهام مفتوحة"}</span></h2>
    ${auto.length ? `<ul class="todo-auto" aria-label="من البوابة">${auto.map((a) => `<li>${icon(a.ic)}<span class="grow">${esc(a.text)}</span>${a.go && TABS.some(([k, , f]) => k === a.go && f(R)) ? `<button class="btn" data-go="${a.go}">افتح</button>` : ""}</li>`).join("")}</ul>` : ""}
    ${open.length ? `<div class="todo-list">${todoList(open)}</div>` : auto.length ? "" : `<p class="note">رتب شغلك هنا: اكتب المهمة وميعادها، وعلّم عليها لما تخلص.</p>`}
    ${todoForm("todoForm", ME.code)}
    ${done.length ? fold("check#tdone", `خلصت آخر 7 أيام (${done.length})`, `<div class="todo-list">${todoList(done)}</div>`) : ""}</div>`;
}

// Manager / admin: assign tasks and follow each person's list.
function tasks() {
  if (!db.todoReady) return `<div class="banner">${icon("alert-triangle")}قائمة المهام لسه مش متفعلة. شغّل neon/007_todos.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  const team = staff().filter((e) => e.code !== ME.code && manages(e.code));
  const wk = Date.now() - 7 * 864e5;
  const rows = team.map((e) => { const l = todoMine(e.code); return { e, open: l.filter((t) => t.status === "open").length, late: l.filter(isLate).length, done: l.filter((t) => t.status === "done" && t.doneAt && Date.parse(t.doneAt) >= wk).length }; })
    .sort((a, b) => b.late - a.late || b.open - a.open || empName(a.e).localeCompare(empName(b.e), "ar"));
  const sel = TODO_EMP && team.some((e) => e.code === TODO_EMP) ? TODO_EMP : "";
  const list = sel ? todoMine(sel).filter((t) => t.status !== "cancelled").sort((a, b) => (a.status === "done") - (b.status === "done") || sortTodo(a, b)) : [];
  return `<div class="card"><h2>${icon("plus")}كلّف حد بمهمة</h2>
    ${team.length ? todoForm("todoTeamForm", "", `<select name="code" required aria-label="الموظف">${empOpts(sel, "اختار الموظف", team)}</select>`) : empty("users", "مفيش أعضاء في فريقك لسه")}
    <p class="note">الموظف بيوصله إشعار بالمهمة، وانت بيوصلك إشعار لما يخلصها. المهمة المتكررة بترجع لوحدها بالميعاد الجاي.</p></div>
  <div class="card"><h2>${icon("list-check")}مهام الفريق</h2>
    ${rows.length ? `<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>مفتوحة</th><th>متأخرة</th><th>خلصت الأسبوع ده</th><th></th></tr></thead><tbody>
    ${rows.map((r) => `<tr${r.e.code === sel ? ' class="sel"' : ""}><td>${esc(empName(r.e))}<div class="note">${esc(teamOf(r.e.teamId)?.name || "")}</div></td><td class="num">${r.open}</td><td class="num">${r.late ? `<span class="pill p-bad">${r.late}</span>` : "0"}</td><td class="num">${r.done}</td>
      <td><button class="btn" data-todoemp="${esc(r.e.code)}"${r.e.code === sel ? ' aria-pressed="true"' : ""}>${r.e.code === sel ? "إخفاء" : "عرض"}</button></td></tr>`).join("")}</tbody></table></div>` : ""}</div>
  ${sel ? `<div class="card"><h2>${icon("user")}مهام ${esc(nameOf(sel))}</h2>${list.length ? `<div class="todo-list">${todoList(list)}</div>` : '<p class="note">مفيش مهام لسه.</p>'}</div>` : ""}`;
}

// ---------------------------------------------------------------- company structure (neon/008_org.sql)
const KIND = [["dept", "قسم / إدارة"], ["sales", "فريق مبيعات"], ["team", "فريق"]];
const KIND_IC = { dept: "building", sales: "chart-bar", team: "users" };
const CAPS = [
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
async function orgLoad() { try { ORG = await db.loadOrg(); } catch (e) { ORG = null; toast(errMsg(e), true); } }
const posOf = (k) => ORG?.positions.find((p) => p.key === k);
const initials = (n) => String(n || "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
const normAr = (v) => String(v || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
const unitById = (id) => ORG?.units.find((u) => String(u.id) === String(id));
const kidsOf = (id) => ORG.units.filter((u) => String(u.parent) === String(id)).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, "ar"));
function unitsBelow(id) { const out = [String(id)]; for (let i = 0; i < out.length; i++) for (const k of kidsOf(out[i])) if (!out.includes(String(k.id))) out.push(String(k.id)); return out; }
// the administration (neon/013_admin.sql): positions on the admin track sit beside the teams, not in them
const TRACK = [["admin", "الإدارة"], ["sales", "المبيعات"], ["staff", "عام"]];
const isAdm = (p) => posOf(p.position)?.track === "admin";
const peopleIn = (ids) => ORG.people.filter((p) => ids.includes(String(p.unit)) && !isAdm(p));
const bossesIn = (code) => bossesOf(code, ORG.people, ORG.units);
const under = (code) => ORG.people.filter((p) => p.code !== code && bossesIn(p.code).has(code));
// hr_manager_of: the direct manager, else the nearest unit head above
function managerOf(code) {
  const p = ORG.people.find((x) => x.code === code); if (!p) return "";
  if (p.reports && ORG.people.some((x) => x.code === p.reports)) return p.reports;
  for (let u = unitById(p.unit), n = 0; u && n < 20; u = unitById(u.parent), n++) if (u.head && u.head !== code) return u.head;
  return "";
}
// the roles a person gets: template + their additions - their removals (hr_person_roles)
function personRoles(code) {
  const e = empBy(code), tpl = posOf(e?.position)?.roles || [], minus = e?.minus || [];
  return [...new Set([...tpl, ...(e?.plus || [])])].filter((r) => !minus.includes(r));
}
function accState(code) {
  if (!R.admin) return "";
  if (S.users.some((u) => u.code === code)) return "";
  const inv = S.invites.find((i) => i.code === code && !i.usedAt && (!i.expiresAt || Date.parse(i.expiresAt) > Date.now()));
  return inv ? '<span class="pill p-info">مستني يفعّل</span>' : '<span class="pill p-mute">مالوش حساب</span>';
}
function pchip(p, head = false, sub = "") {
  const pos = posOf(p.position), sel = ORG_SEL === p.code;
  const inner = `<span class="av r${pos?.rank || 5}" aria-hidden="true">${esc(initials(p.name))}</span><span class="who"><b>${esc(p.name)}</b><small>${esc(pos?.title || p.job || "من غير منصب")}${sub ? ` · ${esc(sub)}` : ""}</small></span>${head ? '<span class="pill p-acc">رئيس</span>' : ""}${accState(p.code)}`;
  return R.admin ? `<button type="button" class="pchip${head ? " head" : ""}${sel ? " sel" : ""}" data-person="${esc(p.code)}"${sel ? ' aria-pressed="true"' : ""}>${inner}</button>` : `<div class="pchip${head ? " head" : ""}">${inner}</div>`;
}
function unitBox(u, depth = 0) {
  const head = ORG.people.find((p) => p.code === u.head);
  const members = ORG.people.filter((p) => String(p.unit) === String(u.id) && p.code !== u.head && !isAdm(p)).sort((a, b) => (posOf(a.position)?.rank ?? 9) - (posOf(b.position)?.rank ?? 9) || a.name.localeCompare(b.name, "ar"));
  const total = peopleIn(unitsBelow(u.id)).length, kids = kidsOf(u.id);
  const many = members.length > 8;
  const list = `<div class="u-members">${members.map((p) => pchip(p)).join("")}</div>`;
  return `<section class="unit k-${u.kind}${depth ? " sub" : ""}${kids.length > 1 ? " wide" : ""}" aria-label="${esc(u.name)}">
    <header><span class="u-ic">${icon(KIND_IC[u.kind] || "users")}</span><h3>${esc(u.name)}</h3><span class="note">${total} ${total === 1 ? "شخص" : "شخص"}</span>
      ${R.admin ? `<button type="button" class="btn ghost icon-only" data-unit="${u.id}" aria-label="تعديل ${esc(u.name)}">${icon("pencil")}</button>` : ""}</header>
    ${head ? `<div class="u-head">${pchip(head, true)}</div>` : R.admin && u.kind !== "dept" ? `<p class="note warn-txt">${icon("alert-triangle")}مفيش رئيس للوحدة دي</p>` : ""}
    ${members.length ? (many ? `<details class="u-more"${OPEN.get("u" + u.id) ? " open" : ""} data-fold="u${u.id}"><summary>${members.length} عضو</summary>${list}</details>` : list) : ""}
    ${kids.length ? `<div class="u-kids">${kids.map((k) => unitBox(k, depth + 1)).join("")}</div>` : ""}</section>`;
}
// What a person can see and do, in plain words.
function accessText(code) {
  const p = ORG.people.find((x) => x.code === code), pos = posOf(p?.position), u = S.users.find((x) => x.code === code);
  const roles = u ? u.roles : personRoles(code), has = (r) => roles.includes(r) || roles.includes("admin");
  const out = [], boss = managerOf(code);
  out.push(boss ? `طلباته بتروح لـ ${nameOf(boss)}` : "مالوش مدير فوقه، فطلباته بتروح لصاحب صلاحية (يوافق على الشركة كلها) بس");
  if (has("viewall") || has("approveall")) out.push(`بيشوف الشركة كلها (${ORG.people.length} موظف)`);
  else if (has("manager")) {
    const below = under(code), direct = below.filter((x) => x.reports === code).length, heads = ORG.units.filter((x) => x.head === code).length;
    out.push(below.length ? `بيشوف ${below.length} موظف تحته${heads ? ` (رئيس ${heads === 1 ? "وحدة" : `${heads} وحدات`})` : ""}${direct ? `، منهم ${direct} بيتبعوه مباشرة` : ""}` : "دور مدير بس محدش تحته لسه (مش رئيس وحدة ومحدش بيتبعه)، فمش هيشوف حد");
  } else out.push("بيشوف صفحته بس");
  if (has("approveall")) out.push("بيوافق على الأذونات والإجازات ويقترح الجزاءات لأي حد في الشركة");
  else if (has("manager")) out.push("بيوافق على الأذونات والإجازات ويقترح الجزاءات للي تحته بس");
  if (has("viewall") && !has("approveall") && !roles.includes("admin")) out.push("مش بيوافق على حد برا اللي تحته");
  out.push(has("pay") ? "بيشوف المرتبات والحسابات البنكية" : "مش بيشوف المرتبات");
  if (has("recruiter")) out.push("بيدير التوظيف");
  if (has("uploader")) out.push("بيرفع ملف البصمة");
  if (has("meetings")) out.push("بيراجع اجتماعات العملاء كلها");
  if (has("org_view") && !has("viewall")) out.push("بيشوف الهيكل الوظيفي");
  if (has("emp_docs")) out.push("بيشوف ويسجّل بيانات الموظفين الشخصية (الرقم القومي وصور البطاقات)");
  if (has("evaluator")) { const a = u && EV ? EV.assignments.filter((x) => x.user === u.id) : []; out.push(a.length ? `بيقيّم: ${[...new Set(a.map((x) => catName(x.cat)))].join("، ")} لـ ${new Set(a.map((x) => x.team)).size} فريق` : "بيقيّم أسبوعيًا (لسه متعيّنلوش فرق)"); }
  return { lines: out, linked: !!u, user: u };
}
// what HR wrote when the person was hired (neon/011_cv_leavers.sql), loaded on demand
const PROFILES = new Map();
function profileBox(code) {
  if (!PROFILES.has(code)) {
    PROFILES.set(code, undefined);
    db.empProfile(code).then((x) => { PROFILES.set(code, x || null); render(); }).catch(() => PROFILES.set(code, null));
    return "";
  }
  const x = PROFILES.get(code); if (!x) return "";
  return `<div class="access"><h3>${icon("file-text")}من ملف التوظيف ${matchPill(x.match)}</h3>
    ${x.about ? `<p class="wrap">${esc(x.about)}</p>` : '<p class="note">مفيش نبذة متسجلة.</p>'}
    ${x.note ? `<p class="note">ملاحظة على الـ CV: ${esc(x.note)}</p>` : ""}
    <p class="note">قدّم على (${esc(x.position)}) · الدرجة المبدئية ${esc(x.auto)} · المقابلة ${x.interview ?? "-"}/90</p>
    ${x.cv ? `<button type="button" class="btn sm" data-appcv="${esc(x.app)}">${icon("file-text")}نزّل الـ CV</button>` : ""}</div>`;
}
function personPanel() {
  const p = ORG.people.find((x) => x.code === ORG_SEL); if (!p) return "";
  const e = empBy(p.code), unit = unitById(p.unit), a = accessText(p.code);
  return `<div class="card org-panel" id="orgPanel"><div class="row"><h2 class="spacer">${icon("user")}${esc(p.name)}</h2><button type="button" class="btn ghost icon-only" id="orgClose" aria-label="قفل">${icon("x")}</button></div>
    <form class="add" id="personForm" data-code="${esc(p.code)}">
      <label>المنصب<select name="position">${opts(ORG.positions.map((x) => [x.key, x.title]), p.position, "من غير منصب")}</select></label>
      <label>الوحدة<select name="unit">${opts(ORG.units.map((x) => [x.id, x.name]), p.unit, "من غير وحدة")}</select></label>
      <label class="field-inline"><input type="checkbox" name="head"${unit && unit.head === p.code ? " checked" : ""}> رئيس الوحدة دي</label>
      <label>مديره المباشر<select name="boss">${bossOpts(p)}</select></label>
      <div><button class="btn primary" type="submit">حفظ</button></div></form>
    <div class="access"><h3>${icon("shield-check")}صلاحياته</h3><ul>${a.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      ${a.linked ? "" : '<p class="note">لسه مالوش حساب. الصلاحيات دي هتتطبق لوحدها أول ما حسابه يتربط.</p>'}</div>
    ${rolesBox(p)}
    ${profileBox(p.code)}
    <div class="row">${a.linked ? `<button type="button" class="btn" data-viewas="${esc(a.user.id)}">${icon("eye")}شوف شاشته</button>` : `<button type="button" class="btn" data-go="set">${icon("key")}اعمله كود تفعيل</button>`}
      ${e?.job ? `<span class="note">الوظيفة في الملف: ${esc(e.job)}</span>` : ""}</div></div>`;
}
// who can be someone's direct manager: anyone working except themself and the people under them
function bossOpts(p) {
  const below = new Set(under(p.code).map((x) => x.code)), ok = ORG.people.filter((x) => x.code !== p.code && !below.has(x.code));
  const lab = (x) => [x.code, `${x.name}${posOf(x.position) ? ` (${posOf(x.position).title})` : ""}`];
  const adm = ok.filter(isAdm), rest = ok.filter((x) => !isAdm(x));
  return `<option value="">${p.reports ? "مفيش (يشيله)" : "مفيش، يمشي على رئيس وحدته"}</option>${adm.length ? `<optgroup label="الإدارة">${opts(adm.map(lab), p.reports)}</optgroup>` : ""}${rest.length ? `<optgroup label="باقي الموظفين">${opts(rest.map(lab), p.reports)}</optgroup>` : ""}`;
}
// the person's permissions: the position's template, plus their own additions and removals
function rolesBox(p) {
  const e = empBy(p.code); if (!e) return "";
  const tpl = posOf(p.position)?.roles || [], plus = e.plus || [], minus = e.minus || [];
  const st = (k) => tpl.includes(k) ? (minus.includes(k) ? ["", "متشالة", "p-bad"] : [" checked", "من القالب", "p-mute"]) : plus.includes(k) ? [" checked", "إضافة", "p-ok"] : ["", "", ""];
  return `<form class="access" id="rolesForm" data-code="${esc(p.code)}"><h3>${icon("key")}صلاحيات ${esc(p.name)} بالظبط</h3>
    <p class="note">${posOf(p.position) ? `اللي عليها علامة جاية من قالب (${esc(posOf(p.position).title)}).` : "مالوش منصب، فمفيش قالب."} تقدر تزوّد أو تشيل لـ ${esc(p.name)} بس، ومش هتتمسح لما تطبّق القالب.</p>
    <div class="caps-list">${CAPS.map(([k, l, h]) => { const [c, tag, cls] = st(k); return `<label class="cap-row" title="${esc(h)}"><input type="checkbox" name="cap_${k}"${c}> <span>${l}</span>${tag ? `<span class="pill ${cls}">${tag}</span>` : ""}</label>`; }).join("")}</div>
    <div><button class="btn primary" type="submit">${icon("check")}حفظ الصلاحيات</button></div></form>`;
}
function unitPanel() {
  const isNew = ORG_UNIT === "new", u = isNew ? { id: "", name: "", parent: "", kind: "sales", head: "", sort: 0 } : unitById(ORG_UNIT); if (!u) return "";
  const banned = isNew ? [] : unitsBelow(u.id);
  return `<div class="card org-panel" id="orgPanel"><div class="row"><h2 class="spacer">${icon(isNew ? "plus" : "pencil")}${isNew ? "وحدة جديدة" : esc(u.name)}</h2><button type="button" class="btn ghost icon-only" id="orgClose" aria-label="قفل">${icon("x")}</button></div>
    <form class="add" id="unitForm" data-unit="${u.id}">
      <label>الاسم<input type="text" name="name" value="${esc(u.name)}" required maxlength="60"></label>
      <label>النوع<select name="kind">${opts(KIND, u.kind)}</select></label>
      <label>تابعة لـ<select name="parent">${opts(ORG.units.filter((x) => !banned.includes(String(x.id))).map((x) => [x.id, x.name]), u.parent, "مش تابعة لحد (أعلى مستوى)")}</select></label>
      <label>رئيس الوحدة<select name="head">${opts(ORG.people.map((x) => [x.code, `${x.name}${posOf(x.position) ? ` (${posOf(x.position).title})` : ""}`]), u.head, "مفيش")}</select></label>
      <label>الترتيب<input type="number" name="sort" value="${esc(u.sort)}" min="0" max="99" style="width:90px"></label>
      <div><button class="btn primary" type="submit">حفظ</button></div></form>
    <p class="note">رئيس الوحدة بيشوف كل اللي فيها وكل الوحدات اللي تحتها. لو حطيت فرق المبيعات تحت (التشغيل)، مدير التشغيل هيشوفهم كلهم.</p></div>`;
}
// Accounts that signed up but aren't linked to an employee yet, with a best guess.
function pendingCard() {
  const pend = S.users.filter((u) => !u.code && !u.roles.includes("admin"));
  if (!pend.length) return "";
  const free = S.employees.filter((e) => e.active !== false && !S.users.some((u) => u.code === e.code));
  const guess = (u) => {
    const a = new Set(normAr(u.name).split(" ").filter((w) => w.length > 1)), mail = normAr(u.email.split("@")[0]);
    let best = "", score = 0;
    for (const e of free) { const ws = normAr(e.name + " " + e.fullName).split(" "); let sc = ws.filter((w) => a.has(w)).length * 2 + (mail.includes(normAr(e.code)) ? 3 : 0); if (sc > score) { score = sc; best = e.code; } }
    return best;
  };
  return `<div class="card"><h2>${icon("user-check")}مين لسه مستني <span class="badge">${pend.length}</span></h2>
    <p class="note">دول عملوا حساب ولسه مش مربوطين بموظف. اختار الموظف ومنصبه ودوس اربط: الصلاحيات بتتحط لوحدها حسب المنصب.</p>
    ${pend.map((u) => { const g = guess(u), ge = g ? empBy(g) : null; return `<form class="pend" data-pend="${esc(u.id)}">
      <div class="pend-who"><b>${esc(u.name || "بدون اسم")}</b><span class="note" dir="ltr">${esc(u.email)}</span>${g ? '<span class="pill p-ok">اقتراح</span>' : ""}</div>
      <select name="code" required aria-label="الموظف">${empOpts(g, "اختار الموظف", free)}</select>
      <select name="position" aria-label="المنصب">${opts(ORG.positions.map((x) => [x.key, x.title]), ge?.position || "", "المنصب")}</select>
      <button class="btn primary" type="submit">${icon("check")}اربط</button></form>`; }).join("")}</div>`;
}
function orgAlerts() {
  const out = [];
  const noHead = ORG.units.filter((u) => u.kind !== "dept" && !u.head);
  if (noHead.length) out.push(`${noHead.map((u) => esc(u.name)).join("، ")}: ${noHead.length === 1 ? "مالوش" : "مالهمش"} رئيس`);
  const noPos = ORG.people.filter((p) => !p.position).length;
  if (noPos) out.push(`${noPos} موظف لسه من غير منصب، فمش هياخدوا صلاحيات تلقائي`);
  for (const u of ORG.units.filter((x) => x.head)) { const acc = S.users.find((x) => x.code === u.head); if (acc && !acc.roles.includes("manager") && !acc.roles.includes("viewall") && !acc.roles.includes("approveall") && !acc.roles.includes("admin")) out.push(`${esc(nameOf(u.head))} رئيس ${esc(u.name)} بس حسابه مالوش دور (مدير)، فمش هيشوف فريقه`); }
  const heads = new Set(ORG.units.map((u) => u.head));
  for (const b of [...new Set(ORG.people.map((p) => p.reports).filter((c) => c && !heads.has(c)))]) { const acc = S.users.find((x) => x.code === b); if (acc && !["manager", "viewall", "approveall", "admin"].some((r) => acc.roles.includes(r))) out.push(`فيه ناس بيتبعوا ${esc(nameOf(b))} بس حسابه مالوش دور (مدير)، فمش هيشوفهم ولا يوافق على طلباتهم`); }
  const alone = ORG.people.filter((p) => isAdm(p) && (posOf(p.position)?.rank ?? 9) > 1 && !managerOf(p.code));
  if (alone.length) out.push(`${alone.map((p) => esc(p.name)).join("، ")}: ${alone.length === 1 ? "مالوش" : "مالهمش"} مدير مباشر، فالطلبات بتروح لصاحب صلاحية (يوافق على الشركة كلها) بس`);
  if (EV) for (const t of ORG.units.filter((x) => x.kind === "sales")) { const miss = CATS.filter(([c]) => !EV.assignments.some((a) => a.team === t.id && a.cat === c)).map(([, l]) => l); if (miss.length) out.push(`${esc(t.name)}: مفيش مقيّم لـ ${miss.map(tr).join(LANG === "en" ? ", " : " و")}`); }
  return out.length ? `<div class="card org-alerts"><h2>${icon("alert-triangle")}محتاج انتباهك <span class="badge">${out.length}</span></h2><ul>${out.map((x) => `<li>${x}</li>`).join("")}</ul></div>` : `<div class="banner ok">${icon("check")}الهيكل متظبط: كل وحدة ليها رئيس، وكل حد ليه منصب.</div>`;
}
function templatesCard() {
  const count = (k) => S.employees.filter((e) => e.position === k && S.users.some((u) => u.code === e.code)).length;
  return fold("shield-check#orgTpl", "قوالب الصلاحيات حسب المنصب", `<p class="note">كل منصب ليه قالب. أي حد يتربط حسابه بموظف في المنصب ده بياخد القالب لوحده. لو عدّلت قالب، دوس (طبّق) عشان يتحدث عند اللي في المنصب دلوقتي. مناصب (الإدارة) بتظهر فوق في قسم الإدارة، مش جوه الفرق.</p>
    <div class="tbl flat"><table class="caps"><thead><tr><th>المنصب</th>${CAPS.map(([k, l, h]) => `<th title="${esc(h)}">${l}</th>`).join("")}<th>أعمدة التقييم</th><th></th></tr></thead><tbody>
    ${TRACK.map(([tk, tl]) => { const ps = ORG.positions.filter((p) => (p.track || "staff") === tk); return ps.length ? `<tr class="grp"><th colspan="${CAPS.length + 3}">${tl}</th></tr>` + ps.map((p) => `<tr${ORG_DIRTY.has(p.key) ? ' class="dirty"' : ""}><th scope="row">${p.key.startsWith("p_") ? `<input type="text" data-postitle="${p.key}" value="${esc(p.title)}" maxlength="60" aria-label="اسم المنصب" style="width:130px">` : esc(p.title)}
      <div class="row nowrap"><select class="sm" data-captrack="${p.key}" aria-label="${esc(p.title)}: القسم">${opts(TRACK, p.track || "staff")}</select><label class="mini-chk"><input type="checkbox" data-posnp="${p.key}"${p.noPunch ? " checked" : ""}>من غير بصمة</label>${p.key.startsWith("p_") && !count(p.key) && !S.employees.some((e) => e.position === p.key) ? `<button type="button" class="btn ghost icon-only" data-posdel="${p.key}" aria-label="امسح ${esc(p.title)}">${icon("trash")}</button>` : ""}</div></th>
      ${CAPS.map(([k, l]) => `<td class="num"><input type="checkbox" data-cap="${p.key}|${k}"${p.roles.includes(k) ? " checked" : ""} aria-label="${esc(p.title)}: ${l}"></td>`).join("")}
      <td>${p.roles.includes("evaluator") ? `<div class="row nowrap">${CATS.map(([c, l]) => `<label class="mini-chk"><input type="checkbox" data-capcat="${p.key}|${c}"${p.evalCats.includes(c) ? " checked" : ""}>${l}</label>`).join("")}
        <select data-capscope="${p.key}" aria-label="${esc(p.title)}: نطاق التقييم">${opts([["below", "فرقه"], ["sales", "كل فرق المبيعات"]], p.evalScope === "none" ? "below" : p.evalScope)}</select></div>` : '<span class="note">-</span>'}</td>
      <td><button type="button" class="btn${ORG_DIRTY.has(p.key) ? " primary" : ""}" data-apply="${p.key}">طبّق (${count(p.key)})</button></td></tr>`).join("") : ""; }).join("")}
    </tbody></table></div>
    <form class="row" id="orgPosForm"><input type="text" name="title" placeholder="اسم المنصب الجديد (مثلا: مدير مشتريات)" required maxlength="60" aria-label="اسم المنصب الجديد">
      <select name="track" aria-label="القسم">${opts(TRACK, "admin")}</select><button class="btn" type="submit">${icon("plus")}منصب جديد</button></form>
    <dl class="cap-help">${CAPS.map(([, l, h]) => `<div><dt>${l}</dt><dd>${h}</dd></div>`).join("")}</dl>`);
}
function org() {
  const why = db.orgError ? `<div class="note" dir="ltr">${esc(db.orgError)}</div>` : "";
  if (!ORG && db.orgError && db.orgReady) return R.admin ? `<div class="banner bad">${icon("alert-triangle")}<div>الهيكل الوظيفي مش قادر يتحمّل. ابعت الرسالة دي للدعم الفني:${why}</div></div>` : empty("sitemap", "الهيكل الوظيفي مش متاح دلوقتي");
  if (!ORG) return db.orgReady ? skelHtml() : (R.admin ? `<div class="banner">${icon("alert-triangle")}<div>الهيكل الوظيفي لسه مش متفعل. شغّل neon/008_org.sql في Neon SQL Editor، وبعدين notify pgrst.${why}</div></div>` : empty("sitemap", "الهيكل الوظيفي لسه مش جاهز"));
  const roots = kidsOf(""), loose = ORG.people.filter((p) => !isAdm(p) && (p.unit === "" || !unitById(p.unit)));
  const nUnits = ORG.units.length, nPeople = ORG.people.length;
  return `${R.admin ? `${pendingCard()}${orgAlerts()}` : ""}
  <div class="row"><p class="note spacer">${nPeople} موظف في ${nUnits} ${nUnits === 1 ? "وحدة" : "وحدات"}${R.admin ? "<span>. دوس على أي شخص أو وحدة عشان تعدّل.</span>" : ""}</p>
    ${R.admin ? `<button type="button" class="btn" id="unitNew">${icon("plus")}وحدة جديدة</button>` : ""}</div>
  ${R.admin && ORG_SEL ? personPanel() : ""}${R.admin && ORG_UNIT ? unitPanel() : ""}
  <div class="org">
    ${adminSection()}
    <div class="org-roots">${roots.map((u) => unitBox(u)).join("") || empty("sitemap", "لسه مفيش وحدات")}</div>
    ${loose.length ? `<section class="unit loose" aria-label="من غير وحدة"><header><span class="u-ic">${icon("help")}</span><h3>من غير وحدة</h3><span class="note">${loose.length} شخص</span></header><div class="u-members">${loose.map((p) => pchip(p)).join("")}</div></section>` : ""}
  </div>
  ${R.admin ? templatesCard() : ""}`;
}
// الإدارة: owners, the GM, department heads and admin staff, drawn as who reports to whom
function adminSection() {
  const adm = ORG.people.filter(isAdm); if (!adm.length) return "";
  const byRank = (a, b) => (posOf(a.position)?.rank ?? 9) - (posOf(b.position)?.rank ?? 9) || a.name.localeCompare(b.name, "ar");
  const inAdm = new Set(adm.map((p) => p.code)), seen = new Set();
  const headOf = (c) => ORG.units.filter((u) => u.head === c).map((u) => u.name).join("، ");
  const node = (p) => {
    seen.add(p.code);
    const kids = adm.filter((x) => x.reports === p.code && !seen.has(x.code)).sort(byRank);
    const h = headOf(p.code), sub = h ? `رئيس ${h}` : p.reports && !inAdm.has(p.reports) ? `يتبع ${nameOf(p.reports)}` : "";
    return `<li>${pchip(p, false, sub)}${kids.length ? `<ul>${kids.map(node).join("")}</ul>` : ""}</li>`;
  };
  const tops = adm.filter((p) => !p.reports || !inAdm.has(p.reports)).sort(byRank);
  const tree = tops.map(node).join("") + adm.filter((p) => !seen.has(p.code)).map(node).join("");
  return `<section class="org-adm" aria-label="الإدارة"><header><span class="u-ic">${icon("building")}</span><h3>الإدارة</h3><span class="note">${adm.length} شخص</span></header>
    <ul class="adm-tree">${tree}</ul></section><div class="org-stem" aria-hidden="true"></div>`;
}
const skelHtml = () => '<div class="skel" aria-hidden="true"><i class="h"></i><i></i><i class="s"></i></div>';
async function orgAct(fn, msg, full = false) {
  try { await fn(); if (msg) toast(typeof msg === "function" ? msg() : msg); if (full) await refresh(); await orgLoad(); if (R.admin) await evalLoad(); render(); }
  catch (e) { toast(errMsg(e), true); render(); }
}

// ---------------------------------------------------------------- commissions (neon/014_commissions.sql)
// Only the commissions owner (`commissions`) and viewers (`commissions_view`) load any
// of this; the admin is not let in by being admin. Employees get their own published
// lines through hr_my_commissions().
let COM = null, MYCOM = [], COMV = "dash", COM_DTAB = "deal", COM_DEAL = 0, COM_SEL = new Set(), COM_PERSON = "";
const COMF = { status: "open", q: "" };
const COM_VIEWS = [["dash", "لوحة العمولات"], ["deals", "الصفقات"], ["claims", "المطالبات والفواتير"], ["payouts", "المستحقات والصرف"], ["set", "الإعدادات"]];
const COM_METHOD = [["developer", "مطور"], ["direct", "مباشر"], ["nawy", "ناوي"], ["resale", "ريسيل"], ["other", "أخرى"]];
const COM_STATUS = { reservation: ["حجز", "p-warn"], contract: ["متعاقد", "p-acc"], cancelled: ["اتلغى", "p-bad"] };
const ENT_ST = { due: ["مستحقة", "p-warn"], approved: ["معتمدة", "p-info"], paid: ["اتصرفت", "p-ok"], void: ["ملغية", "p-mute"] };
const PAY_M = [["transfer", "تحويل بنكي"], ["cash", "نقدي"], ["cheque", "شيك"], ["other", "أخرى"]];
const COM_SLOTS = [["contract", "العقد"], ["id", "البطاقة"], ["claim", "خطاب المطالبة"], ["invoice", "الفاتورة"], ["receipt", "إيصال التحصيل"], ["other", "أخرى"]];
const comW = () => R.commissions && !VIEW;
const comDeal = (id) => COM.deals.find((x) => x.id === Number(id));
const comParts = (id) => COM.parts.filter((p) => p.deal === id).sort((a, b) => a.id - b.id);
const comShares = (id) => COM.shares.filter((s) => s.deal === id);
const comName = (code) => COM?.people.find((p) => p.code === code)?.name || nameOf(code) || code;
const comRole = (k) => COM.roles.find((r) => r.key === k);
const comLive = () => COM.deals.filter((d) => d.status !== "cancelled");
// the part of a deal's commission left for staff shares, as in the accounts sheet: VAT taken out
// when the commission includes it (÷ 1.14), minus the 5% withheld at source, then the admin/collection fee
const comFactor = (d) => (d.vatIncl ? 1 / (1 + COM.settings.vat) : 1) * (1 - (d.whtOn ? COM.settings.wht : 0)) * (1 - d.adminFee);
function comBreak(d) {
  const { vat, wht } = COM.settings, c = d.commission, base = d.vatIncl ? c / (1 + vat) : c, v = base * vat, w = d.whtOn ? base * wht : 0, fee = (base - w) * d.adminFee;
  return { c, base, vat: v, wht: w, fee, net: base - w - fee, invoice: (d.vatIncl ? c : c + v) - w };
}
function comNetBox(d) {
  const st = COM.settings, b = comBreak(d), pc = (x) => n2(x * 100);
  return `<div class="com-net"><div><span>عمولة الشركة</span><b class="num">${money(b.c)}</b></div>
    ${d.vatIncl ? `<div><span>منها ضريبة القيمة المضافة ${pc(st.vat)}%</span><b class="num neg">- ${money(b.vat)}</b></div>
    <div><span>العمولة قبل الضريبة</span><b class="num">${money(b.base)}</b></div>` : `<div class="note"><span>ضريبة القيمة المضافة ${pc(st.vat)}% بتتضاف على الفاتورة</span><b class="num">+ ${money(b.vat)}</b></div>`}
    ${d.whtOn ? `<div><span>خصم من المنبع ${pc(st.wht)}%</span><b class="num neg">- ${money(b.wht)}</b></div>` : ""}
    ${d.adminFee ? `<div><span>مصاريف إدارة وتحصيل ${pc(d.adminFee)}%</span><b class="num neg">- ${money(b.fee)}</b></div>` : ""}
    <div class="total"><span>صافي العمولة للتقسيم</span><b class="num">${money(b.net)} ج</b></div>
    <div class="note"><span>صافي الفاتورة اللي هيتحصّل</span><b class="num">${money(b.invoice)}</b></div></div>`;
}
// a part's invoice: G includes VAT, N gets VAT on top; withholding is on the amount before VAT
function comInv(p) {
  const { vat, wht } = COM.settings, base = p.type === "G" ? p.amount / (1 + vat) : p.amount;
  return { base, vat: base * vat, wht: p.wht ? base * wht : 0, gross: base * (1 + vat), net: base * (1 + vat) - (p.wht ? base * wht : 0) };
}
const comDesc = (d, i) => `عمولة تسويق عقاري - ${d.project || "-"} - ${d.unit || "-"} - العميل ${d.client}${comParts(d.id).length > 1 ? ` - الدفعة ${i + 1}` : ""}`;
const comStage = (p) => (p.collected ? ["اتحصّلت " + fmtDate(p.collected), "p-ok"] : p.sent ? (p.due && p.due < today() ? [`متأخرة ${dayDiff(p.due, today())} يوم`, "p-bad"] : ["الفاتورة اتبعتت", "p-info"]) : p.claim ? ["مستنية فاتورة", "p-warn"] : ["لسه ما اتطالبش", "p-mute"]);
const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

function comActions() {
  const out = [];
  for (const d of comLive()) {
    if (d.status === "reservation") out.push(["warn", `${d.client} (${d.project || "-"}) لسه حجز من ${dayDiff(d.sale, today())} يوم`, d.id]);
    if (!COM.me.parts) continue;
    const ps = comParts(d.id);
    if (d.status === "contract" && !ps.length) out.push(["bad", `${d.client}: متعاقد ومفيش مطالبة متسجلة`, d.id]);
    ps.forEach((p, i) => {
      const tag = ps.length > 1 ? ` (الدفعة ${i + 1})` : "";
      if (p.claim && !p.sent && !p.collected) out.push(["warn", `${d.client}${tag}: اتطالب من ${dayDiff(p.claim, today())} يوم والفاتورة ما اتبعتتش`, d.id]);
      else if (p.sent && !p.collected && p.due && p.due < today()) out.push(["bad", `${d.client}${tag}: الفاتورة متأخرة ${dayDiff(p.due, today())} يوم عن ميعاد التحصيل`, d.id]);
      else if (!p.claim && d.status === "contract") out.push(["warn", `${d.client}${tag}: لسه ما اتطالبش`, d.id]);
    });
    if (d.status === "contract") { const have = new Set(COM.files.filter((f) => f.deal === d.id).map((f) => f.slot)); const miss = ["contract", "id"].filter((s) => !have.has(s)); if (miss.length) out.push(["info", `${d.client}: ناقص ${miss.map((s) => COM_SLOTS.find(([k]) => k === s)[1]).map(tr).join(LANG === "en" ? ", " : " و")}`, d.id]); }
  }
  const due = COM.ents.filter((e) => e.status === "due" && e.kind === "share"), appr = COM.ents.filter((e) => e.status === "approved");
  if (due.length) out.push(["gold", `${money(due.reduce((a, e) => a + e.amount, 0))} ج اتحصّلت ومستنية اعتمادك (${new Set(due.map((e) => e.code)).size} موظف)`, "payouts"]);
  if (appr.length) out.push(["gold", `${money(appr.reduce((a, e) => a + e.amount, 0))} ج معتمدة ولسه ما اتصرفتش`, "payouts"]);
  return out;
}
function comDash() {
  const live = comLive(), parts = COM.parts.filter((p) => live.some((d) => d.id === p.deal));
  const booked = live.reduce((a, d) => a + d.commission, 0), resv = live.filter((d) => d.status === "reservation").reduce((a, d) => a + d.commission, 0);
  const claimed = parts.filter((p) => p.claim || p.sent || p.collected).reduce((a, p) => a + p.amount, 0);
  const sent = parts.filter((p) => p.sent || p.collected).reduce((a, p) => a + comInv(p).gross, 0), coll = parts.filter((p) => p.collected).reduce((a, p) => a + comInv(p).net, 0);
  const owed = COM.ents.filter((e) => e.status === "due" || e.status === "approved").reduce((a, e) => a + e.amount, 0);
  const paid = COM.payouts.filter((p) => p.status === "paid").reduce((a, p) => a + p.amount, 0);
  const acts = comActions();
  const byDev = new Map(), bySales = new Map();
  for (const d of live.filter((x) => x.status === "contract")) {
    byDev.set(d.developer || "-", (byDev.get(d.developer || "-") || 0) + d.commission);
    const s = comShares(d.id).find((x) => x.role === "sales" || x.role === "self"); if (s) bySales.set(s.code, (bySales.get(s.code) || 0) + d.commission);
  }
  const bars = (m, nm) => { const rows = [...m].sort((a, b) => b[1] - a[1]).slice(0, 8), max = rows[0]?.[1] || 1; return rows.map(([k, v]) => `<div class="cbar"><span>${esc(nm(k))}</span><div class="track"><div class="fill" style="width:${(v / max) * 100}%"></div></div><span class="num">${money(v)}</span></div>`).join("") || '<p class="note">مفيش عقود لسه.</p>'; };
  const months = [...new Set(live.map((d) => d.sale.slice(0, 7)))].sort().reverse().slice(0, 6);
  return `<div class="pipe">
    <div><span>عمولات مسجلة</span><b>${money(booked)}</b><small>منها ${money(resv)} لسه حجز</small></div>
    ${COM.me.parts ? `<div><span>اتطالب بيها</span><b>${money(claimed)}</b><small>${booked ? Math.round((claimed / booked) * 100) : 0}% من المسجل</small></div>
    <div><span>فواتير اتبعتت</span><b>${money(sent)}</b><small>شامل الضريبة</small></div>
    <div><span>اتحصّل</span><b>${money(coll)}</b><small>صافي بعد خصم المنبع</small></div>` : ""}
    ${COM.me.shares ? `<div class="staff"><span>مستحق للموظفين</span><b>${money(owed)}</b><small>لسه ما اتصرفش</small></div>
    <div class="staff"><span>اتصرف للموظفين</span><b>${money(paid)}</b><small>كل الفترة</small></div>` : ""}</div>
  <div class="card"><h2>${icon("alert-triangle")}محتاج إجراء <span class="badge">${acts.length}</span></h2>
    ${acts.length ? `<ul class="com-acts">${acts.map(([s, t, go]) => `<li><span class="sev ${s}" aria-hidden="true"></span><span class="spacer">${esc(t)}</span><button class="btn sm" type="button" ${typeof go === "number" ? `data-comdeal="${go}"` : `data-comv="${go}"`}>افتح</button></li>`).join("")}</ul>` : '<p class="note">مفيش حاجة متأخرة.</p>'}</div>
  <div class="com-grid">
    <div class="card"><h2>${icon("chart-bar")}حسب المطور (عقود)</h2><div class="cbars">${bars(byDev, (k) => k)}</div></div>
    ${COM.me.shares ? `<div class="card"><h2>${icon("users")}حسب السيلز (عقود)</h2><div class="cbars">${bars(bySales, comName)}</div></div>` : ""}
    <div class="card"><h2>${icon("calendar-event")}آخر الشهور</h2><div class="tbl flat"><table><thead><tr><th>الشهر</th><th>صفقات</th><th>مسجل</th><th>اتحصّل</th></tr></thead><tbody>
      ${months.map((m) => { const ds = live.filter((d) => d.sale.startsWith(m)); const c = parts.filter((p) => p.collected.startsWith(m)).reduce((a, p) => a + comInv(p).net, 0);
        return `<tr><td>${m.split("-").reverse().join("/")}</td><td class="num">${ds.length}</td><td class="num">${money(ds.reduce((a, d) => a + d.commission, 0))}</td><td class="num">${money(c)}</td></tr>`; }).join("") || '<tr><td colspan="4" class="note">لسه مفيش صفقات.</td></tr>'}</tbody></table></div></div>
  </div>`;
}
function comStages(d) {
  const ps = comParts(d.id), st = (f) => (ps.length && ps.every(f) ? "on" : ps.some(f) ? "half" : "");
  return `<span class="stages" title="تعاقد · مطالبة · فاتورة · تحصيل"><i class="${d.contract ? "on" : ""}"></i><i class="${st((p) => p.claim || p.sent || p.collected)}"></i><i class="${st((p) => p.sent || p.collected)}"></i><i class="${st((p) => p.collected)}"></i></span>`;
}
function comDeals() {
  if (COM_DEAL) { const d = COM_DEAL === "new" ? null : comDeal(COM_DEAL); if (COM_DEAL === "new" || d) return comDealPanel(d); COM_DEAL = 0; }
  const q = normAr(COMF.q);
  const list = COM.deals.filter((d) => (COMF.status === "open" ? d.status !== "cancelled" : !COMF.status || d.status === COMF.status)
    && (!q || normAr(`${d.client} ${d.unit} ${d.project} ${d.developer} ${d.ref}`).includes(q)));
  const tot = list.filter((d) => d.status !== "cancelled").reduce((a, d) => a + d.commission, 0);
  return `<div class="card"><div class="row"><h2 class="spacer">${icon("briefcase")}الصفقات</h2>${comW() ? `<button class="btn primary" type="button" data-comdeal="new">${icon("plus")}صفقة جديدة</button>` : ""}</div>
    <div class="row"><label class="row field-inline">الحالة<select id="comStatus">${opts([["open", "الشغالة"], ["contract", "متعاقد"], ["reservation", "حجز"], ["cancelled", "اتلغى"]], COMF.status, "الكل")}</select></label>
      <label class="row field-inline">بحث<input type="search" id="comQ" value="${esc(COMF.q)}" placeholder="العميل أو الوحدة أو المشروع"></label></div>
    <div class="tbl flat"><table><thead><tr><th>#</th><th>العميل</th><th>المشروع / الوحدة</th><th>السيلز</th><th>سعر الوحدة</th><th>النسبة</th><th>العمولة</th><th>المراحل</th><th>الحالة</th></tr></thead><tbody>
    ${list.map((d) => { const s = comShares(d.id).find((x) => x.role === "sales" || x.role === "self") || comShares(d.id)[0];
      return `<tr><td class="num">${d.id}</td><td><button class="btn ghost sm" type="button" data-comdeal="${d.id}">${esc(d.client)}</button></td><td>${esc(d.project || "-")}<div class="note">${esc([d.unit, d.developer].filter(Boolean).join(" · "))}</div></td>
        <td>${s ? esc(comName(s.code)) : '<span class="pill p-warn">مفيش</span>'}</td><td class="num">${money(d.price)}</td><td class="num">${n2(d.rate * 100)}%</td><td class="num"><b>${money(d.commission)}</b></td>
        <td>${COM.me.parts ? comStages(d) : '<span class="note">-</span>'}</td><td><span class="pill ${COM_STATUS[d.status][1]}">${COM_STATUS[d.status][0]}</span></td></tr>`; }).join("") || `<tr><td colspan="9">${empty("briefcase", "مفيش صفقات هنا", comW() ? "دوس (صفقة جديدة) عشان تسجل أول صفقة." : "")}</td></tr>`}
    </tbody>${list.length ? `<tfoot><tr><td colspan="6">الإجمالي (من غير الملغي)</td><td class="num">${money(tot)}</td><td colspan="2"></td></tr></tfoot>` : ""}</table></div></div>`;
}
function comDealPanel(d) {
  const w = comW() && (!d || d.status !== "cancelled"), dis = w ? "" : " disabled";
  const projects = (CRM?.projects || []).filter((p) => p.active);
  const v = d || { client: "", phone: "", project: "", developer: "", unit: "", price: "", rate: "", resale: 0, method: "developer", status: "reservation", sale: today(), contract: "", register: "", notes: "", ref: "" };
  const st = COM.settings, base = d ? d.commission * comFactor(d) : 0;
  const tabs = [["deal", "الصفقة والوحدة"], ...(d && COM.me.shares ? [["shares", "نصيب الموظفين"]] : []), ...(d && COM.me.parts ? [["parts", "المطالبة والدفعات"], ["docs", "المستندات"]] : [])];
  const tab = tabs.some(([k]) => k === COM_DTAB) ? COM_DTAB : "deal";
  const shares = d ? comShares(d.id) : [], tot = shares.reduce((a, s) => a + s.pct, 0), parts = d ? comParts(d.id) : [], files = d ? COM.files.filter((f) => f.deal === d.id) : [];
  const partsSum = parts.reduce((a, p) => a + p.amount, 0);
  const active = (COM.people || []).filter((p) => p.active);
  return `<div class="card org-panel"><div class="row"><h2 class="spacer">${icon("briefcase")}${d ? `${esc(d.client)} <span class="note">#${d.id}</span>` : "صفقة جديدة"}</h2>
      ${d ? `<span class="pill ${COM_STATUS[d.status][1]}">${COM_STATUS[d.status][0]}</span>` : ""}<button class="btn ghost icon-only" type="button" data-comdeal="0" aria-label="رجوع للصفقات">${icon("x")}</button></div>
    ${tabs.length > 1 ? `<div class="com-seg" role="tablist" aria-label="أجزاء الصفقة">${tabs.map(([k, l]) => `<button type="button" role="tab" data-comdtab="${k}" aria-selected="${tab === k}">${l}</button>`).join("")}</div>` : ""}
    ${d?.status === "cancelled" ? `<div class="banner bad">${icon("alert-triangle")}الصفقة اتلغت: ${esc(d.cancelReason)}</div>` : ""}
    ${tab === "deal" ? `    <form class="add" id="comDealForm" data-deal="${d?.id || ""}">
      <label>العميل<input type="text" name="client" value="${esc(v.client)}" required maxlength="120"${dis}></label>
      <label>الموبايل<input type="tel" name="phone" value="${esc(v.phone)}" dir="ltr" maxlength="20"${dis}></label>
      <label>المشروع<input type="text" name="project" value="${esc(v.project)}" list="comProjects" maxlength="80"${dis}></label>
      <label>المطور<input type="text" name="developer" value="${esc(v.developer)}" maxlength="80"${dis}></label>
      <label>الوحدة<input type="text" name="unit" value="${esc(v.unit)}" maxlength="80"${dis}></label>
      <label>سعر الوحدة<input type="number" name="price" value="${esc(v.price)}" min="0" step="1000" required${dis}></label>
      <label>نسبة العمولة %<input type="number" name="rate" value="${d ? n2(d.rate * 100) : ""}" min="0" max="30" step="0.01" required${dis}></label>
      <label>عمولة ثابتة (ريسيل)<input type="number" name="resale" value="${esc(v.resale)}" min="0" step="100"${dis}></label>
      <label>طريقة البيع<select name="method"${dis}>${opts(COM_METHOD, v.method)}</select></label>
      <label>الحالة<select name="status"${dis}>${opts([["reservation", "حجز"], ["contract", "متعاقد"]], v.status === "cancelled" ? "contract" : v.status)}</select></label>
      <label>تاريخ البيع<input type="date" name="sale" value="${esc(v.sale)}" required${dis}></label>
      <label>تاريخ التعاقد<input type="date" name="contract" value="${esc(v.contract)}"${dis}></label>
      <label>السجل التجاري<input type="text" name="register" value="${esc(v.register)}" maxlength="40"${dis}></label>
      <fieldset class="wide com-ded"><legend>الخصومات قبل التقسيم على الموظفين</legend>
        <label class="field-inline"><input type="checkbox" name="vatIncl"${(d ? d.vatIncl : true) ? " checked" : ""}${dis}> العمولة شاملة ضريبة القيمة المضافة ${n2(st.vat * 100)}%</label>
        <label class="field-inline"><input type="checkbox" name="whtOn"${(d ? d.whtOn : true) ? " checked" : ""}${dis}> عليها خصم من المنبع ${n2(st.wht * 100)}%</label>
        <div class="row">${[[0, "من غير مصاريف"], [st.feeLow, `مصاريف إدارة وتحصيل ${n2(st.feeLow * 100)}%`], [st.feeHigh, `مصاريف إدارة وتحصيل ${n2(st.feeHigh * 100)}%`]].map(([fv, fl]) =>
          `<label class="field-inline"><input type="radio" name="fee" value="${fv}"${Math.abs((d ? d.adminFee : 0) - fv) < 1e-9 ? " checked" : ""}${dis}> ${fl}</label>`).join("")}</div></fieldset>
      <label class="wide">ملاحظات<input type="text" name="notes" value="${esc(v.notes)}" maxlength="2000"${dis}></label>
      ${w ? `<div><button class="btn primary" type="submit">${icon("check")}${d ? "حفظ" : "سجّل الصفقة"}</button></div>` : ""}</form>
    <datalist id="comProjects">${projects.map((p) => `<option value="${esc(p.name)}">${esc(p.developer)}</option>`).join("")}</datalist>
    ${d ? comNetBox(d) : ""}
    ${w && d && COM.me.shares && COM.me.parts ? fold("alert-triangle#comCancel", "إلغاء الصفقة", `<p class="note">الإلغاء بيلغي المستحقات اللي ما اتصرفتش، واللي اتصرف بيتعمله استرداد بيتخصم من صرف الموظف الجاي. مفيش رجوع بعده.</p>
      <form class="row" id="comCancelForm" data-deal="${d.id}"><input type="text" name="reason" required maxlength="500" placeholder="سبب الإلغاء" aria-label="سبب الإلغاء"><button class="btn danger" type="submit">ألغي الصفقة</button></form>`) : ""}
    ` : ""}
    ${tab === "shares" ? `${comNetBox(d)}
    <p class="note">النسبة من صافي العمولة بعد ضريبة القيمة المضافة والخصم من المنبع ومصاريف الإدارة والتحصيل، وبتتحسب على كل دفعة تتحصّل.</p>
    <div class="tbl flat"><table><thead><tr><th>الموظف</th><th>الدور</th><th>النسبة</th><th>تقريبًا من الصفقة كلها</th><th></th></tr></thead><tbody>
      ${shares.map((s) => `<tr><td>${esc(comName(s.code))}</td><td>${esc(comRole(s.role)?.title || s.role)}</td>
        <td>${w ? `<input type="number" data-comsharepct="${s.id}" value="${s.pct}" min="0.5" max="100" step="0.5" style="width:80px" aria-label="نسبة ${esc(comName(s.code))}">` : `${s.pct}%`}</td>
        <td class="num">${money((base * s.pct) / 100)}</td><td>${w && !COM.ents.some((e) => e.deal === d.id && e.code === s.code && e.role === s.role) ? `<button class="btn ghost icon-only" type="button" data-comsharedel="${s.id}" aria-label="شيل">${icon("trash")}</button>` : ""}</td></tr>`).join("") || '<tr><td colspan="5" class="note">لسه محدش متحدد. ضيف السيلز وقائد الفريق.</td></tr>'}
    </tbody><tfoot><tr><td colspan="2">للموظفين ${n2(tot)}% · للشركة ${n2(100 - tot)}%</td><td></td><td class="num">${money((base * tot) / 100)}</td><td></td></tr></tfoot></table></div>
    ${w ? `<form class="row" id="comShareForm" data-deal="${d.id}"><select name="code" required aria-label="الموظف">${opts(active.map((p) => [p.code, p.name]), "", "اختار الموظف")}</select>
      <select name="role" required aria-label="الدور">${opts(COM.roles.filter((r) => r.active).map((r) => [r.key, `${r.title} (${r.pct}%)`]), "")}</select>
      <input type="number" name="pct" min="0.5" max="100" step="0.5" placeholder="النسبة" style="width:90px" aria-label="النسبة (فاضي = نسبة الدور)"><button class="btn" type="submit">${icon("plus")}ضيف</button></form>` : ""}` : ""}
    ${tab === "parts" ? `    ${parts.length ? `<div class="tbl flat"><table><thead><tr><th>الدفعة</th><th>المبلغ</th><th>النوع</th><th>الصافي</th><th>الحالة</th><th></th></tr></thead><tbody>
      ${parts.map((p, i) => { const iv = comInv(p), [st, cls] = comStage(p); return `<tr><td>${i + 1}${p.ref ? `<div class="note">${esc(p.ref)}</div>` : ""}</td><td class="num">${money(p.amount)}</td>
        <td>${p.type === "G" ? "شامل الضريبة" : "صافي + ضريبة"}${p.wht ? '<div class="note">خصم منبع</div>' : ""}</td><td class="num">${money(iv.net)}</td><td><span class="pill ${cls}">${st}</span></td>
        <td><div class="row nowrap">${comStepBtn(p)}<button class="btn sm" type="button" data-copy="${esc(comDesc(d, i))}">${icon("copy")}وصف الفاتورة</button>${w && !p.collected ? `<button class="btn ghost icon-only" type="button" data-compartdel="${p.id}" aria-label="امسح الدفعة">${icon("trash")}</button>` : ""}</div></td></tr>`; }).join("")}
    </tbody></table></div>
    ${Math.abs(partsSum - d.commission) > 1 && d.status === "contract" ? `<p class="note warn-txt">${icon("alert-triangle")}مجموع الدفعات ${money(partsSum)} وعمولة الصفقة ${money(d.commission)}.</p>` : ""}` : `<p class="note">${d.status === "reservation" ? "لسه حجز. أول ما يتعاقد ضيف المطالبة." : "مفيش دفعات لسه."}</p>`}
    ${w ? `<form class="add" id="comPartForm" data-deal="${d.id}"><label>مبلغ الدفعة<input type="number" name="amount" min="1" step="1" value="${parts.length ? "" : Math.round(d.commission)}" required></label>
      <p class="note wide">${d.vatIncl ? "شامل الضريبة" : "صافي والضريبة بتتضاف"}${d.whtOn ? ` · خصم من المنبع ${n2(COM.settings.wht * 100)}%` : ""}، زي الصفقة. بيتغيّر من تابة الصفقة.</p>
      <label>ميعاد التحصيل المتوقع<input type="date" name="due"></label><label>رقم المرجع<input type="text" name="ref" maxlength="60"></label>
      <div><button class="btn" type="submit">${icon("plus")}ضيف دفعة</button></div></form>` : ""}` : ""}
    ${tab === "docs" ? `    <div class="row">${COM_SLOTS.slice(0, 5).map(([k, l]) => `<span class="pill ${files.some((f) => f.slot === k) ? "p-ok" : "p-mute"}">${l}</span>`).join("")}</div>
    ${files.length ? `<div class="row">${files.map((f) => `<button class="btn sm" type="button" data-comfile="${f.id}">${icon("file-text")}${esc(f.name)}</button>`).join("")}</div>` : ""}
    ${w ? `<form class="row" id="comFileForm" data-deal="${d.id}"><select name="slot" aria-label="نوع المستند">${opts(COM_SLOTS, "contract")}</select>
      <input type="file" name="file" accept="application/pdf,image/jpeg,image/png" required aria-label="الملف"><button class="btn" type="submit">${icon("upload")}ارفع</button></form>
    <p class="note">PDF أو صورة، لحد 5 ميجا.</p>` : ""}` : ""}
  </div>`;
}
// the next step on a part, one button: claimed, invoice sent, collected
function comStepBtn(p) {
  if (!comW() || p.collected) return "";
  const [f, l] = !p.claim ? ["claim", "اتطالب"] : !p.sent ? ["sent", "اتبعتت الفاتورة"] : ["collected", "اتحصّلت"];
  return `<button class="btn sm${f === "collected" ? " primary" : ""}" type="button" data-comstep="${p.id}|${f}">${l}</button>`;
}
function comClaims() {
  const rows = comLive().flatMap((d) => comParts(d.id).map((p, i) => ({ d, p, i }))).sort((a, b) => !!a.p.collected - !!b.p.collected || String(a.p.due || "9").localeCompare(String(b.p.due || "9")));
  return `<div class="card"><h2>${icon("receipt")}المطالبات والفواتير</h2><p class="note">ضريبة القيمة المضافة ${n2(COM.settings.vat * 100)}% · خصم من المنبع ${n2(COM.settings.wht * 100)}%. أول ما دفعة تتعلّم (اتحصّلت)، نصيب كل موظف منها بيتحسب لوحده ويروح (المستحقات والصرف).</p>
    <div class="tbl flat"><table><thead><tr><th>العميل</th><th>الدفعة</th><th>المبلغ</th><th>قبل الضريبة</th><th>الضريبة</th><th>خصم المنبع</th><th>الصافي</th><th>مطالبة</th><th>فاتورة</th><th>تحصيل</th><th>الحالة</th><th></th></tr></thead><tbody>
    ${rows.map(({ d, p, i }) => { const iv = comInv(p), [st, cls] = comStage(p), n = comParts(d.id).length;
      return `<tr><td><button class="btn ghost sm" type="button" data-comdeal="${d.id}">${esc(d.client)}</button><div class="note">${esc(d.project || "")}</div></td><td>${n > 1 ? `${i + 1} من ${n}` : "كاملة"}</td>
        <td class="num">${money(p.amount)}<div class="note">${p.type === "G" ? "شامل" : "صافي"}</div></td><td class="num">${money(iv.base)}</td><td class="num">${money(iv.vat)}</td><td class="num">${iv.wht ? "-" + money(iv.wht) : "0"}</td><td class="num"><b>${money(iv.net)}</b></td>
        <td>${p.claim ? fmtDate(p.claim) : "-"}</td><td>${p.sent ? fmtDate(p.sent) : "-"}</td><td>${p.collected ? fmtDate(p.collected) : p.due ? `<span class="note">متوقع ${fmtDate(p.due)}</span>` : "-"}</td>
        <td><span class="pill ${cls}">${st}</span></td><td><div class="row nowrap">${comStepBtn(p)}<button class="btn ghost icon-only" type="button" data-copy="${esc(comDesc(d, i))}" aria-label="انسخ وصف الفاتورة">${icon("copy")}</button></div></td></tr>`; }).join("") || `<tr><td colspan="12">${empty("receipt", "مفيش دفعات لسه", "الدفعات بتتضاف من ملف الصفقة.")}</td></tr>`}
    </tbody></table></div></div>`;
}
function comPayouts() {
  const ents = COM.ents.filter((e) => e.status !== "void");
  const people = [...new Set(ents.map((e) => e.code))];
  const sum = (c, f) => ents.filter((e) => e.code === c && f(e)).reduce((a, e) => a + e.amount, 0);
  const list = ents.filter((e) => !COM_PERSON || e.code === COM_PERSON).sort((a, b) => (a.status === "paid") - (b.status === "paid") || b.id - a.id);
  const pick = [...COM_SEL].map((id) => COM.ents.find((e) => e.id === id)).filter(Boolean), pickSum = pick.reduce((a, e) => a + e.amount, 0);
  const payable = pick.length && new Set(pick.map((e) => e.code)).size === 1 && pick.every((e) => e.status === "approved" || (e.kind === "clawback" && e.status === "due"));
  const w = comW(), dealOf = (id) => comDeal(id), partNo = (e) => { const ps = comParts(e.deal); return ps.length > 1 ? ` · دفعة ${ps.findIndex((p) => p.id === e.part) + 1} من ${ps.length}` : ""; };
  return `<div class="card"><div class="row"><h2 class="spacer">${icon("cash")}المستحقات والصرف</h2>
      ${w ? `<label class="field-inline"><input type="checkbox" id="comShow"${COM.settings.show ? " checked" : ""}> إظهار العمولات للموظفين</label>` : `<span class="pill ${COM.settings.show ? "p-acc" : "p-mute"}">${COM.settings.show ? "ظاهرة للموظفين" : "مخفية عن الموظفين"}</span>`}</div>
    <p class="note">العمولة بتستحق بنسبة اللي اتحصّل من المطور. انت بتعتمد، وبتختار تظهرها للموظف ولا لأ، وبتسجّل إنها اتصرفت. مالهاش علاقة بالمرتب.${COM.settings.show ? "" : " المفتاح مقفول دلوقتي، فمحدش من الموظفين شايف أي حاجة حتى اللي اتعلّم (ظاهرة)."}</p>
    <div class="com-people">${people.map((c) => `<button type="button" class="com-person" data-comperson="${esc(c)}" aria-pressed="${COM_PERSON === c}"><b>${esc(comName(c))}</b>
      <span class="bal num">${money(sum(c, (e) => e.status !== "paid"))}</span><span class="note">لسه ليه</span><span class="row note"><span class="spacer">اتصرف</span><span class="num">${money(sum(c, (e) => e.status === "paid"))}</span></span></button>`).join("") || empty("cash", "مفيش مستحقات لسه", "المستحقات بتظهر هنا أول ما دفعة تتحصّل.")}</div></div>
  ${people.length ? `<div class="card"><div class="row"><h2 class="spacer">${COM_PERSON ? `بنود ${esc(comName(COM_PERSON))}` : "كل البنود"}</h2>${COM_PERSON ? '<button class="btn sm" type="button" data-comperson="">الكل</button>' : ""}</div>
    <div class="tbl flat"><table><thead><tr>${w ? "<th></th>" : ""}<th>الموظف</th><th>الصفقة</th><th>الدور</th><th>النسبة</th><th>المبلغ</th><th>الحالة</th><th>للموظف</th></tr></thead><tbody>
    ${list.map((e) => { const d = dealOf(e.deal), po = COM.payouts.find((p) => p.id === e.payout); return `<tr>${w ? `<td><input type="checkbox" data-compick="${e.id}"${COM_SEL.has(e.id) ? " checked" : ""}${e.status === "paid" ? " disabled" : ""} aria-label="اختار"></td>` : ""}
      <td>${esc(comName(e.code))}</td><td>${esc(d?.client || "")}<div class="note">${e.kind === "clawback" ? "استرداد: الصفقة اتلغت بعد الصرف" : esc((d?.project || "") + partNo(e))}</div></td>
      <td>${esc(comRole(e.role)?.title || e.role)}</td><td class="num">${n2(e.pct)}%</td><td class="num"><b class="${e.amount < 0 ? "neg" : ""}">${money(e.amount)}</b></td>
      <td><span class="pill ${ENT_ST[e.status][1]}">${ENT_ST[e.status][0]}</span>${po ? `<div class="note">${fmtDate(po.paidOn)} · ${esc(PAY_M.find(([k]) => k === po.method)?.[1] || "")}</div>` : ""}</td>
      <td>${e.published ? '<span class="pill p-acc">ظاهرة</span>' : '<span class="pill p-mute">مخفية</span>'}</td></tr>`; }).join("")}
    </tbody></table></div></div>` : ""}
  ${w && people.length ? `<div class="com-bulk"><b>${pick.length ? `اخترت ${pick.length} بند · ${money(pickSum)} ج` : "اختار بنود من الجدول"}</b><span class="spacer"></span>
    <button class="btn" type="button" data-combulk="approve"${pick.some((e) => e.status === "due") ? "" : " disabled"}>اعتمد</button>
    <button class="btn" type="button" data-combulk="publish"${pick.length ? "" : " disabled"}>${icon("eye")}اظهرها للموظف</button>
    <button class="btn" type="button" data-combulk="hide"${pick.length ? "" : " disabled"}>${icon("eye-off")}اخفيها</button>
    <form class="row" id="comPayForm"><input type="date" name="date" value="${today()}" required aria-label="تاريخ الصرف"><select name="method" aria-label="طريقة الصرف">${opts(PAY_M, "transfer")}</select>
      <input type="text" name="ref" maxlength="80" placeholder="رقم التحويل (اختياري)" aria-label="المرجع" style="width:150px"><button class="btn primary" type="submit"${payable ? "" : " disabled"} title="لازم تكون معتمدة ولموظف واحد">${icon("check")}سجّل إنها اتصرفت</button></form></div>` : ""}
  ${COM.payouts.length ? fold("receipt#comPaid", `سجل الصرف (${COM.payouts.length})`, `<div class="tbl flat"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>المبلغ</th><th>الطريقة</th><th>المرجع</th><th>الحالة</th></tr></thead><tbody>
    ${COM.payouts.map((p) => `<tr><td>${fmtDate(p.paidOn)}</td><td>${esc(comName(p.code))}</td><td class="num">${money(p.amount)}</td><td>${esc(PAY_M.find(([k]) => k === p.method)?.[1] || p.method)}</td><td>${esc(p.ref)}</td>
      <td>${p.status === "paid" ? '<span class="pill p-ok">اتصرف</span>' : `<span class="pill p-mute">اتلغى</span><div class="note">${esc(p.note)}</div>`}</td></tr>`).join("")}</tbody></table></div>
    ${w ? `<form class="row" id="comUnpayForm"><select name="id" required aria-label="الصرفية">${opts(COM.payouts.filter((p) => p.status === "paid").map((p) => [p.id, `${fmtDate(p.paidOn)} · ${comName(p.code)} · ${money(p.amount)}`]), "", "صرفية اتسجلت غلط")}</select>
      <input type="text" name="reason" required maxlength="200" placeholder="السبب" aria-label="السبب"><button class="btn danger" type="submit">ألغي التسجيل</button></form>` : ""}`) : ""}`;
}
function comSettings() {
  const w = comW(), dis = w ? "" : " disabled", st = COM.settings;
  const holders = (COM.people || []).filter((p) => p.user);
  return `<div class="com-grid">
    <div class="card"><h2>${icon("percentage")}نسب الموظفين من عمولة الشركة</h2>
      <p class="note">بتتحسب من صافي العمولة قبل الضريبة. دي النسبة اللي بتتحط لوحدها لما تضيف حد على صفقة، وتقدر تغيّرها في الصفقة نفسها.</p>
      <div class="tbl flat"><table><thead><tr><th>الدور</th><th>النسبة</th><th>شغال</th></tr></thead><tbody>
      ${COM.roles.map((r) => `<tr><td><input type="text" data-comroletitle="${r.key}" value="${esc(r.title)}" maxlength="60" aria-label="اسم الدور"${dis}></td>
        <td><input type="number" data-comrolepct="${r.key}" value="${r.pct}" min="0" max="100" step="0.5" style="width:80px" aria-label="نسبة ${esc(r.title)}"${dis}> %</td>
        <td><input type="checkbox" data-comroleon="${r.key}"${r.active ? " checked" : ""} aria-label="شغال"${dis}></td></tr>`).join("")}</tbody></table></div>
      ${w ? `<form class="row" id="comRoleForm"><input type="text" name="title" required maxlength="60" placeholder="دور جديد (مثلا: مدير المبيعات)" aria-label="دور جديد"><input type="number" name="pct" required min="0" max="100" step="0.5" style="width:80px" placeholder="%" aria-label="النسبة"><button class="btn" type="submit">${icon("plus")}ضيف</button></form>` : ""}</div>
    <div class="card"><h2>${icon("receipt")}الضرايب</h2>
      <form class="add" id="comSetForm"><label>ضريبة القيمة المضافة %<input type="number" name="vat" value="${n2(st.vat * 100)}" min="0" max="50" step="0.5"${dis}></label>
        <label>الخصم من المنبع %<input type="number" name="wht" value="${n2(st.wht * 100)}" min="0" max="50" step="0.5"${dis}></label>
        <label>مصاريف إدارة وتحصيل (الأقل) %<input type="number" name="feeLow" value="${n2(st.feeLow * 100)}" min="0" max="90" step="0.5"${dis}></label>
        <label>مصاريف إدارة وتحصيل (الأعلى) %<input type="number" name="feeHigh" value="${n2(st.feeHigh * 100)}" min="0" max="90" step="0.5"${dis}></label>
        ${w ? `<div><button class="btn primary" type="submit">حفظ</button></div>` : ""}</form>
      <p class="note">الضريبة اللي هنا بتتطبق على الدفعات اللي هتتحصّل من النهارده. اللي اتحسب قبل كده بيفضل زي ما هو.</p></div>
    <div class="card"><h2>${icon("lock")}مين يشوف العمولات</h2>
      <p class="note">مسؤول العمولات بيسجل ويعدل كل حاجة، و(يشوف العمولات) بيقرا بس. أي حد تاني، حتى المديرين ومدير النظام، مش بيشوف حاجة. والموظف بيشوف عمولته هو بس، ولما انت تظهرها له. أي تغيير هنا بيوصل إشعار لكل مسؤولين العمولات.</p>
      <p class="note">${COM.me.primary ? "انت المسؤول الأساسي: انت بس اللي بتدي الصلاحيات وبتحدد كل واحد يشوف (نصيب الموظفين) و(المطالبة والدفعات) ولا لأ. أي حد جديد بيبتدي بالصفقة بس." : "المسؤول الأساسي بس هو اللي بيغيّر الصلاحيات واللي يشوفه كل واحد."}</p>
      <div class="tbl flat"><table><thead><tr><th>الموظف</th><th>مسؤول العمولات</th><th>يشوف العمولات</th><th>نصيب الموظفين</th><th>المطالبة والدفعات</th></tr></thead><tbody>
      ${holders.filter((p) => p.roles.length || COM.me.primary).map((p) => `<tr><td>${esc(p.name)}${p.primary ? ' <span class="pill p-acc">المسؤول الأساسي</span>' : ""}${p.active ? "" : ' <span class="pill p-mute">مش شغال</span>'}</td>
        ${["commissions", "commissions_view"].map((r) => `<td><input type="checkbox" data-comgrant="${esc(p.user)}|${r}"${p.roles.includes(r) ? " checked" : ""}${w && COM.me.primary && p.user !== ME.id ? "" : " disabled"} aria-label="${esc(p.name)}"></td>`).join("")}
        ${["shares", "parts"].map((k) => `<td>${p.primary ? '<span class="note">كله</span>' : !p.roles.length ? "" : COM.me.primary && p.user !== ME.id ? `<input type="checkbox" data-comaccess="${esc(p.user)}|${k}"${p[k] ? " checked" : ""} aria-label="${esc(p.name)}">` : p[k] == null ? '<span class="note">-</span>' : p[k] ? "✓" : "✗"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>
    ${w ? comImportCard() : ""}
  </div>`;
}
function com() {
  if (!db.comReady) return `<div class="banner">${icon("alert-triangle")}جداول العمولات لسه مش ظاهرة. شغّل neon/014_commissions.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  if (!COM) return empty("lock", "العمولات مش متاحة لحسابك", "الصلاحية دي بيديها مسؤول العمولات بس.");
  const views = { dash: comDash, deals: comDeals, claims: comClaims, payouts: comPayouts, set: comSettings };
  const shown = COM_VIEWS.filter(([k]) => (k !== "claims" || COM.me.parts) && (k !== "payouts" || COM.me.shares));
  if (!shown.some(([k]) => k === COMV)) COMV = "dash";
  return `<div class="com-seg" role="tablist" aria-label="أقسام العمولات">${shown.map(([k, l]) => `<button type="button" role="tab" data-comv="${k}" aria-selected="${COMV === k}">${l}</button>`).join("")}</div>
    ${R.commissions ? "" : '<p class="note">صلاحيتك قراية بس.</p>'}${views[COMV]()}`;
}

// ---- bringing the old ledger in (neon/015_com_import.sql). Column names follow the old
// ledger's own export and its import aliases, Arabic and English.
let COM_IMP = null;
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
  COM_IMP = { name: file.name, busy: true }; render();
  try {
    const sheets = await readSheets(file);
    const rows = comMerge(sheets.flatMap((s) => comRowsToDeals(s.rows)));
    if (!rows.length) { COM_IMP = null; toast("مش لاقي أعمدة معروفة في الملف (زي اسم العميل أو Client Name).", true); render(); return; }
    const res = await db.comImport(rows, false, true);
    COM_IMP = { name: file.name, rows, res, paid: true };
  } catch (e) { COM_IMP = null; toast(/not a zip|bad zip|unsupported/.test(e.message) ? "الملف مش Excel (xlsx) ولا CSV سليم." : errMsg(e), true); }
  render();
}
function comImportCard() {
  const x = COM_IMP, r = x?.res;
  return `<div class="card full"><h2>${icon("upload")}نقل الدفتر القديم</h2>
    <p class="note">صدّر Excel من دفتر العمولات القديم (زرار تصدير) وارفعه هنا. هتشوف معاينة الأول، ومفيش حاجة بتتحفظ غير لما تدوس (استورد). الصفقة اللي موجودة بالفعل (نفس العميل والوحدة) بيتملا فيها الفاضي بس.</p>
    <label class="btn" for="comImpFile">${icon("upload")}اختار ملف Excel أو CSV</label><input type="file" id="comImpFile" accept=".xlsx,.csv" hidden>
    ${x?.busy ? `<p class="note">بقرا ${esc(x.name)}...</p>` : ""}
    ${r ? `<div class="kpis"><div class="kpi"><span>صفقات جديدة</span><b>${r.new}</b></div><div class="kpi"><span>صفقات هيتملا الفاضي فيها</span><b>${r.update}</b></div>
        <div class="kpi${r.errors.length ? " bad" : ""}"><span>أخطاء</span><b>${r.errors.length}</b></div><div class="kpi"><span>تنبيهات</span><b>${r.warnings.length}</b></div></div>
      ${r.errors.length ? `<div class="banner bad">${icon("alert-triangle")}<div>صلّح دول في الملف وارفعه تاني (مفيش حاجة اتحفظت):<ul>${r.errors.map((e) => `<li>سطر ${e.row}: ${esc(e.msg)}</li>`).join("")}</ul></div></div>` : ""}
      ${r.warnings.length ? `<details class="fold"><summary>${icon("alert-triangle")}<span>تنبيهات (${r.warnings.length})</span></summary><div class="body"><ul>${r.warnings.map((e) => `<li>${esc(e.msg)}</li>`).join("")}</ul></div></details>` : ""}
      <div class="tbl flat" style="max-height:320px;overflow:auto"><table><thead><tr><th>العميل</th><th>الوحدة</th><th>العمولة</th><th>اتحصّل</th><th></th></tr></thead><tbody>
        ${r.plan.slice(0, 500).map((p) => `<tr><td>${esc(p.client)}</td><td>${esc(p.unit || "-")}</td><td class="num">${money(Number(p.commission))}</td><td class="num">${money(Number(p.collected))}</td>
          <td>${p.action === "new" ? '<span class="pill p-ok">جديدة</span>' : '<span class="pill p-info">موجودة</span>'}</td></tr>`).join("")}</tbody></table></div>
      <label class="field-inline"><input type="checkbox" id="comImpPaid"${x.paid ? " checked" : ""}> نصيب الموظفين من الفلوس اللي اتحصّلت قبل كده يتسجل إنه اتصرف</label>
      <p class="note">لو شلت العلامة، نصيبهم هيظهر عندك في (المستحقات) مستني اعتماد وصرف. في الحالتين مش هيظهر للموظفين غير لما انت تظهره.</p>
      <div class="row"><button class="btn primary" type="button" data-comimport="apply"${r.errors.length ? " disabled" : ""}>${icon("check")}استورد ${x.rows.length} صفقة</button><button class="btn ghost" type="button" data-comimport="cancel">إلغاء</button></div>` : ""}
  </div>`;
}
// The admin names the first commissions owner, once, while nobody holds it (hr_com_role_guard).
function comBootCard() {
  if (!R.admin || VIEW || S.users.some((u) => u.roles.includes("commissions"))) return "";
  const list = S.users.filter((u) => u.id !== ME.id && u.code);
  return `<div class="card"><h2>${icon("lock")}مسؤول العمولات</h2>
    <p class="note">العمولات مقفولة على الكل، حتى على مدير النظام. اختار مرة واحدة مين هيبقى مسؤول العمولات (المحاسب مثلا). بعد كده هو بس اللي يدي الصلاحية لغيره، ومش هتقدر تشوف العمولات ولا تغيّر ده من هنا.</p>
    <form class="row" id="comBootForm"><select name="user" required aria-label="مسؤول العمولات">${opts(list.map((u) => [u.id, `${nameOf(u.code) || u.name} (${u.email})`]), "", "اختار الموظف")}</select><button class="btn primary" type="submit">اعتمد</button></form></div>`;
}
// what an employee sees (hr_my_commissions)
function mycom() {
  const owed = MYCOM.filter((x) => x.status !== "paid").reduce((a, x) => a + Number(x.amount), 0), paid = MYCOM.filter((x) => x.status === "paid").reduce((a, x) => a + Number(x.amount), 0);
  const lab = (x) => (x.status === "paid" ? ["اتصرفت", "p-ok"] : x.status === "approved" ? ["معتمدة، هتتصرف قريب", "p-info"] : ["اتحصّلت، مستنية اعتماد", "p-warn"]);
  return `<div class="com-hero"><span>عمولاتك المستحقة</span><b class="num">${money(owed)} ج</b><span>اتصرفلك: ${money(paid)} ج</span></div>
  <div class="card">${MYCOM.map((x) => { const [l, c] = lab(x); return `<div class="act"><div class="row"><b class="spacer">${esc(x.project || "-")}</b><span class="pill ${c}">${x.kind === "clawback" ? "استرداد" : l}</span></div>
    <div class="row note"><span class="spacer">${esc(x.unit || "")}${x.parts > 1 ? ` · دفعة ${x.part} من ${x.parts}` : ""} · ${esc(x.role || "")}</span><b class="num${Number(x.amount) < 0 ? " neg" : ""}">${money(Number(x.amount))} ج</b></div>
    ${x.paid_on ? `<div class="note">اتصرفت ${fmtDate(x.paid_on)} · ${esc(PAY_M.find(([k]) => k === x.method)?.[1] || "")}</div>` : ""}</div>`; }).join("") || empty("cash", "مفيش عمولات ظاهرة لك دلوقتي")}</div>`;
}
// which parts of a deal this person sees (neon/017_com_deductions.sql): the primary owner everything,
// anyone else what the primary owner opened for them
function comMe() {
  const primary = R.commissions && (COM.settings.owner ? COM.settings.owner === ME.id : true), a = COM.access.find((x) => x.user === ME.id);
  COM.me = { primary, shares: primary || !!a?.shares, parts: primary || !!a?.parts };
}
async function comAct(fn, msg) {
  try { await fn(); if (msg) toast(msg); COM = await db.loadCom(); if (COM) comMe(); render(); }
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
  const u = (REAL ? [] : S.users).find((x) => x.id === id);
  if (!u) return;
  const target = { id: u.id, email: u.email, roles: u.roles, code: u.code };
  if (!TABS.some(([, , f]) => f(rolesFor(target)))) { toast("الحساب ده لسه مالوش صلاحيات ولا مربوط بكود موظف، فمفيش حاجة يشوفها."); return; }
  busy = true;
  let evalTeams = [];
  try { evalTeams = ((await db.loadEval(null))?.assignments || []).filter((a) => a.user === u.id).map((a) => a.team); } catch { /* evaluation not set up */ }
  busy = false;
  REAL = { ME, R, tab };
  VIEW = { ...target, name: u.name || (u.code && nameOf(u.code)) || "", evalTeams };
  ME = target; R = rolesFor(ME);
  db.setReadOnly(true);
  NOTIF = []; notifSeen = null; COMP = null; CMT = {}; LIVE = null; QUIZ = null; EV = null; TODO_EMP = ""; TODO_EDIT = 0; tab = "";
  await refresh();
  await pollNotifications();
  window.scrollTo({ top: 0 });
  announce(`بتشوف البوابة زي ${VIEW.name || VIEW.email}`);
}
async function stopView() {
  if (!REAL) return;
  ({ ME, R } = REAL); tab = REAL.tab;
  VIEW = null; REAL = null; VSCOPE = null;
  db.setReadOnly(false);
  NOTIF = []; notifSeen = null; COMP = null; CMT = {}; LIVE = null; QUIZ = null; EV = null; TODO_EMP = ""; TODO_EDIT = 0;
  await refresh();
  await pollNotifications();
  window.scrollTo({ top: 0 });
}

// ---------------------------------------------------------------- notifications
const NOTIF_GO = { com: "mycom", crm_leads: "leads", todos: "home", eval_weeks: "weekly", requests: "mine", actions: "home", meetings: "field", checkins: "field", training_plans: "train", applications: "recruit" };
function inbox() {
  const goFor = (n) => { if (n.ref_table === "com" && /صلاحيات العمولات/.test(n.title)) return "com"; if (n.ref_table === "crm_leads" && /من الإعلانات/.test(n.title) && (R.admin || R.leads_assign)) return "crm"; if (n.ref_table === "actions" && (R.admin || R.manager) && n.kind !== "penalty" && n.kind !== "bonus" && n.kind !== "warning") return "actions"; if (n.ref_table === "requests" && n.kind === "request" && /قرارك/.test(n.title)) return "requests"; if (n.ref_table === "meetings" && /الفريق/.test(n.title)) return "live"; if (n.ref_table === "training_plans" && /مدرب$/.test(n.title)) return "trainees"; if (n.ref_table === "todos" && /خلّص/.test(n.title) && (R.admin || R.manager)) return "tasks"; return NOTIF_GO[n.ref_table]; };
  return `<div class="row"><p class="note spacer">الإشعارات بتتحدث كل دقيقة.</p></div>
  <div class="card">${NOTIF.map((n) => { const g = goFor(n); return `<div class="notif${n.read_at ? "" : " new"}"><div class="row"><b>${esc(n.title)}</b><span class="note">${fmtTs(n.created_at)}</span>
    ${g && TABS.some(([k, , f]) => k === g && f(R)) ? `<button class="btn" data-go="${g}">افتح</button>` : ""}</div>
    ${n.body ? `<div>${esc(n.body)}</div>` : ""}</div>`; }).join("") || empty("bell", "مفيش إشعارات لسه", "هيوصلك إشعار هنا لما طلب يتوافق عليه أو حد يعلق على اجتماعك.")}</div>`;
}

// ---------------------------------------------------------------- field: check-in and own meetings
function field() {
  const e = empBy(ME.code);
  if (!e) return '<p class="note">حسابك مش مربوط بموظف.</p>';
  const mine = S.checkins.filter((c) => c.code === ME.code);
  const meets = S.meetings.filter((m) => m.code === ME.code).sort((a, b) => (b.date + b.tFrom).localeCompare(a.date + a.tFrom));
  const fresh = (c) => Date.now() - Date.parse(c.ts) < 9.5 * 60000;
  return `
  <div class="card hero"><div class="row"><h2 class="spacer">سجل تواجدك</h2><span class="note" data-date></span><b class="clock" data-clock></b></div>
  <p class="note">لما تضغط، الموقع بيتسجل مرة واحدة بس والوقت من السيرفر. مفيش تتبع في الخلفية، ومديرك بيشوف التسجيل ويقدر يعلق عليه.</p></div>
  <div class="card"><h2>${icon("map-pin")}أنا فين دلوقتي؟</h2>
  <form class="add" id="checkForm">
    <label>أنا دلوقتي<select name="kind">${opts(CHECK_KINDS, "office")}</select></label>
    <label>المكان<input type="text" name="place" placeholder="مثال: مكتب سموحة / موقع المشروع"></label>
    <label class="wide">ملاحظة<input type="text" name="note"></label>
    <fieldset class="wide meetbox" id="meetBox" hidden disabled><legend>لو اجتماع مع عميل (بيروح لمديرك يعتمده)</legend><div class="add">
      <label>اسم العميل<input type="text" name="client" id="meetClient"></label><label>موبايل العميل<input type="tel" name="phone" dir="ltr"></label>
      <label>المشروع<input type="text" name="project"></label><label>مصدر العميل<select name="source">${opts(SOURCES, "", "-")}</select></label>
      <label>هيخلص حوالي<input type="time" name="tTo"></label><label>النتيجة<select name="result">${opts(RESULTS, "", "-")}</select></label></div></fieldset>
    <div><button class="btn primary" type="submit" id="checkBtn">سجل موقعي دلوقتي</button></div>
  </form></div>
  <div class="card"><h2>تسجيلاتي الشهر ده</h2><div class="tbl flat"><table><thead><tr><th>الوقت</th><th>النوع</th><th>المكان</th><th>الموقع</th><th>ملاحظة</th><th></th></tr></thead><tbody>
  ${mine.map((c) => `<tr><td>${fmtTs(c.ts)}</td><td>${esc(checkKind(c.kind))}</td><td>${esc(c.place)}</td><td>${mapLink(c.lat, c.lng)} ${officeTag(c)}${c.accuracy ? ` <span class="note">±${c.accuracy}م</span>` : ""}</td><td>${esc(c.note)}</td>
    <td>${fresh(c) ? `<button class="btn danger" data-chkdel="${c.id}">إلغاء</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="6">${empty("map-pin", "مفيش تسجيلات الشهر ده", "اضغط (سجل موقعي دلوقتي) فوق أول ما توصل.")}</td></tr>`}
  </tbody></table></div></div>
  <div class="card"><h2>اجتماعاتي</h2>
  ${meets.map((m) => `<div class="act"><div class="row">${pill(m.status)}<b>${esc(m.kind || "اجتماع")}${m.client ? ` - ${esc(m.client)}` : ""}</b><span class="note">${fmtDate(m.date)} ${to12(toMin(m.tFrom))} - ${to12(toMin(m.tTo))}</span>${mapLink(m.lat, m.lng)}</div>
    <div class="note">${[m.project, m.place, m.result].filter(Boolean).map(esc).join(" · ")}</div>
    ${m.rawStatus === "pending" ? `<div class="row"><label class="row field-inline">النتيجة<select data-myres="${m.id}">${opts(RESULTS, m.result, "-")}</select></label><label class="row field-inline">خلص الساعة<input type="time" data-myto="${m.id}" value="${esc(m.tTo)}"></label><button class="btn danger" data-mymdel="${m.id}">سحب</button></div>` : ""}
    ${m.decisionNote ? `<div class="note">رد المدير: ${esc(m.decisionNote)}</div>` : ""}
    ${thread("meetings", m.id)}</div>`).join("") || empty("briefcase", "مفيش اجتماعات الشهر ده", "لما تكون مع عميل، اختار (اجتماع مع عميل) واكتب بياناته.")}</div>`;
}

// ---------------------------------------------------------------- live team board
const liveMeet = (m) => ({ id: m.id, code: m.code, kind: m.kind || "", client: m.client || "", project: m.project || "", place: m.place || "", result: m.result || "",
  date: m.date, tFrom: String(m.time_from).slice(0, 5), tTo: String(m.time_to).slice(0, 5), status: db.toAr(m.status), rawStatus: m.status,
  decisionNote: m.decision_note || "", lat: m.lat, lng: m.lng });
function live() {
  if (!LIVE) return '<p class="note">جاري التحميل...</p>';
  const now = toMin(nowHM()), lm = LIVE.meetings.map(liveMeet);
  const rows = staff().filter((e) => e.code !== ME.code || R.admin).map((e) => {
    const last = LIVE.checkins.find((c) => c.code === e.code);
    const ps = LIVE.punches.filter((p) => p.code === e.code).map((p) => toMin(String(p.ts).replace("T", " ").slice(11, 16)));
    const ms = lm.filter((m) => m.code === e.code);
    const inMeet = ms.find((m) => m.rawStatus !== "rejected" && toMin(m.tFrom) <= now && now <= toMin(m.tTo));
    let st = '<span class="pill p-mute">لم يسجل</span>';
    if (inMeet) st = '<span class="pill p-info">في اجتماع</span>';
    else if (last?.kind === "leave") st = '<span class="pill p-mute">غادر</span>';
    else if (last) st = `<span class="pill p-ok">${esc(checkKind(last.kind))}</span>`;
    else if (ps.length) st = '<span class="pill p-ok">بصم</span>';
    return { e, last, ps, ms, st, rank: inMeet ? 0 : last ? 1 : ps.length ? 2 : 3 };
  }).sort((a, b) => a.rank - b.rank || empName(a.e).localeCompare(empName(b.e), "ar"));
  const pend = S.meetings.filter((m) => m.rawStatus === "pending" && canDecideMeet(m));
  const todayRest = lm.filter((m) => !pend.some((p) => p.id === m.id));
  return `
  <div class="card hero"><div class="row"><h2 class="spacer">الفريق النهارده</h2><span class="note" data-date></span><b class="clock" data-clock></b></div>
  <p class="note">بيتحدث تلقائي كل 30 ثانية، آخر تحديث ${esc(LIVE_AT)}. تسجيل التواجد بيظهر على طول، والبصمة بتظهر بعد رفع ملف الجهاز.</p>
  <div class="kpis"><div class="kpi"><span>سجلوا تواجد</span><b>${rows.filter((r) => r.last).length}</b></div><div class="kpi"><span>في اجتماع دلوقتي</span><b>${rows.filter((r) => r.rank === 0).length}</b></div>
    <div class="kpi"><span>اجتماعات النهارده</span><b>${lm.length}</b></div><div class="kpi ${rows.some((r) => r.rank === 3) ? "bad" : ""}"><span>لم يسجل</span><b>${rows.filter((r) => r.rank === 3).length}</b></div></div>
  <div><button class="btn" id="liveNow">تحديث دلوقتي</button></div></div>
  <div class="tbl"><table><thead><tr><th>الموظف</th><th>الحالة</th><th>آخر تسجيل</th><th>المكان</th><th>البصمة</th><th>اجتماعات النهارده</th></tr></thead><tbody>
  ${rows.map((r) => `<tr><td>${esc(empName(r.e))}</td><td>${r.st}</td><td>${r.last ? to12(toMin(r.last.time)) : ""}</td>
    <td>${r.last ? `${esc(r.last.place)} ${mapLink(r.last.lat, r.last.lng)} ${officeTag(r.last)}` : ""}</td>
    <td>${r.ps.length ? `${to12(r.ps[0])}${r.ps.length > 1 ? ` - ${to12(r.ps[r.ps.length - 1])}` : ""}` : ""}</td>
    <td>${r.ms.map((m) => `${pill(m.status)} ${to12(toMin(m.tFrom))} ${esc(m.client)}`).join("<br>")}</td></tr>`).join("") || `<tr><td colspan="6">${empty("users", "مفيش موظفين في فريقك", "اطلب من مدير النظام يحددك كمدير لفريقك.")}</td></tr>`}
  </tbody></table></div>
  <div class="card"><h2>اجتماعات مستنية قرارك (${pend.length})</h2>${pend.map(meetCard).join("") || empty("check", "مفيش اجتماعات مستنية قرارك")}</div>
  <div class="card"><h2>باقي اجتماعات النهارده</h2>${todayRest.map(meetCard).join("") || empty("briefcase", "مفيش اجتماعات تانية النهارده")}</div>`;
}
function meetCard(m) {
  return `<div class="act"><div class="row">${pill(m.status)}<b>${esc(nameOf(m.code))}</b><span>${esc(m.kind)}${m.client ? ` - ${esc(m.client)}` : ""}</span><span class="note">${fmtDate(m.date)} ${to12(toMin(m.tFrom))} - ${to12(toMin(m.tTo))}</span>${mapLink(m.lat, m.lng)}</div>
    <div class="note">${[m.project, m.place, m.result].filter(Boolean).map(esc).join(" · ")}</div>
    ${m.rawStatus === "pending" && canDecideMeet(m) ? `<div class="row"><button class="btn ok" data-mdec="${m.id}" data-s="معتمد">اعتماد</button><button class="btn danger" data-mdec="${m.id}" data-s="مرفوض">رفض</button><input type="text" data-mnote="${m.id}" placeholder="رأيك أو ملاحظتك (اختياري)" class="grow" aria-label="ملاحظة"></div>` : ""}
    ${m.decisionNote ? `<div class="note">القرار: ${esc(m.decisionNote)}</div>` : ""}
    ${thread("meetings", m.id)}</div>`;
}

// ---------------------------------------------------------------- penalties and bonuses
function suggestStep(code, policyId, day) {
  const p = S.policy.find((x) => String(x.id) === String(policyId)); if (!p || !p.steps.length || !code || !day) return null;
  const n = S.actions.filter((a) => a.code === code && String(a.policyId) === String(policyId) && a.day.slice(0, 7) === day.slice(0, 7) && ["pending", "approved"].includes(a.status)).length;
  return { occ: n + 1, step: p.steps[Math.min(n, p.steps.length - 1)] };
}
const stepText = (x) => (x.kind === "warning" ? "إنذار" : x.kind === "days" ? `${esc(x.value)} يوم` : `${esc(x.value)} جنيه`);
function actions() {
  const list = S.actions.slice().sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1) || b.day.localeCompare(a.day));
  const team = staff().filter((e) => R.admin || e.code !== ME.code);
  const rate = (code) => N0(empBy(code)?.salary) / (N0(E.st.workDays) || 30);
  return `
  <div class="card"><h2>${R.admin ? "جزاء أو منحة" : "اقتراح جزاء أو منحة"}</h2>
  <p class="note">${R.admin ? "اللي بتسجله بيتعتمد على طول ويوصل للموظف إشعار بالقيمة والسبب." : "اقتراحك بيروح لمدير النظام يعتمده، وبعد الاعتماد بس بيوصل للموظف."} لو اخترت بند من اللائحة، الجزاء بيتقترح حسب عدد المرات في الشهر.</p>
  <form class="add" id="actForm">
    <label>الموظف<select name="code" required>${empOpts("", "اختار", team)}</select></label>
    <label>النوع<select name="kind">${opts(Object.entries(KIND_AR), "penalty")}</select></label>
    <label>بند اللائحة<select name="policyId">${opts(S.policy.filter((p) => p.active).map((p) => [p.id, `${p.ref ? p.ref + " - " : ""}${p.title}`]), "", "بدون بند")}</select></label>
    <label>التاريخ<input type="date" name="day" required value="${today()}"></label>
    <label>أيام<input type="number" name="days" step="0.25" min="0" value="0"></label>
    <label>مبلغ (جنيه)<input type="number" name="amount" step="any" min="0" value="0"></label>
    <label class="wide">السبب (بيظهر للموظف)<input type="text" name="reason" required maxlength="500"></label>
    <div class="wide note" id="actHint"></div>
    <div><button class="btn primary" type="submit">${R.admin ? "تسجيل" : "إرسال للاعتماد"}</button></div></form></div>
  <div class="tbl"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>النوع</th><th>القيمة</th><th>السبب</th><th>البند</th><th>الحالة</th><th>الموظف</th>${R.admin ? "<th>القرار</th>" : ""}</tr></thead><tbody>
  ${list.map((a) => `<tr><td>${fmtDate(a.day)}</td><td>${esc(nameOf(a.code))}</td><td>${kindPill(a.kind)}</td><td>${actValue(a, rate(a.code))}</td><td class="wrap">${esc(a.reason)}</td>
    <td>${a.policyId ? esc(S.policy.find((p) => p.id === a.policyId)?.title || "") + (a.occurrence ? ` (${a.occurrence})` : "") : ""}</td><td>${pill(ACT_ST[a.status])}</td>
    <td>${a.status !== "approved" ? "" : a.objection ? `<span class="pill p-warn">تظلم</span><div class="note" style="white-space:normal">${esc(a.objection)}</div>` : a.ackAt ? '<span class="pill p-ok">اطلع</span>' : '<span class="pill p-mute">لم يطلع</span>'}</td>
    ${R.admin ? `<td><div class="row nowrap">${a.status !== "approved" ? `<button class="btn ok" data-adec="${a.id}" data-s="approved">اعتماد</button>` : ""}${a.status === "pending" ? `<button class="btn danger" data-adec="${a.id}" data-s="rejected">رفض</button>` : ""}${a.status === "approved" ? `<button class="btn danger" data-adec="${a.id}" data-s="cancelled">إلغاء</button>` : ""}</div>
      <input type="text" class="plain" data-anote="${a.id}" placeholder="ملاحظة / رد على التظلم" value="${esc(a.decisionNote)}" style="width:200px" aria-label="ملاحظة"></td>` : ""}</tr>`).join("") || `<tr><td colspan="${R.admin ? 9 : 8}">${empty("gavel", "مفيش جزاءات أو منح الشهر ده")}</td></tr>`}
  </tbody></table></div>`;
}

function badge() { const n = S.perms.filter((p) => p.rawStatus === "pending" && canDecide(p)).length; return n ? `<span class="badge">${n}</span>` : ""; }
const canDecide = (p) => R.admin || decides(p.code);

function pill(s) {
  const m = { "حاضر": "p-ok", "حاضر - مهمة خارجية": "p-ok", "مهمة خارجية": "p-info", "تأخير": "p-warn", "انصراف مبكر": "p-warn", "تأخير وانصراف مبكر": "p-warn", "بصمة ناقصة": "p-warn", "غياب": "p-bad", "إجازة": "p-acc", "إجازة أسبوعية": "p-mute", "إجازة رسمية": "p-mute", "لم يأتِ بعد": "p-mute", "معفى من البصمة": "p-info", "معتمد": "p-ok", "قيد المراجعة": "p-warn", "مرفوض": "p-bad" };
  return `<span class="pill ${m[s] || "p-mute"}">${esc(s)}</span>`;
}
const staff = () => S.employees.filter((e) => e.active !== false);

function dash(ym) {
  const sums = staff().map((e) => E.summary(e, ym));
  const active = sums.filter((s) => !s.e.exempt && s.rows.some((r) => r.count > 0));
  const cm = active.filter((s) => s.commit != null);
  const avg = cm.length ? cm.reduce((a, s) => a + s.commit, 0) / cm.length : 0;
  const tot = (k) => sums.reduce((a, s) => a + s[k], 0);
  const pending = S.perms.filter((p) => p.rawStatus === "pending" && canDecide(p)).length;
  const days = monthDays(ym);
  const series = days.map((d) => { let p = 0, l = 0, a = 0, w = false; for (const e of staff()) { if (e.exempt) continue; const r = E.dayRow(e, d); if (r.type !== "يوم عمل" || r.future) continue; w = true; if (r.status === "غياب") a++; else if (/تأخير|انصراف|ناقصة/.test(r.status)) l++; else if (r.status !== "إجازة") p++; } return { d, p, l, a, w }; });
  const max = Math.max(1, ...series.map((s) => s.p + s.l + s.a));
  const W = 640, H = 200, pl = 28, pb = 22, bw = (W - pl - 8) / days.length, y = (v) => H - pb - (v / max) * (H - pb - 10);
  let bars = "";
  series.forEach((s, i) => {
    const x = pl + i * bw + 2, w = bw - 4;
    if (!s.w) { bars += `<rect x="${x}" y="${H - pb - 3}" width="${w}" height="3" fill="var(--line)"/>`; return; }
    let base = 0;
    [[s.p, "var(--ok)"], [s.l, "var(--warn)"], [s.a, "var(--bad)"]].forEach(([v, c]) => { if (!v) return; bars += `<rect x="${x}" y="${y(base + v)}" width="${w}" height="${y(base) - y(base + v)}" fill="${c}"><title>${fmtDate(s.d)}: ${v}</title></rect>`; base += v; });
    if (i % 3 === 0) bars += `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${Number(s.d.slice(8))}</text>`;
  });
  const grid = [0, Math.round(max / 2), max].map((t) => `<line x1="${pl}" x2="${W - 4}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)" stroke-dasharray="2 3"/><text x="${pl - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join("");
  const ranked = cm.slice().sort((a, b) => a.commit - b.commit);
  const rk = (s) => { const p = Math.round(s.commit * 100); return `<div class="r"><span title="${esc(empName(s.e))}">${esc(empName(s.e))}</span><span class="track"><i class="${p < 60 ? "low" : p < 80 ? "mid" : ""}" style="width:${p}%"></i></span><span class="num">${p}%</span></div>`; };
  return `
  ${pending ? `<div class="banner">فيه ${pending} طلب مستني قرارك. <button class="btn" data-go="requests">راجع الطلبات</button></div>` : ""}
  <div class="kpis">
    <div class="kpi"><span>موظفين بصموا الشهر ده</span><b>${active.length}</b></div>
    <div class="kpi ${avg >= 0.8 ? "ok" : avg < 0.6 ? "bad" : ""}"><span>متوسط الالتزام بالمواعيد</span><b>${Math.round(avg * 100)}%</b></div>
    <div class="kpi bad"><span>أيام غياب</span><b>${tot("abs")}</b></div>
    <div class="kpi"><span>مرات تأخير</span><b>${tot("latec")}</b></div>
    <div class="kpi"><span>بصمات ناقصة</span><b>${tot("miss")}</b></div>
    <div class="kpi"><span>اجتماعات عملاء</span><b>${tot("meetC")}</b></div>
  </div>
  <div class="grid2">
    <div class="card"><h2>الحضور يوم بيوم</h2>
      <div class="legend"><span><i style="background:var(--ok)"></i>في الميعاد</span><span><i style="background:var(--warn)"></i>تأخير أو انصراف مبكر أو بصمة ناقصة</span><span><i style="background:var(--bad)"></i>غياب</span></div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="الحضور يوم بيوم: أعلى يوم فيه ${max} موظف. التفاصيل في الجدول المخفي بعده." style="width:100%;height:auto">${grid}${bars}</svg>
      <table class="sr-only"><caption>الحضور يوم بيوم</caption><thead><tr><th>اليوم</th><th>في الميعاد</th><th>تأخير أو ناقصة</th><th>غياب</th></tr></thead><tbody>${series.filter((x) => x.w).map((x) => `<tr><td>${fmtDate(x.d)}</td><td>${x.p}</td><td>${x.l}</td><td>${x.a}</td></tr>`).join("")}</tbody></table></div>
    <div class="card"><h2>الأقل التزامًا بالمواعيد</h2><div class="rank">${ranked.slice(0, 10).map(rk).join("") || empty("chart-bar", "مفيش بيانات للشهر ده", "ارفع ملف البصمة الأول.")}</div></div>
  </div>
  <div class="card"><h2>الأكثر التزامًا</h2><div class="rank">${ranked.slice().reverse().slice(0, 10).map(rk).join("")}</div></div>`;
}

function dailyTable(e, ym, editable) {
  const s = E.summary(e, ym);
  let rows = s.rows; if (dailyFilter) rows = rows.filter((r) => r.status.includes(dailyFilter));
  return `
  <div class="kpis">
    <div class="kpi"><span>أيام العمل</span><b>${s.req}</b></div><div class="kpi ${s.commit == null ? "" : s.commit >= 0.8 ? "ok" : s.commit < 0.6 ? "bad" : ""}"><span>الالتزام</span><b>${s.commit == null ? "-" : Math.round(s.commit * 100) + "%"}</b></div>
    <div class="kpi bad"><span>غياب</span><b>${s.abs}</b></div><div class="kpi"><span>تأخير (مرات / دقائق)</span><b>${s.latec} / ${s.latem}</b></div>
    <div class="kpi"><span>أيام الخصم</span><b>${n2(s.ddays)}</b></div></div>
  <div class="tbl"><table><thead><tr><th>التاريخ</th><th>اليوم</th><th>أول بصمة</th><th>آخر بصمة</th><th>ساعات</th><th>تأخير (د)</th><th>انصراف مبكر (د)</th><th>أذونات / اجتماعات (د)</th><th>الحالة</th><th>الخصم</th>${editable ? "<th>تعديل الخصم</th>" : ""}<th>ملاحظات</th></tr></thead><tbody>
  ${rows.map((r) => `<tr class="${r.type !== "يوم عمل" ? "off" : ""}"><td>${fmtDate(r.d)}</td><td>${DAYS[r.w]}</td><td>${to12(r.pin)}</td><td>${to12(r.pout)}</td><td class="num">${r.hrs == null ? "" : r.hrs.toFixed(1)}</td>
    <td class="num">${r.nlate || ""}</td><td class="num">${r.nearly || ""}</td><td class="num">${r.permMin + r.meetMin || ""}</td><td>${pill(r.status)}</td><td class="num">${r.fin ? n2(r.fin) : ""}</td>
    ${editable ? `<td><input type="number" step="0.25" min="0" style="width:80px" data-ov="${esc(r.key)}" value="${esc(r.ov?.ded ?? "")}" placeholder="${r.calc ? n2(r.calc) : "-"}" aria-label="تعديل خصم ${r.d}"></td>
    <td><input type="text" class="plain" style="width:180px" data-ovn="${esc(r.key)}" value="${esc(r.ov?.note || "")}" aria-label="ملاحظة ${r.d}"></td>` : `<td>${esc(r.ov?.note || "")}</td>`}</tr>`).join("")}
  </tbody></table></div>`;
}

function daily(ym) {
  const list = staff();
  if (!dailyEmp || !empBy(dailyEmp)) dailyEmp = list[0]?.code || "";
  const e = empBy(dailyEmp); if (!e) return empty("users", "مفيش موظفين ظاهرين ليك");
  return `<div class="row"><label class="row field-inline">الموظف <select id="dailyEmp">${empOpts(dailyEmp, null, list)}</select></label>
    <label class="row field-inline">الحالة <select id="dailyFilter">${opts(["غياب", "تأخير", "انصراف مبكر", "بصمة ناقصة", "مهمة خارجية", "إجازة", "حاضر", "معفى"], dailyFilter, "الكل")}</select></label>
    <button class="btn" id="exportDaily">تصدير CSV</button></div>
  ${dailyTable(e, ym, R.admin)}
  ${punchListCard()}
  ${R.admin ? '<p class="note">اكتب في (تعديل الخصم) الرقم اللي انت عايزه بالأيام، أو 0 لإلغاء الخصم.</p>' : ""}`;
}

// ---------------------------------------------------------------- punching from the phone
async function punchLoad() {
  PUNCH = await db.punchState().catch(() => null);
  if (!PUNCH?.allowed) return;
  PUNCH_LOCK = await P.hasLock();
  // the challenge is fetched ahead, so the tap goes straight to the phone's Face ID prompt
  if (PUNCH.device?.status === "active" && PUNCH_LOCK) PUNCH_CH = await db.punchChallenge().then((c) => ({ ...c, at: Date.now() })).catch(() => null);
}
function punchCard() {
  if (VIEW || !PUNCH?.allowed) return "";
  const dev = PUNCH.device, today = PUNCH.today || [];
  const head = `<h2>${icon("fingerprint")}بصمة الموبايل</h2>`;
  const msg = PUNCH_MSG ? `<p class="note" id="punchMsg" role="status">${esc(PUNCH_MSG)}</p>` : '<p class="note" id="punchMsg" role="status"></p>';
  if (!PUNCH_LOCK) return `<div class="card">${head}<p class="note">الموبايل أو المتصفح ده مش بيدعم بصمة الوش أو الإصبع. افتح البوابة من موبايلك (Safari على الآيفون أو Chrome على الأندرويد) واتأكد إن عليه قفل شاشة ببصمة.</p></div>`;
  if (!PUNCH.consent) return `<div class="card">${head}
    <p>عشان تبصم من موبايلك، مع كل بصمة بتتاخد صورة سيلفي صغيرة وموقعك.</p>
    <p class="note">الصورة بيشوفها مدير النظام ومديرك بس، وبتتمسح بعد 90 يوم. بصمة وشك نفسها بتفضل على موبايلك ومبتتبعتش لينا.</p>
    <div><button class="btn primary" type="button" data-punch="consent">موافق</button></div></div>`;
  if (!dev) return `<div class="card">${head}
    <p>سجّل الموبايل ده مرة واحدة. هيطلب منك بصمة الوش أو الإصبع، وبعدها الإدارة توافق عليه.</p>
    <div><button class="btn primary" type="button" data-punch="register">${icon("plus")}سجّل موبايلي</button></div>${msg}</div>`;
  if (dev.status === "pending") return `<div class="card">${head}<p><span class="pill p-warn">مستني موافقة الإدارة</span> ${esc(dev.label || "")}</p>
    <p class="note">أول ما الإدارة توافق على موبايلك هيوصلك إشعار وتقدر تبصم.</p></div>`;
  return `<div class="card punch${WANT_PUNCH ? " want" : ""}" id="punchCard">${head}
    <div class="punch-row"><button class="btn primary punch-btn" type="button" data-punch="go">${icon("fingerprint")}ابصم دلوقتي</button>
      <video id="punchCam" class="punch-cam" playsinline muted hidden aria-label="معاينة الكاميرا"></video></div>
    ${msg}
    ${today.length ? `<p class="note">بصمات النهارده من الموبايل: ${today.map((t) => `<b class="tabnum">${to12(toMin(db.cairoTime(t.ts)))}</b>`).join(" · ")}</p>` : '<p class="note">جوه المكتب بس. هياخد بصمة الوش وصورة سيلفي وموقعك.</p>'}</div>`;
}
const punchSay = (m) => { PUNCH_MSG = m; const el = $("#punchMsg"); if (el) el.textContent = tr(m); };
async function punchDo(what) {
  if (what === "consent") { try { await db.punchConsent(); PUNCH_MSG = ""; await punchLoad(); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (what === "register") {
    try {
      punchSay("الموبايل هيطلب منك البصمة...");
      const k = await P.register(PUNCH.rp_id || location.hostname, ME.email || ME.code, empName(empBy(ME.code)));
      await db.punchRegister(k); PUNCH_MSG = ""; toast("اتسجل الموبايل. مستني موافقة الإدارة"); await punchLoad(); render();
    } catch (e) { punchSay(punchErr(e)); }
    return;
  }
  const btn = $("[data-punch=go]"); if (btn?.disabled) return;
  if (btn) btn.disabled = true;
  try {
    if (!PUNCH_CH || Date.now() - PUNCH_CH.at > 100000) PUNCH_CH = { ...(await db.punchChallenge()), at: Date.now() };
    punchSay("بص للموبايل...");
    const a = await P.assert(PUNCH_CH); PUNCH_CH = null;
    punchSay("باخد الصورة والموقع...");
    const cam = $("#punchCam"); if (cam) cam.hidden = false;
    const [photo, pos] = await Promise.all([P.selfie(cam || document.createElement("video")), locate()]);
    if (cam) cam.hidden = true;
    const r = await db.punchMobile(a, pos, photo);
    PUNCH_MSG = `اتسجلت بصمتك ${to12(toMin(db.cairoTime(r.ts)))} · داخل المكتب`;
    toast("اتسجلت البصمة"); await refresh(); await punchLoad(); render();
  } catch (e) { PUNCH_CH = null; punchSay(punchErr(e)); db.punchChallenge().then((c) => { PUNCH_CH = { ...c, at: Date.now() }; }).catch(() => {}); }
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
// admin: phones waiting for approval, and the ones in use
function punchDevCard() {
  if (!PDEV) return "";
  const pend = PDEV.filter((d) => d.status === "pending"), act2 = PDEV.filter((d) => d.status === "active");
  return `<div class="card"><h2>${icon("fingerprint")}بصمة الموبايل${pend.length ? ` <span class="badge">${pend.length}</span>` : ""}</h2>
    <p class="note">الموظف اللي عليه علامة (بصمة موبايل) في صفحة الموظفين بيسجّل موبايله، وانت توافق عليه هنا. كل موظف ليه موبايل واحد: الموافقة على موبايل جديد بتوقف القديم.</p>
    ${PDEV.length ? `<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>الموبايل</th><th>الحالة</th><th>آخر بصمة</th><th></th></tr></thead><tbody>
    ${[...pend, ...act2].map((d) => `<tr><td>${esc(d.name)} <span class="note">${esc(d.code)}</span></td><td>${esc(d.label || "-")}<div class="note">اتسجل ${fmtTs(d.created)}</div></td>
      <td>${d.status === "pending" ? '<span class="pill p-warn">مستني موافقة</span>' : '<span class="pill p-ok">شغال</span>'}</td><td>${d.last_used ? fmtTs(d.last_used) : "-"}</td>
      <td><div class="row nowrap">${d.status === "pending" ? `<button type="button" class="btn sm ok" data-pdev="${d.id}|active">وافق</button><button type="button" class="btn sm danger" data-pdev="${d.id}|revoked">ارفض</button>` : `<button type="button" class="btn sm danger" data-pdev="${d.id}|revoked">وقّفه</button>`}</div></td></tr>`).join("")}
    </tbody></table></div>` : '<p class="note">لسه مفيش موبايلات متسجلة.</p>'}</div>`;
}
// the month's punches that came from phones, with the selfie on demand
function punchListCard() {
  if (!PLIST?.length) return "";
  return fold("fingerprint#plist", `بصمات الموبايل الشهر ده (${PLIST.length})`, `<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>الوقت</th><th>البعد عن المكتب</th><th>الصورة</th></tr></thead><tbody>
    ${[...PLIST].reverse().slice(0, 300).map((m) => `<tr><td>${esc(nameOf(m.code))}</td><td>${fmtTs(m.ts)}</td><td class="num">${m.distance} متر</td>
      <td>${PPHOTO[m.id] ? `<img class="punch-shot" src="data:image/jpeg;base64,${PPHOTO[m.id]}" alt="صورة البصمة">` : m.photo ? `<button type="button" class="btn sm" data-pphoto="${m.id}">${icon("eye")}شوف الصورة</button>` : '<span class="note">اتمسحت بعد 90 يوم</span>'}</td></tr>`).join("")}
    </tbody></table></div>`);
}

// employee self-service: send requests, follow them, see own attendance
function mine(ym) {
  const e = empBy(ME.code);
  if (!e) return '<p class="note">حسابك مربوط بكود موظف مش ظاهر. كلم مدير النظام.</p>';
  const my = S.perms.filter((p) => p.code === ME.code).sort((a, b) => b.from.localeCompare(a.from));
  const used = E.permUsed(ME.code, ym), allow = N0(E.st.permAllowH) * 60;
  return `
  <div class="card"><h2>طلب إذن أو إجازة</h2>
  <p class="note">رصيد الأذونات ${n2(E.st.permAllowH)} ساعة في الشهر، المستخدم منه ${fmtMin(used)} والباقي ${fmtMin(Math.max(0, allow - used))}. الطلب بيروح لمدير فريقك يوافق عليه أو يرفضه.</p>
  <form class="add" id="myReqForm">
    <label>النوع<select name="type">${opts(PERM_TYPES)}</select></label>
    <label>من تاريخ<input type="date" name="from" required></label>
    <label>إلى تاريخ (للإجازات)<input type="date" name="to"></label>
    <label>من الساعة<input type="time" name="tFrom"></label>
    <label>إلى الساعة<input type="time" name="tTo"></label>
    <label class="wide">السبب / العذر<input type="text" name="note" required></label>
    <div><button class="btn primary" type="submit">إرسال الطلب</button></div>
  </form></div>
  <div class="card"><h2>طلباتي</h2><div class="tbl flat"><table><thead><tr><th>النوع</th><th>من</th><th>إلى</th><th>الوقت</th><th>السبب</th><th>الحالة</th><th>رد المدير</th><th></th></tr></thead><tbody>
  ${my.map((p) => `<tr><td>${esc(p.type)}</td><td>${fmtDate(p.from)}</td><td>${p.to ? fmtDate(p.to) : ""}</td><td>${p.tFrom ? `${to12(toMin(p.tFrom))} - ${to12(toMin(p.tTo))}` : ""}</td><td>${esc(p.note)}</td><td>${pill(p.status)}</td><td>${esc(p.decisionNote)}</td>
    <td>${p.rawStatus === "pending" ? `<button class="btn danger" data-rdel="${p.id}">سحب الطلب</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="8">${empty("calendar-event", "مفيش طلبات الشهر ده", "لو محتاج إذن أو إجازة، املا الفورم اللي فوق.")}</td></tr>`}
  </tbody></table></div></div>
  <h2>حضوري</h2>
  ${dailyTable(e, ym, false)}`;
}

function requests(ym) {
  let list = S.perms.slice().sort((a, b) => (a.rawStatus === "pending" ? 0 : 1) - (b.rawStatus === "pending" ? 0 : 1) || b.from.localeCompare(a.from));
  if (reqFilter) list = list.filter((p) => p.rawStatus === reqFilter);
  return `
  <div class="row"><label class="row field-inline">عرض <select id="reqFilter">${opts([["pending", "مستني قرار"], ["approved", "معتمد"], ["rejected", "مرفوض"]], reqFilter, "الكل")}</select></label>
  <p class="note">${R.admin ? "انت شايف طلبات كل الموظفين." : "انت شايف طلبات فريقك بس. طلباتك انت بيوافق عليها مدير النظام."}</p></div>
  <div class="tbl"><table><thead><tr><th>الموظف</th><th>النوع</th><th>من</th><th>إلى</th><th>الوقت</th><th>المدة</th><th>من الرصيد</th><th>السبب</th><th>الحالة</th><th>القرار</th></tr></thead><tbody>
  ${list.map((p) => { const L = E.ledger[p.id]; return `<tr><td>${esc(nameOf(p.code))}</td><td>${esc(p.type)}</td><td>${fmtDate(p.from)}</td><td>${p.to ? fmtDate(p.to) : ""}</td><td>${p.tFrom ? `${to12(toMin(p.tFrom))} - ${to12(toMin(p.tTo))}` : ""}</td><td class="num">${dur(p.tFrom, p.tTo) || ""}</td>
    <td class="num">${L ? `${L.charge}${L.over ? ' <span class="pill p-bad">تجاوز الرصيد</span>' : ""}` : ""}</td><td>${esc(p.note)}</td><td>${pill(p.status)}</td>
    <td>${canDecide(p) ? `<div class="row nowrap"><button class="btn ok" data-decide="${p.id}" data-s="معتمد">موافقة</button><button class="btn danger" data-decide="${p.id}" data-s="مرفوض">رفض</button>${p.rawStatus !== "pending" ? `<button class="btn" data-decide="${p.id}" data-s="قيد المراجعة">إرجاع</button>` : ""}</div><input type="text" class="plain" style="width:200px" data-dnote="${p.id}" placeholder="ملاحظة للموظف (اختياري)" aria-label="ملاحظة القرار">` : '<span class="note">-</span>'}
    ${p.decisionNote ? `<div class="note">${esc(p.decisionNote)}</div>` : ""}</td></tr>`; }).join("") || `<tr><td colspan="10">${empty("clipboard-check", "مفيش طلبات هنا", "غيّر (عرض) لـ (الكل) عشان تشوف الطلبات اللي اتقرر فيها.")}</td></tr>`}
  </tbody></table></div>
  ${R.admin ? `<div class="card"><h2>تسجيل إذن أو إجازة لموظف (مدير النظام)</h2><form class="add" id="permForm">
    <label>الموظف<select name="code" required>${empOpts("", "اختار")}</select></label>
    <label>النوع<select name="type">${opts(PERM_TYPES)}</select></label>
    <label>من تاريخ<input type="date" name="from" required></label><label>إلى تاريخ<input type="date" name="to"></label>
    <label>من الساعة<input type="time" name="tFrom"></label><label>إلى الساعة<input type="time" name="tTo"></label>
    <label>الحالة<select name="status">${opts(STATUSES, "معتمد")}</select></label>
    <label class="wide">السبب<input type="text" name="note"></label><div><button class="btn primary" type="submit">إضافة</button></div></form></div>` : ""}`;
}

function meet(ym) {
  const canWrite = R.meetings;
  const list = S.meetings.filter((m) => m.date.startsWith(ym)).sort((a, b) => (b.date + b.tFrom).localeCompare(a.date + a.tFrom));
  const p = meetPrefill || {}; meetPrefill = null;
  return `
  ${canWrite ? `<div class="card"><h2>تسجيل اجتماع أو مأمورية</h2>
  <p class="note">الاجتماع المعتمد وقته مش بيتحسب تأخير أو غياب.</p>
  <form class="add" id="meetForm">
    <label>الموظف<select name="code" required>${empOpts(p.code || "", "اختار")}</select></label>
    <label>التاريخ<input type="date" name="date" required value="${esc(p.date || "")}"></label>
    <label>من<input type="time" name="tFrom" required value="${esc(E.st.in)}"></label><label>إلى<input type="time" name="tTo" required></label>
    <label>نوع المهمة<select name="kind">${opts(MEET_KINDS)}</select></label>
    <label>اسم العميل<input type="text" name="client" id="meetClient"></label><label>موبايل العميل<input type="tel" name="phone" dir="ltr"></label>
    <label>المشروع<input type="text" name="project"></label><label>مكان الاجتماع<input type="text" name="place"></label>
    <label>مصدر العميل<select name="source">${opts(SOURCES, "", "-")}</select></label>
    <label>نتيجة الاجتماع<select name="result">${opts(RESULTS, "", "-")}</select></label>
    <label>ميعاد المتابعة<input type="date" name="follow"></label>
    <label>الحالة<select name="status">${opts(STATUSES, "معتمد")}</select></label>
    <label class="wide">ملاحظات<input type="text" name="note"></label>
    <div><button class="btn primary" type="submit">إضافة الاجتماع</button></div></form></div>` : '<p class="note">انت شايف اجتماعات فريقك. التسجيل لمستخدم الاجتماعات.</p>'}
  ${S.meetings.some((m) => m.rawStatus === "pending" && canDecideMeet(m)) ? `<div class="banner">فيه اجتماعات سجلها الموظفين من الموقع مستنية اعتماد. <button class="btn" data-go="live">راجعها</button></div>` : ""}
  <div class="tbl"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>الوقت</th><th>النوع</th><th>العميل</th><th>الموبايل</th><th>المشروع</th><th>المكان</th><th>المصدر</th><th>النتيجة</th><th>متابعة</th><th>الحالة</th><th>ملاحظات</th>${canWrite ? "<th></th>" : ""}</tr></thead><tbody>
  ${list.map((m) => `<tr><td>${fmtDate(m.date)}</td><td>${esc(nameOf(m.code))}</td><td>${to12(toMin(m.tFrom))} - ${to12(toMin(m.tTo))}</td><td>${esc(m.kind)}</td><td>${esc(m.client)}</td><td dir="ltr">${esc(m.phone)}</td><td>${esc(m.project)}</td><td>${esc(m.place)} ${mapLink(m.lat, m.lng)}</td><td>${esc(m.source)}</td>
    <td>${canWrite ? `<select data-mres="${m.id}">${opts(RESULTS, m.result, "-")}</select>` : esc(m.result)}</td><td>${m.follow ? fmtDate(m.follow) : ""}</td>
    <td>${canWrite ? `<select data-mstat="${m.id}">${opts(STATUSES, m.status)}</select>` : pill(m.status)}</td><td>${esc(m.note)}</td>
    ${canWrite ? `<td><button class="btn danger" data-mdel="${m.id}">حذف</button></td>` : ""}</tr>`).join("") || `<tr><td colspan="14">${empty("briefcase", "مفيش اجتماعات الشهر ده")}</td></tr>`}
  </tbody></table></div>`;
}

// minutes since a timestamp, in words
function ago(ts) {
  if (!ts) return "لسه ما اتصلش";
  const m = Math.round((Date.now() - Date.parse(ts)) / 60000);
  return m < 2 ? "دلوقتي" : m < 60 ? `من ${m} دقيقة` : m < 1440 ? `من ${Math.round(m / 60)} ساعة` : `من ${Math.round(m / 1440)} يوم`;
}
// stale = a work day, after the shift start, and no word from the device for 30+ minutes
function deviceStale(d) {
  const st = E.st, td = today(), wd = new Date(td + "T12:00:00Z").getUTCDay();
  if (st.weekend.includes(wd) || (st.holidays || []).includes(td)) return false;
  if (toMin(nowHM()) < toMin(st.in || "09:00")) return false;
  // a device registered but never heard from is "waiting for setup", not an alarm
  return !!d.lastSeen && Date.now() - Date.parse(d.lastSeen) > 30 * 60000;
}
function deviceCard() {
  if (DEV == null) return R.admin ? `<div class="card"><h2>${icon("fingerprint")}جهاز البصمة</h2><p class="note">${db.deviceError && !/schema cache|PGRST20|42883|42P01|does not exist/i.test(db.deviceError) ? "حصلت مشكلة وأنا بجيب حالة الجهاز:" : "الربط المباشر بالجهاز لسه مش متفعل. شغّل neon/009_device.sql في Neon SQL Editor، وبعدين notify pgrst."}</p>${db.deviceError ? `<p class="note" dir="ltr">${esc(db.deviceError)}</p>` : ""}</div>` : "";
  const rows = DEV.map((d) => { const stale = deviceStale(d); return `<div class="dev${stale ? " stale" : ""}">
    <div class="row"><b class="spacer">${esc(d.name)} <span class="note" dir="ltr">${esc(d.serial)}</span></b>
      <span class="pill ${stale ? "p-bad" : d.lastSeen ? "p-ok" : "p-mute"}">${d.lastSeen ? `آخر اتصال: ${ago(d.lastSeen)}` : "مستني البرنامج يتركب على كمبيوتر المكتب"}</span>
      ${R.admin ? `<button type="button" class="btn ghost icon-only" data-devdel="${esc(d.serial)}" aria-label="شيل الجهاز ${esc(d.serial)}">${icon("x")}</button>` : ""}</div>
    <div class="note">النهارده وصل ${d.today} بصمة${d.lastPunch ? ` · آخر بصمة ${fmtDate(String(d.lastPunch).slice(0, 10))} ${to12(toMin(String(d.lastPunch).slice(11, 16)))}` : ""}</div>
    ${d.error && (!d.lastSeen || Date.parse(d.errorAt) > Date.parse(d.lastSeen)) ? `<div class="banner">${icon("alert-triangle")}${esc(d.error)}</div>` : ""}
    ${stale ? `<p class="note bad-txt">الجهاز مبعتش حاجة من أكتر من نص ساعة. اتأكد إن كمبيوتر المكتب شغال ومتوصل بالشبكة.</p>` : ""}</div>`; }).join("");
  return `<div class="card"><h2>${icon("fingerprint")}جهاز البصمة</h2>
    <p class="note">برنامج صغير على كمبيوتر المكتب بيقرا البصمات من الجهاز كل 5 دقايق ويبعتها هنا لوحده. خطوات التركيب في tools/device/README.md.</p>
    ${rows || '<p class="note">لسه مفيش جهاز متسجل.</p>'}
    ${R.admin ? `<form class="row" id="devForm"><input type="text" name="serial" required pattern="[A-Za-z0-9_\-]{3,40}" placeholder="الرقم التسلسلي (Serial Number)" aria-label="الرقم التسلسلي" dir="ltr"><input type="text" name="name" placeholder="اسمه، مثلًا: بصمة المكتب" aria-label="اسم الجهاز"><button class="btn primary" type="submit">${icon("plus")}سجّل الجهاز</button></form>` : ""}</div>`;
}
function upload() {
  const counts = Object.entries(S.punches).map(([c, l]) => [c, l.length]);
  return `${deviceCard()}<div class="card"><h2>رفع كشف البصمة</h2>
    <p class="note">ارفع ملف التصدير من جهاز البصمة (.xls زي ملف سبتمبر، أو CSV). البصمات المتكررة مش بتتضاف مرتين.${R.admin ? " الأكواد الجديدة بتتضاف للموظفين." : " لو فيه أكواد جديدة، مدير النظام هيضيفهم للموظفين."}</p>
    <div class="row"><input type="file" id="imp" accept=".xls,.csv,.txt" aria-label="ملف البصمة"><span class="note" id="impMsg"></span></div></div>
  <div class="card"><h2>بصمات الشهر ده</h2><p class="note">${counts.reduce((a, [, n]) => a + n, 0)} بصمة لـ ${counts.length} كود. آخر يوم فيه بصمات: ${LAST || "-"}.</p></div>
  ${R.admin ? `${punchDevCard()}${noPunchCard()}` : ""}`;
}
// working people with no punch in the last 14 days of device data, and what to do with each (neon/019_no_punch.sql)
function noPunchCard() {
  if (!NOPUNCH) return "";
  if (!NOPUNCH.length) return `<div class="card"><h2>${icon("user-check")}مين مبيبصمش</h2><p class="note">كل الموظفين الشغالين ليهم بصمات في آخر 14 يوم.</p></div>`;
  return `<div class="card"><h2>${icon("fingerprint")}مبصموش من 14 يوم (${NOPUNCH.length})</h2>
    <p class="note">مفيش ولا بصمة ليهم في آخر 14 يوم من بيانات الجهاز، وبيتحسبوا غياب. اختار لكل واحد: (ساب الشغل) بيقفل حسابه ويشيله من الحضور، ومن المرتبات من الشهر الجاي، وبياناته بتفضل، (فريلانس) بيشيله من الحضور والمرتبات وحسابه يفضل شغال، (معفى من البصمة) بيفضل في المرتبات من غير حضور.</p>
    <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الفريق</th><th>آخر بصمة</th><th></th></tr></thead><tbody>
    ${NOPUNCH.map((x) => `<tr><td>${esc(x.code)}</td><td>${esc(x.name)}${x.job ? `<div class="note">${esc(x.job)}</div>` : ""}</td><td>${esc(S.teams.find((t) => String(t.id) === String(x.team_id))?.name || "-")}</td>
      <td>${x.last_punch ? fmtDate(x.last_punch) : '<span class="pill p-mute">ولا بصمة خالص</span>'}</td>
      <td><div class="row nowrap"><button type="button" class="btn sm danger" data-nopunch="${esc(x.code)}|left">ساب الشغل</button><button type="button" class="btn sm" data-nopunch="${esc(x.code)}|freelance">فريلانس</button><button type="button" class="btn sm" data-nopunch="${esc(x.code)}|exempt">معفى من البصمة</button></div></td></tr>`).join("")}
    </tbody></table></div></div>`;
}

function sum(ym) {
  const sums = staff().map((e) => E.summary(e, ym));
  const T = (k) => sums.reduce((a, s) => a + s[k], 0);
  return `<div class="row"><p class="note spacer">ملخص الحضور حسب بصمات الجهاز وقواعد الإعدادات.</p><button class="btn" id="exportSum">تصدير CSV</button></div>
  <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الفريق</th><th>أيام العمل</th><th>حضور</th><th>غياب</th><th>إجازات</th><th>تأخير (مرات)</th><th>تأخير (دقائق)</th><th>انصراف مبكر</th><th>بصمة ناقصة</th><th>أذونات (س)</th><th>اجتماعات</th><th>حجوزات</th><th>الالتزام</th><th>أيام الخصم</th></tr></thead><tbody>
  ${sums.map((s) => { const p = s.commit == null ? null : Math.round(s.commit * 100); return `<tr><td>${esc(s.e.code)}</td><td><button class="btn" style="padding:2px 8px" data-emp="${esc(s.e.code)}">${esc(empName(s.e))}</button></td><td>${esc(teamOf(s.e.teamId)?.name || "")}</td>
    <td class="num">${s.req}</td><td class="num">${s.pres}</td><td class="num">${s.abs ? `<span class="pill ${s.abs >= 2 ? "p-bad" : "p-warn"}">${s.abs}</span>` : 0}</td><td class="num">${s.lv}</td><td class="num">${s.latec}</td><td class="num">${s.latem}</td><td class="num">${s.earlyc}</td><td class="num">${s.miss}</td>
    <td class="num">${s.permH ? `<span class="pill ${s.permOver ? "p-bad" : "p-mute"}">${n2(s.permH)}</span>` : ""}</td><td class="num">${s.meetC || ""}</td><td class="num">${s.deals || ""}</td>
    <td class="num">${s.e.exempt ? '<span class="pill p-info">معفى</span>' : p == null ? "-" : `<span class="pill ${p >= 80 ? "p-ok" : p >= 60 ? "p-warn" : "p-bad"}">${p}%</span>`}</td><td class="num"><b>${n2(s.ddays)}</b></td></tr>`; }).join("")}
  <tr><th></th><th>الإجمالي</th><th></th><th></th><th></th><th>${T("abs")}</th><th>${T("lv")}</th><th>${T("latec")}</th><th>${T("latem")}</th><th>${T("earlyc")}</th><th>${T("miss")}</th><th>${n2(T("permH"))}</th><th>${T("meetC")}</th><th>${T("deals")}</th><th></th><th>${n2(T("ddays"))}</th></tr>
  </tbody></table></div>`;
}

// freelancers are never paid here; someone marked as having left is paid up to the month they left
const payRows = (ym) => S.employees.filter((e) => !e.freelance && !(e.active === false && e.leftOn && e.leftOn.slice(0, 7) < ym && !S.payroll?.[ym]?.[e.code])
  && (N0(e.salary) > 0 || S.payroll?.[ym]?.[e.code])).map((e) => E.payRow(e, ym));
function pay(ym) {
  const all = payRows(ym);
  let rows = all;
  if (payFilter === "bank") rows = all.filter((r) => r.method === "bank");
  if (payFilter === "cash") rows = all.filter((r) => r.method === "cash");
  if (payFilter === "noacc") rows = all.filter((r) => r.method === "bank" && !r.e.account);
  if (payFilter === "diff") rows = all.filter((r) => r.appr != null && Math.abs(r.appr - r.s.ddays) > 0.001);
  const T = (list, k) => list.reduce((a, r) => a + r[k], 0), pos = (list) => list.reduce((a, r) => a + Math.max(0, r.rnd), 0);
  const bank = all.filter((r) => r.method === "bank"), cash = all.filter((r) => r.method === "cash"), noAcc = bank.filter((r) => !r.e.account).length;
  const inp = (r, f, w = 80) => `<input type="number" step="any" style="width:${w}px" data-pay="${esc(r.e.code)}" data-f="${f}" value="${esc(has(r.p[f]) && (r.p[f] !== 0 || f === "approvedDays") ? r.p[f] : "")}" aria-label="${f}">`;
  return `
  <div class="kpis">
    <div class="kpi"><span>صافي الرواتب (بعد التقريب)</span><b>${money(pos(all))}</b></div>
    <div class="kpi ok"><span>تحويل بنكي (${bank.length} موظف)</span><b>${money(pos(bank))}</b></div>
    <div class="kpi"><span>نقدي (${cash.length} موظف)</span><b>${money(pos(cash))}</b></div>
    <div class="kpi"><span>إجمالي الاستحقاقات</span><b>${money(T(all, "earn"))}</b></div>
    <div class="kpi bad"><span>إجمالي الاستقطاعات</span><b>${money(T(all, "ded"))}</b></div></div>
  ${noAcc ? `<div class="banner">فيه ${noAcc} موظف طريقة صرفهم بنك ومالهمش رقم حساب. <button class="btn" data-payf="noacc">اعرضهم</button></div>` : ""}
  <div class="row"><label class="row field-inline">عرض <select id="payFilter">${opts([["bank", "تحويل بنكي"], ["cash", "نقدي"], ["noacc", "بنك من غير رقم حساب"], ["diff", "أيام الخصم مختلفة عن الحضور"]], payFilter, "الكل")}</select></label>
    <span class="spacer"></span><button class="btn" id="exportPay">كشف المرتبات CSV</button><button class="btn" id="exportBank">ملف التحويل البنكي CSV</button><button class="btn" id="exportCash">كشف النقدي CSV</button></div>
  <p class="note">سعر اليوم = الراتب ÷ ${E.st.workDays}. أيام الخصم المعتمدة من كشف المرتبات، ولو فاضية بتتحسب من الحضور. الصافي بيتقرب لأقرب 5 جنيه.</p>
  <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الوظيفة</th><th>الراتب</th><th>سعر اليوم</th><th>عمولات</th><th>مردودات</th><th>الاستحقاقات</th><th>أيام الخصم المعتمدة</th><th>خصم التأخير</th><th>خصم مبلغ ثابت</th><th>خصومات إدارية</th><th>خصومات الأيام</th><th>تطبيق اللائحة</th><th>سلف</th><th>جزاءات / منح النظام</th><th>الاستقطاعات</th><th>الصافي</th><th>طريقة الصرف</th><th>رقم الحساب</th><th>ملاحظة</th></tr></thead><tbody>
  ${rows.map((r) => { const c = esc(r.e.code), diff = r.appr != null && Math.abs(r.appr - r.s.ddays) > 0.001; return `<tr><td>${c}</td><td>${esc(empName(r.e))}</td><td>${esc(r.e.job)}</td>
    <td><input type="number" style="width:90px" data-e="${c}" data-f="salary" value="${esc(r.sal || "")}"></td><td class="num">${n2(r.rate)}</td><td>${inp(r, "commission")}</td><td>${inp(r, "ret")}</td><td class="num"><b>${money(r.earn)}</b></td>
    <td>${inp(r, "approvedDays", 70)}<div class="note">الحضور: ${n2(r.s.ddays)}${diff ? ' <span class="pill p-warn">مختلف</span>' : ""}</div></td>
    <td class="num">${money(r.late)}</td><td>${inp(r, "lateAmt")}</td><td>${inp(r, "adminDed")}</td><td>${inp(r, "daysDed")}</td><td>${inp(r, "regDed")}</td><td>${inp(r, "advance")}</td>
    <td class="num">${r.pen ? `<span class="pill p-bad">-${money(r.pen)}</span>` : ""}${r.bonus ? ` <span class="pill p-ok">+${money(r.bonus)}</span>` : ""}</td>
    <td class="num"><b>${money(r.ded)}</b></td><td class="num"><b>${r.rnd < 0 ? `<span class="pill p-bad">${money(r.rnd)}</span>` : money(r.rnd)}</b></td>
    <td><select data-e="${c}" data-f="pay">${opts([["bank", "بنك"], ["cash", "نقدي"]], r.method)}</select>${r.method === "bank" && !r.e.account ? '<div><span class="pill p-bad">مفيش رقم حساب</span></div>' : ""}</td>
    <td><input type="text" dir="ltr" style="width:110px" data-e="${c}" data-f="account" value="${esc(r.e.account)}"></td>
    <td><input type="text" class="plain" style="width:120px" data-pay="${c}" data-f="note" value="${esc(r.p.note || "")}"></td></tr>`; }).join("")}
  <tr><th></th><th>الإجمالي (${rows.length})</th><th></th><th>${money(T(rows, "sal"))}</th><th></th><th></th><th></th><th>${money(T(rows, "earn"))}</th><th>${n2(T(rows, "days"))}</th><th>${money(T(rows, "late"))}</th><th></th><th></th><th></th><th></th><th></th><th>${T(rows, "pen") || T(rows, "bonus") ? `-${money(T(rows, "pen"))} / +${money(T(rows, "bonus"))}` : ""}</th><th>${money(T(rows, "ded"))}</th><th>${money(T(rows, "rnd"))}</th><th></th><th></th><th></th></tr>
  </tbody></table></div>`;
}

function emp() {
  let list = S.employees;
  if (empFilter === "nameless") list = list.filter((e) => !e.name?.trim());
  if (empFilter === "exempt") list = list.filter((e) => e.exempt);
  if (empFilter === "noteam") list = list.filter((e) => !has(e.teamId));
  if (empFilter === "freelance") list = list.filter((e) => e.freelance);
  if (empFilter === "left") list = list.filter((e) => e.active === false);
  const teamOpts = (sel) => opts(S.teams.map((t) => [t.id, t.name]), sel, "بدون فريق");
  return `<div class="row"><label class="row field-inline">عرض <select id="empFilter">${opts([["nameless", "بدون اسم"], ["exempt", "مرفوع عنهم البصمة"], ["noteam", "بدون فريق"], ["freelance", "فريلانس"], ["left", "سابوا الشغل"]], empFilter, "كل الموظفين")}</select></label>
  <p class="note">أي تعديل بيتحفظ على طول. الفرق ومديرينها بتتعدل من (الإعدادات والفرق).</p></div>
  <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الفريق</th><th>الوظيفة</th><th>حضور خاص</th><th>انصراف خاص</th><th>يوم راحة</th><th>مرفوع عنه البصمة</th><th>بصمة موبايل</th><th>شغال</th><th>نوع الشغل</th><th>تاريخ التعيين</th><th>الخبرة</th><th>الاسم بالكامل (للبنك)</th><th>الراتب</th><th>رقم الحساب</th><th>طريقة الصرف</th></tr></thead><tbody>
  ${list.map((e) => { const c = esc(e.code); return `<tr class="${!e.name?.trim() ? "missing-name" : ""}${e.active === false ? " off" : ""}"><td>${c}</td>
    <td><input type="text" data-e="${c}" data-f="name" value="${esc(e.name)}" style="width:160px"></td>
    <td><select data-e="${c}" data-f="teamId">${teamOpts(e.teamId)}</select></td>
    <td><input type="text" data-e="${c}" data-f="job" value="${esc(e.job)}" style="width:110px"></td>
    <td><input type="time" data-e="${c}" data-f="in" value="${esc(e.in)}"></td><td><input type="time" data-e="${c}" data-f="out" value="${esc(e.out)}"></td>
    <td><select data-e="${c}" data-f="off">${opts(DAYS.map((d, i) => [i, d]), e.off, "لا يوجد")}</select></td>
    <td class="num"><input type="checkbox" data-e="${c}" data-f="exempt"${e.exempt ? " checked" : ""} aria-label="مرفوع عنه البصمة"></td>
    <td class="num"><input type="checkbox" data-e="${c}" data-f="mobilePunch"${e.mobilePunch ? " checked" : ""} aria-label="بصمة موبايل"></td>
    <td class="num"><input type="checkbox" data-e="${c}" data-f="active"${e.active !== false ? " checked" : ""} aria-label="شغال">${e.active === false && e.leftOn ? `<div class="note">من ${fmtDate(e.leftOn)}</div>` : ""}</td>
    <td><select data-e="${c}" data-f="workType" aria-label="نوع الشغل">${opts([["staff", "موظف"], ["freelance", "فريلانس"]], e.workType)}</select></td>
    <td><input type="date" data-e="${c}" data-f="hireDate" value="${esc(e.hireDate)}"></td>
    <td><select data-e="${c}" data-f="experience">${opts([["experienced", "خبرة"], ["fresh", "بدون خبرة"]], e.experience, "-")}</select></td>
    <td><input type="text" data-e="${c}" data-f="fullName" value="${esc(e.fullName)}" style="width:190px"></td>
    <td><input type="number" data-e="${c}" data-f="salary" value="${esc(e.salary || "")}" style="width:90px"></td>
    <td><input type="text" dir="ltr" data-e="${c}" data-f="account" value="${esc(e.account)}" style="width:110px"></td>
    <td><select data-e="${c}" data-f="pay">${opts([["bank", "بنك"], ["cash", "نقدي"]], e.pay)}</select></td></tr>`; }).join("")}
  </tbody></table></div>
  <div class="card${HIRE ? " hiring" : ""}" id="empCard"><h2>${icon("plus")}${HIRE ? `تعيين ${esc(HIRE.name)} من طلبات التوظيف` : "إضافة موظف"}</h2>
    ${HIRE ? `<p class="note">الدرجة المبدئية ${HIRE.auto ?? "-"} من 100 · المقابلة ${HIRE.interview ?? "-"} من 90 · ${esc(HIRE.decision)}. اكتب كود البصمة بتاعه وكمل الباقي. <button class="btn sm" data-hirecancel="1">إلغاء</button></p>` : ""}
    <form class="add" id="empForm">${HIRE ? `<input type="hidden" name="app" value="${esc(HIRE.id)}">` : ""}
    <label>كود البصمة<input type="text" name="code" required></label><label>الاسم<input type="text" name="name" required value="${esc(HIRE?.name || "")}"></label>
    <label>الفريق<select name="teamId">${teamOpts("")}</select></label><label>الوظيفة<input type="text" name="job" value="${esc(HIRE?.position || "")}"></label>
    <label>تاريخ التعيين<input type="date" name="hireDate" value="${today()}"></label>
    <fieldset class="wide choice"><legend>عنده خبرة في المبيعات العقارية؟</legend>
      <label><input type="radio" name="experience" value="experienced" required> أيوة، خبرة</label>
      <label><input type="radio" name="experience" value="fresh"> لأ، بدون خبرة (يدخل فترة تدريب)</label></fieldset>
    <fieldset class="wide meetbox" id="trainBox" hidden disabled><legend>فترة التدريب</legend><div class="add">
      <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${esc(N0(E.st.trainDays) || 30)}" required></label>
      <label>استبيان متابعة كل (يوم)<input type="number" name="every" min="3" max="31" value="${esc(N0(E.st.trainEvery) || 7)}" required></label>
      <label>المدرب<select name="mentor" id="trainMentor">${empOpts("", "من غير مدرب", S.employees.filter((x) => x.active !== false))}</select></label>
      <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يحفظ مشاريع الساحل ويقفل أول حجز"></label>
      <p class="note wide" id="trainHint"></p></div></fieldset>
    <div><button class="btn primary" type="submit">إضافة</button></div></form></div>`;
}

function settings() {
  const st = E.st;
  const tierT = (k, label) => `<div class="card"><h2>${label}</h2><table><thead><tr><th>من (دقيقة)</th><th>الخصم (يوم)</th><th></th></tr></thead><tbody>
    ${st[k].map((t, i) => `<tr><td><input type="number" min="0" class="w-sm" data-tier="${k}" data-i="${i}" data-j="0" value="${esc(t[0])}" aria-label="${label}: الشريحة ${i + 1} من دقيقة"></td><td><input type="number" step="0.25" min="0" class="w-sm" data-tier="${k}" data-i="${i}" data-j="1" value="${esc(t[1])}" aria-label="${label}: الشريحة ${i + 1} الخصم بالأيام"></td><td>${i ? `<button class="btn danger sm" data-tdel="${k}" data-i="${i}">حذف</button>` : ""}</td></tr>`).join("")}
    </tbody></table><div><button class="btn" data-tadd="${k}">إضافة شريحة</button></div></div>`;
  const members = (id) => S.employees.filter((e) => String(e.teamId) === String(id));
  const linked = new Set(S.users.map((u) => u.code).filter(Boolean));
  const invOf = (code) => S.invites.find((i) => i.code === code && !i.usedAt && Date.parse(i.expiresAt) > Date.now());
  const o = st.office || {};
  return `
  <div class="card"><h2>دخول الموظفين</h2>
  <p class="note">${linked.size} من ${S.employees.filter((e) => e.active !== false).length} موظف ليهم حساب. اعمل كود تفعيل للموظف وابعتهوله واتساب: يعمل حساب بإيميله، وبعدين يكتب الكود فيتربط بنفسه. الكود بيشتغل مرة واحدة ولمدة 14 يوم.</p>
  <form class="add" id="invForm">
    <label>الموظف<select name="code" required>${empOpts("", "اختار", S.employees.filter((e) => e.active !== false && !linked.has(e.code)))}</select></label>
    ${ROLES.filter(([r]) => r !== "admin").map(([r, l]) => `<label class="row" style="flex-direction:row;gap:6px;align-self:center"><input type="checkbox" name="role_${r}"> ${l}</label>`).join("")}
    <div><button class="btn primary" type="submit">اعمل كود تفعيل</button></div></form>
  ${INVITE ? `<div class="card" style="background:var(--ok-soft)"><b>كود ${esc(nameOf(INVITE.code))}: <span dir="ltr" style="font-size:20px;letter-spacing:2px">${esc(INVITE.token)}</span></b>
    <textarea id="invMsg" rows="6" readonly style="width:100%">${esc(inviteText(INVITE))}</textarea>
    <div class="row"><button class="btn" id="invCopy">نسخ الرسالة</button><a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(inviteText(INVITE))}">إرسال واتساب</a></div></div>` : ""}
  <details><summary>الموظفين اللي لسه ملهمش حساب (${S.employees.filter((e) => e.active !== false && !linked.has(e.code)).length})</summary>
    <div class="tbl flat"><table><tbody>${S.employees.filter((e) => e.active !== false && !linked.has(e.code)).map((e) => `<tr><td>${esc(e.code)}</td><td>${esc(empName(e))}</td><td>${invOf(e.code) ? `<span class="pill p-warn">اتبعتله كود ينتهي ${fmtDate(invOf(e.code).expiresAt.slice(0, 10))}</span>` : '<span class="pill p-mute">مفيش كود</span>'}</td></tr>`).join("")}</tbody></table></div></details></div>

  <div class="card"><h2>لائحة الشركة</h2>
  <p class="note">كل بند ليه جزاء حسب عدد مرات تكراره في نفس الشهر. اكتب الجزاءات بالترتيب مفصولة بفاصلة، مثال: <b>إنذار، 0.25 يوم، 0.5 يوم، 1 يوم</b> أو <b>200 جنيه</b>. الموظف بيشوف اللائحة كاملة في صفحته.</p>
  <div class="tbl flat"><table><thead><tr><th>رقم</th><th>التصنيف</th><th>البند</th><th>التفاصيل</th><th>الجزاء بالتكرار</th><th>مفعّل</th><th></th></tr></thead><tbody>
  ${S.policy.map((p) => `<tr><td><input type="text" data-pol="${p.id}" data-f="ref" value="${esc(p.ref)}" style="width:60px" aria-label="رقم"></td>
    <td><input type="text" data-pol="${p.id}" data-f="category" value="${esc(p.category)}" style="width:110px" aria-label="التصنيف"></td>
    <td><input type="text" data-pol="${p.id}" data-f="title" value="${esc(p.title)}" style="width:200px" aria-label="البند"></td>
    <td><input type="text" data-pol="${p.id}" data-f="body" value="${esc(p.body)}" style="width:260px" aria-label="التفاصيل"></td>
    <td><input type="text" data-pol="${p.id}" data-f="steps" value="${esc(p.steps.map(stepText).join("، "))}" style="width:220px" aria-label="الجزاء"></td>
    <td class="num"><input type="checkbox" data-pol="${p.id}" data-f="active"${p.active ? " checked" : ""} aria-label="مفعّل"></td>
    <td><button class="btn danger" data-poldel="${p.id}">حذف</button></td></tr>`).join("") || `<tr><td colspan="7">${empty("file-text", "مفيش بنود لسه", "ضيف أول بند من الفورم اللي تحت.")}</td></tr>`}
  </tbody></table></div>
  <form class="add" id="polForm"><label>رقم البند<input type="text" name="ref"></label><label>التصنيف<input type="text" name="category" placeholder="مواعيد / سلوك / عملاء"></label>
    <label>البند<input type="text" name="title" required></label><label>الجزاء بالتكرار<input type="text" name="steps" placeholder="إنذار، 0.25 يوم، 0.5 يوم"></label>
    <label class="wide">التفاصيل<input type="text" name="body"></label><div><button class="btn primary" type="submit">إضافة بند</button></div></form>
  <form class="add"><label>أقصى جزاءات في الشهر (أيام، 0 = بدون حد)<input type="number" step="0.5" min="0" data-s="maxPenaltyDays" value="${esc(st.maxPenaltyDays ?? 5)}"></label></form></div>

  <div class="card"><h2>موقع المكتب</h2>
  <p class="note">بيُستخدم عشان تسجيل التواجد يبين (داخل المكتب) أو المسافة منه. افتح الصفحة من المكتب واضغط الزرار.</p>
  <div class="row"><span>${o.lat ? `${Number(o.lat).toFixed(5)}, ${Number(o.lng).toFixed(5)} ${mapLink(o.lat, o.lng)}` : "مش متحدد"}</span>
    <label class="row field-inline">نطاق المكتب (متر)<input type="number" min="20" step="10" data-office="radius" value="${esc(o.radius || 150)}" style="width:90px"></label>
    <button class="btn" id="setOffice">استخدم موقعي الحالي</button></div></div>

  <div class="card"><h2>سجل التعديلات</h2><p class="note">كل تعديل في المرتبات والموظفين والجزاءات والصلاحيات واللائحة بيتسجل باسم اللي عمله.</p>
  ${AUDIT ? auditView() : '<div><button class="btn" id="loadAudit">اعرض آخر 200 تعديل</button></div>'}</div>

  <div class="card"><h2>فحص الاتصال</h2><p class="note">لو الأرقام صفر أو فيه حاجة مش ظاهرة، اضغط الزرار وابعت صورة النتيجة.</p><div><button class="btn" id="diag">فحص الاتصال</button></div><div id="diagOut"></div></div>
  <div class="card"><h2>الفرق</h2>
  <p class="note">مدير الفريق بيوافق أو يرفض طلبات فريقه، وبيشوف حضورهم. لازم كمان يكون حسابه عليه دور (مدير فريق) تحت.</p>
  <div class="tbl flat"><table><thead><tr><th>الفريق</th><th>المدير</th><th>عدد الأفراد</th><th></th></tr></thead><tbody>
  ${S.teams.map((t) => `<tr><td><input type="text" data-team="${t.id}" data-f="name" value="${esc(t.name)}" style="width:160px"></td>
    <td><select data-team="${t.id}" data-f="manager">${empOpts(t.manager, "بدون مدير")}</select></td><td class="num">${members(t.id).length}</td>
    <td><button class="btn danger" data-teamdel="${t.id}">حذف</button></td></tr>`).join("")}
  </tbody></table></div>
  <form class="row" id="teamForm"><input type="text" name="name" placeholder="اسم الفريق الجديد" required><button class="btn" type="submit">إضافة فريق</button></form></div>

  ${comBootCard()}
  <div class="card"><h2>المستخدمين والصلاحيات</h2>
  <p class="note">الموظفين اللي ليهم منصب: غيّر صلاحياتهم من (الهيكل الوظيفي) بدوسة على اسمهم، عشان (طبّق) القالب مايمسحش التعديل.</p>
  <p class="note">(شوف شاشته) بيفتحلك البوابة زي ما الشخص ده بيشوفها بالظبط، عرض بس من غير ما تقدر تعدّل حاجة باسمه. أي حد يعمل حساب من صفحة الدخول بيظهر هنا من غير صلاحيات. اربطه بكود الموظف بتاعه، وعلّم الأدوار اللي ليه. الموظف العادي مش محتاج أي دور: بيبعت طلباته ويشوف حضوره بس.</p>
  <div class="tbl flat"><table><thead><tr><th>الإيميل</th><th>الاسم</th><th>كود الموظف</th>${ROLES.map(([, l]) => `<th>${l}</th>`).join("")}<th></th></tr></thead><tbody>
  ${S.users.map((u) => `<tr class="${!u.code && !u.roles.length ? "missing-name" : ""}"><td dir="ltr">${esc(u.email)}</td><td>${esc(u.name)}</td>
    <td><select data-user="${esc(u.id)}" data-f="code">${empOpts(u.code, "غير مربوط")}</select></td>
    ${ROLES.map(([r]) => `<td class="num"><input type="checkbox" data-user="${esc(u.id)}" data-role="${r}"${u.roles.includes(r) ? " checked" : ""}${u.id === ME.id && r === "admin" ? " disabled" : ""} aria-label="${r}"></td>`).join("")}
    <td><div class="row nowrap">${u.id !== ME.id && (u.code || u.roles.length) ? `<button class="btn" data-viewas="${esc(u.id)}">${icon("eye")}شوف شاشته</button>` : ""}${u.id === ME.id ? '<span class="note">انت</span>' : `<button class="btn danger" data-userdel="${esc(u.id)}">حذف</button>`}</div></td></tr>`).join("")}
  </tbody></table></div></div>

  <div class="card"><h2>المواعيد والقواعد</h2><form class="add">
    <label>ميعاد الحضور<input type="time" data-s="in" value="${esc(st.in)}"></label><label>ميعاد الانصراف<input type="time" data-s="out" value="${esc(st.out)}"></label>
    <label>عدد الأيام لحساب سعر اليوم<input type="number" data-s="workDays" value="${esc(st.workDays)}"></label>
    <label>خصم البصمة الناقصة (يوم)<input type="number" step="0.25" data-s="missDed" value="${esc(st.missDed)}"></label>
    <label>خصم الغياب بدون إذن (يوم)<input type="number" step="0.25" data-s="absDed" value="${esc(st.absDed)}"></label>
    <label>رصيد الأذونات الشهري (ساعات)<input type="number" step="0.5" data-s="permAllowH" value="${esc(st.permAllowH)}"></label>
    <label>وحدة خصم الإذن (دقيقة)<input type="number" step="15" min="0" data-s="permUnit" value="${esc(st.permUnit)}"></label></form>
  <div class="row"><span class="note">الإجازة الأسبوعية:</span>${DAYS.map((d, i) => `<label class="row" style="gap:4px"><input type="checkbox" data-wk="${i}"${st.weekend.includes(i) ? " checked" : ""}>${d}</label>`).join("")}</div></div>
  ${breakSettingsCard()}
  <div class="tiers">${tierT("lateTiers", "شرائح خصم التأخير")}${tierT("earlyTiers", "شرائح خصم الانصراف المبكر")}
  <div class="card"><h2>الإجازات الرسمية</h2>${(st.holidays || []).slice().sort().map((h) => `<div class="row"><span>${h.split("-").reverse().join("/")}</span><button class="btn danger" data-hdel="${h}">حذف</button></div>`).join("")}
    <div class="row"><input type="date" id="hNew" aria-label="تاريخ الإجازة الرسمية الجديدة"><button class="btn" id="hAdd">${icon("plus")}إضافة</button></div></div></div>`;
}

const SITE = location.origin + location.pathname;
const inviteText = (i) => `أهلاً ${nameOf(i.code)}،
مرحبًا بيك في Everest Eco System، بوابة موظفي Everest Real Estate: حضورك ومرتبك وطلباتك ومهامك في مكان واحد.

إزاي تفعّل حسابك:
1) افتح الرابط ده: ${SITE}
2) اختار (حساب جديد)، اكتب إيميلك وباسورد 8 حروف على الأقل، واكتبه تاني للتأكيد.
3) اكتب كود التفعيل ده: ${i.token}

الكود بيشتغل مرة واحدة ولمدة 14 يوم، ومتبعتهوش لحد.
فريق الموارد البشرية - Everest Real Estate`;

const TBL_AR = { employees: "الموظفين", employee_pay: "الرواتب", payroll: "كشف المرتبات", overrides: "تعديل خصم", actions: "جزاءات ومنح", policy_items: "اللائحة", app_users: "الصلاحيات", settings: "الإعدادات", teams: "الفرق", invites: "أكواد التفعيل" };
const OP_AR = { INSERT: "إضافة", UPDATE: "تعديل", DELETE: "حذف" };
function auditView() {
  const who = (id) => S.users.find((u) => u.id === id)?.email || (id ? id.slice(0, 8) : "النظام");
  const diff = (a) => {
    if (a.op !== "UPDATE") { const r = a.new || a.old || {}; return esc(r.code || r.name || r.title || r.email || ""); }
    return Object.keys(a.new || {}).filter((k) => JSON.stringify(a.old?.[k]) !== JSON.stringify(a.new[k]) && k !== "token_hash")
      .map((k) => `${esc(k)}: ${esc(JSON.stringify(a.old?.[k] ?? "")).slice(0, 40)} ← ${esc(JSON.stringify(a.new[k] ?? "")).slice(0, 40)}`).join("<br>");
  };
  return `<div class="tbl flat" style="max-height:420px"><table><thead><tr><th>الوقت</th><th>مين</th><th>الجدول</th><th>العملية</th><th>الكود</th><th>التغيير</th></tr></thead><tbody>
  ${AUDIT.map((a) => `<tr><td>${fmtTs(a.at)}</td><td dir="ltr">${esc(who(a.actor))}</td><td>${TBL_AR[a.tbl] || esc(a.tbl)}</td><td>${OP_AR[a.op] || a.op}</td><td>${esc((a.new || a.old || {}).code || (a.new || a.old || {}).employee_code || "")}</td><td class="wrap">${diff(a)}</td></tr>`).join("")}
  </tbody></table></div>`;
}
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
function settingsData() { const { ...d } = E.st; return d; }
const saveSettings = (mut) => act(async () => { const d = settingsData(); mut(d); await db.saveSettings(d); }, "اتحفظ");

// ---------------------------------------------------------------- training: new hires without experience
const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const PLAN_ST = { active: ["جاري", "p-acc"], passed: ["اجتاز التدريب", "p-ok"], ended: ["انتهى", "p-mute"] };
const planPill = (p) => `<span class="pill ${PLAN_ST[p.status]?.[1] || "p-mute"}">${PLAN_ST[p.status]?.[0] || p.status}</span>`;
function periodsOf(p) {
  const out = [], n = Math.ceil(p.days / p.every);
  for (let i = 0; i < n; i++) out.push({ n: i + 1, from: addDays(p.start, i * p.every), to: addDays(p.start, Math.min((i + 1) * p.every, p.days) - 1) });
  return out;
}
// the period today falls in; past the end it stays on the last one
const curPeriod = (p) => { const t = today(); const ps = periodsOf(p); return t < p.start ? 0 : (ps.find((x) => x.from <= t && t <= x.to) || ps.at(-1)).n; };
const dayOf = (p) => Math.max(0, Math.min(p.days, daysBetween(p.start, today()) + 1));
const respOf = (p, n, side) => TR.responses.find((r) => r.plan === p.id && r.n === n && r.side === side);
const quizOf = (videoId) => TR.quizzes.find((q) => q.video === videoId);
const triesOf = (code, quizId) => TR.attempts.filter((a) => a.code === code && a.quiz === quizId);
const best = (list) => (list.length ? Math.max(...list.map((a) => a.score)) : null);
const avg = (xs) => { xs = xs.filter((x) => x != null); return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null; };
const pctTxt = (v) => (v == null ? "-" : `${v}%`);
function planStats(p) {
  const ps = periodsOf(p), cur = curPeriod(p), t = today();
  const vids = TR.videos.filter((v) => v.active && v.period <= Math.max(cur, 1) && quizOf(v.id));
  const quiz = avg(vids.map((v) => best(triesOf(p.code, quizOf(v.id).id))));
  const quizDone = vids.filter((v) => triesOf(p.code, quizOf(v.id).id).length).length;
  // a survey is late two days after its period ends
  const late = ps.filter((x) => addDays(x.to, 2) < t && p.status === "active").flatMap((x) => [!respOf(p, x.n, "self") && `استبيان المتدرب ف${x.n}`, !respOf(p, x.n, "mentor") && `تقييم المدرب ف${x.n}`]).filter(Boolean);
  return { ps, cur, self: avg(ps.map((x) => respOf(p, x.n, "self")?.score)), mentor: avg(ps.map((x) => respOf(p, x.n, "mentor")?.score)), quiz, quizDone, quizAll: vids.length, late };
}
const myPlan = () => TR?.plans.find((p) => p.code === ME.code && p.status === "active") || TR?.plans.find((p) => p.code === ME.code);

function surveyForm(p, n, side) {
  const tpl = TR.templates[side]; if (!tpl) return '<p class="note">مفيش أسئلة استبيان متسجلة. كلم مدير النظام.</p>';
  const old = respOf(p, n, side)?.answers || {};
  const scale = ["ضعيف", "مقبول", "جيد", "جيد جدًا", "ممتاز"];
  return `<form class="survey" id="surveyForm${p.id}" data-plan="${p.id}" data-n="${n}" data-side="${side}">
    ${tpl.questions.map((q, i) => q.type === "scale"
      ? `<fieldset class="scale"><legend>${i + 1}. ${esc(q.text)}</legend><div class="opts">${scale.map((l, k) => `<label><input type="radio" name="${esc(q.id)}" value="${esc(k + 1)}" required${Number(old[q.id]) === k + 1 ? " checked" : ""}><span><b>${k + 1}</b>${l}</span></label>`).join("")}</div></fieldset>`
      : `<label class="field">${i + 1}. ${esc(q.text)}<textarea name="${esc(q.id)}" rows="2" maxlength="600">${esc(old[q.id] || "")}</textarea></label>`).join("")}
    <div class="row"><button class="btn primary" type="submit">${respOf(p, n, side) ? "تحديث الإجابات" : "إرسال"}</button><span class="note">من 1 (ضعيف) لـ 5 (ممتاز).</span></div></form>`;
}
function answersView(r, side) {
  const tpl = TR.templates[side]; if (!r || !tpl) return "";
  return `<table class="kv"><tbody>${tpl.questions.filter((q) => r.answers[q.id] != null && r.answers[q.id] !== "").map((q) => `<tr><th>${esc(q.text)}</th><td class="wrap">${q.type === "scale" ? `<b>${esc(r.answers[q.id])}</b> / 5` : esc(r.answers[q.id])}</td></tr>`).join("")}</tbody></table>`;
}
function timeline(p, st) {
  return `<ol class="steps">${st.ps.map((x) => { const s = respOf(p, x.n, "self"), m = respOf(p, x.n, "mentor"), now = x.n === st.cur && p.status === "active";
    const done = s && m, future = x.from > today();
    return `<li class="${done ? "done" : now ? "now" : future ? "future" : "open"}"><b>الفترة ${x.n}</b><span class="note">${fmtDate(x.from)} - ${fmtDate(x.to)}</span>
      <span class="row">${future ? '<span class="pill p-mute">لسه</span>' : `<span class="pill ${s ? "p-ok" : "p-warn"}">${s ? `المتدرب ${pctTxt(s.score)}` : "المتدرب ناقص"}</span><span class="pill ${m ? "p-ok" : "p-warn"}">${m ? `المدرب ${pctTxt(m.score)}` : "المدرب ناقص"}</span>`}</span></li>`; }).join("")}</ol>`;
}

function videoCard(v, code, open) {
  const q = quizOf(v.id), tries = q ? triesOf(code, q.id) : [], b = best(tries), passed = tries.some((a) => a.passed);
  const seen = TR.views.some((x) => x.code === code && x.video === v.id);
  const left = q ? q.attempts - tries.length : 0;
  return `<div class="act vid${open ? "" : " locked"}"><div class="row">${icon("video")}<b class="spacer">${esc(v.title)}</b><span class="pill p-mute">الفترة ${v.period}</span>
      ${q ? (passed ? `<span class="pill p-ok">نجحت ${b}%</span>` : tries.length ? `<span class="pill p-warn">آخر نتيجة ${b}%</span>` : '<span class="pill p-info">فيه اختبار</span>') : ""}</div>
    ${v.summary ? `<p class="note">${esc(v.summary)}</p>` : ""}
    ${open ? `<div class="row"><a class="btn" href="${esc(safeUrl(v.drive) || "#")}" target="_blank" rel="noopener noreferrer">${icon("player-play")}شاهد الفيديو</a>
      ${safeUrl(v.notebook) ? `<a class="btn" href="${esc(safeUrl(v.notebook))}" target="_blank" rel="noopener noreferrer">${icon("notebook")}اسأل عن الفيديو</a>` : ""}
      ${seen ? `<span class="pill p-ok">${icon("check")}شفته</span>` : `<button class="btn" data-watch="${v.id}">${icon("check")}خلصت الفيديو</button>`}
      ${q && !passed && left > 0 ? `<button class="btn primary" data-quiz="${q.id}"${seen ? "" : " disabled title=\"شوف الفيديو الأول\""}>${icon("checklist")}${tries.length ? "حاول تاني" : "ابدأ الاختبار"} (${q.count} سؤال، ${q.minutes} دقيقة)</button>` : ""}
      ${q && !passed && left <= 0 ? '<span class="note">خلصت محاولاتك. مدربك هيراجع معاك.</span>' : ""}</div>`
    : `<p class="note">بيفتح مع الفترة ${v.period}.</p>`}</div>`;
}

function quizPanel() {
  const z = QUIZ.data, res = QUIZ.result;
  const secs = Math.max(0, Math.round((QUIZ.deadline - Date.now()) / 1000));
  return `<div class="card quiz" id="quizCard"><div class="row"><h2 class="spacer">${icon("checklist")}الاختبار</h2>
    ${res ? "" : `<span class="pill p-info" aria-live="off">الوقت الباقي <b class="tabnum" data-quizclock>${fmtMin(Math.floor(secs / 60))}:${String(secs % 60).padStart(2, "0")}</b></span>`}
    <button class="btn" data-quizclose="1">${res ? "رجوع" : "إلغاء"}</button></div>
    ${res ? `<div class="banner ${res.passed ? "ok" : ""}" role="status">${icon(res.passed ? "check" : "alert-triangle")}<b>${res.score}%</b> (${res.correct} من ${res.total}) · ${res.passed ? "نجحت، برافو" : res.left > 0 ? `محتاج ${z.pass_mark}% عشان تنجح. باقيلك ${res.left} محاولة، راجع الفيديو وجرب تاني.` : "خلصت محاولاتك. مدربك هيراجع معاك النقط دي."}</div>` : `<p class="note">محتاج ${z.pass_mark}% عشان تنجح. المحاولة ${z.used + 1} من ${z.max_attempts}.</p>`}
    <form id="quizForm">${z.questions.map((q, i) => { const r = res?.review?.[i];
      return `<fieldset class="qq${r ? (r.right ? " right" : " wrong") : ""}"><legend>${i + 1}. ${esc(q.q)}</legend>${q.options.map((o, k) => `<label class="${r && r.answer === k ? "key" : ""}"><input type="radio" name="q${i}" value="${esc(k)}"${QUIZ.answers[i] === k ? " checked" : ""}${res ? " disabled" : ""}> ${esc(o)}</label>`).join("")}
        ${r ? `<p class="note">${r.right ? "إجابة صح" : "إجابة غلط"}${r.why ? ` · ${esc(r.why)}` : ""}</p>` : ""}</fieldset>`; }).join("")}
      ${res ? "" : `<div class="row"><button class="btn primary" type="submit">سلّم الإجابات</button><span class="note">${Object.keys(QUIZ.answers).length} من ${z.questions.length} متجاوب</span></div>`}</form></div>`;
}

function train() {
  if (!TR || !db.trainingReady) return empty("school", "التدريب لسه مش متفعل", "مدير النظام محتاج يشغل ملف التدريب.");
  const p = myPlan(); if (!p) return empty("school", "مفيش خطة تدريب ليك");
  const st = planStats(p), d = dayOf(p), pct = Math.round((d / p.days) * 100);
  const pend = st.ps.find((x) => x.from <= today() && !respOf(p, x.n, "self") && p.status === "active");
  const vids = TR.videos.filter((v) => v.active);
  return `
  <div class="card hero"><img class="wm" src="img/mark-white.png" alt="">
    <div class="row"><div class="spacer"><h2>فترة التدريب</h2><div class="note">${planPill(p)} من ${fmtDate(p.start)} لـ ${fmtDate(addDays(p.start, p.days - 1))}${p.mentor ? ` · المدرب: ${esc(nameOf(p.mentor))}` : ""}</div></div></div>
    <div><span class="track" role="progressbar" aria-label="أيام التدريب اللي عدت" aria-valuemin="0" aria-valuemax="${p.days}" aria-valuenow="${d}"><i style="width:${pct}%"></i></span>
      <div class="note">اليوم ${d} من ${p.days} · الفترة ${st.cur || 1} من ${st.ps.length} · استبيان كل ${p.every} أيام</div></div>
    <div class="hero-stats">
      <div><span>الاختبارات</span><b class="tabnum">${pctTxt(st.quiz)}</b></div>
      <div><span>تقييم المدرب</span><b class="tabnum">${pctTxt(st.mentor)}</b></div>
      <div><span>تقييمي لنفسي</span><b class="tabnum">${pctTxt(st.self)}</b></div>
      <div><span>فيديوهات اتشافت</span><b class="tabnum">${TR.views.filter((x) => x.code === p.code).length} / ${vids.length}</b></div>
    </div>
    ${p.goals ? `<p class="note">الهدف: ${esc(p.goals)}</p>` : ""}</div>
  ${QUIZ && QUIZ.code === p.code ? quizPanel() : ""}
  ${pend ? `<div class="card"><h2>${icon("clipboard-check")}استبيان الفترة ${pend.n}</h2><p class="note">إجاباتك بتساعد مدربك يركز على اللي محتاجه. مفيش إجابة صح وغلط.</p>${surveyForm(p, pend.n, "self")}</div>` : ""}
  <div class="card"><h2>${icon("video")}فيديوهات التدريب</h2>
    ${vids.map((v) => videoCard(v, p.code, v.period <= Math.max(st.cur, 1) || p.status !== "active")).join("") || empty("video", "لسه مفيش فيديوهات", "الإدارة هتضيف فيديوهات التدريب هنا.")}</div>
  <div class="card"><h2>${icon("progress-check")}خطة الفترات</h2>${timeline(p, st)}</div>
  ${fold("message-circle", "ملاحظات المدرب", st.ps.map((x) => respOf(p, x.n, "mentor")).filter(Boolean).map((r) => `<div class="act"><b>الفترة ${r.n} · ${pctTxt(r.score)}</b>${answersView(r, "mentor")}</div>`).join("") || '<p class="note">لسه المدرب مسجلش ملاحظات.</p>')}
  ${p.decisionNote ? `<div class="banner">${icon("bell")}${esc(p.decisionNote)}</div>` : ""}`;
}

function trainees() {
  if (!TR || !db.trainingReady) return `<div class="banner">${icon("alert-triangle")}جداول التدريب لسه مش ظاهرة. شغّل neon/003_training.sql في Neon SQL Editor، وبعدين حدّث الـ schema cache من صفحة Data API.</div>`;
  const running = TR.plans.filter((p) => p.status === "active" && p.code !== ME.code), done = TR.plans.filter((p) => p.status !== "active" && p.code !== ME.code);
  const card = (p) => {
    const st = planStats(p), e = empBy(p.code), d = dayOf(p), pct = Math.round((d / p.days) * 100);
    const due = st.ps.filter((x) => x.from <= today() && !respOf(p, x.n, "mentor")).at(0);
    const canMentor = p.code !== ME.code;
    return `<div class="card trainee"><div class="row"><b class="spacer">${esc(nameOf(p.code))}</b>${planPill(p)}</div>
      <div class="note">${esc(teamOf(e?.teamId)?.name || "")}${e?.job ? ` · ${esc(e.job)}` : ""}${p.mentor ? ` · المدرب: ${esc(nameOf(p.mentor))}` : " · من غير مدرب"}</div>
      <div><span class="track" role="progressbar" aria-label="تقدم ${esc(nameOf(p.code))}" aria-valuemin="0" aria-valuemax="${p.days}" aria-valuenow="${d}"><i style="width:${pct}%"></i></span>
        <div class="note">اليوم ${d} من ${p.days} · الفترة ${st.cur || 1} من ${st.ps.length}</div></div>
      <div class="mini"><div><span>الاختبارات</span><b>${pctTxt(st.quiz)}</b><small>${st.quizDone} من ${st.quizAll}</small></div><div><span>تقييم المدرب</span><b>${pctTxt(st.mentor)}</b></div><div><span>تقييمه لنفسه</span><b>${pctTxt(st.self)}</b></div></div>
      ${st.late.length ? `<div class="banner">${icon("alert-triangle")}متأخر: ${st.late.slice(0, 3).join("، ")}${st.late.length > 3 ? ` و${st.late.length - 3} كمان` : ""}</div>` : ""}
      ${evalBlock(p)}
      ${fold(`school#tp${p.id}`, "التفاصيل والتقييم", `${timeline(p, st)}
        ${canMentor && due ? `<h3>تقييم الفترة ${due.n}</h3>${surveyForm(p, due.n, "mentor")}` : ""}
        ${st.ps.map((x) => respOf(p, x.n, "self")).filter(Boolean).map((r) => `<details><summary>إجابات المتدرب، الفترة ${r.n} (${pctTxt(r.score)})</summary>${answersView(r, "self")}</details>`).join("")}
        ${R.admin ? `<h3>القرار</h3><form class="add" id="decForm${p.id}" data-plan="${p.id}">
          <label>القرار<select name="status" required>${opts([["passed", "اجتاز التدريب (يتثبت)"], ["extend", "مد فترة التدريب"], ["ended", "إنهاء التدريب"]], "", "اختار")}</select></label>
          <label>المد كام يوم<input type="number" name="extend" min="1" max="90" value="15"></label>
          <label class="wide">السبب (بيوصل للموظف)<input type="text" name="note" required maxlength="300"></label>
          <div><button class="btn primary" type="submit">سجل القرار</button></div></form>` : ""}`)}</div>`;
  };
  const cand = S.employees.filter((e) => e.active !== false && !TR.plans.some((p) => p.code === e.code && p.status === "active"));
  return `
  ${running.length ? `<div class="cards">${running.map(card).join("")}</div>` : empty("school", "مفيش متدربين دلوقتي", R.admin ? "لما تضيف موظف (بدون خبرة) من صفحة الموظفين، بيظهر هنا." : "")}
  ${R.admin ? fold("plus", "ابدأ تدريب لموظف موجود", `<form class="add" id="planForm">
    <label>الموظف<select name="code" required>${empOpts("", "اختار", cand)}</select></label>
    <label>يبدأ من<input type="date" name="start" value="${today()}" required></label>
    <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${esc(N0(E.st.trainDays) || 30)}" required></label>
    <label>استبيان كل (يوم)<input type="number" name="every" min="3" max="31" value="${esc(N0(E.st.trainEvery) || 7)}" required></label>
    <label>المدرب<select name="mentor">${empOpts("", "من غير مدرب", S.employees.filter((e) => e.active !== false))}</select></label>
    <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يقفل أول حجز ويحفظ مشاريع الساحل"></label>
    <div><button class="btn primary" type="submit">ابدأ التدريب</button></div></form>`) : ""}
  ${done.length ? fold("list-details", `تدريبات خلصت (${done.length})`, `<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>من</th><th>المدة</th><th>النتيجة</th><th>الاختبارات</th><th>المدرب</th><th>السبب</th></tr></thead><tbody>
    ${done.map((p) => { const st = planStats(p); return `<tr><td>${esc(nameOf(p.code))}</td><td>${fmtDate(p.start)}</td><td>${p.days} يوم</td><td>${planPill(p)}</td><td>${pctTxt(st.quiz)}</td><td>${pctTxt(st.mentor)}</td><td class="wrap">${esc(p.decisionNote)}</td></tr>`; }).join("")}</tbody></table></div>`) : ""}`;
}

// The prompt HR pastes into NotebookLM next to a training video.
const NB_PROMPT = `انت مدرب مبيعات عقارية في شركة Everest Real Estate.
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

function content() {
  if (!TR || !db.trainingReady) return `<div class="banner">${icon("alert-triangle")}جداول التدريب لسه مش ظاهرة. شغّل neon/003_training.sql في Neon SQL Editor.</div>`;
  const tplText = (side) => (TR.templates[side]?.questions || []).map((q) => (q.type === "text" ? "نص: " : "") + q.text).join("\n");
  return `
  <div class="card"><h2>${icon("notebook")}إزاي تعمل اختبار من فيديو بـ NotebookLM</h2>
    <ol class="how"><li>افتح <a href="https://notebooklm.google.com/" target="_blank" rel="noopener noreferrer">NotebookLM</a> واعمل Notebook جديد، وضيف الفيديو من Google Drive كمصدر (Source).</li>
      <li>انسخ البرومبت اللي تحت والصقه في الشات بتاع NotebookLM.</li>
      <li>راجع الأسئلة، وانسخ الرد كله والصقه في خانة (الاختبار) تحت الفيديو هنا، واضغط (معاينة).</li>
      <li>لو عايز المتدرب يسأل NotebookLM عن الفيديو، شارك الـ Notebook معاه (Share) وحط اللينك في خانة لينك NotebookLM.</li></ol>
    <textarea id="nbPrompt" rows="6" readonly aria-label="برومبت NotebookLM">${esc(NB_PROMPT)}</textarea>
    <div><button class="btn" id="nbCopy">نسخ البرومبت</button></div></div>
  <div class="card"><h2>${icon("plus")}إضافة فيديو تدريب</h2><form class="add" id="vidForm">
    <label>اسم الفيديو<input type="text" name="title" required maxlength="150"></label>
    <label>لينك الفيديو على Drive<input type="url" name="drive" required dir="ltr" placeholder="https://drive.google.com/..."></label>
    <label>لينك NotebookLM (اختياري)<input type="url" name="notebook" dir="ltr" placeholder="https://notebooklm.google.com/..."></label>
    <label>يفتح في الفترة<input type="number" name="period" min="1" max="30" value="1" required></label>
    <div><button class="btn primary" type="submit">إضافة</button></div></form>
    <p class="note">متنساش تخلي الفيديو على Drive متاح لأي حد معاه اللينك (Anyone with the link)، أو لإيميلات الموظفين.</p></div>
  ${TR.videos.map((v) => { const q = quizOf(v.id), pv = PREVIEW?.video === v.id ? PREVIEW : null;
    return fold(`video#v${v.id}`, `${esc(v.title)} <span class="pill p-mute">الفترة ${v.period}</span>${q ? ` <span class="pill p-ok">${q.questions.length} سؤال</span>` : ' <span class="pill p-warn">من غير اختبار</span>'}${v.active ? "" : ' <span class="pill p-mute">متوقف</span>'}`, `
      <div class="add-grid">
        <label class="field">الاسم<input type="text" data-vid="${v.id}" data-f="title" value="${esc(v.title)}"></label>
        <label class="field">لينك Drive<input type="url" dir="ltr" data-vid="${v.id}" data-f="drive_url" value="${esc(v.drive)}"></label>
        <label class="field">لينك NotebookLM<input type="url" dir="ltr" data-vid="${v.id}" data-f="notebooklm_url" value="${esc(v.notebook)}"></label>
        <label class="field">الفترة<input type="number" min="1" data-vid="${v.id}" data-f="period_n" value="${esc(v.period)}"></label>
        <label class="field wide">ملخص يظهر للمتدرب<textarea rows="2" data-vid="${v.id}" data-f="summary">${esc(v.summary)}</textarea></label>
        <label class="check"><input type="checkbox" data-vid="${v.id}" data-f="active"${v.active ? " checked" : ""}> ظاهر للمتدربين</label></div>
      <h3>الاختبار</h3>
      ${q ? `<div class="row"><label class="row field-inline">النجاح من<input type="number" class="w-sm" min="1" max="100" data-qz="${v.id}" data-f="pass" value="${esc(q.pass)}">%</label>
        <label class="row field-inline">المحاولات<input type="number" class="w-sm" min="1" max="10" data-qz="${v.id}" data-f="attempts" value="${esc(q.attempts)}"></label>
        <label class="row field-inline">الوقت (دقيقة)<input type="number" class="w-sm" min="1" max="120" data-qz="${v.id}" data-f="minutes" value="${esc(q.minutes)}"></label>
        <button class="btn danger" data-qzdel="${v.id}">حذف الاختبار</button></div>
        <details><summary>عرض الأسئلة والإجابات</summary><ol class="qlist">${q.questions.map((x) => `<li>${esc(x.q)}<ul>${x.options.map((o, k) => `<li class="${k === x.answer ? "key" : ""}">${esc(o)}${k === x.answer ? " (الصح)" : ""}</li>`).join("")}</ul></li>`).join("")}</ol></details>` : ""}
      <label class="field">${q ? "استبدل الأسئلة: الصق رد NotebookLM" : "الصق رد NotebookLM هنا"}<textarea rows="6" id="qzText${v.id}">${esc(pv?.text || "")}</textarea></label>
      <div class="row"><button class="btn" data-qzprev="${v.id}">معاينة</button>${pv && !pv.errors.length ? `<button class="btn primary" data-qzsave="${v.id}">احفظ ${pv.questions.length} سؤال</button>` : ""}<button class="btn danger" data-viddel="${v.id}">حذف الفيديو</button></div>
      ${pv ? (pv.errors.length ? `<div class="banner">${icon("alert-triangle")}${pv.errors.map(esc).join(" · ")}</div>` : `<ol class="qlist">${pv.questions.map((x) => `<li>${esc(x.q)}<ul>${x.options.map((o, k) => `<li class="${k === x.answer ? "key" : ""}">${esc(o)}</li>`).join("")}</ul>${x.why ? `<span class="note">${esc(x.why)}</span>` : ""}</li>`).join("")}</ol>${pv.summary ? `<p class="note">الملخص هيتحفظ كمان: ${esc(pv.summary)}</p>` : ""}`) : ""}`); }).join("") || empty("video", "لسه مفيش فيديوهات تدريب")}
  <div class="card"><h2>${icon("clipboard-check")}أسئلة الاستبيانات</h2>
    <p class="note">كل سطر سؤال تقييم من 1 لـ 5. لو عايز السؤال إجابته كتابة، ابدأ السطر بـ (نص:). متحطش أي أسئلة عن الصحة أو الحالة النفسية.</p>
    <div class="grid2 even"><label class="field">استبيان المتدرب<textarea rows="8" id="tplSelf">${esc(tplText("self"))}</textarea></label>
      <label class="field">تقييم المدرب<textarea rows="8" id="tplMentor">${esc(tplText("mentor"))}</textarea></label></div>
    <div class="row"><button class="btn primary" id="tplSave">احفظ الأسئلة</button><span class="note">التعديل بيسري على الاستبيانات الجاية بس.</span></div></div>
  <div class="card"><h2>${icon("settings")}الافتراضي للمتدرب الجديد</h2><div class="row">
    <label class="row field-inline">مدة التدريب<input type="number" class="w-sm" min="7" max="180" data-s="trainDays" value="${esc(N0(E.st.trainDays) || 30)}"> يوم</label>
    <label class="row field-inline">استبيان كل<input type="number" class="w-sm" min="3" max="31" data-s="trainEvery" value="${esc(N0(E.st.trainEvery) || 7)}"> يوم</label></div></div>
  <div class="card"><h2>${icon("chart-bar")}أوزان التقييم المبدئي للمتدرب</h2>
    <p class="note">الدرجة من 100. لو جزء مفيهوش بيانات لسه، وزنه بيتوزع على الباقي. الدرجة توصية بس، والقرار ليك.</p>
    <div class="row">${W_KEYS.map(([k, l, d]) => `<label class="row field-inline">${l}<input type="number" class="w-sm" min="0" max="100" data-s="${k}" value="${esc(weightOf(k, d))}">%</label>`).join("")}</div>
    <p class="note">المجموع الحالي: ${W_KEYS.reduce((a, [k, , d]) => a + weightOf(k, d), 0)}%</p></div>`;
}

let quizTimer = null;
async function startQuiz(id) {
  try {
    const data = await db.quizGet(id);
    QUIZ = { id, code: ME.code, data, answers: {}, result: null, deadline: Date.now() + data.minutes * 60000 };
    clearInterval(quizTimer);
    quizTimer = setInterval(() => {
      if (!QUIZ || QUIZ.result) { clearInterval(quizTimer); return; }
      const secs = Math.max(0, Math.round((QUIZ.deadline - Date.now()) / 1000));
      const el = document.querySelector("[data-quizclock]"); if (el) el.textContent = `${fmtMin(Math.floor(secs / 60))}:${String(secs % 60).padStart(2, "0")}`;
      if (!secs) submitQuiz(true);
    }, 1000);
    render(); $("#quizCard")?.scrollIntoView({ block: "start" }); $("#quizForm input")?.focus();
  } catch (e) { toast(/no attempts/.test(e.message) ? "خلصت محاولاتك" : errMsg(e), true); }
}
async function submitQuiz(timeUp) {
  if (!QUIZ || QUIZ.result || QUIZ.sending) return;
  const n = QUIZ.data.questions.length;
  if (!timeUp && Object.keys(QUIZ.answers).length < n && !(await ask("فيه أسئلة مجاوبتش عليها", "الأسئلة الفاضية بتتحسب غلط. تسلّم كده؟", "سلّم"))) return;
  QUIZ.sending = true;
  try {
    QUIZ.result = await db.quizSubmit(QUIZ.id, Array.from({ length: n }, (_, i) => QUIZ.answers[i] ?? null));
    clearInterval(quizTimer);
    TR = await db.loadTraining(R);
    render(); $("#quizCard [role=status]")?.focus(); announce(`نتيجتك ${QUIZ.result.score}%`);
    if (timeUp) toast("الوقت خلص واتسلمت الإجابات");
  } catch (e) { toast(errMsg(e), true); } finally { if (QUIZ) QUIZ.sending = false; }
}

// ---------------------------------------------------------------- recruitment
const APP_ST = { new: ["جديد", "p-info"], screening: ["فرز", "p-mute"], interview: ["مقابلة", "p-acc"], offer: ["عرض / للتعيين", "p-ok"],
  hired: ["اتعين", "p-ok"], rejected: ["مرفوض", "p-bad"], withdrawn: ["انسحب", "p-mute"] };
const DECISIONS = ["قوي تعيين", "تعيين", "مقابلة ثانية", "قيد الانتظار", "رفض"];
const appPill = (s) => `<span class="pill ${APP_ST[s]?.[1] || "p-mute"}">${APP_ST[s]?.[0] || s}</span>`;
const band = (n) => (n >= 80 ? ["قوي", "p-ok"] : n >= 60 ? ["جيد", "p-acc"] : n >= 40 ? ["متوسط", "p-warn"] : ["ضعيف", "p-bad"]);
const scorePill = (n) => { const [l, c] = band(n); return `<span class="pill ${c}">${n} · ${l}</span>`; };
const APPLY_URL = new URL("apply.html", location.href).href;
const applyShare = () => `Everest Real Estate بتعين دلوقتي.\nقدّم من هنا في 7 دقايق:\n${APPLY_URL}`;
const waLink = (m) => `https://wa.me/${String(m).replace(/^0/, "20").replace(/\D/g, "")}`;
const MATCH = [["match", "مطابق"], ["partial", "مطابق جزئيًا"], ["mismatch", "مش مطابق"]];
const MATCH_PILL = { match: "p-ok", partial: "p-warn", mismatch: "p-bad" };
const matchPill = (m) => (m ? `<span class="pill ${MATCH_PILL[m]}">الـ CV ${esc(MATCH.find(([k]) => k === m)?.[1])}</span>` : "");
const cairoParts = (iso) => {
  const d = new Date(iso), z = { timeZone: "Africa/Cairo" };
  return { day: d.toLocaleDateString("ar-EG-u-nu-latn", { ...z, weekday: "long", day: "numeric", month: "long" }),
    time: d.toLocaleTimeString("ar-EG-u-nu-latn", { ...z, hour: "numeric", minute: "2-digit" }),
    ymd: d.toLocaleDateString("en-CA", z), hm: d.toLocaleTimeString("en-GB", { ...z, hour: "2-digit", minute: "2-digit" }) };
};
// the invitation the applicant gets on WhatsApp or email
function interviewMsg(a) {
  const { day, time } = cairoParts(a.interviewAt), first = a.name.trim().split(/\s+/)[0];
  return `أهلاً ${first}،
شكرًا لاهتمامك بالانضمام لـ Everest Real Estate.
يسعدنا ندعوك لمقابلة شخصية على وظيفة (${a.position}):

اليوم: ${day}
الساعة: ${time}
المكان: ${a.interviewPlace}

ياريت تأكد حضورك بالرد على الرسالة دي، ولو الميعاد مش مناسب قولنا ونحدد ميعاد تاني.
رقم طلبك: ${a.ref}

فريق الموارد البشرية - Everest Real Estate`;
}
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
const lastPlace = () => REC?.apps.filter((x) => x.interviewPlace).sort((x, y) => String(y.invitedAt).localeCompare(String(x.invitedAt)))[0]?.interviewPlace || "";

function recruit() {
  if (!REC || !db.recruitReady) return `<div class="banner">${icon("alert-triangle")}جداول التوظيف لسه مش ظاهرة. شغّل neon/004_recruitment.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  if (APP) { const a = REC.apps.find((x) => x.id === APP); if (a) return appDetail(a); APP = null; }
  const f = RF, q = f.q.trim();
  let list = REC.apps;
  if (f.status) list = list.filter((a) => a.status === f.status);
  else list = list.filter((a) => !["rejected", "withdrawn", "hired"].includes(a.status));
  if (f.position) list = list.filter((a) => a.position === f.position);
  if (q) list = list.filter((a) => a.name.includes(q) || a.mobile.includes(q) || a.ref.includes(q.toUpperCase()));
  if (f.sort === "score") list = [...list].sort((a, b) => b.auto - a.auto);
  const count = (s) => REC.apps.filter((a) => a.status === s).length;
  const week = REC.apps.filter((a) => Date.now() - Date.parse(a.at) < 7 * 864e5).length;
  return `
  <div class="kpis">
    ${["new", "interview", "offer", "hired"].map((s) => `<button class="kpi kpi-btn${f.status === s ? " on" : ""}" data-rst="${s}" aria-pressed="${f.status === s}"><span>${APP_ST[s][0]}</span><b>${count(s)}</b></button>`).join("")}
    <div class="kpi"><span>طلبات آخر 7 أيام</span><b>${week}</b></div>
  </div>
  <div class="card"><h2>${icon("user-check")}لينك التقديم</h2>
    <p class="note">ابعته في الإعلانات وجروبات الواتساب. المتقدم مش محتاج يعمل حساب، وأي طلب جديد بيوصلك إشعار.</p>
    <div class="row"><input type="text" readonly dir="ltr" value="${esc(APPLY_URL)}" aria-label="لينك التقديم" class="w-xl spacer" id="applyUrl">
      <button class="btn" id="applyCopy">نسخ اللينك</button><a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(applyShare())}">مشاركة واتساب</a>
      <a class="btn" target="_blank" rel="noopener" href="${esc(APPLY_URL)}">افتح الفورم</a></div></div>
  <div class="row">
    <label class="row field-inline">الحالة<select id="rfStatus">${opts(Object.entries(APP_ST).map(([k, [l]]) => [k, l]), f.status, "الجارية")}</select></label>
    <label class="row field-inline">الوظيفة<select id="rfPos">${opts([...new Set(REC.apps.map((a) => a.position))].map((p) => [p, p]), f.position, "الكل")}</select></label>
    <label class="row field-inline">ترتيب<select id="rfSort">${opts([["date", "الأحدث"], ["score", "الأعلى درجة"]], f.sort)}</select></label>
    <label class="row field-inline">بحث<input type="search" id="rfQ" value="${esc(f.q)}" placeholder="اسم أو موبايل أو رقم طلب"></label></div>
  <div class="tbl"><table><thead><tr><th>رقم الطلب</th><th>الاسم</th><th>الوظيفة</th><th>التاريخ</th><th>الدرجة المبدئية</th><th>المقابلة</th><th>القرار</th><th>الحالة</th><th></th></tr></thead><tbody>
    ${list.map((a) => `<tr><td dir="ltr">${esc(a.ref)}</td><td>${esc(a.name)}</td><td>${esc(a.position)}</td><td>${fmtDate(db.cairoDay(a.at))}</td><td>${scorePill(a.auto)}</td>
      <td class="num">${a.interview != null ? `${a.interview}/90` : "-"}</td><td>${esc(a.decision) || "-"}</td><td>${appPill(a.status)}</td>
      <td><button class="btn sm" data-app="${a.id}">افتح</button></td></tr>`).join("") || `<tr><td colspan="9">${empty("user-check", "مفيش طلبات هنا", f.status || f.position || q ? "غيّر الفلتر." : "انشر لينك التقديم وأول ما حد يقدّم هيظهر هنا.")}</td></tr>`}
  </tbody></table></div>
  ${R.admin ? fold("settings#positions", "الوظايف المتاحة في الفورم", `<div class="tbl flat"><table><thead><tr><th>الوظيفة</th><th>ظاهرة</th></tr></thead><tbody>
    ${REC.positions.map((p) => `<tr><td><input type="text" data-pos="${p.id}" data-f="title" value="${esc(p.title)}" class="w-lg"></td><td class="num"><input type="checkbox" data-pos="${p.id}" data-f="active"${p.active ? " checked" : ""} aria-label="${esc(p.title)} ظاهرة"></td></tr>`).join("")}
    </tbody></table></div><form class="add" id="posForm"><label>وظيفة جديدة<input type="text" name="title" required maxlength="80"></label><div><button class="btn" type="submit">${icon("plus")}إضافة</button></div></form>`) : ""}`;
}

function appDetail(a) {
  const ans = a.answers, [bl, bc] = band(a.auto);
  const sec = (s) => { const rows = s.fields.flatMap((x) => x.type === "grid" ? x.rows.map((r, i) => [r, ans[`${x.name}_${i}`]]) : [[x.label, ans[x.name]]]).filter(([, v]) => v);
    return rows.length ? `<div class="ans"><h3>${esc(s.title)}</h3><table class="kv"><tbody>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td class="wrap">${esc(v)}</td></tr>`).join("")}</tbody></table></div>` : ""; };
  return `
  <div class="row no-print"><button class="btn" data-appback="1">${icon("chevron-down", "rot90")}رجوع للقايمة</button><span class="spacer"></span><button class="btn" id="appPrint">طباعة</button></div>
  <div class="card app-sum"><div class="row"><div class="spacer"><h2>${esc(a.name)}</h2><div class="note"><span dir="ltr">${esc(a.ref)}</span> · ${esc(a.position)} · قدّم ${fmtDate(db.cairoDay(a.at))}</div></div>${appPill(a.status)}</div>
    <div class="mini"><div><span>الدرجة المبدئية</span><b>${a.auto}</b><small class="pill ${bc}">${bl}</small></div><div><span>المقابلة</span><b>${a.interview ?? "-"}</b><small>من 90</small></div><div><span>القرار</span><b class="sm">${esc(a.decision) || "-"}</b></div></div>
    <div class="row no-print"><a class="btn" href="tel:${esc(a.mobile)}">${esc(a.mobile)}</a><a class="btn" target="_blank" rel="noopener noreferrer" href="${waLink(a.mobile)}">واتساب</a>${a.email ? `<a class="btn" href="mailto:${esc(a.email)}">إيميل</a>` : ""}
      <span class="spacer"></span>${a.status !== "hired" ? `<label class="row field-inline">نقل إلى<select id="appSt" data-id="${a.id}">${opts(Object.entries(APP_ST).filter(([k]) => k !== "hired").map(([k, [l]]) => [k, l]), a.status)}</select></label>` : `<span class="note">اتعين بكود ${esc(a.hired)} · ${esc(nameOf(a.hired))}</span>`}
      ${R.admin && a.status !== "hired" ? `<button class="btn primary" data-apphire="${a.id}">${icon("user-check")}تعيين</button>` : ""}</div></div>
  <div class="grid2 even">
    <div class="card"><h2>${icon("file-text")}الـ CV والنبذة</h2>
      <div class="row">${a.hasCv ? `<button class="btn" data-appcv="${a.id}">${icon("file-text")}نزّل الـ CV</button>` : '<span class="note">المتقدم مارفعش CV.</span>'}<span class="spacer"></span>${matchPill(a.cvMatch)}</div>
      <form id="aboutForm" data-id="${a.id}" class="add-grid">
        <label class="field wide">نبذة عنه: خبرته وإمكانياته (بتظهر في ملفه لو اتعين)<textarea name="about" rows="4" maxlength="3000">${esc(a.about)}</textarea></label>
        <label class="field">الـ CV مطابق لكلامه في الفورم؟<select name="match">${opts(MATCH, a.cvMatch, "لسه متراجعش")}</select></label>
        <label class="field">إيه اللي مختلف (لو فيه)<input type="text" name="note" value="${esc(a.cvNote)}" maxlength="1000"></label>
        <div><button class="btn primary" type="submit">احفظ النبذة</button></div></form></div>
    <div class="card"><h2>${icon("calendar-event")}دعوة المقابلة</h2>
      ${a.status === "hired" || a.status === "rejected" || a.status === "withdrawn" ? `<p class="note">الطلب ده ${esc(APP_ST[a.status][0])}.</p>` : `
      <form id="appInviteForm" data-id="${a.id}" class="add-grid">
        <label class="field">اليوم<input type="date" name="day" required value="${esc(a.interviewAt ? cairoParts(a.interviewAt).ymd : "")}" min="${today()}"></label>
        <label class="field">الساعة<input type="time" name="time" required value="${esc(a.interviewAt ? cairoParts(a.interviewAt).hm : "")}"></label>
        <label class="field wide">المكان<input type="text" name="place" required maxlength="200" value="${esc(a.interviewPlace || lastPlace())}" placeholder="مثلًا: مكتب Everest، شارع ...، سموحة"></label>
        <div><button class="btn primary" type="submit">${a.interviewAt ? "حدّث الميعاد" : "احفظ الميعاد"}</button></div></form>`}
      ${a.interviewAt ? `<p class="note">الميعاد: ${esc(cairoParts(a.interviewAt).day)} الساعة ${esc(cairoParts(a.interviewAt).time)} · ${esc(a.interviewPlace)}</p>
      <div class="row no-print"><a class="btn ok" target="_blank" rel="noopener noreferrer" href="${waLink(a.mobile)}?text=${encodeURIComponent(interviewMsg(a))}">${icon("message-circle")}ابعت الدعوة واتساب</a>
        ${a.email ? `<a class="btn" href="mailto:${esc(a.email)}?subject=${encodeURIComponent("دعوة لمقابلة شخصية - Everest Real Estate")}&body=${encodeURIComponent(interviewMsg(a))}">ابعتها إيميل</a>` : '<span class="note">مفيش إيميل متسجل.</span>'}</div>
      <details class="msg-preview"><summary>شوف الرسالة</summary><p class="wrap" data-noi18n lang="ar" dir="rtl">${esc(interviewMsg(a))}</p></details>` : '<p class="note">حدد اليوم والساعة والمكان، وبعدها هيظهرلك زرار يبعت الدعوة جاهزة على واتساب أو إيميل.</p>'}</div></div>
  <div class="grid2 even">
    <div class="card"><h2>${icon("clipboard-check")}تقييم المقابلة</h2>
      <form id="intForm" data-id="${a.id}" class="int"><div class="tbl flat"><table><thead><tr><th>المعيار</th><th>الدرجة من 10</th></tr></thead><tbody>
        ${CRITERIA.map((c, i) => `<tr><td>${esc(c)}</td><td><select name="s${i}" aria-label="${esc(c)}">${opts(Array.from({ length: 10 }, (_, k) => [k + 1, k + 1]), a.scores[i] ?? "", "-")}</select></td></tr>`).join("")}
        <tr class="total"><th>الإجمالي</th><th><output id="intTotal">${a.interview ?? 0}</output> / 90</th></tr></tbody></table></div>
        <div class="add-grid"><label class="field">تاريخ المقابلة<input type="date" name="date" value="${esc(a.intDate)}"></label><label class="field">مين عمل المقابلة<input type="text" name="by" value="${esc(a.interviewer)}"></label>
        <label class="field wide">ملاحظات<textarea name="notes" rows="3" maxlength="3000">${esc(a.notes)}</textarea></label></div>
        <div><button class="btn primary" type="submit">احفظ التقييم</button></div></form></div>
    <div class="card"><h2>${icon("gavel")}القرار</h2>
      <form class="add" id="decAppForm" data-id="${a.id}"><label>القرار<select name="decision" required>${opts(DECISIONS.map((d) => [d, d]), a.decision, "اختار")}</select></label>
        <label class="wide">السبب / ملاحظة<input type="text" name="note" value="${esc(a.decisionNote)}" maxlength="1000"></label>
        <div><button class="btn primary" type="submit">سجّل القرار</button></div></form>
      <p class="note">"تعيين" أو "قوي تعيين" بينقل الطلب لـ (عرض / للتعيين). "رفض" بيقفله. بعد ما توصل للاتفاق، دوس "تعيين" فوق عشان تضيفه للموظفين.</p></div></div>
  <div class="card answers"><h2>${icon("file-text")}بيانات المتقدم</h2>${SECTIONS.map(sec).join("")}</div>`;
}

// ---------------------------------------------------------------- CRM (neon/012_crm.sql)
const SOURCES_CRM = [["whatsapp", "واتساب"], ["call", "مكالمة واردة"], ["walkin", "زيارة للمكتب"], ["referral", "ترشيح"], ["landing", "صفحة إنزال"], ["facebook", "فيسبوك"], ["excel", "ملف Excel"], ["manual", "يدوي"], ["other", "أخرى"]];
const STAGES = [["new", "جديد"], ["contacted", "اتكلم"], ["qualified", "مهتم"], ["visit", "زار"], ["offer", "عرض"], ["reserved", "حجز"], ["won", "تعاقد"], ["lost", "مقفول"]];
const STAGE_PILL = { new: "p-info", contacted: "p-mute", qualified: "p-acc", visit: "p-acc", offer: "p-warn", reserved: "p-ok", won: "p-ok", lost: "p-bad" };
const KINDS_CRM = [["call", "مكالمة"], ["whatsapp", "واتساب"], ["visit", "زيارة"], ["meeting", "اجتماع"], ["offer", "عرض سعر"], ["note", "ملاحظة"]];
const RESULTS_CRM = [["answered", "رد واتكلمنا"], ["no_answer", "مردّش"], ["busy", "مشغول / مقفول"], ["interested", "مهتم"], ["thinking", "بيفكر"], ["visit_booked", "حدد ميعاد زيارة"],
  ["visit_done", "الزيارة تمت"], ["offer_sent", "اتبعتله عرض"], ["reserved", "حجز"], ["won", "تعاقد"], ["not_interested", "مش مهتم"], ["wrong_number", "رقم غلط"], ["lost", "اتقفل لسبب تاني"]];
const SLA_MS = 6 * 3600e3;
const srcName = (s) => SOURCES_CRM.find(([k]) => k === s)?.[1] || s;
const stagePill = (s) => `<span class="pill ${STAGE_PILL[s] || "p-mute"}">${esc(STAGES.find(([k]) => k === s)?.[1] || s)}</span>`;
const projName = (id) => CRM?.projects.find((p) => p.id === id)?.name || "";
let CRM = null, LEAD = 0, LEAD_LOG = 0, LEAD_ACTS = null, CRM_ADD = false, CRMF = { owner: "", stage: "open", q: "" };
const isOpen = (l) => l.stage !== "won" && l.stage !== "lost";
// the 6-hour first-feedback clock (policy 4.2): from assignment until the first follow-up
function sla(l) {
  if (!l.owner || !l.assignedAt) return null;
  const due = Date.parse(l.assignedAt) + SLA_MS;
  if (l.first) return { done: true, ok: Date.parse(l.first) <= due };
  return { done: false, due, late: Date.now() > due };
}
const hm = (ms) => { const m = Math.max(0, Math.round(Math.abs(ms) / 60000)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
function slaBadge(l) {
  const s = sla(l); if (!s) return "";
  if (s.done) return s.ok ? "" : '<span class="pill p-bad">رد متأخر عن 6 ساعات</span>';
  return `<span class="pill ${s.late ? "p-bad" : "p-warn"}" data-due="${s.due}">${s.late ? "متأخر" : "فاضل"} ${hm(s.due - Date.now())}</span>`;
}
function nextBadge(l) {
  if (!l.next || !isOpen(l)) return "";
  const t = Date.parse(l.next), late = t < Date.now();
  return `<span class="pill ${late ? "p-bad" : "p-mute"}">${late ? "المتابعة متأخرة" : "المتابعة"} ${fmtDate(db.cairoDay(l.next))} ${esc(new Date(l.next).toLocaleTimeString(LOCALE, { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" }))}</span>`;
}
const waNum = (p) => String(p).replace(/^0/, "20").replace(/\D/g, "");

function leadCard(l, mine) {
  const open = LEAD === l.id, log = LEAD_LOG === l.id;
  return `<div class="act lead${open ? " sel" : ""}"><div class="row"><b class="spacer">${esc(l.name)}</b>${stagePill(l.stage)}${slaBadge(l)}${nextBadge(l)}</div>
    <div class="note">${[projName(l.project), srcName(l.source), l.campaign, l.budget && `الميزانية ${l.budget}`].filter(Boolean).map(esc).join(" · ")}${!mine && l.owner ? ` · ${esc(nameOf(l.owner))}` : ""}</div>
    ${l.notes ? `<div class="note">${esc(l.notes)}</div>` : ""}
    <div class="row no-print">${l.phone ? `<a class="btn" href="tel:${esc(l.phone)}">${icon("phone")}${esc(l.phone)}</a><a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/${waNum(l.phone)}">${icon("message-circle")}واتساب</a>` : `<span class="note" dir="ltr">***${esc(l.tail)}</span>`}
      ${mine && isOpen(l) ? `<button class="btn primary" data-leadlog="${l.id}" aria-expanded="${log}">${icon("pencil")}سجّل متابعة</button>` : ""}
      <button class="btn ghost" data-lead="${l.id}" aria-expanded="${open}">${open ? "إخفاء" : "التفاصيل"}</button></div>
    ${log ? leadLogForm(l) : ""}${open ? leadTimeline(l) : ""}</div>`;
}
function leadLogForm(l) {
  const at = (h) => { const d = new Date(Date.now() + h * 3600e3); return cairoParts(d.toISOString()); };
  const chip = (label, h) => { const p = at(h); return `<button type="button" class="btn sm" data-nx="${p.ymd}T${p.hm}">${label}</button>`; };
  const tom = cairoParts(new Date(Date.now() + 864e5).toISOString()).ymd;
  return `<form class="add-grid lead-log" id="leadLogForm" data-id="${l.id}">
    <label class="field">النوع<select name="kind">${opts(KINDS_CRM, "call")}</select></label>
    <label class="field">النتيجة<select name="result" required>${opts(RESULTS_CRM, "", "اختار")}</select></label>
    <label class="field wide">إيه اللي حصل؟ (10 حروف على الأقل لو العميل رد)<textarea name="note" rows="2" maxlength="1000"></textarea></label>
    <label class="field">الخطوة الجاية<input type="datetime-local" name="next"></label>
    <div class="row field wide">${chip("بعد ساعتين", 2)}<button type="button" class="btn sm" data-nx="${tom}T12:00">بكرة 12</button>${chip("بعد 3 أيام", 72)}</div>
    <p class="note wide" id="leadRule"></p>
    <div><button class="btn primary" type="submit">حفظ</button> <button class="btn ghost" type="button" data-leadlog="${l.id}">إلغاء</button></div></form>`;
}
function leadTimeline(l) {
  if (LEAD_ACTS?.id !== l.id) return '<p class="note">جاري التحميل...</p>';
  const rs = (r) => RESULTS_CRM.find(([k]) => k === r)?.[1] || "", ks = (k) => KINDS_CRM.find(([x]) => x === k)?.[1] || (k === "assign" ? "توزيع" : "");
  return `<ol class="timeline">${LEAD_ACTS.rows.map((a) => `<li><b>${esc([ks(a.kind), rs(a.result)].filter(Boolean).join(": ") || "")}</b>
    ${a.verified === false ? '<span class="pill p-warn">من غير تسجيل تواجد</span>' : a.verified ? '<span class="pill p-ok">متأكد بالتواجد</span>' : ""}
    <span class="note">${fmtDate(db.cairoDay(a.at))} ${esc(new Date(a.at).toLocaleTimeString(LOCALE, { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" }))}${a.code ? ` · ${esc(nameOf(a.code))}` : ""}</span>
    ${a.note ? `<div>${esc(a.note)}</div>` : ""}${a.next_at ? `<div class="note">الخطوة الجاية: ${fmtDate(db.cairoDay(a.next_at))}</div>` : ""}</li>`).join("") || "<li>مفيش حركة لسه.</li>"}</ol>`;
}
function leadAddForm(dist) {
  return `<div class="card"><h2>${icon("plus")}عميل جديد</h2><form class="add" id="leadAddForm">
    <label>الاسم<input type="text" name="name" required maxlength="120" autocomplete="off"></label>
    <label>الموبايل<input type="tel" name="phone" required dir="ltr" inputmode="tel" autocomplete="off"></label>
    <label>المصدر<select name="source">${opts(SOURCES_CRM.filter(([k]) => k !== "excel"), "whatsapp")}</select></label>
    <label>المشروع<select name="project">${opts(CRM.projects.filter((p) => p.active).map((p) => [p.id, p.name]), "", "مش محدد")}</select></label>
    ${dist ? `<label>السيلز<select name="owner">${ownerOptions("", "يتوزع بعدين")}</select></label>` : ""}
    <label>الحملة / الإعلان<input type="text" name="campaign" maxlength="120"></label>
    <label class="wide">ملاحظات<input type="text" name="notes" maxlength="2000"></label>
    <div><button class="btn primary" type="submit">إضافة</button></div></form></div>`;
}
const isSalesPos = (k) => (ORG?.positions?.length ? posOf(k)?.track === "sales" : ["sales", "lead"].includes(k));
const salesOnly = () => staff().filter((e) => isSalesPos(e.position) || CRM?.leads.some((l) => l.owner === e.code));
// suggestions: the sales people; until positions are set, everyone working
const salesPeople = () => { const s = salesOnly(); return s.length ? s : staff(); };
// any working employee can receive a lead; sales people listed first
function ownerOptions(sel, blank) {
  const s = salesOnly(), rest = staff().filter((e) => !s.includes(e));
  const o = (list) => list.map((e) => `<option value="${esc(e.code)}"${e.code === sel ? " selected" : ""}>${esc(empName(e))}</option>`).join("");
  return (blank != null ? `<option value="">${esc(blank)}</option>` : "") + (s.length ? `<optgroup label="المبيعات">${o(s)}</optgroup><optgroup label="باقي الموظفين">${o(rest)}</optgroup>` : o(rest));
}

function leads() {
  if (!CRM || !db.crmReady) return `<div class="banner">${icon("alert-triangle")}الـ CRM لسه مش متفعّل. شغّل neon/012_crm.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  const mine = CRM.leads.filter((l) => l.owner === ME.code), open = mine.filter(isOpen), now = Date.now(), endDay = Date.parse(`${today()}T23:59:59+03:00`);
  const fresh = open.filter((l) => !l.first).sort((a, b) => Date.parse(a.assignedAt) - Date.parse(b.assignedAt));
  const late = open.filter((l) => l.first && l.next && Date.parse(l.next) < now).sort((a, b) => Date.parse(a.next) - Date.parse(b.next));
  const todayL = open.filter((l) => l.first && l.next && Date.parse(l.next) >= now && Date.parse(l.next) <= endDay);
  const later = open.filter((l) => l.first && !late.includes(l) && !todayL.includes(l));
  const closed = mine.filter((l) => !isOpen(l));
  const team = (R.manager || R.viewall || R.approveall) ? crmTeamTable() : "";
  const sec = (title, list, empt) => `<div class="card"><h2>${title}${list.length ? ` <span class="badge">${list.length}</span>` : ""}</h2>${list.length ? list.map((l) => leadCard(l, true)).join("") : `<p class="note">${empt}</p>`}</div>`;
  return `<div class="kpis"><div class="kpi"><span>مفتوحة</span><b>${open.length}</b></div><div class="kpi${fresh.some((l) => sla(l)?.late) ? " bad" : ""}"><span>مستنية أول رد</span><b>${fresh.length}</b></div>
    <div class="kpi${late.length ? " bad" : ""}"><span>متابعات متأخرة</span><b>${late.length}</b></div><div class="kpi"><span>متابعات النهارده</span><b>${todayL.length}</b></div></div>
    <div class="row"><button class="btn${CRM_ADD ? "" : " primary"}" id="leadAddToggle" aria-expanded="${CRM_ADD}">${icon(CRM_ADD ? "x" : "plus")}${CRM_ADD ? "قفل" : "عميل جديد"}</button></div>
    ${CRM_ADD ? leadAddForm(R.admin || R.leads_assign) : ""}
    ${fresh.length ? sec(`${icon("alert-triangle")}لازم ترد عليهم (خلال 6 ساعات)`, fresh, "") : ""}
    ${late.length ? sec(`${icon("clock")}متابعات متأخرة`, late, "") : ""}
    ${sec(`${icon("calendar-event")}متابعات النهارده`, todayL, "مفيش متابعات باقية النهارده.")}
    ${later.length ? fold("list-details#crmlater", `جاية بعدين (${later.length})`, later.map((l) => leadCard(l, true)).join("")) : ""}
    ${closed.length ? fold("check#crmclosed", `مقفولة آخر 90 يوم (${closed.length})`, closed.map((l) => leadCard(l, true)).join("")) : ""}
    ${!mine.length ? empty("user-check", "مفيش عملاء ليك لسه", "أول ما يتوزع عليك عميل هيوصلك إشعار ويظهر هنا. وتقدر تضيف عميل جالك واتساب من زرار (عميل جديد).") : ""}
    ${team}`;
}
// per salesperson in the caller's tree: open, waiting for first reply, late, won this month
function crmTeamTable() {
  const people = staff().filter((e) => e.code !== ME.code && manages(e.code) && CRM.leads.some((l) => l.owner === e.code));
  if (!people.length) return "";
  const ym = today().slice(0, 7);
  const row = (e) => { const ls = CRM.leads.filter((l) => l.owner === e.code), o = ls.filter(isOpen);
    return { e, open: o.length, wait: o.filter((l) => !l.first).length, breach: ls.filter((l) => sla(l)?.late || sla(l)?.ok === false).length,
      late: o.filter((l) => l.first && l.next && Date.parse(l.next) < Date.now()).length, won: ls.filter((l) => l.stage === "won" && (l.last || "").startsWith(ym)).length }; };
  return `<div class="card"><h2>${icon("users")}الفريق</h2><div class="tbl flat"><table><thead><tr><th>الاسم</th><th>مفتوحة</th><th>مستنية أول رد</th><th>خرق الـ 6 ساعات</th><th>متابعات متأخرة</th><th>تعاقد الشهر ده</th></tr></thead><tbody>
    ${people.map(row).map((r) => `<tr><td>${esc(empName(r.e))}</td><td class="num">${r.open}</td><td class="num">${r.wait}</td><td class="num">${r.breach ? `<span class="pill p-bad">${r.breach}</span>` : 0}</td><td class="num">${r.late ? `<span class="pill p-warn">${r.late}</span>` : 0}</td><td class="num">${r.won}</td></tr>`).join("")}</tbody></table></div></div>`;
}

// distribution: the unassigned inbox with a suggestion per salesperson
function crmStats(code) {
  const ls = CRM.leads.filter((l) => l.owner === code), o = ls.filter(isOpen), closed = ls.filter((l) => !isOpen(l));
  const firsts = ls.filter((l) => l.first && l.assignedAt).map((l) => Date.parse(l.first) - Date.parse(l.assignedAt));
  const present = (S.punches[code] || []).some((t) => t.startsWith(today()));
  return { open: o.length, won: ls.filter((l) => l.stage === "won").length, closed: closed.length,
    conv: closed.length ? Math.round((ls.filter((l) => l.stage === "won").length / closed.length) * 100) : null,
    speed: firsts.length ? Math.round(firsts.reduce((a, b) => a + b, 0) / firsts.length / 60000) : null, present };
}
function suggest() {
  return salesPeople().map((e) => ({ e, s: crmStats(e.code) })).sort((a, b) => (b.s.present - a.s.present) || (a.s.open - b.s.open) || ((b.s.conv ?? 0) - (a.s.conv ?? 0)));
}
function crm() {
  if (!CRM || !db.crmReady) return leads();
  const inbox = CRM.leads.filter((l) => !l.owner && isOpen(l)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const sug = suggest().slice(0, 4), f = CRMF, q = f.q.trim();
  let list = CRM.leads.filter((l) => l.owner);
  if (f.stage === "open") list = list.filter(isOpen); else if (f.stage) list = list.filter((l) => l.stage === f.stage);
  if (f.owner) list = list.filter((l) => l.owner === f.owner);
  if (q) list = list.filter((l) => l.name.includes(q) || l.phone.includes(q) || (l.campaign || "").includes(q));
  const breach = CRM.leads.filter((l) => isOpen(l) && sla(l)?.late).length;
  const ownerOpts = salesPeople().map((e) => [e.code, empName(e)]);
  return `<div class="kpis"><div class="kpi${inbox.length ? " bad" : ""}"><span>مستنية توزيع</span><b>${inbox.length}</b></div><div class="kpi${breach ? " bad" : ""}"><span>عدّت الـ 6 ساعات من غير رد</span><b>${breach}</b></div>
    <div class="kpi"><span>مفتوحة مع السيلز</span><b>${CRM.leads.filter((l) => l.owner && isOpen(l)).length}</b></div><div class="kpi"><span>تعاقدات آخر 90 يوم</span><b>${CRM.leads.filter((l) => l.stage === "won").length}</b></div></div>
    <div class="card"><h2>${icon("bell")}مستنية توزيع <span class="badge">${inbox.length}</span></h2>
      <p class="note">${salesOnly().length ? "الترشيح: الحاضر النهارده الأول، وبعدين الأقل في العملاء المفتوحين، وبعدين الأعلى في التحويل." : "لحد ما تحدد مناصب فرق المبيعات في الهيكل الوظيفي، الترشيح بيبقى من كل الموظفين الحاضرين."}</p>
      ${inbox.map((l) => `<div class="act lead"><div class="row"><b class="spacer">${esc(l.name)}</b><span class="pill p-warn">مستني ${ago(l.at)}</span></div>
        <div class="note">${[l.phone, projName(l.project), srcName(l.source), l.campaign].filter(Boolean).map(esc).join(" · ")}</div>${l.notes ? `<div class="note">${esc(l.notes)}</div>` : ""}
        <div class="row">${sug.map(({ e, s }) => `<button class="btn sm" data-assign="${l.id}" data-to="${esc(e.code)}">${esc(empName(e))}<small class="note"> ${s.present ? "حاضر · " : ""}${s.open} مفتوح${s.conv != null ? ` · ${s.conv}%` : ""}</small></button>`).join("")}
          <select data-assignsel="${l.id}" aria-label="توزيع ${esc(l.name)}">${ownerOptions("", "حد تاني...")}</select>
          <button class="btn ghost sm" data-leadclose="${l.id}">مكرر / مش مناسب</button></div></div>`).join("") || '<p class="note">مفيش ليدز مستنية. كل حاجة اتوزعت.</p>'}</div>
    ${leadAddForm(true)}
    <div class="card"><h2>${icon("list-details")}كل العملاء مع السيلز</h2>
      <div class="row"><label class="row field-inline">السيلز<select id="crmOwner">${opts(ownerOpts, f.owner, "الكل")}</select></label>
        <label class="row field-inline">المرحلة<select id="crmStage">${opts([["open", "المفتوحة"], ...STAGES], f.stage, "الكل")}</select></label>
        <label class="row field-inline">بحث<input type="search" id="crmQ" value="${esc(f.q)}" placeholder="اسم أو موبايل أو حملة"></label></div>
      <div class="tbl flat"><table><thead><tr><th>العميل</th><th>الموبايل</th><th>المشروع</th><th>السيلز</th><th>المرحلة</th><th>الـ 6 ساعات</th><th>المتابعة</th><th>تحويل</th></tr></thead><tbody>
      ${list.slice(0, 300).map((l) => `<tr><td>${esc(l.name)}<div class="note">${esc(srcName(l.source))}${l.campaign ? " · " + esc(l.campaign) : ""}</div></td><td dir="ltr">${esc(l.phone)}</td><td>${esc(projName(l.project))}</td><td>${esc(nameOf(l.owner))}</td>
        <td>${stagePill(l.stage)}</td><td>${slaBadge(l) || (sla(l)?.done ? '<span class="pill p-ok">في الميعاد</span>' : "-")}</td><td>${nextBadge(l) || "-"}</td>
        <td>${isOpen(l) ? `<select data-assignsel="${l.id}" aria-label="تحويل ${esc(l.name)}">${ownerOptions(l.owner)}</select>` : "-"}</td></tr>`).join("") || `<tr><td colspan="8">${empty("list-details", "مفيش عملاء هنا")}</td></tr>`}</tbody></table></div></div>
    ${fold("upload#crmimport", "استيراد من Excel", `<p class="note">انسخ الأعمدة من Excel بالترتيب ده والزقها هنا (سطر لكل عميل): <b>الاسم، الموبايل، المصدر، الحملة، المشروع، كود السيلز، ملاحظات</b>. المصدر والحملة والمشروع والكود اختياريين. لو فيه أي غلطة مش هيتضاف ولا سطر، وهيقولك الغلط فين.</p>
      <form id="leadImportForm"><textarea name="rows" rows="6" dir="auto" style="width:100%" placeholder="أحمد محمد&#9;01012345678&#9;facebook&#9;حملة الساحل&#9;مشروع الساحل&#9;357"></textarea>
      <div id="importOut"></div><div><button class="btn primary" type="submit">استيراد</button></div></form>`)}
    ${R.admin ? fold("building#crmprojects", `المشاريع (${CRM.projects.length})`, `<div class="tbl flat"><table><tbody>${CRM.projects.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.developer)}</td><td>${esc(p.area)}</td></tr>`).join("")}</tbody></table></div>
      <form class="add" id="projForm"><label>المشروع<input type="text" name="name" required maxlength="80"></label><label>المطور<input type="text" name="developer" maxlength="80"></label><label>المنطقة<input type="text" name="area" maxlength="60" placeholder="الساحل / الإسكندرية"></label><div><button class="btn" type="submit">${icon("plus")}إضافة</button></div></form>`) : ""}`;
}
// "\t"-separated rows pasted from Excel -> import rows
function parseLeadRows(text) {
  const src = new Map(SOURCES_CRM.flatMap(([k, l]) => [[k, k], [l, k]]));
  return text.split(/\r?\n/).map((l) => l.split(/\t|,(?=\S)/).map((x) => x.trim())).filter((c) => c.some(Boolean))
    .map(([name, phone, source, campaign, project, owner, notes]) => ({ name, phone, source: src.get(source) || (source ? "other" : "excel"), campaign, project, owner, notes }));
}

// ---------------------------------------------------------------- weekly sales evaluation
const CATS = [["media", "الميديا"], ["leads", "الليدز"], ["attitude", "الالتزام"], ["development", "التطوير"]];
const catName = (c) => CATS.find(([k]) => k === c)?.[1] || c;
const RATE_TXT = ["", "ضعيف", "مقبول", "جيد", "جيد جدًا", "ممتاز"];
const ratePill = (n) => (n ? `<span class="pill ${n >= 4 ? "p-ok" : n === 3 ? "p-acc" : "p-bad"}" title="${RATE_TXT[n]}">${n}</span>` : '<span class="note">-</span>');
const weekLabel = (w) => `${fmtDate(w.start)} - ${fmtDate(w.end)}`;
const entryOf = (code, week, cat) => EV?.entries.find((x) => x.code === code && x.week === week && x.cat === cat);
const thisFriday = () => { const t = today(); const dow = new Date(t + "T12:00:00Z").getUTCDay(); return addDays(t, -((dow - 5 + 7) % 7)); };

// which teams and columns the signed-in user rates (edit) or only follows (view)
function evalScope() {
  if (R.admin) return S.teams.map((t) => ({ team: t, cats: CATS.map(([k]) => k), edit: true }));
  const mine = EV.assignments.filter((a) => a.user === ME.id), out = [];
  for (const t of S.teams) {
    const cats = mine.filter((a) => a.team === t.id).map((a) => a.cat);
    if (cats.length) out.push({ team: t, cats: CATS.map(([k]) => k).filter((k) => cats.includes(k)), edit: true });
    else if (R.manager && t.manager === ME.code) out.push({ team: t, cats: CATS.map(([k]) => k), edit: false });
  }
  return out;
}
const membersOf = (teamId) => S.employees.filter((e) => e.active !== false && String(e.teamId) === String(teamId) && e.code !== ME.code && e.code !== S.teams.find((t) => t.id === teamId)?.manager);

function evalAlerts(codes) {
  const st = E.st, low = N0(st.evalLow) || 2, drop = N0(st.evalDrop) || 2, [w0, w1] = EV.weeks, out = [];
  for (const code of codes) {
    const r = (w, c) => (w ? entryOf(code, w.id, c)?.rating : undefined);
    for (const [c, l] of CATS) {
      const a = r(w0, c), b = r(w1, c);
      if (a && b && a <= low && b <= low) out.push([code, "bad", `${l}: ${b} ثم ${a}، أسبوعين ورا بعض تحت المستوى`]);
      else if (a && b && b - a >= drop) out.push([code, "warn", `${l}: نزل من ${b} لـ ${a}`]);
    }
    const now = CATS.map(([c]) => r(w0, c)).filter(Boolean);
    if (now.length > 1 && Math.max(...now) >= 4 && Math.min(...now) <= 2) {
      const hi = CATS.filter(([c]) => r(w0, c) >= 4).map(([, l]) => l).join(" و"), lo = CATS.filter(([c]) => r(w0, c) && r(w0, c) <= 2).map(([, l]) => l).join(" و");
      out.push([code, "info", `قوي في ${hi} وضعيف في ${lo}: ركّز معاه على ${lo}`]);
    }
    const att = r(w0, "attitude"), e = empBy(code);
    if (att && att <= low && e) { const s = E.summary(e, S.meta.month); if (s.abs >= 2 || s.latec >= 4) out.push([code, "bad", `الالتزام ${att} ومعاه ${[s.abs ? `${s.abs} غياب` : "", s.latec ? `${s.latec} مرة تأخير` : ""].filter(Boolean).join(" و")} في البصمة الشهر ده`]); }
  }
  // one line for everyone with nothing last week, instead of a line each
  const none = w1 ? codes.filter((code) => !CATS.some(([c]) => entryOf(code, w1.id, c))) : [];
  if (none.length) out.push([null, "warn", `مفيش أي تقييم الأسبوع اللي فات لـ ${none.length} ${none.length > 10 ? "موظف" : "موظفين"}: ${none.slice(0, 8).map(nameOf).join("، ")}${none.length > 8 ? ` و${none.length - 8} كمان` : ""}`]);
  const order = { bad: 0, warn: 1, info: 2 };
  return out.sort((a, b) => order[a[1]] - order[b[1]]);
}

function weekly() {
  if (!EV || !db.evalReady) return `<div class="banner">${icon("alert-triangle")}جداول التقييم الأسبوعي لسه مش ظاهرة. شغّل neon/005_sales_eval.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  const w = EV.week, wk = { start: w.starts_on, end: w.ends_on }, scope = evalScope(), cur = w.starts_on === thisFriday();
  const editable = scope.filter((s) => s.edit);
  let total = 0, done = 0;
  for (const s of editable) for (const m of membersOf(s.team.id)) for (const c of s.cats) { total++; if (entryOf(m.code, w.id, c)) done++; }
  const pct = total ? Math.round((done / total) * 100) : 0;
  const thu = new Date(today() + "T12:00:00Z").getUTCDay() === 4;
  const status = EVOPEN ? (cur ? `<span class="pill p-ok">مفتوح لحد الخميس 11:59 بالليل</span>` : `<span class="pill p-warn">اتفتح تاني مؤقتًا</span>`) : `<span class="pill p-mute">مقفول</span>`;
  const codes = [...new Set(scope.flatMap((s) => membersOf(s.team.id).map((m) => m.code)))];
  const alerts = evalAlerts(codes);
  const month = w.starts_on.slice(0, 7);
  const planTeams = scope.map((s) => s.team);
  return `
  <div class="card"><div class="row"><button class="btn sm" data-ewk="-7" aria-label="الأسبوع اللي قبله">${icon("chevron-down", "rot90")}</button>
    <div class="spacer wk-title"><h2>الأسبوع ${weekLabel(wk)}</h2><div class="row">${status}${!cur ? '<button class="btn sm" data-ewk="now">الأسبوع الحالي</button>' : ""}${!EVOPEN && R.admin ? `<button class="btn sm" data-ereopen="${w.id}">افتحه 48 ساعة</button>` : ""}</div></div>
    ${!cur ? `<button class="btn sm" data-ewk="7" aria-label="الأسبوع اللي بعده">${icon("chevron-down", "rotm90")}</button>` : ""}</div>
    ${editable.length ? `<div><span class="track" role="progressbar" aria-label="نسبة التقييمات اللي اتسجلت" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i class="${pct < 50 ? "low" : pct < 100 ? "mid" : ""}" style="width:${pct}%"></i></span>
      <div class="note">خلّصت ${done} من ${total} تقييم${thu && EVOPEN && done < total ? ` · <b>النهارده آخر يوم، باقي ${total - done}</b>` : ""}</div></div>` : ""}</div>
  ${scope.length ? "" : empty("star", "مفيش فرق متعينة ليك", "مدير النظام بيحدد كل مقيّم بيقيّم أنهي فريق وأنهي عمود.")}
  ${scope.map((s) => { const ms = membersOf(s.team.id), can = s.edit && EVOPEN;
    return `<div class="card"><div class="row"><h2 class="spacer">${icon("users")}${esc(s.team.name)}</h2>${!s.edit ? '<span class="pill p-mute">متابعة بس</span>' : ""}</div>
    ${ms.length ? `<div class="tbl flat"><table class="eval"><thead><tr><th>الموظف</th>${s.cats.map((c) => `<th>${catName(c)}</th>`).join("")}</tr></thead><tbody>
      ${ms.map((m) => `<tr><th scope="row">${esc(empName(m))}</th>${s.cats.map((c) => { const x = entryOf(m.code, w.id, c);
        return `<td>${can ? `<div class="rate" role="radiogroup" aria-label="تقييم ${esc(empName(m))}: ${catName(c)}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${x?.rating === n}" data-rate="${esc(m.code)}|${c}|${n}" title="${RATE_TXT[n]}">${n}</button>`).join("")}</div>
          <input type="text" class="enote" maxlength="500" placeholder="ملاحظة" value="${esc(x?.note || "")}" data-enote="${esc(m.code)}|${c}" aria-label="ملاحظة ${esc(empName(m))}: ${catName(c)}"${x ? "" : " disabled"}>`
          : `${ratePill(x?.rating)}${x?.note ? `<div class="note wrap">${esc(x.note)}</div>` : ""}`}</td>`; }).join("")}</tr>`).join("")}
    </tbody></table></div>` : '<p class="note">مفيش موظفين في الفريق ده.</p>'}</div>`; }).join("")}
  ${R.admin || R.manager ? `<div class="card"><div class="row"><h2 class="spacer">${icon("clipboard-check")}مين خلّص</h2>${EVOPEN ? `<button class="btn" data-eremind="${w.id}">${icon("bell")}فكّر المتأخرين</button>` : ""}</div>
    <div class="tbl flat"><table><thead><tr><th>الفريق</th>${CATS.map(([, l]) => `<th>${l}</th>`).join("")}</tr></thead><tbody>
    ${scope.map((s) => { const ms = membersOf(s.team.id); return `<tr><th scope="row">${esc(s.team.name)}</th>${CATS.map(([c]) => { const d = ms.filter((m) => entryOf(m.code, w.id, c)).length, who = EV.assignments.filter((a) => a.team === s.team.id && a.cat === c).map((a) => S.users.find((u) => u.id === a.user)?.name || nameOf(S.users.find((u) => u.id === a.user)?.code) || "").filter(Boolean).join("، ");
      return `<td><span class="pill ${!ms.length ? "p-mute" : d === ms.length ? "p-ok" : d ? "p-warn" : "p-bad"}">${d}/${ms.length}</span>${R.admin ? `<div class="note">${esc(who) || "مفيش مقيّم"}</div>` : ""}</td>`; }).join("")}</tr>`; }).join("")}
    </tbody></table></div></div>` : ""}
  ${alerts.length ? `<div class="card"><h2>${icon("alert-triangle")}تنبيهات واقتراحات</h2>${alerts.slice(0, 15).map(([code, lv, txt]) => `<div class="act"><div class="row"><span class="pill ${lv === "bad" ? "p-bad" : lv === "warn" ? "p-warn" : "p-info"}">${lv === "bad" ? "مهم" : lv === "warn" ? "تابع" : "اقتراح"}</span>${code ? `<b>${esc(nameOf(code))}</b>` : ""}</div><div class="note">${esc(txt)}</div></div>`).join("")}</div>` : ""}
  ${planTeams.length ? fold("list-details#plans", `خطة الشهر للفرق (${month.split("-").reverse().join("/")})`, planTeams.map((t) => { const p = EV.plans.find((x) => x.team === t.id && x.month === month) || {}; const canP = R.admin || (R.manager && t.manager === ME.code);
    return canP ? `<form class="add-grid plan" data-team="${t.id}" data-month="${month}"><h3 class="wide">${esc(t.name)}</h3><label class="field wide">المهام المطلوبة<textarea name="tasks" rows="3" maxlength="3000">${esc(p.tasks || "")}</textarea></label><label class="field wide">الهدف / الرؤية<textarea name="vision" rows="2" maxlength="2000">${esc(p.vision || "")}</textarea></label><div><button class="btn" type="submit">احفظ خطة ${esc(t.name)}</button></div></form>`
      : `<div><h3>${esc(t.name)}</h3><p class="wrap">${esc(p.tasks || "مفيش خطة متسجلة")}</p>${p.vision ? `<p class="note">${esc(p.vision)}</p>` : ""}</div>`; }).join("<hr>")) : ""}
  ${R.admin ? fold("settings#evalAssign", "مين يقيّم إيه", evalAssignEditor()) : ""}`;
}

function evalAssignEditor() {
  const evs = S.users.filter((u) => u.roles.includes("evaluator") || u.roles.includes("admin") === false && EV.assignments.some((a) => a.user === u.id));
  const hidden = E.st.evalToEmployee === false;
  return `<p class="note">ادّي الشخص دور (التقييم الأسبوعي) من جدول المستخدمين في الإعدادات، أو من كود التفعيل، وبعدين علّم هنا هو بيقيّم أنهي فريق وأنهي عمود.</p>
    <label class="row field-inline"><input type="checkbox" id="evalVisible"${hidden ? "" : " checked"}> الموظف يشوف تقييماته وملاحظاتها في صفحته</label>
    ${evs.length ? evs.map((u) => `<details class="fold"><summary>${icon("user-check")}<span>${esc(u.name || nameOf(u.code) || u.email)}</span>${icon("chevron-down", "chev")}</summary><div class="body"><div class="tbl flat"><table><thead><tr><th>الفريق</th>${CATS.map(([, l]) => `<th>${l}</th>`).join("")}</tr></thead><tbody>
      ${S.teams.map((t) => `<tr><th scope="row">${esc(t.name)}</th>${CATS.map(([c, l]) => `<td class="num"><input type="checkbox" data-asg="${esc(u.id)}|${t.id}|${c}"${EV.assignments.some((a) => a.user === u.id && a.team === t.id && a.cat === c) ? " checked" : ""} aria-label="${esc(t.name)}: ${l}"></td>`).join("")}</tr>`).join("")}
      </tbody></table></div></div></details>`).join("") : empty("users", "مفيش حد بدور التقييم الأسبوعي لسه")}`;
}

// the employee's own last 4 weeks, on their home page
function myEvalCard() {
  if (!EV || !db.evalReady || !ME.code) return "";
  const ws = EV.weeks.slice(0, 4).reverse(), mine = EV.entries.filter((x) => x.code === ME.code);
  if (!mine.length) return "";
  const notes = mine.filter((x) => x.note).sort((a, b) => b.week - a.week).slice(0, 6);
  return `<div class="card"><h2>${icon("star")}تقييمي الأسبوعي</h2><div class="tbl flat"><table><thead><tr><th>العمود</th>${ws.map((w) => `<th>${fmtDate(w.start)}</th>`).join("")}</tr></thead><tbody>
    ${CATS.map(([c, l]) => `<tr><th scope="row">${l}</th>${ws.map((w) => `<td class="num">${ratePill(entryOf(ME.code, w.id, c)?.rating)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    ${notes.length ? `<div>${notes.map((x) => `<p class="note"><b>${catName(x.cat)}:</b> ${esc(x.note)}</p>`).join("")}</div>` : ""}</div>`;
}

async function evalLoad() {
  try { EV = await db.loadEval(EWDAY); if (VSCOPE) EV = scopeEval(VIEW, EV, S, VSCOPE); EVOPEN = EV ? await db.evalOpen(EV.week.id) : false; } catch (e) { EV = null; if (db.evalReady) toast(errMsg(e), true); }
}

// ---------------------------------------------------------------- initial evaluation (trainees)
const W_KEYS = [["wQuiz", "الاختبارات", 30], ["wMentor", "تقييم المدرب", 25], ["wAtt", "الالتزام بالحضور", 20], ["wWeekly", "التقييم الأسبوعي", 15], ["wSelf", "التقييم الذاتي", 10]];
const weightOf = (k, d) => (E.st[k] == null || E.st[k] === "" ? d : N0(E.st[k]));
const BANDS = [[85, "ممتاز", "p-ok"], [70, "جيد", "p-acc"], [55, "يحتاج متابعة", "p-warn"], [0, "ضعيف", "p-bad"]];
const bandOf = (n) => BANDS.find(([m]) => n >= m);
const weeklyAvg = (code) => { const xs = (EV?.entries || []).filter((x) => x.code === code).map((x) => ((x.rating - 1) / 4) * 100); return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null; };
const attScore = (code) => { const e = empBy(code); if (!e || e.exempt) return null; const s = E.summary(e, S.meta.month); return s.commit == null ? null : Math.round(s.commit * 100); };

// Weighted 0-100 from whatever parts exist; missing parts give their weight to the rest.
function evaluate(p) {
  const st = planStats(p);
  const parts = [["wQuiz", st.quiz], ["wMentor", st.mentor], ["wAtt", attScore(p.code)], ["wWeekly", weeklyAvg(p.code)], ["wSelf", st.self]]
    .map(([k, v]) => { const [, label, d] = W_KEYS.find(([x]) => x === k); return { k, label, value: v, w: weightOf(k, d) }; });
  const have = parts.filter((x) => x.value != null && x.w > 0), wsum = have.reduce((a, x) => a + x.w, 0);
  const score = wsum ? Math.round(have.reduce((a, x) => a + x.value * x.w, 0) / wsum) : null;
  const app = REC?.apps.find((a) => a.hired === p.code) || null;
  const [, band, cls] = score == null ? [0, "لسه بدري", "p-mute"] : bandOf(score);
  const doneShare = dayOf(p) / p.days;
  const advice = score == null ? "مفيش بيانات كفاية لسه."
    : score >= 70 ? (doneShare >= 0.8 ? "مقترح: التثبيت بعد انتهاء الفترة." : "ماشي كويس، كمّل بنفس الخطة.")
    : score >= 55 ? "مقترح: ركّز على أضعف جزء، ولو الفترة قربت تخلص مدّها 15 يوم."
    : "مقترح: جلسة مراجعة مع المدرب، وقرار المد أو الإنهاء في آخر الفترة.";
  return { score, band, cls, parts, coverage: parts.filter((x) => x.value != null).length, app, advice };
}

function evalBlock(p) {
  const r = evaluate(p), weakest = r.parts.filter((x) => x.value != null).sort((a, b) => a.value - b.value)[0];
  return `<div class="evalbox"><div class="row"><b class="spacer">التقييم المبدئي</b>${r.score == null ? "" : `<b class="big-n">${r.score}</b>`}<span class="pill ${r.cls}">${r.band}</span></div>
    <div class="rank">${r.parts.map((x) => `<div class="r"><span>${x.label} <small class="note">(${x.w}%)</small></span><span class="track">${x.value == null ? "" : `<i class="${x.value < 55 ? "low" : x.value < 70 ? "mid" : ""}" style="width:${x.value}%"></i>`}</span><span class="num">${x.value == null ? "-" : x.value}</span></div>`).join("")}</div>
    ${r.app ? `<p class="note">وقت التوظيف: الدرجة المبدئية ${r.app.auto}/100${r.app.interview != null ? ` · المقابلة ${r.app.interview}/90` : ""}</p>` : ""}
    <p class="note">${esc(r.advice)}${weakest && r.score != null && weakest.value < 70 ? ` أضعف جزء: ${weakest.label}.` : ""}</p></div>`;
}

// ---------------------------------------------------------------- reports
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const kpi = (label, value, cls = "") => `<div class="kpi ${cls}"><span>${label}</span><b>${value}</b></div>`;
const bar = (label, value, max, suffix = "") => `<div class="r"><span title="${esc(label)}">${esc(label)}</span><span class="track"><i style="width:${max ? Math.round((value / max) * 100) : 0}%"></i></span><span class="num">${value}${suffix}</span></div>`;
const LEVELS = [["exec", "الإدارة العليا", (r) => r.admin], ["hr", "الموارد البشرية", (r) => r.admin || r.recruiter], ["team", "مدير الفريق", (r) => r.admin || r.manager], ["me", "تقريري", (r) => !!r.code]];

function reports() {
  const lv = LEVELS.filter(([, , f]) => f(R));
  if (!lv.some(([k]) => k === RLEVEL)) RLEVEL = lv[0][0];
  const ym = S.meta.month, title = lv.find(([k]) => k === RLEVEL)[1];
  const body = { exec: repExec, hr: repHR, team: repTeam, me: repMe }[RLEVEL](ym);
  return `<div class="row no-print"><div class="seg" role="tablist" aria-label="مستوى التقرير">${lv.map(([k, l]) => `<button class="btn${k === RLEVEL ? " primary" : ""}" role="tab" aria-selected="${k === RLEVEL}" data-rlevel="${k}">${l}</button>`).join("")}</div><span class="spacer"></span><button class="btn" id="repPrint">طباعة / PDF</button></div>
  <div class="print-head"><img src="img/logo.png" alt="Everest" style="height:36px;width:auto"><div><b>تقرير ${title}</b><div class="note">شهر ${ym.split("-").reverse().join("/")} · اتطبع ${fmtDate(today())}</div></div></div>
  ${body}`;
}

function attendanceRows(list, ym) {
  return list.map((e) => ({ e, s: E.summary(e, ym) })).filter((x) => !x.e.exempt);
}

function repExec(ym) {
  const emps = staff(), rows = attendanceRows(emps, ym), cm = rows.filter((x) => x.s.commit != null);
  const commit = cm.length ? Math.round((cm.reduce((a, x) => a + x.s.commit, 0) / cm.length) * 100) : 0;
  const abs = rows.reduce((a, x) => a + x.s.abs, 0), late = rows.reduce((a, x) => a + x.s.latec, 0);
  const pay = payRows(ym), payTot = pay.reduce((a, r) => a + r.rnd, 0);
  const acts = S.actions.filter((a) => a.status === "approved"), pen = acts.filter((a) => a.kind === "penalty").length, bon = acts.filter((a) => a.kind === "bonus").length;
  const hires = emps.filter((e) => e.hireDate && e.hireDate.startsWith(ym)).length;
  const plans = TR?.plans || [], act = plans.filter((p) => p.status === "active").length, passed = plans.filter((p) => p.status === "passed").length, ended = plans.filter((p) => p.status === "ended").length;
  const apps = (REC?.apps || []).filter((a) => db.cairoDay(a.at).startsWith(ym));
  const funnel = [["طلبات", apps.length], ["مقابلات", apps.filter((a) => a.interview != null).length], ["عروض", apps.filter((a) => ["offer", "hired"].includes(a.status)).length], ["اتعينوا", apps.filter((a) => a.status === "hired").length]];
  const teamAvg = S.teams.map((t) => { const codes = emps.filter((e) => String(e.teamId) === String(t.id)).map((e) => e.code); const xs = (EV?.entries || []).filter((x) => codes.includes(x.code) && x.week === EV.week.id).map((x) => x.rating); return [t.name, xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null]; }).filter(([, v]) => v != null);
  const risks = [
    ...rows.filter((x) => x.s.abs >= 3).sort((a, b) => b.s.abs - a.s.abs).slice(0, 5).map((x) => [`${empName(x.e)}: ${x.s.abs} أيام غياب`, "bad"]),
    ...(EV ? evalAlerts(emps.map((e) => e.code)).filter(([, l]) => l === "bad").slice(0, 5).map(([c, , t]) => [`${c ? nameOf(c) + ": " : ""}${t}`, "bad"]) : []),
    ...plans.filter((p) => p.status === "active").map((p) => [p, evaluate(p)]).filter(([, r]) => r.score != null && r.score < 55).map(([p, r]) => [`متدرب ${nameOf(p.code)}: التقييم المبدئي ${r.score}`, "warn"]),
  ].slice(0, 10);
  return `
  <div class="kpis">${kpi("الموظفين", emps.length)}${kpi("تعيينات الشهر", hires)}${kpi("متدربين حاليًا", act)}${kpi("الالتزام بالمواعيد", commit + "%", commit >= 80 ? "ok" : commit < 60 ? "bad" : "")}${kpi("أيام غياب", abs, abs ? "bad" : "")}${kpi("مرات تأخير", late)}</div>
  <div class="grid2 even">
    <div class="card"><h2>${icon("cash")}المرتبات والإجراءات</h2><table class="kv"><tbody>
      <tr><th>صافي المرتبات (تقديري)</th><td><b>${money(payTot)}</b> جنيه</td></tr><tr><th>عدد اللي هيقبضوا</th><td>${pay.filter((r) => r.rnd > 0).length}</td></tr>
      <tr><th>جزاءات معتمدة</th><td>${pen}</td></tr><tr><th>منح استثنائية</th><td>${bon}</td></tr></tbody></table></div>
    <div class="card"><h2>${icon("user-check")}التوظيف والتدريب</h2><div class="rank">${funnel.map(([l, v]) => bar(l, v, Math.max(1, funnel[0][1]))).join("")}</div>
      <p class="note">التدريب: ${act} جاري · ${passed} اجتاز · ${ended} انتهى${act + passed + ended ? ` · نسبة الاجتياز ${pct(passed, passed + ended)}%` : ""}</p></div></div>
  ${teamAvg.length ? `<div class="card"><h2>${icon("star")}متوسط التقييم الأسبوعي للفرق (${weekLabel({ start: EV.week.starts_on, end: EV.week.ends_on })})</h2><div class="rank">${teamAvg.map(([n, v]) => bar(n, v, 5, " / 5")).join("")}</div></div>` : ""}
  <div class="card"><h2>${icon("alert-triangle")}أهم المخاطر</h2>${risks.length ? risks.map(([t, l]) => `<div class="act"><div class="row"><span class="pill ${l === "bad" ? "p-bad" : "p-warn"}">${l === "bad" ? "مهم" : "تابع"}</span><span>${esc(t)}</span></div></div>`).join("") : '<p class="note">مفيش مخاطر واضحة الشهر ده.</p>'}</div>`;
}

function repHR(ym) {
  const apps = REC?.apps || [], open = apps.filter((a) => !["hired", "rejected", "withdrawn"].includes(a.status));
  const byPos = Object.entries(apps.reduce((m, a) => ((m[a.position] = (m[a.position] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const stale = open.filter((a) => Date.now() - Date.parse(a.statusAt || a.at) > 7 * 864e5);
  const plans = (TR?.plans || []).filter((p) => p.status === "active"), late = plans.flatMap((p) => planStats(p).late.map((l) => `${nameOf(p.code)}: ${l}`));
  const pendReq = S.perms.filter((p) => p.rawStatus === "pending").length, pendAct = S.actions.filter((a) => a.status === "pending").length;
  let evalTot = 0, evalDone = 0;
  if (EV) for (const a of EV.assignments) for (const m of membersOf(a.team)) { evalTot++; if (entryOf(m.code, EV.week.id, a.cat)) evalDone++; }
  return `
  <div class="kpis">${kpi("طلبات توظيف مفتوحة", open.length)}${kpi("مستنية أكتر من أسبوع", stale.length, stale.length ? "bad" : "")}${kpi("متدربين", plans.length)}${kpi("استبيانات متأخرة", late.length, late.length ? "bad" : "")}${kpi("أذونات مستنية", pendReq)}${kpi("جزاءات مستنية اعتماد", pendAct)}</div>
  <div class="grid2 even">
    <div class="card"><h2>${icon("user-check")}مراحل التوظيف</h2><div class="rank">${Object.entries(APP_ST).map(([k, [l]]) => bar(l, apps.filter((a) => a.status === k).length, Math.max(1, apps.length))).join("")}</div></div>
    <div class="card"><h2>${icon("briefcase")}الطلبات حسب الوظيفة</h2>${byPos.length ? `<div class="rank">${byPos.map(([p, n]) => bar(p, n, byPos[0][1])).join("")}</div>` : '<p class="note">مفيش طلبات لسه.</p>'}</div></div>
  ${stale.length ? `<div class="card"><h2>${icon("clock")}طلبات مستنية قرار من أكتر من أسبوع</h2>${stale.slice(0, 12).map((a) => `<div class="act"><div class="row">${appPill(a.status)}<b>${esc(a.name)}</b><span class="note">${esc(a.position)} · ${fmtDate(db.cairoDay(a.at))}</span></div></div>`).join("")}</div>` : ""}
  ${late.length ? `<div class="card"><h2>${icon("school")}استبيانات تدريب متأخرة</h2>${late.slice(0, 15).map((t) => `<p class="note">${esc(t)}</p>`).join("")}</div>` : ""}
  ${EV ? `<div class="card"><h2>${icon("star")}التقييم الأسبوعي</h2><p>اتسجل ${evalDone} من ${evalTot} تقييم مطلوب الأسبوع ده (${pct(evalDone, evalTot)}%).</p></div>` : ""}`;
}

function repTeam(ym) {
  const teams = R.admin ? S.teams : S.teams.filter((t) => t.manager === ME.code);
  if (!RTEAM || !teams.some((t) => String(t.id) === String(RTEAM))) RTEAM = teams[0]?.id ?? "";
  const t = teams.find((x) => String(x.id) === String(RTEAM));
  if (!t) return empty("users", "مفيش فريق تحت إدارتك");
  const ms = staff().filter((e) => String(e.teamId) === String(t.id)), rows = attendanceRows(ms, ym);
  const wAvg = (code) => { const xs = (EV?.entries || []).filter((x) => x.code === code && x.week === EV.week.id).map((x) => x.rating); return xs.length ? (Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10) : "-"; };
  const trainees = (TR?.plans || []).filter((p) => p.status === "active" && ms.some((e) => e.code === p.code));
  const plan = EV?.plans.find((x) => x.team === t.id && x.month === ym);
  return `${teams.length > 1 ? `<label class="row field-inline no-print">الفريق<select id="repTeam">${opts(teams.map((x) => [x.id, x.name]), t.id)}</select></label>` : ""}
  <div class="kpis">${kpi("أعضاء الفريق", ms.length)}${kpi("أيام غياب", rows.reduce((a, x) => a + x.s.abs, 0))}${kpi("مرات تأخير", rows.reduce((a, x) => a + x.s.latec, 0))}${kpi("متدربين", trainees.length)}${kpi("أذونات مستنية", S.perms.filter((p) => p.rawStatus === "pending" && ms.some((e) => e.code === p.code)).length)}</div>
  <div class="tbl"><table><thead><tr><th>الموظف</th><th>حضور</th><th>غياب</th><th>تأخير</th><th>الالتزام</th><th>التقييم الأسبوعي</th><th>جزاءات / منح</th></tr></thead><tbody>
  ${ms.map((e) => { const s = E.summary(e, ym), a = S.actions.filter((x) => x.code === e.code && x.status === "approved");
    return `<tr><td>${esc(empName(e))}</td><td class="num">${e.exempt ? "معفى" : `${s.pres}/${s.req}`}</td><td class="num">${s.abs || "-"}</td><td class="num">${s.latec || "-"}</td><td class="num">${s.commit == null ? "-" : Math.round(s.commit * 100) + "%"}</td><td class="num">${wAvg(e.code)}</td><td class="num">${a.filter((x) => x.kind !== "bonus").length} / ${a.filter((x) => x.kind === "bonus").length}</td></tr>`; }).join("")}
  </tbody></table></div>
  ${trainees.length ? `<div class="card"><h2>${icon("school")}المتدربين</h2>${trainees.map((p) => { const r = evaluate(p); return `<div class="act"><div class="row"><b>${esc(nameOf(p.code))}</b><span class="note">اليوم ${dayOf(p)} من ${p.days}</span><span class="pill ${r.cls}">${r.score ?? "-"} · ${r.band}</span></div></div>`; }).join("")}</div>` : ""}
  ${plan ? `<div class="card"><h2>${icon("list-details")}خطة الشهر</h2><p class="wrap">${esc(plan.tasks)}</p>${plan.vision ? `<p class="note">${esc(plan.vision)}</p>` : ""}</div>` : ""}`;
}

function repMe(ym) {
  const e = empBy(ME.code); if (!e) return empty("alert-triangle", "حسابك مش مربوط بموظف");
  const s = E.summary(e, ym), r = E.toDate(e, ym), mine = (EV?.entries || []).filter((x) => x.code === e.code);
  const p = myPlan();
  return `<div class="kpis">${kpi("حضور", `${s.pres}/${s.req}`)}${kpi("غياب", s.abs, s.abs ? "bad" : "")}${kpi("تأخير", s.latec)}${kpi("الالتزام", s.commit == null ? "-" : Math.round(s.commit * 100) + "%")}${kpi("المستحق لحد دلوقتي", money(r.netToDate))}</div>
  ${mine.length ? myEvalCard() : ""}
  ${p ? `<div class="card"><h2>${icon("school")}التدريب</h2><p>${planPill(p)} اليوم ${dayOf(p)} من ${p.days} · الاختبارات ${pctTxt(planStats(p).quiz)} · تقييم المدرب ${pctTxt(planStats(p).mentor)}</p></div>` : ""}`;
}

// ---------------------------------------------------------------- events
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button"); if (!t || busy) return;
  const d = t.dataset;
  if (d.payEye !== undefined) { SHOW_PAY = !SHOW_PAY; render(); return; }
  if (d.bdayHide !== undefined) { try { localStorage.setItem(bdayKey(), "1"); } catch { /* storage blocked */ } render(); return; }
  if (d.ns) { NSOPEN = d.ns; NSWA = null; render(); $("#nsPanel")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (d.nsclose !== undefined) { NSOPEN = ""; NSWA = null; render(); return; }
  if (d.nsr) { act(async () => { await db.unknownRestore(d.nsr); }, "رجع للقايمة"); return; }
  if (d.nsx) { if (await ask(`تشيل الكود ${d.nsx} من القايمة؟`, "استخدمها لكود مش موظف (كود تجربة مثلاً). مش هتظهر القايمة دي تاني للكود ده.", "شيله")) act(async () => { await db.newStaffDismiss(d.nsx); if (NSOPEN === d.nsx) NSOPEN = ""; }, "اتشال من القايمة"); return; }
  if (d.nswa) { try { await nsWhatsApp(d.nswa); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (d.nscopy !== undefined) { try { await navigator.clipboard.writeText(NSWA.text); toast("اتنسخت الرسالة"); } catch { toast("مقدرتش أنسخ. افتح واتساب من الزرار", true); } return; }
  if (d.alertx !== undefined) { $("#alertBar")?.remove(); return; }
  if (d.bsave) {
    const s = document.querySelector(`[data-bstart="${d.bsave}"]`)?.value, e = document.querySelector(`[data-bend="${d.bsave}"]`)?.value;
    if (!s || !e) { toast("اكتب بداية ونهاية البريك", true); return; }
    if (toMin(e) <= toMin(s)) { toast("نهاية البريك لازم تكون بعد بدايته", true); return; }
    act(async () => { await db.breakSet(Number(d.bsave), s, e); }, "اتحفظ بريك الفريق"); return;
  }
  if (d.push) {
    if (PUSHBUSY) return;
    PUSHBUSY = true; render();
    try {
      if (d.push === "on") { await enablePush(); toast("التنبيهات اتفعلت على الموبايل ده"); }
      else if (d.push === "off") { await disablePush(); toast("التنبيهات اتوقفت على الموبايل ده"); }
      else await testPush();
    } catch (e) { toast(errMsg(e), true); }
    PUSH = await pushState(); PUSHBUSY = false; render(); return;
  }
  if (d.bclear) { act(async () => { await db.breakClear(Number(d.bclear)); }, "اتمسح بريك الفريق"); return; }
  if (d.pf) { await profileOpen(d.pf); render(); return; }
  if (d.pimg) { try { PROFIMG[d.pimg] = (await db.profileImage(...d.pimg.split("|"))) || ""; } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (d.tour) { tourStep(d.tour); return; }
  if (d.tab || d.go) {
    const sheet = $("#moreSheet"); if (sheet.open) sheet.close();
    await go(d.tab || d.go);
    if (d.tab) $("#main").focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    return;
  }
  if (d.person) { ORG_SEL = ORG_SEL === d.person ? "" : d.person; ORG_UNIT = 0; render(); $("#orgPanel")?.scrollIntoView({ block: "nearest" }); $("#personForm select")?.focus(); return; }
  if (d.unit && !t.closest("form")) { ORG_UNIT = Number(d.unit); ORG_SEL = ""; render(); $("#orgPanel")?.scrollIntoView({ block: "nearest" }); $("#unitForm input")?.focus(); return; }
  if (t.id === "unitNew") { ORG_UNIT = "new"; ORG_SEL = ""; render(); $("#unitForm input")?.focus(); return; }
  if (t.id === "orgClose") { ORG_SEL = ""; ORG_UNIT = 0; render(); return; }
  if (d.comimport) {
    if (d.comimport === "cancel") { COM_IMP = null; render(); return; }
    const x = COM_IMP; if (!x?.rows) return;
    await comAct(async () => { const r = await db.comImport(x.rows, true, !!x.paid); if (!r.applied) throw new Error(r.errors?.[0]?.msg || "import failed"); COM_IMP = null; }, `اتنقل الدفتر: ${x.res.new} صفقة جديدة و${x.res.update} اتملا فيها الفاضي`);
    return;
  }
  if (d.comv) { COMV = d.comv; COM_DEAL = 0; render(); return; }
  if (d.comdtab) { COM_DTAB = d.comdtab; render(); return; }
  if (d.comdeal != null) { COM_DTAB = "deal"; COM_DEAL = d.comdeal === "new" ? "new" : Number(d.comdeal); COMV = "deals"; render(); window.scrollTo({ top: 0 }); return; }
  if (d.copy) { try { await navigator.clipboard.writeText(d.copy); toast("اتنسخ"); } catch { toast(d.copy); } return; }
  if (d.comfile) { comOpenFile(Number(d.comfile)); return; }
  if (d.comperson != null) { COM_PERSON = COM_PERSON === d.comperson ? "" : d.comperson; render(); return; }
  if (d.comstep) {
    const [id, f] = d.comstep.split("|"), msg = { claim: "اتسجلت المطالبة", sent: "اتسجلت الفاتورة", collected: "اتسجل التحصيل، ونصيب الموظفين اتضاف للمستحقات" }[f];
    if (f === "collected" && !(await ask("الدفعة دي اتحصّلت؟", "نصيب كل موظف منها هيتحسب ويروح للمستحقات مستني اعتمادك.", "أيوه اتحصّلت"))) return;
    await comAct(() => db.comPartStep(Number(id), f, today()), msg); return;
  }
  if (d.compartdel) { if (await ask("تمسح الدفعة دي؟", "", "امسحها", true)) await comAct(() => db.comDropPart(Number(d.compartdel)), "اتمسحت الدفعة"); return; }
  if (d.comsharedel) { await comAct(() => db.comDropShare(Number(d.comsharedel)), "اتشال من الصفقة"); return; }
  if (d.combulk) {
    const ids = [...COM_SEL], k = d.combulk;
    await comAct(async () => { if (k === "approve") await db.comApprove(ids); else await db.comPublish(ids, k === "publish"); COM_SEL.clear(); },
      { approve: "اتعتمدت", publish: "بقت ظاهرة للموظف، وجاله إشعار من غير المبلغ", hide: "اتخفت عن الموظف" }[k]);
    return;
  }
  if (d.posdel) { const k = d.posdel; if (await ask(`تمسح منصب (${posOf(k)?.title})؟`, "محدش في المنصب ده دلوقتي.", "امسحه", true)) await orgAct(() => db.dropOrgPosition(k), "اتمسح المنصب", true); return; }
  if (d.apply) { const k = d.apply; await orgAct(async () => { const n = await db.applyTemplate(k); ORG_DIRTY.delete(k); toast(`اتطبق قالب (${posOf(k)?.title}) على ${n} ${n === 1 ? "حساب" : "حسابات"}`); }, null, true); return; }
  if (d.punch) { punchDo(d.punch); return; }
  if (d.pdev) {
    const [id, status] = d.pdev.split("|"), dv = PDEV?.find((x) => String(x.id) === id);
    if (status === "revoked" && !(await ask(dv?.status === "pending" ? "ترفض الموبايل ده؟" : "توقّف بصمة الموبايل على الموبايل ده؟", `${dv?.name || ""} · ${dv?.label || ""}`, dv?.status === "pending" ? "ارفض" : "وقّفه", true))) return;
    try { await db.punchDeviceSet(Number(id), status); PDEV = await db.punchDevices().catch(() => null); toast(status === "active" ? "اتوافق على الموبايل ووصل للموظف إشعار" : "اتوقف الموبايل"); } catch (e) { toast(errMsg(e), true); }
    render(); return;
  }
  if (d.pphoto) { try { PPHOTO[d.pphoto] = await db.punchPhoto(Number(d.pphoto)); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (d.nopunch) {
    const [code, choice] = d.nopunch.split("|"), who = empName(empBy(code)) || code;
    const Q = { left: [`${who} ساب الشغل؟`, "حسابه هيتقفل على طول ومش هيتحسب في الحضور. مرتب الشهر ده بيفضل، ومن الشهر الجاي مش هيظهر في المرتبات. بياناته بتفضل، ولو رجع علّمه (شغال) تاني من صفحة الموظفين.", "أيوه ساب", true],
      freelance: [`${who} فريلانس؟`, "هيتشال من الحضور والغياب والمرتبات، وحسابه يفضل شغال: يستلم ليدز ويشوف عمولاته ومهامه.", "أيوه فريلانس", false],
      exempt: [`${who} معفى من البصمة؟`, "مش هيتحسب عليه غياب ولا تأخير، وبيفضل في المرتبات عادي.", "أيوه معفى", false] }[choice];
    if (!Q || !(await ask(...Q))) return;
    act(async () => { await db.markNoPunch(code, choice); NOPUNCH = await db.noPunch().catch(() => null); }, { left: "اتعلّم إنه ساب الشغل", freelance: "اتعلّم فريلانس", exempt: "اتعلّم معفى من البصمة" }[choice], true);
    return;
  }
  if (d.devdel) { if (await ask("تشيل الجهاز ده من البوابة؟", d.devdel, "شيله", true)) { try { await db.deviceRemove(d.devdel); DEV = await db.deviceStatus(); toast("اتشال الجهاز"); } catch (e) { toast(errMsg(e), true); } render(); } return; }
  if (d.viewas) { await startView(d.viewas); return; }
  if (t.id === "viewExit") { await stopView(); return; }
  if (d.todoemp) { TODO_EMP = TODO_EMP === d.todoemp ? "" : d.todoemp; TODO_EDIT = 0; render(); return; }
  if (d.todoedit != null) { TODO_EDIT = Number(d.todoedit); render(); if (TODO_EDIT) $(`#todoEdit${TODO_EDIT} [name=title]`)?.focus(); return; }
  if (d.todocancel) { const x = TODO.find((y) => y.id === Number(d.todocancel)); if (x && (await ask("تشيل المهمة دي؟", x.title, "شيلها", true))) await act(() => db.todoCancel(x.id), "اتشالت المهمة"); return; }
  if (t.id === "moreBtn") { $("#moreSheet").showModal(); $("#moreSheet .nav-item")?.focus(); return; }
  if (t.id === "menuBtn") { toggleMenu(); return; }
  if (d.themeSet) { setTheme(d.themeSet); return; }
  if (d.langSet) { if (d.langSet !== LANG) setLang(d.langSet); return; }
  if (d.tip != null) { const box = $("#calTip"); if (box) box.textContent = d.tip; return; }
  if (t.id === "pwToggle") { const i = $("#loginForm [name=password]"), on = i.type === "password"; i.type = on ? "text" : "password"; $("#loginForm [name=password2]").type = i.type; t.setAttribute("aria-pressed", String(on)); t.setAttribute("aria-label", on ? "إخفاء الباسورد" : "إظهار الباسورد"); t.innerHTML = icon(on ? "eye-off" : "eye"); return; }
  if (t.id === "loadComp") { t.disabled = true; t.textContent = "جاري التحميل..."; try { await loadComparison(); } catch (e) { toast(errMsg(e), true); COMP = null; } render(); return; }
  if (t.id === "liveNow") { loadLive(); return; }
  if (t.id === "loadAudit") { try { AUDIT = await db.audit(200); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (t.id === "invCopy") { navigator.clipboard?.writeText($("#invMsg").value).then(() => toast("اتنسخت")); return; }
  if (t.id === "setOffice") {
    t.disabled = true;
    try { const p = await locate(); saveSettings((s) => { s.office = { ...(s.office || {}), lat: p.lat, lng: p.lng, radius: s.office?.radius || 150 }; }); }
    catch (e) { toast(e.message, true); t.disabled = false; }
    return;
  }
  if (d.hirecancel) { HIRE = null; render(); return; }
  if (t.id === "leadAddToggle") { CRM_ADD = !CRM_ADD; render(); if (CRM_ADD) $("#leadAddForm [name=name]")?.focus(); return; }
  if (d.leadlog) { LEAD_LOG = LEAD_LOG === Number(d.leadlog) ? 0 : Number(d.leadlog); render(); $("#leadLogForm [name=result]")?.focus(); return; }
  if (d.lead) {
    const id = Number(d.lead); LEAD = LEAD === id ? 0 : id; render();
    if (LEAD) { LEAD_ACTS = { id, rows: await db.crmActivities(id).catch(() => []) }; render(); }
    return;
  }
  if (d.nx) { const i = t.closest("form")?.next; if (i) i.value = d.nx; return; }
  if (d.assign) { act(() => db.crmAssign(Number(d.assign), d.to), `اتوزع على ${nameOf(d.to)}`); return; }
  if (d.leadclose) { const r = prompt("ليه هتقفل الليد ده؟ (مكرر، رقم غلط، مش مناسب...)"); if (r && r.trim().length >= 3) act(() => db.crmClose(Number(d.leadclose), r.trim()), "اتقفل"); return; }
  if (d.appcv) { downloadCv(d.appcv); return; }
  if (d.rlevel) { RLEVEL = d.rlevel; render(); return; }
  if (t.id === "repPrint") { window.print(); return; }
  if (d.ewk) { EWDAY = d.ewk === "now" ? "" : addDays(EV.week.starts_on, Number(d.ewk)); if (EWDAY && EWDAY >= thisFriday()) EWDAY = ""; await evalLoad(); render(); return; }
  if (d.ereopen) { if (await ask("تفتح الأسبوع ده 48 ساعة؟", "المقيمين هيقدروا يعدلوا تقييماته لحد ما المدة تخلص.", "افتحه")) { try { await db.evalReopen(Number(d.ereopen)); await evalLoad(); render(); toast("الأسبوع اتفتح 48 ساعة"); } catch (e) { toast(errMsg(e), true); } } return; }
  if (d.eremind) { try { const n = await db.evalRemind(Number(d.eremind)); toast(n ? `اتبعت تذكير لـ ${n}` : "كله مخلّص، مفيش حد يتفكّر"); } catch (e) { toast(errMsg(e), true); } return; }
  if (d.rate) {
    const [code, cat, n] = d.rate.split("|"), w = EV.week.id, old = entryOf(code, w, cat), rating = Number(n);
    const note = old?.note || "", next = old?.rating === rating ? null : rating;
    EV.entries = EV.entries.filter((x) => !(x.code === code && x.week === w && x.cat === cat));
    if (next) EV.entries.push({ code, week: w, cat, rating: next, note, at: new Date().toISOString() });
    render();
    try { await db.evalSave(code, w, cat, next, note); } catch (e) { toast(/locked/.test(e.message) ? "الأسبوع اتقفل" : errMsg(e), true); await evalLoad(); render(); }
    return;
  }
  if (d.app) { APP = d.app; render(); window.scrollTo({ top: 0 }); $("#main h2")?.focus?.(); return; }
  if (d.appback) { APP = null; render(); return; }
  if (d.rst) { RF.status = RF.status === d.rst ? "" : d.rst; APP = null; render(); return; }
  if (t.id === "applyCopy") { navigator.clipboard?.writeText(APPLY_URL).then(() => toast("اتنسخ اللينك")); return; }
  if (t.id === "appPrint") { window.print(); return; }
  if (d.apphire) {
    const a = REC.apps.find((x) => x.id === d.apphire);
    HIRE = { id: a.id, name: a.name, position: a.position.replace(/^أخرى: /, ""), auto: a.auto, interview: a.interview, decision: a.decision || "-" };
    APP = null; await go("emp"); $("#empCard")?.scrollIntoView({ block: "start" }); $("#empForm [name=code]")?.focus();
    return;
  }
  if (t.id === "nbCopy") { navigator.clipboard?.writeText(NB_PROMPT).then(() => toast("اتنسخ البرومبت")); return; }
  if (d.watch) { act(() => db.markWatched(ME.code, Number(d.watch)), "اتسجل إنك شفت الفيديو"); return; }
  if (d.quiz) { startQuiz(Number(d.quiz)); return; }
  if (d.quizclose) { if (!QUIZ.result && !(await ask("تلغي الاختبار؟", "المحاولة مش هتتحسب طالما ماسلمتش.", "إلغاء الاختبار", true))) return; clearInterval(quizTimer); QUIZ = null; render(); return; }
  if (d.qzprev) { const text = $(`#qzText${d.qzprev}`).value; PREVIEW = { video: Number(d.qzprev), text, ...parseQuiz(text) }; render(); return; }
  if (d.qzsave) {
    const pv = PREVIEW, q = quizOf(pv.video), v = TR.videos.find((x) => x.id === pv.video);
    act(async () => { await db.saveQuiz(pv.video, { questions: pv.questions, pass: q?.pass || 70, attempts: q?.attempts || 2, minutes: q?.minutes || Math.max(5, pv.questions.length * 1.5 | 0) }); if (pv.summary && !v.summary) await db.updateVideo(pv.video, { summary: pv.summary }); PREVIEW = null; }, "اتحفظ الاختبار");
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
  if (d.mdec) { const note = document.querySelector(`[data-mnote="${d.mdec}"]`)?.value || ""; act(async () => { await db.decideMeeting(Number(d.mdec), d.s, note); LIVE = null; }, d.s === "معتمد" ? "اتعتمد الاجتماع" : "اترفض الاجتماع"); return; }
  if (d.chkdel) { act(() => db.deleteCheckin(Number(d.chkdel)), "اتلغى التسجيل"); return; }
  if (d.mymdel) { act(() => db.deleteMeeting(Number(d.mymdel)), "اتسحب الاجتماع"); return; }
  if (d.poldel) { if (await ask("تحذف البند ده من اللائحة؟", "الجزاءات اللي اتسجلت عليه قبل كده هتفضل موجودة.", "حذف", true)) act(() => db.deletePolicy(Number(d.poldel)), "اتحذف البند"); return; }
  if (d.emp) { dailyEmp = d.emp; tab = "daily"; render(); return; }
  if (d.payf) { payFilter = d.payf; render(); return; }
  if (t.id === "diag") {
    const box = $("#diagOut"); box.textContent = "جاري الفحص...";
    const rows = await db.diagnose(S.meta.month);
    let g = GLITCH; try { g ||= JSON.parse(sessionStorage.getItem("hr-glitch") || "null"); } catch { /* storage blocked */ }
    if (g) rows.push(["أول تحميل كان ناقص", JSON.stringify(g).slice(0, 1500)]);
    rows.push(["طلبات وصلت من غير تسجيل الدخول واتعادت", String(db.GLITCH_N)]);
    rows.push(["التوظيف في الصفحة", REC ? `${REC.apps.length} طلب، الجداول ${db.recruitReady ? "ظاهرة" : "مش ظاهرة"}` : "مش محمّل"]);
    rows.push(["محمّل في الصفحة", `موظفين ${S.employees.length}، أكواد ليها بصمات ${Object.keys(S.punches).length}، آخر يوم ${LAST || "-"}، الشهور ${MONTHS.join(",") || "-"}`]);
    box.innerHTML = `<div class="tbl flat"><table><tbody>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td class="wrap" dir="auto">${esc(v)}</td></tr>`).join("")}</tbody></table></div>`;
    return;
  }
  if (t.id === "refresh") { closeMenu(); LAST = await db.lastPunchDay().catch(() => LAST); await refresh(); toast("البيانات اتحدثت"); return; }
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
  const ym = S?.meta.month;
  if (t.id === "exportSum") { saveCsv(`ملخص-الحضور-${ym}.csv`, [["الكود", "الاسم", "أيام العمل", "حضور", "غياب", "إجازات", "مرات التأخير", "دقائق التأخير", "انصراف مبكر", "بصمة ناقصة", "ساعات الأذونات", "اجتماعات", "الالتزام %", "أيام الخصم"], ...staff().map((e) => { const s = E.summary(e, ym); return [e.code, empName(e), s.req, s.pres, s.abs, s.lv, s.latec, s.latem, s.earlyc, s.miss, n2(s.permH), s.meetC, s.commit == null ? "" : Math.round(s.commit * 100), n2(s.ddays)]; })]); return; }
  if (t.id === "exportDaily") { const e = empBy(dailyEmp), s = E.summary(e, ym); saveCsv(`حضور-${e.code}-${ym}.csv`, [["التاريخ", "اليوم", "أول بصمة", "آخر بصمة", "تأخير", "انصراف مبكر", "الحالة", "الخصم"], ...s.rows.map((r) => [r.d, DAYS[r.w], fmtMin(r.pin), fmtMin(r.pout), r.nlate ?? "", r.nearly ?? "", r.status, r.fin])]); return; }
  if (t.id === "exportPay") { saveCsv(`مرتبات-${ym}.csv`, [["الكود", "الاسم", "الاسم بالكامل", "الوظيفة", "الراتب", "عمولات", "مردودات", "منح النظام", "الاستحقاقات", "أيام الخصم", "خصم التأخير", "إدارية", "خصم أيام", "لائحة", "سلف", "جزاءات النظام", "الاستقطاعات", "الصافي", "طريقة الصرف", "رقم الحساب", "ملاحظة"], ...payRows(ym).map((r) => [r.e.code, empName(r.e), r.e.fullName, r.e.job, r.sal, N0(r.p.commission), N0(r.p.ret), Math.round(r.bonus), Math.round(r.earn), n2(r.days), Math.round(r.late), N0(r.p.adminDed), N0(r.p.daysDed), N0(r.p.regDed), N0(r.p.advance), Math.round(r.pen), Math.round(r.ded), r.rnd, r.method === "bank" ? "بنك" : "نقدي", r.e.account, r.p.note || ""])]); return; }
  if (t.id === "exportBank") { const b = payRows(ym).filter((r) => r.method === "bank" && r.rnd > 0); saveCsv(`تحويل-بنكي-${ym}.csv`, [["م", "الاسم", "رقم الحساب", "المبلغ"], ...b.map((r, i) => [i + 1, r.e.fullName || empName(r.e), r.e.account, r.rnd]), ["", "الإجمالي", "", b.reduce((a, r) => a + r.rnd, 0)]]); return; }
  if (t.id === "exportCash") { const c = payRows(ym).filter((r) => r.method === "cash" && r.rnd > 0); saveCsv(`صرف-نقدي-${ym}.csv`, [["م", "الكود", "الاسم", "المبلغ", "التوقيع"], ...c.map((r, i) => [i + 1, r.e.code, empName(r.e), r.rnd, ""]), ["", "", "الإجمالي", c.reduce((a, r) => a + r.rnd, 0), ""]]); return; }
});

document.addEventListener("change", async (ev) => {
  const t = ev.target, d = t.dataset; const picked = "monthPick" in d;
  if (busy && t.id !== "month" && !picked) return;
  if (t.id === "month" || picked) { refresh(t.value); return; }
  if (d.assignsel && t.value) { const to = t.value; act(() => db.crmAssign(Number(d.assignsel), to), `اتوزع على ${nameOf(to)}`); return; }
  if (t.id === "comImpFile") { const f = t.files[0]; t.value = ""; if (f) await comImportFile(f); return; }
  if (t.id === "comImpPaid") { if (COM_IMP) COM_IMP.paid = t.checked; return; }
  if (t.id === "comStatus") { COMF.status = t.value; render(); return; }
  if (d.compick) { t.checked ? COM_SEL.add(Number(d.compick)) : COM_SEL.delete(Number(d.compick)); render(); return; }
  if (d.comsharepct) { await comAct(() => db.comSetShare(Number(d.comsharepct), t.value), "اتغيرت النسبة"); return; }
  if (t.id === "comShow") { await comAct(() => db.comSaveSettings({ show: t.checked }), t.checked ? "العمولات المعلّمة (ظاهرة) بقت ظاهرة للموظفين" : "كل العمولات اتخفت عن الموظفين"); return; }
  if (d.comroletitle) { if (t.value.trim()) await comAct(() => db.comSaveRole(d.comroletitle, { title: t.value.trim() }), "اتحفظ"); return; }
  if (d.comrolepct) { await comAct(() => db.comSaveRole(d.comrolepct, { pct: Number(t.value) }), "اتحفظت النسبة. بتتطبق على اللي هيتضافوا من دلوقتي"); return; }
  if (d.comroleon) { await comAct(() => db.comSaveRole(d.comroleon, { active: t.checked }), "اتحفظ"); return; }
  if (d.comaccess) {
    const [uid, k] = d.comaccess.split("|"), p = COM.people.find((x) => x.user === uid); if (!p) return;
    const next = { shares: !!p.shares, parts: !!p.parts, [k]: t.checked };
    await comAct(() => db.comAccess(uid, next.shares, next.parts), t.checked ? `${p.name} بقى يشوف ${k === "shares" ? "نصيب الموظفين" : "المطالبة والدفعات"}` : `اتقفل على ${p.name}`); return;
  }
  if (d.comgrant) {
    const [uid, r] = d.comgrant.split("|"), on = t.checked, who = COM.people.find((p) => p.user === uid)?.name || "";
    if (on && !(await ask(`تدي ${who} صلاحية (${r === "commissions" ? "مسؤول العمولات" : "يشوف العمولات"})؟`, r === "commissions" ? "هيقدر يشوف ويعدل كل العمولات ويدي الصلاحية لغيره." : "هيقدر يشوف كل العمولات من غير تعديل.", "أيوه"))) { render(); return; }
    await comAct(() => db.comGrant(uid, r, on), on ? "اتضافت الصلاحية" : "اتشالت الصلاحية"); return;
  }
  if (t.id === "crmOwner" || t.id === "crmStage") { CRMF[t.id === "crmOwner" ? "owner" : "stage"] = t.value; render(); return; }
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
    ORG_DIRTY.add(key);
    await orgAct(() => db.savePosition(key, f), "اتحفظ القالب. دوس (طبّق) عشان يوصل للي في المنصب ده");
    return;
  }
  if (d.todo) { const id = Number(d.todo), on = t.checked; let next = null; await act(async () => { next = await db.todoSet(id, on); }, () => (!on ? "رجعت مفتوحة" : next ? "برافو. ودي مهمة متكررة، فرجعت بميعادها الجاي" : "برافو، اتعلّمت إنها خلصت")); return; }
  if (t.id === "dailyEmp") { dailyEmp = t.value; render(); return; }
  if (t.id === "dailyFilter") { dailyFilter = t.value; render(); return; }
  if (t.id === "empFilter") { empFilter = t.value; render(); return; }
  if (d.enote) {
    const [code, cat] = d.enote.split("|"), w = EV.week.id, x = entryOf(code, w, cat); if (!x) return;
    x.note = t.value.trim();
    try { await db.evalSave(code, w, cat, x.rating, x.note); toast("اتحفظت الملاحظة"); } catch (e) { toast(errMsg(e), true); }
    return;
  }
  if (d.asg) { const [u, team, cat] = d.asg.split("|"); try { await db.setAssignment(u, Number(team), cat, t.checked); await evalLoad(); render(); toast("اتحفظ"); } catch (e) { toast(errMsg(e), true); render(); } return; }
  if (t.id === "evalVisible") { saveSettings((s) => { s.evalToEmployee = t.checked; }); return; }
  if (t.id === "repTeam") { RTEAM = t.value; render(); return; }
  if (t.id === "rfStatus") { RF.status = t.value; render(); return; }
  if (t.id === "rfPos") { RF.position = t.value; render(); return; }
  if (t.id === "rfSort") { RF.sort = t.value; render(); return; }
  if (t.id === "appSt") { act(() => db.appStatus(t.dataset.id, t.value), "اتنقل الطلب"); return; }
  if (t.form?.id === "intForm") { const tot = CRITERIA.reduce((s, _, i) => s + (Number(t.form[`s${i}`].value) || 0), 0); $("#intTotal").textContent = tot; return; }
  if (d.pos) { const v = t.type === "checkbox" ? t.checked : t.value.trim(); if (d.f === "title" && v.length < 2) { toast("اسم الوظيفة قصير", true); render(); return; } act(() => db.updatePosition(Number(d.pos), { [d.f]: v }), "اتحفظ"); return; }
  if (t.id === "payFilter") { payFilter = t.value; render(); return; }
  if (t.id === "reqFilter") { reqFilter = t.value; render(); return; }
  if (t.id === "imp" && t.files[0]) { importFile(t.files[0]); return; }
  if (d.e) {
    const v = t.type === "checkbox" ? t.checked : d.f === "salary" ? N0(t.value) : d.f === "teamId" || d.f === "off" ? (t.value === "" ? "" : Number(t.value)) : t.value.trim();
    act(async () => { await db.updateEmployee(d.e, d.f, v); if (d.f === "account" && v) await db.updateEmployee(d.e, "pay", "bank"); }, "اتحفظ");
    return;
  }
  if (d.pay) { act(() => db.setPayroll(S.meta.month, d.pay, d.f, d.f === "note" ? t.value : t.value === "" ? "" : Number(t.value)), "اتحفظ"); return; }
  if (d.ov != null) { const o = S.overrides[d.ov] || {}; const [code, day] = d.ov.split("|"); act(() => db.setOverride(code, day, t.value === "" ? "" : Number(t.value), o.note), "اتحفظ"); return; }
  if (d.ovn != null) { const o = S.overrides[d.ovn] || {}; const [code, day] = d.ovn.split("|"); act(() => db.setOverride(code, day, o.ded ?? "", t.value), "اتحفظ"); return; }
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
  if (t.form?.id === "quizForm" && QUIZ && !QUIZ.result) { QUIZ.answers[Number(t.name.slice(1))] = Number(t.value); const n = t.form.querySelector(".row .note"); if (n) n.textContent = `${Object.keys(QUIZ.answers).length} من ${QUIZ.data.questions.length} متجاوب`; return; }
  if (d.vid) { const v = t.type === "checkbox" ? t.checked : d.f === "period_n" ? Math.max(1, Number(t.value) || 1) : t.value.trim() || null; if (d.f === "title" && !v) { toast("الفيديو لازم يكون ليه اسم", true); render(); return; } act(() => db.updateVideo(Number(d.vid), { [d.f]: v }), "اتحفظ"); return; }
  if (d.qz) { const q = quizOf(Number(d.qz)); act(() => db.saveQuiz(q.video, { ...q, [d.f]: Number(t.value) }), "اتحفظ"); return; }
  if (d.mstat) { act(() => db.updateMeeting(Number(d.mstat), "status", t.value), "اتحفظ"); return; }
  if (d.team) { act(() => db.updateTeam(Number(d.team), { [d.f]: t.value }), "اتحفظ"); return; }
  if (d.user && d.f === "code") { act(() => db.updateUser(d.user, { code: t.value }), "اتحفظ"); return; }
  if (d.user && d.role) { const u = S.users.find((x) => x.id === d.user); const roles = new Set(u.roles); t.checked ? roles.add(d.role) : roles.delete(d.role); act(() => db.updateUser(d.user, { roles: [...roles] }), "اتحفظ"); return; }
  if (d.sflag) { saveSettings((s) => { s[d.sflag] = t.checked; }); return; }
  if (d.bstart !== undefined) {
    const end = document.querySelector(`[data-bend="${d.bstart}"]`);
    if (end && !end.value && t.value) { const m = toMin(t.value) + (N0(E.st.breakMin) || 30); end.value = `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }
    return;
  }
  if (d.notify) {
    const cur = NOTIFY || { prayer: true, break: true };
    try { await db.myNotifySet(d.notify === "prayer" ? t.checked : cur.prayer, d.notify === "break" ? t.checked : cur.break); NOTIFY = { ...cur, [d.notify]: t.checked }; toast("اتحفظ"); }
    catch (e) { toast(errMsg(e), true); }
    render(); return;
  }
  if (d.religion) {
    try { await db.profileReligionSet(d.religion, t.value || null); PSTAT = await db.profilesStatus().catch(() => PSTAT); await profileOpen(d.religion); toast("اتحفظت الديانة"); }
    catch (e) { toast(errMsg(e), true); }
    render(); return;
  }
  if (d.s) { saveSettings((s) => { s[d.s] = t.type === "time" ? t.value : Number(t.value); }); return; }
  if (d.wk != null) { const i = Number(d.wk); saveSettings((s) => { s.weekend = t.checked ? [...new Set([...s.weekend, i])] : s.weekend.filter((x) => x !== i); }); return; }
  if (d.tier) { saveSettings((s) => { s[d.tier][Number(d.i)][Number(d.j)] = Number(t.value); s[d.tier].sort((a, b) => a[0] - b[0]); }); return; }
});

document.addEventListener("submit", async (ev) => {
  if (ev.target.method === "dialog") return; // the confirm dialog closes itself with the button's value
  ev.preventDefault(); if (busy) return;
  const f = ev.target, v = Object.fromEntries(new FormData(f));
  if (f.id === "loginForm") return login(v);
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
  if (f.id === "devForm") { try { await db.deviceAdd(v.serial.trim(), v.name.trim()); DEV = await db.deviceStatus(); toast("اتسجل الجهاز. ركّب البرنامج على كمبيوتر المكتب بنفس الرقم"); } catch (e) { toast(errMsg(e), true); } render(); return; }
  if (f.id === "personForm") {
    const code = f.dataset.code, p = ORG.people.find((x) => x.code === code), oldUnit = unitById(p.unit);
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
    const u = S.users.find((x) => x.id === v.user); if (!u) return;
    if (!(await ask(`تخلّي ${nameOf(u.code) || u.name} مسؤول العمولات؟`, "دي خطوة مرة واحدة. بعدها انت مش هتقدر تغيّرها ولا تشوف العمولات.", "أيوه"))) return;
    return act(() => db.comGrant(u.id, "commissions", true), `بقى ${nameOf(u.code) || u.name} مسؤول العمولات`);
  }
  if (f.id === "comDealForm") {
    const id = Number(f.dataset.deal) || 0, fields = { ...v, rate: Number(v.rate) / 100, contract: v.contract || (v.status === "contract" ? today() : ""), vatIncl: !!v.vatIncl, whtOn: !!v.whtOn, adminFee: Number(v.fee || 0) };
    delete fields.fee;
    const proj = (CRM?.projects || []).find((p) => p.name === v.project.trim());
    if (proj) { fields.projectId = proj.id; if (!v.developer) fields.developer = proj.developer; } else fields.projectId = "";
    let nid = id;
    await comAct(async () => { nid = await db.comSaveDeal(id, fields); }, id ? "اتحفظت الصفقة" : "اتسجلت الصفقة. ضيف الموظفين والدفعات تحت");
    if (!id && nid) { COM_DEAL = nid; COM_DTAB = COM.me.shares ? "shares" : "deal"; render(); }
    return;
  }
  if (f.id === "comShareForm") {
    const pct = v.pct || COM.roles.find((r) => r.key === v.role)?.pct;
    return comAct(() => db.comAddShare(Number(f.dataset.deal), v.code, v.role, pct), `اتضاف ${comName(v.code)}`);
  }
  if (f.id === "comPartForm") { const dd = comDeal(f.dataset.deal); return comAct(() => db.comAddPart(Number(f.dataset.deal), { ...v, type: dd.vatIncl ? "G" : "N", wht: dd.whtOn }), "اتضافت الدفعة"); }
  if (f.id === "comFileForm") { if (!v.file?.size) return; if (v.file.size > 5242880) { toast("الملف أكبر من 5 ميجا", true); return; } return comAct(() => db.comFileAdd(Number(f.dataset.deal), v.slot, v.file), "اترفع المستند"); }
  if (f.id === "comCancelForm") { if (!(await ask("تلغي الصفقة دي؟", "مفيش رجوع بعد الإلغاء.", "ألغيها", true))) return; return comAct(() => db.comCancel(Number(f.dataset.deal), v.reason.trim()), "الصفقة اتلغت"); }
  if (f.id === "comPayForm") {
    const ids = [...COM_SEL];
    return comAct(async () => { await db.comPay(ids, v.date, v.method, v.ref.trim()); COM_SEL.clear(); }, "اتسجل الصرف، والموظف هيشوفها اتصرفت لو ظاهرة له");
  }
  if (f.id === "comUnpayForm") { if (!(await ask("تلغي تسجيل الصرفية دي؟", "البنود هترجع معتمدة ومستنية صرف.", "ألغي التسجيل", true))) return; return comAct(() => db.comUnpay(Number(v.id), v.reason.trim()), "اتلغى التسجيل"); }
  if (f.id === "comSetForm") return comAct(() => db.comSaveSettings({ vat: Number(v.vat) / 100, wht: Number(v.wht) / 100, fee_low: Number(v.feeLow) / 100, fee_high: Number(v.feeHigh) / 100 }), "اتحفظت الضرايب والمصاريف");
  if (f.id === "comRoleForm") {
    const key = "r_" + Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 8).padEnd(4, "x");
    return comAct(() => db.comAddRole(key, v.title.trim(), v.pct, COM.roles.length + 1), "اتضاف الدور");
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
      if (!id) { const nid = await db.addUnit(v.name.trim(), v.parent, v.kind); if (v.head) await db.updateTeam(nid, { manager: v.head }); ORG_UNIT = 0; }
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
    return act(async () => { await db.todoAdd(code, v.title.trim(), "", v.due, v.priority, v.repeat); if (f.id === "todoTeamForm") TODO_EMP = code; }, f.id === "todoForm" ? "اتضافت المهمة" : `اتبعتت المهمة لـ ${nameOf(code)}`);
  }
  if (f.dataset.todoform) { const id = Number(f.dataset.todoform); return act(async () => { await db.todoEdit(id, v); TODO_EDIT = 0; }, "اتحفظ التعديل"); }
  if (f.id === "actForm") {
    if (!N0(v.days) && !N0(v.amount) && v.kind !== "warning") { toast("حدد عدد أيام أو مبلغ", true); return; }
    act(() => db.proposeAction(v), R.admin ? "اتسجل ووصل للموظف" : "اتبعت لمدير النظام يعتمده"); return;
  }
  if (f.id === "polForm") { act(() => db.addPolicy({ ref: v.ref || null, category: v.category || null, title: v.title.trim(), body: v.body || null, steps: parseSteps(v.steps), sort: S.policy.length + 1 }), "اتضاف البند"); return; }
  if (f.id === "invForm") {
    const roles = ROLES.map(([r]) => r).filter((r) => v[`role_${r}`]);
    try { const token = await db.createInvite(v.code, roles); INVITE = { code: v.code, token }; await refresh(); } catch (e) { toast(errMsg(e), true); }
    return;
  }
  if (f.id === "myReqForm") {
    if (!v.type.startsWith("إجازة") && dur(v.tFrom, v.tTo) <= 0) { toast("الإذن محتاج ساعة بداية ونهاية", true); return; }
    act(() => db.addRequest({ ...v, code: ME.code }), "اتبعت الطلب لمدير فريقك"); return;
  }
  if (f.id === "permForm") {
    if (!v.type.startsWith("إجازة") && dur(v.tFrom, v.tTo) <= 0) { toast("الإذن محتاج ساعة بداية ونهاية", true); return; }
    act(() => db.addRequest(v), "اتسجل"); return;
  }
  if (f.id === "meetForm") { if (dur(v.tFrom, v.tTo) <= 0) { toast("ميعاد النهاية لازم يكون بعد البداية", true); return; } act(() => db.addMeeting(v), "اتسجل الاجتماع"); return; }
  if (f.id === "empForm") {
    const code = v.code.trim(), fresh = v.experience === "fresh";
    if (S.employees.some((e) => e.code === code)) { toast("الكود ده موجود لموظف تاني", true); f.code.focus(); return; }
    if (fresh && !db.trainingReady) { toast("شغّل neon/003_training.sql الأول عشان التدريب يشتغل", true); return; }
    act(async () => {
      await db.addEmployee(code, v.name.trim(), v.teamId, { hireDate: v.hireDate, experience: v.experience, job: v.job?.trim() });
      if (fresh) await db.startTraining(code, v.hireDate, v.days, v.every, v.mentor, v.goals);
      if (v.app) { await db.hireApplication(v.app, code); HIRE = null; }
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
    act(async () => { await db.crmAdd(v); CRM_ADD = false; }, v.owner ? `اتضاف واتوزع على ${nameOf(v.owner)}` : (R.admin || R.leads_assign) && !v.owner && tab === "crm" ? "اتضاف ومستني التوزيع" : "اتضاف العميل"); return;
  }
  if (f.id === "leadLogForm") {
    const next = v.next ? cairoTime(v.next.slice(0, 10), v.next.slice(11, 16)).toISOString() : null;
    // on a rule error keep the form as typed: just say what to fix
    try {
      busy = true; const r = await db.crmLog(Number(f.dataset.id), v.kind, v.result, v.note.trim(), next); busy = false;
      LEAD_LOG = 0; if (LEAD === Number(f.dataset.id)) LEAD = 0;
      toast(r?.verified === false ? "اتسجلت، بس مفيش تسجيل تواجد في وقت الزيارة. مديرك هيوصله تنبيه." : "اتسجلت المتابعة", r?.verified === false);
      await refresh();
    } catch (e) { busy = false; toast(errMsg(e), true); }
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
  if (f.id === "posForm") { act(() => db.addPosition(v.title.trim(), REC.positions.length + 1), "اتضافت الوظيفة"); return; }
  if (f.id === "planForm") { act(() => db.startTraining(v.code, v.start, v.days, v.every, v.mentor, v.goals), "بدأت فترة التدريب"); return; }
  if (f.id.startsWith("surveyForm")) {
    const { plan, n, side } = f.dataset;
    act(() => db.submitSurvey(Number(plan), Number(n), side, v), side === "self" ? "اتبعت الاستبيان، شكرًا" : "اتسجل التقييم ووصل للمتدرب");
    return;
  }
  if (f.id.startsWith("decForm")) {
    const label = { passed: "تثبيت الموظف بعد التدريب", extend: `مد التدريب ${v.extend} يوم`, ended: "إنهاء التدريب" }[v.status];
    if (await ask(`${label}؟`, `${nameOf(TR.plans.find((p) => p.id === Number(f.dataset.plan))?.code)} هيوصله إشعار بالقرار والسبب.`, "تأكيد", v.status === "ended")) act(() => db.decideTraining(Number(f.dataset.plan), v.status, v.note, v.extend), "اتسجل القرار");
    return;
  }
  if (f.id === "vidForm") { act(() => db.addVideo({ title: v.title.trim(), drive_url: v.drive.trim(), notebooklm_url: v.notebook.trim() || null, period_n: Number(v.period) || 1, sort: TR.videos.length + 1 }), "اتضاف الفيديو"); return; }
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
  const p = S.policy.find((x) => String(x.id) === String(v.policyId));
  if (p && !form.reason.value) form.reason.value = `مخالفة بند ${p.ref ? p.ref + ": " : ""}${p.title}`;
}

// one check-in; a client meeting also files a pending meeting for the manager
async function checkIn(v) {
  if (VIEW) { toast(db.READ_ONLY_MSG, true); return; }
  const btn = $("#checkBtn"); btn.disabled = true; btn.textContent = "بحدد موقعك...";
  let pos = null;
  try { pos = await locate(); } catch (e) { if (!(await ask("مقدرتش أحدد موقعك", `${e.message}. تحب تسجل من غير موقع؟`, "سجل من غير موقع"))) { btn.disabled = false; btn.textContent = "سجل موقعي دلوقتي"; return; } }
  try {
    let meetingId = null;
    if (v.kind === "meeting" && v.client.trim()) {
      const from = nowHM(), to = v.tTo && v.tTo > from ? v.tTo : fmtMin(Math.min(23 * 60 + 59, toMin(from) + 60));
      meetingId = await db.addMeeting({ code: ME.code, date: today(), tFrom: from, tTo: to, kind: MEET_KINDS[0], client: v.client, phone: v.phone, project: v.project,
        place: v.place, source: v.source, result: v.result, note: v.note, status: "قيد المراجعة", ...(pos || {}) });
    }
    await db.addCheckin({ code: ME.code, kind: v.kind, place: v.place, note: v.note, meetingId, ...(pos || {}) });
    toast(meetingId ? "اتسجل تواجدك والاجتماع راح لمديرك" : `اتسجل تواجدك${pos ? "" : " (من غير موقع)"}`);
    await refresh();
  } catch (e) { toast(errMsg(e), true); btn.disabled = false; btn.textContent = "سجل موقعي دلوقتي"; }
}

async function login(v) {
  const btn = $("#loginBtn"), err = $("#loginErr"), label = btn.textContent;
  err.textContent = "";
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) { err.textContent = "اكتب إيميل صحيح."; $("#loginForm [name=email]").focus(); return; }
  if (v.password.length < 8) { err.textContent = "الباسورد لازم يكون 8 حروف أو أكتر."; $("#loginForm [name=password]").focus(); return; }
  if (v.mode === "signup" && v.password !== v.password2) { err.textContent = "الباسورد والتأكيد مش زي بعض. اكتبهم تاني."; $("#loginForm [name=password2]").value = ""; $("#loginForm [name=password2]").focus(); return; }
  btn.disabled = true; btn.textContent = "لحظة...";
  try {
    if (v.mode === "signup") { await db.signUp(v.email.trim(), v.password, v.name?.trim() || ""); }
    await db.signIn(v.email.trim(), v.password);
    location.reload();
  } catch (e) {
    err.textContent = v.mode === "signup" ? `مقدرتش أعمل الحساب: ${e.message || e}` : "الإيميل أو الباسورد غلط. جرب تاني.";
  } finally { btn.disabled = false; btn.textContent = label; }
}
document.addEventListener("input", (ev) => {
  if (ev.target.id === "comQ") { COMF.q = ev.target.value; const pos = ev.target.selectionStart; render(); const el = $("#comQ"); el.focus(); el.setSelectionRange(pos, pos); return; }
  if (ev.target.id === "crmQ") { CRMF.q = ev.target.value; const pos = ev.target.selectionStart; render(); const el = $("#crmQ"); el.focus(); el.setSelectionRange(pos, pos); return; }
  if (ev.target.id === "rfQ") { RF.q = ev.target.value; const pos = ev.target.selectionStart; render(); const el = $("#rfQ"); el.focus(); el.setSelectionRange(pos, pos); return; }
  if (ev.target.name === "mode") {
    const signup = ev.target.value === "signup";
    $("#nameRow").hidden = !signup; $("#pwHint").hidden = !signup; $("#pw2Row").hidden = !signup; $("#loginForm [name=password2]").required = signup;
    $("#loginBtn").textContent = signup ? "إنشاء الحساب" : "دخول";
    $("#loginForm [name=password]").autocomplete = signup ? "new-password" : "current-password";
  }
});

// header menu: theme, refresh, sign out
function toggleMenu(force) {
  const pop = $("#menuPop"), b = $("#menuBtn"), open = force ?? pop.hidden;
  pop.hidden = !open; b.setAttribute("aria-expanded", String(open));
  if (open) { syncTheme(); pop.querySelector("button")?.focus(); }
}
const closeMenu = () => { if (!$("#menuPop").hidden) toggleMenu(false); };
function setTheme(t) {
  try { if (t === "auto") localStorage.removeItem("hr-theme"); else localStorage.setItem("hr-theme", t); } catch { /* storage blocked: applies for this visit only */ }
  if (t === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  syncTheme();
}
function syncTheme() { const cur = document.documentElement.dataset.theme || "auto"; document.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === cur))); document.querySelectorAll("[data-lang-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.langSet === LANG))); }
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !$("#menuPop").hidden) { toggleMenu(false); $("#menuBtn").focus(); } });
document.addEventListener("click", (ev) => { if (!ev.target.closest(".menu")) closeMenu(); });
$("#moreSheet").addEventListener("click", (ev) => { if (ev.target === ev.currentTarget) ev.currentTarget.close(); });


async function importFile(file) {
  const msg = $("#impMsg");
  let res;
  try { res = await readExport(file); } catch (e) { msg.textContent = e.message === "ole" ? "الملف ده بصيغة Excel أحدث. افتحه واحفظه CSV وارفعه تاني." : "مقدرتش أقرا الملف."; return; }
  if (!res.punches.length) { msg.textContent = "مفيش بصمات في الملف."; return; }
  const known = new Set(S.employees.map((e) => e.code));
  const newCodes = Object.keys(res.names).filter((c) => !known.has(c));
  try {
    busy = true;
    await db.addPunches(res.punches, (n, all) => (msg.textContent = `جاري الرفع ${n} من ${all}...`));
    if (R.admin) for (const c of newCodes) { const nm = res.names[c]; await db.addEmployee(c, nm && nm !== c ? nm : `موظف ${c}`, ""); }
    busy = false;
    MONTHS = await db.months().catch(() => MONTHS); LAST = await db.lastPunchDay().catch(() => LAST);
    const target = res.punches.map((p) => p[1].slice(0, 7)).sort().pop();
    toast(`اترفع ${res.punches.length} بصمة.${newCodes.length ? ` فيه ${newCodes.length} كود جديد${R.admin ? " اتضاف للموظفين" : "، مدير النظام هيضيفهم"}.` : ""}`);
    await refresh(target);
  } catch (e) { busy = false; msg.textContent = errMsg(e); }
}

startTranslation();
boot();

// Keeps the versioned files on the phone so the next visit opens fast (sw.js). Failure just means no speed-up.
if ("serviceWorker" in navigator) window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); }, { once: true });
