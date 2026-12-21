// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612211311";
import { ST } from "../state.js";
import { PERM_TYPES, STATUSES, empOpts, empty, fmtDate, pill } from "./common.js";
import { canDecide, esc, nameOf, opts, to12 } from "../core.js";


export function requests(ym) {
  let list = ST.S.perms.slice().sort((a, b) => (a.rawStatus === "pending" ? 0 : 1) - (b.rawStatus === "pending" ? 0 : 1) || b.from.localeCompare(a.from));
  if (ST.reqFilter) list = list.filter((p) => p.rawStatus === ST.reqFilter);
  return `
  <div class="row"><label class="row field-inline">عرض <select id="reqFilter">${opts([["pending", "مستني قرار"], ["approved", "معتمد"], ["rejected", "مرفوض"]], ST.reqFilter, "الكل")}</select></label>
  <p class="note">${ST.R.admin ? "انت شايف طلبات كل الموظفين." : "انت شايف طلبات فريقك بس. طلباتك انت بيوافق عليها مدير النظام."}</p></div>
  <div class="tbl"><table><thead><tr><th>الموظف</th><th>النوع</th><th>من</th><th>إلى</th><th>الوقت</th><th>المدة</th><th>من الرصيد</th><th>السبب</th><th>الحالة</th><th>القرار</th></tr></thead><tbody>
  ${list.map((p) => { const L = ST.E.ledger[p.id]; return `<tr><td>${esc(nameOf(p.code))}</td><td>${esc(p.type)}</td><td>${fmtDate(p.from)}</td><td>${p.to ? fmtDate(p.to) : ""}</td><td>${p.tFrom ? `${to12(toMin(p.tFrom))} - ${to12(toMin(p.tTo))}` : ""}</td><td class="num">${dur(p.tFrom, p.tTo) || ""}</td>
    <td class="num">${L ? `${L.charge}${L.over ? ' <span class="pill p-bad">تجاوز الرصيد</span>' : ""}` : ""}</td><td>${esc(p.note)}</td><td>${pill(p.status)}</td>
    <td>${canDecide(p) ? `<div class="row nowrap"><button class="btn ok" data-decide="${p.id}" data-s="معتمد">موافقة</button><button class="btn danger" data-decide="${p.id}" data-s="مرفوض">رفض</button>${p.rawStatus !== "pending" ? `<button class="btn" data-decide="${p.id}" data-s="قيد المراجعة">إرجاع</button>` : ""}</div><input type="text" class="plain" style="width:200px" data-dnote="${p.id}" placeholder="ملاحظة للموظف (اختياري)" aria-label="ملاحظة القرار">` : '<span class="note">-</span>'}
    ${p.decisionNote ? `<div class="note">${esc(p.decisionNote)}</div>` : ""}</td></tr>`; }).join("") || `<tr><td colspan="10">${empty("clipboard-check", "مفيش طلبات هنا", "غيّر (عرض) لـ (الكل) عشان تشوف الطلبات اللي اتقرر فيها.")}</td></tr>`}
  </tbody></table></div>
  ${ST.R.admin ? `<div class="card"><h2>تسجيل إذن أو إجازة لموظف (مدير النظام)</h2><form class="add" id="permForm">
    <label>الموظف<select name="code" required>${empOpts("", "اختار")}</select></label>
    <label>النوع<select name="type">${opts(PERM_TYPES)}</select></label>
    <label>من تاريخ<input type="date" name="from" required></label><label>إلى تاريخ<input type="date" name="to"></label>
    <label>من الساعة<input type="time" name="tFrom"></label><label>إلى الساعة<input type="time" name="tTo"></label>
    <label>الحالة<select name="status">${opts(STATUSES, "معتمد")}</select></label>
    <label class="wide">السبب<input type="text" name="note"></label><div><button class="btn primary" type="submit">إضافة</button></div></form></div>` : ""}`;
}
