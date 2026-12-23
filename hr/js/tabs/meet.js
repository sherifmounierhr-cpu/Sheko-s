// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612231721";
import { ST } from "../state.js";
import { RESULTS, SOURCES, STATUSES, empOpts, empty, fmtDate, mapLink, pill } from "./common.js";
import { MEET_KINDS, canDecideMeet, esc, nameOf, opts, to12 } from "../core.js";


export function meet(ym) {
  const canWrite = ST.R.meetings;
  const list = ST.S.meetings.filter((m) => m.date.startsWith(ym)).sort((a, b) => (b.date + b.tFrom).localeCompare(a.date + a.tFrom));
  const p = ST.meetPrefill || {}; ST.meetPrefill = null;
  return `
  ${canWrite ? `<div class="card"><h2>تسجيل اجتماع أو مأمورية</h2>
  <p class="note">الاجتماع المعتمد وقته مش بيتحسب تأخير أو غياب.</p>
  <form class="add" id="meetForm">
    <label>الموظف<select name="code" required>${empOpts(p.code || "", "اختار")}</select></label>
    <label>التاريخ<input type="date" name="date" required value="${esc(p.date || "")}"></label>
    <label>من<input type="time" name="tFrom" required value="${esc(ST.E.st.in)}"></label><label>إلى<input type="time" name="tTo" required></label>
    <label>نوع المهمة<select name="kind">${opts(MEET_KINDS)}</select></label>
    <label>اسم العميل<input type="text" name="client" id="meetClient"></label><label>موبايل العميل<input type="tel" name="phone" dir="ltr"></label>
    <label>المشروع<input type="text" name="project"></label><label>مكان الاجتماع<input type="text" name="place"></label>
    <label>مصدر العميل<select name="source">${opts(SOURCES, "", "-")}</select></label>
    <label>نتيجة الاجتماع<select name="result">${opts(RESULTS, "", "-")}</select></label>
    <label>ميعاد المتابعة<input type="date" name="follow"></label>
    <label>الحالة<select name="status">${opts(STATUSES, "معتمد")}</select></label>
    <label class="wide">ملاحظات<input type="text" name="note"></label>
    <div><button class="btn primary" type="submit">إضافة الاجتماع</button></div></form></div>` : '<p class="note">انت شايف اجتماعات فريقك. التسجيل لمستخدم الاجتماعات.</p>'}
  ${ST.S.meetings.some((m) => m.rawStatus === "pending" && canDecideMeet(m)) ? `<div class="banner">فيه اجتماعات سجلها الموظفين من الموقع مستنية اعتماد. <button class="btn" data-go="live">راجعها</button></div>` : ""}
  <div class="tbl"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>الوقت</th><th>النوع</th><th>العميل</th><th>الموبايل</th><th>المشروع</th><th>المكان</th><th>المصدر</th><th>النتيجة</th><th>متابعة</th><th>الحالة</th><th>ملاحظات</th>${canWrite ? "<th></th>" : ""}</tr></thead><tbody>
  ${list.map((m) => `<tr><td>${fmtDate(m.date)}</td><td>${esc(nameOf(m.code))}</td><td>${to12(toMin(m.tFrom))} - ${to12(toMin(m.tTo))}</td><td>${esc(m.kind)}</td><td>${esc(m.client)}</td><td dir="ltr">${esc(m.phone)}</td><td>${esc(m.project)}</td><td>${esc(m.place)} ${mapLink(m.lat, m.lng)}</td><td>${esc(m.source)}</td>
    <td>${canWrite ? `<select data-mres="${m.id}">${opts(RESULTS, m.result, "-")}</select>` : esc(m.result)}</td><td>${m.follow ? fmtDate(m.follow) : ""}</td>
    <td>${canWrite ? `<select data-mstat="${m.id}">${opts(STATUSES, m.status)}</select>` : pill(m.status)}</td><td>${esc(m.note)}</td>
    ${canWrite ? `<td><button class="btn danger" data-mdel="${m.id}">حذف</button></td>` : ""}</tr>`).join("") || `<tr><td colspan="14">${empty("briefcase", "مفيش اجتماعات الشهر ده")}</td></tr>`}
  </tbody></table></div>`;
}
