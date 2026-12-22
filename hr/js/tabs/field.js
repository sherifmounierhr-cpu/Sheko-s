// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612221123";
import { ST } from "../state.js";
import { CHECK_KINDS, RESULTS, SOURCES, checkKind, empty, fmtDate, fmtTs, mapLink, officeTag, pill, thread } from "./common.js";
import { empBy, esc, icon, opts, to12 } from "../core.js";


// ---------------------------------------------------------------- field: check-in and own meetings
export function field() {
  const e = empBy(ST.ME.code);
  if (!e) return '<p class="note">حسابك مش مربوط بموظف.</p>';
  const mine = ST.S.checkins.filter((c) => c.code === ST.ME.code);
  const meets = ST.S.meetings.filter((m) => m.code === ST.ME.code).sort((a, b) => (b.date + b.tFrom).localeCompare(a.date + a.tFrom));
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
