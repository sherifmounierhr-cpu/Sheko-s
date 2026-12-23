// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612231731";
import { SECTIONS, CRITERIA } from "../applyForm.js?v=202612231731";
import { ST } from "../state.js";
import { APPLY_URL, cairoParts, esc, icon, nameOf, opts, today } from "../core.js";
import { APP_ST, MATCH, appPill, empty, fmtDate, fold, matchPill } from "./common.js";

const DECISIONS = ["قوي تعيين", "تعيين", "مقابلة ثانية", "قيد الانتظار", "رفض"];
const band = (n) => (n >= 80 ? ["قوي", "p-ok"] : n >= 60 ? ["جيد", "p-acc"] : n >= 40 ? ["متوسط", "p-warn"] : ["ضعيف", "p-bad"]);
const scorePill = (n) => { const [l, c] = band(n); return `<span class="pill ${c}">${n} · ${l}</span>`; };
const applyShare = () => `Everest Real Estate بتعين دلوقتي.\nقدّم من هنا في 7 دقايق:\n${APPLY_URL}`;
const waLink = (m) => `https://wa.me/${String(m).replace(/^0/, "20").replace(/\D/g, "")}`;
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
const lastPlace = () => ST.REC?.apps.filter((x) => x.interviewPlace).sort((x, y) => String(y.invitedAt).localeCompare(String(x.invitedAt)))[0]?.interviewPlace || "";

export function recruit() {
  if (!ST.REC || !db.recruitReady) return `<div class="banner">${icon("alert-triangle")}جداول التوظيف لسه مش ظاهرة. شغّل neon/004_recruitment.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  if (ST.APP) { const a = ST.REC.apps.find((x) => x.id === ST.APP); if (a) return appDetail(a); ST.APP = null; }
  const f = ST.RF, q = f.q.trim();
  let list = ST.REC.apps;
  if (f.status) list = list.filter((a) => a.status === f.status);
  else list = list.filter((a) => !["rejected", "withdrawn", "hired"].includes(a.status));
  if (f.position) list = list.filter((a) => a.position === f.position);
  if (q) list = list.filter((a) => a.name.includes(q) || a.mobile.includes(q) || a.ref.includes(q.toUpperCase()));
  if (f.sort === "score") list = [...list].sort((a, b) => b.auto - a.auto);
  const count = (s) => ST.REC.apps.filter((a) => a.status === s).length;
  const week = ST.REC.apps.filter((a) => Date.now() - Date.parse(a.at) < 7 * 864e5).length;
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
    <label class="row field-inline">الوظيفة<select id="rfPos">${opts([...new Set(ST.REC.apps.map((a) => a.position))].map((p) => [p, p]), f.position, "الكل")}</select></label>
    <label class="row field-inline">ترتيب<select id="rfSort">${opts([["date", "الأحدث"], ["score", "الأعلى درجة"]], f.sort)}</select></label>
    <label class="row field-inline">بحث<input type="search" id="rfQ" value="${esc(f.q)}" placeholder="اسم أو موبايل أو رقم طلب"></label></div>
  <div class="tbl"><table><thead><tr><th>رقم الطلب</th><th>الاسم</th><th>الوظيفة</th><th>التاريخ</th><th>الدرجة المبدئية</th><th>المقابلة</th><th>القرار</th><th>الحالة</th><th></th></tr></thead><tbody>
    ${list.map((a) => `<tr><td dir="ltr">${esc(a.ref)}</td><td>${esc(a.name)}</td><td>${esc(a.position)}</td><td>${fmtDate(db.cairoDay(a.at))}</td><td>${scorePill(a.auto)}</td>
      <td class="num">${a.interview != null ? `${a.interview}/90` : "-"}</td><td>${esc(a.decision) || "-"}</td><td>${appPill(a.status)}</td>
      <td><button class="btn sm" data-app="${a.id}">افتح</button></td></tr>`).join("") || `<tr><td colspan="9">${empty("user-check", "مفيش طلبات هنا", f.status || f.position || q ? "غيّر الفلتر." : "انشر لينك التقديم وأول ما حد يقدّم هيظهر هنا.")}</td></tr>`}
  </tbody></table></div>
  ${ST.R.admin ? fold("settings#positions", "الوظايف المتاحة في الفورم", `<div class="tbl flat"><table><thead><tr><th>الوظيفة</th><th>ظاهرة</th></tr></thead><tbody>
    ${ST.REC.positions.map((p) => `<tr><td><input type="text" data-pos="${p.id}" data-f="title" value="${esc(p.title)}" class="w-lg"></td><td class="num"><input type="checkbox" data-pos="${p.id}" data-f="active"${p.active ? " checked" : ""} aria-label="${esc(p.title)} ظاهرة"></td></tr>`).join("")}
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
      ${ST.R.admin && a.status !== "hired" ? `<button class="btn primary" data-apphire="${a.id}">${icon("user-check")}تعيين</button>` : ""}
      ${ST.R.admin && a.status !== "hired" ? `<button class="btn danger" data-appdel="${a.id}">${icon("trash")}مسح الطلب</button>` : ""}</div></div>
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
