// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612231717";
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612231717";
import { LANG, LOCALE, setLang, startTranslation, tr, loadEnglish } from "../i18n.js?v=202612231717";
import { prayerTimes, PRAYER_NAMES } from "../prayer.js?v=202612231717";
import { ST } from "../state.js";
import { N0, TABS, bdayKey, breakActive, brkStateText, canDecide, canDecideMeet, empBy, empName, entryOf, esc, fmtMin, icon, n2, nowMin, prayStateText, prayerActive, prayersToday, quizOf, stepText, thisFriday, to12, today } from "../core.js";
import { actValue, checkKind, empty, evalScope, fmtDate, fmtTs, fold, has, kindPill, membersOf, money, myEvalCard, myPlan, planStats, respOf, thread } from "./common.js";
import { isOwner, ownerHome } from "./owner.js";
import { isLate, sortTodo, todoForm, todoList, todoMine } from "./shared-home-tasks.js";

const WANT_PUNCH = new URLSearchParams(location.search).has("punch");

// ---------------------------------------------------------------- employee home
// status -> heatmap tone
const tone = (st) => /حاضر|مهمة|معفى/.test(st) ? "ok" : /تأخير|انصراف|ناقصة/.test(st) ? "warn" : st === "غياب" ? "bad" : st === "إجازة" ? "info" : "";
function monthCal(e, ym) {
  const rows = ST.E.summary(e, ym).rows, first = rows[0].w, td = today();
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
function breakCard() {
  if (!breakActive()) return "";
  return `<div class="card"><h2>${icon("clock")}البريك</h2>
    <p>فريقك: <b>${esc(ST.BRK_ME.team)}</b>. بريكك من <b class="tabnum">${to12(toMin(ST.BRK_ME.start))}</b> لـ <b class="tabnum">${to12(toMin(ST.BRK_ME.end))}</b>
      <span class="pill p-acc" data-brkstate>${brkStateText()}</span></p>
    <label class="row" for="ntBreak"><input id="ntBreak" type="checkbox" data-notify="break"${ST.NOTIFY?.break === false ? "" : " checked"}> نبّهني عند بداية البريك ونهايته</label></div>`;
}
function prayerCard() {
  if (!prayerActive()) return "";
  const list = prayersToday(empBy(ST.ME.code)), n = nowMin(), len = N0(ST.E.st.prayerMin) || 15;
  return `<div class="card"><h2>${icon("clock")}الصلاة</h2>
    ${list.length ? `<div class="row">${list.map((p) => `<span class="pill ${p.at + len <= n ? "p-mute" : "p-acc"}">${PRAYER_NAMES[p.k]} <b class="tabnum">${to12(p.at)}</b></span>`).join(" ")}</div>
      <p class="note" data-praystate>${prayStateText()}</p>` : '<p class="note">مفيش صلاة جوه ساعات شغلك النهارده.</p>'}
    <p class="note">مدة الصلاة ${len} دقيقة، ومحسوبة من وقت الشغل ومش بتأثر على بصمتك.</p>
    <label class="row" for="ntPrayer"><input id="ntPrayer" type="checkbox" data-notify="prayer"${ST.NOTIFY?.prayer === false ? "" : " checked"}> ذكّرني بمواعيد الصلاة</label></div>`;
}

// Alerts on the phone when the portal is closed (step 3). Shown to people who have a break or prayer alert.
function phoneAlertsCard() {
  if (ST.VIEW || !ST.ME?.code || !ST.PUSH || ST.PUSH === "unsupported" || !(breakActive() || prayerActive())) return "";
  const body = {
    on: `<p>التنبيهات شغالة على الموبايل ده. هتوصلك حتى لو البوابة مقفولة.</p>
      <div class="row"><button type="button" class="btn" data-push="test"${ST.PUSHBUSY ? " disabled" : ""}>${icon("bell")}جرّب تنبيه</button><button type="button" class="btn" data-push="off"${ST.PUSHBUSY ? " disabled" : ""}>إيقاف</button></div>`,
    off: `<p>فعّل التنبيهات عشان البريك والصلاة توصلك على الموبايل حتى لو البوابة مقفولة. هيطلب منك المتصفح الإذن.</p>
      <div class="row"><button type="button" class="btn primary" data-push="on"${ST.PUSHBUSY ? " disabled" : ""}>${icon("bell")}فعّل التنبيهات</button></div>`,
    denied: `<p class="note">التنبيهات مقفولة من إعدادات المتصفح للموقع ده. افتح إعدادات الموقع، اسمح بالإشعارات، وارجع جرّب تاني.</p>`,
    install: `<p>على الأيفون لازم تضيف البوابة لشاشة الرئيسية الأول: دوس زرار المشاركة، اختار (إضافة إلى الشاشة الرئيسية)، افتح البوابة من الأيقونة الجديدة، وبعدين فعّل التنبيهات من هنا.</p>`,
  }[ST.PUSH];
  return body ? `<div class="card"><h2>${icon("bell")}تنبيهات الجهاز</h2>${body}</div>` : "";
}
function bdayCard() {
  if (ST.VIEW || !ST.BDAY?.me || !ST.ME?.code) return "";
  try { if (localStorage.getItem(bdayKey()) === "1") return ""; } catch { /* storage blocked: it just shows */ }
  return `<div class="card bday" role="status">${icon("gift")}<div class="grow"><b>كل سنة وانت طيب يا ${esc(empName(empBy(ST.ME.code)))}</b>
    <p>النهارده عيد ميلادك. الشركة كلها بتتمنالك سنة حلوة ومليانة نجاح.</p></div>
    <button type="button" class="btn ghost icon-only" data-bday-hide aria-label="إخفاء">${icon("x")}</button></div>`;
}
const profileDone = (p) => !!p && !!p.phone && !!p.national_id && p.has_photo && p.has_id_front;
function profileCard() {
  const p = ST.MYPROF;
  if (ST.VIEW || !ST.ME?.code || !p || profileDone(p)) return "";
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
const hMoney = (v) => (ST.SHOW_PAY ? money(v) : '<span class="hidden-amt" aria-label="مخفي">•••••</span>');
export function home(ym) {
  if (isOwner()) return ownerHome(ym, bdayCard());
  const e = empBy(ST.ME.code);
  if (!e) return ST.R.admin
    ? `${empty("alert-triangle", `حسابك مربوط بالكود ${esc(ST.ME.code)} ومفيش موظف بالكود ده`, "اختار الكود الصح لحسابك من (الإعدادات والفرق) في جدول المستخدمين.")}<div class="row" style="justify-content:center"><button class="btn primary" data-go="set">افتح الإعدادات</button></div>`
    : empty("alert-triangle", "حسابك مربوط بكود موظف مش ظاهر", "كلم مدير النظام يراجع ربط حسابك.");
  const r = ST.E.toDate(e, ym), s = r.s, st = ST.E.st;
  const used = ST.E.permUsed(ST.ME.code, ym), allow = N0(st.permAllowH) * 60;
  const acts = ST.S.actions.filter((a) => a.code === ST.ME.code && a.status === "approved").sort((a, b) => b.day.localeCompare(a.day));
  const fresh = acts.filter((a) => !a.ackAt);
  const offDays = [...new Set([...st.weekend, ...(has(e.off) ? [Number(e.off)] : [])])].map((i) => DAYS[i]).join(" و ");
  const lastCheck = ST.S.checkins.find((c) => c.code === ST.ME.code);
  const grace = (st.lateTiers.find((t) => t[1] > 0)?.[0] ?? 1) - 1;
  const pct = Math.round((r.elapsed / r.total) * 100);
  return `
  ${bdayCard()}
  <div class="card hero"><img class="wm" src="img/mark-white.png" alt="">
    <div class="row"><div class="spacer"><h2>أهلاً ${esc(empName(e))}</h2><div class="note" data-date></div></div><b class="clock tabnum" data-clock aria-hidden="true"></b></div>
    <div><div class="note">المستحق لحد ${r.upTo ? fmtDate(r.upTo) : "دلوقتي"} (تقديري)</div><div class="big tabnum">${hMoney(r.netToDate)} <small>جنيه</small></div>
      <button type="button" class="btn sm pay-eye" data-pay-eye aria-pressed="${ST.SHOW_PAY}">${icon("eye")}${ST.SHOW_PAY ? "إخفاء المرتب" : "إظهار المرتب"}</button></div>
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
      <tr><th>آخر يوم بصمة متسجل</th><td>${ST.LAST ? fmtDate(ST.LAST) : "-"}</td></tr></tbody></table></div>
  </div>
  ${fold("gavel", "الجزاءات والمنح", acts.length ? acts.map((a) => `<div class="act">
    <div class="row">${kindPill(a.kind)}<b>${actValue(a, r.rate)}</b><span class="note">${fmtDate(a.day)}</span>${a.ackAt ? '<span class="pill p-mute">اطلعت</span>' : ""}</div>
    <div>${esc(a.reason)}${a.policyId ? ` <span class="note">(${esc(ST.S.policy.find((p) => p.id === a.policyId)?.title || "بند لائحة")}${a.occurrence ? ` - مرة ${a.occurrence}` : ""})</span>` : ""}</div>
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
  ${fold("chart-bar", "مقارنة الشهور", compareView(), !!ST.COMP)}
  ${ST.S.policy.some((p) => p.active) ? fold("file-text", "لائحة الشركة", `<div class="tbl flat"><table><thead><tr><th>رقم</th><th>البند</th><th>التفاصيل</th><th>الجزاء بالتكرار في الشهر</th></tr></thead><tbody>
    ${ST.S.policy.filter((p) => p.active).map((p) => `<tr><td>${esc(p.ref)}</td><td>${esc(p.title)}${p.category ? ` <span class="note">(${esc(p.category)})</span>` : ""}</td><td class="wrap">${esc(p.body)}</td><td>${p.steps.map((x, i) => `${i + 1}: ${stepText(x)}`).join("، ")}</td></tr>`).join("")}
  </tbody></table></div>`) : ""}`;
}

// Net pay per month as direct-labelled bars, with the same numbers in a table for screen readers and detail.
function compareView() {
  if (!ST.COMP) return `<div><button class="btn" id="loadComp">${icon("chart-bar")}اعرض مقارنة الشهور</button></div>`;
  if (!ST.COMP.length) return empty("chart-bar", "مفيش شهور سابقة لسه");
  const max = Math.max(1, ...ST.COMP.map((c) => Math.max(c.sal, c.rnd)));
  const lab = (ym) => ym.split("-").reverse().join("/");
  return `<div class="bars" aria-hidden="true">${ST.COMP.map((c) => `<div class="b"><span>${lab(c.ym)}</span><span class="track"><i class="${c.days > 2 ? "low" : c.days > 0.5 ? "mid" : ""}" style="width:${Math.max(2, Math.min(100, Math.round((c.rnd / max) * 100)))}%"></i></span><b class="tabnum">${money(c.rnd)}</b></div>`).join("")}</div>
  <div class="legend" aria-hidden="true"><span><i style="background:var(--accent)"></i>خصم أقل من نص يوم</span><span><i style="background:var(--warn)"></i>لحد يومين</span><span><i style="background:var(--bad)"></i>أكتر من يومين</span></div>
  <div class="tbl flat"><table><caption class="sr-only">مقارنة صافي المرتب والخصومات بالشهور</caption><thead><tr><th>الشهر</th><th>غياب</th><th>تأخير (مرات / د)</th><th>أيام الخصم</th><th>جزاءات</th><th>منح</th><th>الصافي</th></tr></thead><tbody>
  ${ST.COMP.map((c) => `<tr><td>${lab(c.ym)}</td><td class="num">${c.abs}</td><td class="num">${c.latec} / ${c.latem}</td><td class="num">${n2(c.days)}</td><td class="num">${c.pen ? money(c.pen) : "-"}</td><td class="num">${c.bonus ? money(c.bonus) : "-"}</td><td class="num"><b>${money(c.rnd)}</b></td></tr>`).join("")}
  </tbody></table></div>`;
}

// Things the portal already knows are waiting on this person.
function autoTasks() {
  const out = [], add = (ic, text, go) => out.push({ ic, text, go });
  if (!ST.VIEW) for (const b of ST.BDAY?.team || []) add("gift", b.days === 0 ? `النهارده عيد ميلاد ${b.name}، ابعتله تهنئة` : `بكره عيد ميلاد ${b.name}، جهّز له تهنئة`);
  if (!ST.VIEW && ST.NEWSTAFF?.length) add("fingerprint", `${ST.NEWSTAFF.length === 1 ? "فيه موظف جديد" : `فيه ${ST.NEWSTAFF.length} موظفين جداد`} على جهاز البصمة محتاج استكمال بياناته`, "empdata");
  if (ST.R.admin || ST.R.manager) {
    const n = ST.S.perms.filter((p) => p.rawStatus === "pending" && canDecide(p)).length;
    if (n) add("clipboard-check", `${n} ${n === 1 ? "طلب إذن أو إجازة مستني" : "طلبات أذونات وإجازات مستنية"} قرارك`, "requests");
    const m = ST.S.meetings.filter((x) => x.rawStatus === "pending" && canDecideMeet(x)).length;
    if (m) add("briefcase", `${m} ${m === 1 ? "اجتماع عميل مستني" : "اجتماعات عملاء مستنية"} مراجعتك`, "meet");
  }
  if (ST.R.admin) {
    const a = ST.S.actions.filter((x) => x.status === "pending" || (x.objection && !x.decisionNote)).length;
    if (a) add("gavel", `${a} ${a === 1 ? "جزاء أو منحة أو تظلم مستني" : "جزاءات ومنح وتظلمات مستنية"} قرارك`, "actions");
  }
  if (ST.EV && ST.EVOPEN && ST.EV.week.starts_on === thisFriday()) {
    let miss = 0;
    for (const s of evalScope().filter((x) => x.edit && !ST.R.admin)) for (const mm of membersOf(s.team.id)) for (const c of s.cats) if (!entryOf(mm.code, ST.EV.week.id, c)) miss++;
    if (miss) add("star", `باقي ${miss} تقييم الأسبوع ده، آخر ميعاد الخميس 12 بالليل`, "weekly");
  }
  const p = ST.TR && myPlan();
  if (p && p.status === "active") {
    const st = planStats(p);
    if (st.ps.some((x) => x.from <= today() && !respOf(p, x.n, "self"))) add("clipboard-check", "استبيان فترة التدريب مستنيك", "train");
    const vids = ST.TR.videos.filter((v) => v.active && v.period <= Math.max(st.cur, 1));
    const unseen = vids.filter((v) => !ST.TR.views.some((x) => x.code === p.code && x.video === v.id)).length;
    if (unseen) add("video", `${unseen} ${unseen === 1 ? "فيديو تدريب لسه متشافش" : "فيديوهات تدريب لسه متشافتش"}`, "train");
    const q = vids.map((v) => quizOf(v.id)).filter(Boolean).filter((z) => !ST.TR.attempts.some((a) => a.code === p.code && a.quiz === z.id && a.passed)).length;
    if (q) add("checklist", `${q} ${q === 1 ? "اختبار" : "اختبارات"} تدريب لسه محتاج تنجح فيها`, "train");
  }
  if (ST.TR && ST.ME.code) {
    const due = ST.TR.plans.filter((x) => x.status === "active" && x.mentor === ST.ME.code && planStats(x).ps.some((y) => y.from <= today() && !respOf(x, y.n, "mentor"))).length;
    if (due) add("school", `تقييم المدرب مستني لـ ${due} ${due === 1 ? "متدرب" : "متدربين"}`, "trainees");
  }
  if (ST.REC && (ST.R.admin || ST.R.recruiter)) {
    const n = ST.REC.apps.filter((a) => a.status === "new").length;
    if (n) add("user-check", `${n} ${n === 1 ? "طلب توظيف جديد" : "طلبات توظيف جديدة"} محتاجة فرز`, "recruit");
  }
  const fresh = ST.S.actions.filter((a) => a.code === ST.ME.code && a.status === "approved" && !a.ackAt).length;
  if (fresh) add("bell", `${fresh} ${fresh === 1 ? "إجراء من الإدارة محتاج" : "إجراءات من الإدارة محتاجة"} تأكيد إنك اطلعت`, "");
  return out;
}

function todoCard() {
  if (!db.todoReady) return ST.R.admin ? `<div class="banner">${icon("alert-triangle")}قائمة المهام لسه مش متفعلة. شغّل neon/007_todos.sql في Neon SQL Editor، وبعدين notify pgrst.</div>` : "";
  const auto = autoTasks(), mine = todoMine(), open = mine.filter((t) => t.status === "open").sort(sortTodo);
  const done = mine.filter((t) => t.status === "done" && t.doneAt && Date.now() - Date.parse(t.doneAt) < 7 * 864e5).sort((a, b) => b.doneAt.localeCompare(a.doneAt));
  const late = open.filter(isLate).length;
  return `<div class="card todo"><h2>${icon("list-check")}مهامي <span class="note">${open.length ? `${open.length} مفتوحة${late ? ` · <b class="bad-txt">${late} متأخرة</b>` : ""}` : "مفيش مهام مفتوحة"}</span></h2>
    ${auto.length ? `<ul class="todo-auto" aria-label="من البوابة">${auto.map((a) => `<li>${icon(a.ic)}<span class="grow">${esc(a.text)}</span>${a.go && TABS.some(([k, , f]) => k === a.go && f(ST.R)) ? `<button class="btn" data-go="${a.go}">افتح</button>` : ""}</li>`).join("")}</ul>` : ""}
    ${open.length ? `<div class="todo-list">${todoList(open)}</div>` : auto.length ? "" : `<p class="note">رتب شغلك هنا: اكتب المهمة وميعادها، وعلّم عليها لما تخلص.</p>`}
    ${todoForm("todoForm", ST.ME.code)}
    ${done.length ? fold("check#tdone", `خلصت آخر 7 أيام (${done.length})`, `<div class="todo-list">${todoList(done)}</div>`) : ""}</div>`;
}
function punchCard() {
  if (ST.VIEW || !ST.PUNCH?.allowed) return "";
  const dev = ST.PUNCH.device, today = ST.PUNCH.today || [];
  const head = `<h2>${icon("fingerprint")}بصمة الموبايل</h2>`;
  const msg = ST.PUNCH_MSG ? `<p class="note" id="punchMsg" role="status">${esc(ST.PUNCH_MSG)}</p>` : '<p class="note" id="punchMsg" role="status"></p>';
  if (!ST.PUNCH_LOCK) return `<div class="card">${head}<p class="note">الموبايل أو المتصفح ده مش بيدعم بصمة الوش أو الإصبع. افتح البوابة من موبايلك (Safari على الآيفون أو Chrome على الأندرويد) واتأكد إن عليه قفل شاشة ببصمة.</p></div>`;
  if (!ST.PUNCH.consent) return `<div class="card">${head}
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
