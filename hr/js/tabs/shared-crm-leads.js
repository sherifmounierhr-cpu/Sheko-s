// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612201155";
import { LANG, LOCALE, setLang, startTranslation, tr, loadEnglish } from "../i18n.js?v=202612201155";
import { ST } from "../state.js";
import { SOURCES_CRM, cairoParts, empName, esc, hm, icon, nameOf, opts, posOf, staff, today } from "../core.js";
import { empty, fmtDate, fold, manages } from "./common.js";

export const STAGES = [["new", "جديد"], ["contacted", "اتكلم"], ["qualified", "مهتم"], ["visit", "زار"], ["offer", "عرض"], ["reserved", "حجز"], ["won", "تعاقد"], ["lost", "مقفول"]];
const STAGE_PILL = { new: "p-info", contacted: "p-mute", qualified: "p-acc", visit: "p-acc", offer: "p-warn", reserved: "p-ok", won: "p-ok", lost: "p-bad" };
const KINDS_CRM = [["call", "مكالمة"], ["whatsapp", "واتساب"], ["visit", "زيارة"], ["meeting", "اجتماع"], ["offer", "عرض سعر"], ["note", "ملاحظة"]];
const RESULTS_CRM = [["answered", "رد واتكلمنا"], ["no_answer", "مردّش"], ["busy", "مشغول / مقفول"], ["interested", "مهتم"], ["thinking", "بيفكر"], ["visit_booked", "حدد ميعاد زيارة"],
  ["visit_done", "الزيارة تمت"], ["offer_sent", "اتبعتله عرض"], ["reserved", "حجز"], ["won", "تعاقد"], ["not_interested", "مش مهتم"], ["wrong_number", "رقم غلط"], ["lost", "اتقفل لسبب تاني"]];
const SLA_MS = 6 * 3600e3;
export const srcName = (s) => SOURCES_CRM.find(([k]) => k === s)?.[1] || s;
export const stagePill = (s) => `<span class="pill ${STAGE_PILL[s] || "p-mute"}">${esc(STAGES.find(([k]) => k === s)?.[1] || s)}</span>`;
export const projName = (id) => ST.CRM?.projects.find((p) => p.id === id)?.name || "";
export const isOpen = (l) => l.stage !== "won" && l.stage !== "lost";
// the 6-hour first-feedback clock (policy 4.2): from assignment until the first follow-up
export function sla(l) {
  if (!l.owner || !l.assignedAt) return null;
  const due = Date.parse(l.assignedAt) + SLA_MS;
  if (l.first) return { done: true, ok: Date.parse(l.first) <= due };
  return { done: false, due, late: Date.now() > due };
}
export function slaBadge(l) {
  const s = sla(l); if (!s) return "";
  if (s.done) return s.ok ? "" : '<span class="pill p-bad">رد متأخر عن 6 ساعات</span>';
  return `<span class="pill ${s.late ? "p-bad" : "p-warn"}" data-due="${s.due}">${s.late ? "متأخر" : "فاضل"} ${hm(s.due - Date.now())}</span>`;
}
export function nextBadge(l) {
  if (!l.next || !isOpen(l)) return "";
  const t = Date.parse(l.next), late = t < Date.now();
  return `<span class="pill ${late ? "p-bad" : "p-mute"}">${late ? "المتابعة متأخرة" : "المتابعة"} ${fmtDate(db.cairoDay(l.next))} ${esc(new Date(l.next).toLocaleTimeString(LOCALE, { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" }))}</span>`;
}
const waNum = (p) => String(p).replace(/^0/, "20").replace(/\D/g, "");

function leadCard(l, mine) {
  const open = ST.LEAD === l.id, log = ST.LEAD_LOG === l.id;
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
  if (ST.LEAD_ACTS?.id !== l.id) return '<p class="note">جاري التحميل...</p>';
  const rs = (r) => RESULTS_CRM.find(([k]) => k === r)?.[1] || "", ks = (k) => KINDS_CRM.find(([x]) => x === k)?.[1] || (k === "assign" ? "توزيع" : "");
  return `<ol class="timeline">${ST.LEAD_ACTS.rows.map((a) => `<li><b>${esc([ks(a.kind), rs(a.result)].filter(Boolean).join(": ") || "")}</b>
    ${a.verified === false ? '<span class="pill p-warn">من غير تسجيل تواجد</span>' : a.verified ? '<span class="pill p-ok">متأكد بالتواجد</span>' : ""}
    <span class="note">${fmtDate(db.cairoDay(a.at))} ${esc(new Date(a.at).toLocaleTimeString(LOCALE, { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" }))}${a.code ? ` · ${esc(nameOf(a.code))}` : ""}</span>
    ${a.note ? `<div>${esc(a.note)}</div>` : ""}${a.next_at ? `<div class="note">الخطوة الجاية: ${fmtDate(db.cairoDay(a.next_at))}</div>` : ""}</li>`).join("") || "<li>مفيش حركة لسه.</li>"}</ol>`;
}
export function leadAddForm(dist) {
  return `<div class="card"><h2>${icon("plus")}عميل جديد</h2><form class="add" id="leadAddForm">
    <label>الاسم<input type="text" name="name" required maxlength="120" autocomplete="off"></label>
    <label>الموبايل<input type="tel" name="phone" required dir="ltr" inputmode="tel" autocomplete="off"></label>
    <label>المصدر<select name="source">${opts(SOURCES_CRM.filter(([k]) => k !== "excel"), "whatsapp")}</select></label>
    <label>المشروع<select name="project">${opts(ST.CRM.projects.filter((p) => p.active).map((p) => [p.id, p.name]), "", "مش محدد")}</select></label>
    ${dist ? `<label>السيلز<select name="owner">${ownerOptions("", "يتوزع بعدين")}</select></label>` : ""}
    <label>الحملة / الإعلان<input type="text" name="campaign" maxlength="120"></label>
    <label class="wide">ملاحظات<input type="text" name="notes" maxlength="2000"></label>
    <div><button class="btn primary" type="submit">إضافة</button></div></form></div>`;
}
const isSalesPos = (k) => (ST.ORG?.positions?.length ? posOf(k)?.track === "sales" : ["sales", "lead"].includes(k));
export const salesOnly = () => staff().filter((e) => isSalesPos(e.position) || ST.CRM?.leads.some((l) => l.owner === e.code));
// any working employee can receive a lead; sales people listed first
export function ownerOptions(sel, blank) {
  const s = salesOnly(), rest = staff().filter((e) => !s.includes(e));
  const o = (list) => list.map((e) => `<option value="${esc(e.code)}"${e.code === sel ? " selected" : ""}>${esc(empName(e))}</option>`).join("");
  return (blank != null ? `<option value="">${esc(blank)}</option>` : "") + (s.length ? `<optgroup label="المبيعات">${o(s)}</optgroup><optgroup label="باقي الموظفين">${o(rest)}</optgroup>` : o(rest));
}

export function leads() {
  if (!ST.CRM || !db.crmReady) return `<div class="banner">${icon("alert-triangle")}الـ CRM لسه مش متفعّل. شغّل neon/012_crm.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  const mine = ST.CRM.leads.filter((l) => l.owner === ST.ME.code), open = mine.filter(isOpen), now = Date.now(), endDay = Date.parse(`${today()}T23:59:59+03:00`);
  const fresh = open.filter((l) => !l.first).sort((a, b) => Date.parse(a.assignedAt) - Date.parse(b.assignedAt));
  const late = open.filter((l) => l.first && l.next && Date.parse(l.next) < now).sort((a, b) => Date.parse(a.next) - Date.parse(b.next));
  const todayL = open.filter((l) => l.first && l.next && Date.parse(l.next) >= now && Date.parse(l.next) <= endDay);
  const later = open.filter((l) => l.first && !late.includes(l) && !todayL.includes(l));
  const closed = mine.filter((l) => !isOpen(l));
  const team = (ST.R.manager || ST.R.viewall || ST.R.approveall) ? crmTeamTable() : "";
  const sec = (title, list, empt) => `<div class="card"><h2>${title}${list.length ? ` <span class="badge">${list.length}</span>` : ""}</h2>${list.length ? list.map((l) => leadCard(l, true)).join("") : `<p class="note">${empt}</p>`}</div>`;
  return `<div class="kpis"><div class="kpi"><span>مفتوحة</span><b>${open.length}</b></div><div class="kpi${fresh.some((l) => sla(l)?.late) ? " bad" : ""}"><span>مستنية أول رد</span><b>${fresh.length}</b></div>
    <div class="kpi${late.length ? " bad" : ""}"><span>متابعات متأخرة</span><b>${late.length}</b></div><div class="kpi"><span>متابعات النهارده</span><b>${todayL.length}</b></div></div>
    <div class="row"><button class="btn${ST.CRM_ADD ? "" : " primary"}" id="leadAddToggle" aria-expanded="${ST.CRM_ADD}">${icon(ST.CRM_ADD ? "x" : "plus")}${ST.CRM_ADD ? "قفل" : "عميل جديد"}</button></div>
    ${ST.CRM_ADD ? leadAddForm(ST.R.admin || ST.R.leads_assign) : ""}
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
  const people = staff().filter((e) => e.code !== ST.ME.code && manages(e.code) && ST.CRM.leads.some((l) => l.owner === e.code));
  if (!people.length) return "";
  const ym = today().slice(0, 7);
  const row = (e) => { const ls = ST.CRM.leads.filter((l) => l.owner === e.code), o = ls.filter(isOpen);
    return { e, open: o.length, wait: o.filter((l) => !l.first).length, breach: ls.filter((l) => sla(l)?.late || sla(l)?.ok === false).length,
      late: o.filter((l) => l.first && l.next && Date.parse(l.next) < Date.now()).length, won: ls.filter((l) => l.stage === "won" && (l.last || "").startsWith(ym)).length }; };
  return `<div class="card"><h2>${icon("users")}الفريق</h2><div class="tbl flat"><table><thead><tr><th>الاسم</th><th>مفتوحة</th><th>مستنية أول رد</th><th>خرق الـ 6 ساعات</th><th>متابعات متأخرة</th><th>تعاقد الشهر ده</th></tr></thead><tbody>
    ${people.map(row).map((r) => `<tr><td>${esc(empName(r.e))}</td><td class="num">${r.open}</td><td class="num">${r.wait}</td><td class="num">${r.breach ? `<span class="pill p-bad">${r.breach}</span>` : 0}</td><td class="num">${r.late ? `<span class="pill p-warn">${r.late}</span>` : 0}</td><td class="num">${r.won}</td></tr>`).join("")}</tbody></table></div></div>`;
}
