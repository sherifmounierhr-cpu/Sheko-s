// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { ST } from "../state.js";
import { KIND_AR, actValue, empOpts, empty, fmtDate, kindPill, pill } from "./common.js";
import { N0, empBy, esc, nameOf, opts, staff, today } from "../core.js";

const ACT_ST = { pending: "قيد المراجعة", approved: "معتمد", rejected: "مرفوض", cancelled: "ملغي" };
export function actions() {
  const list = ST.S.actions.slice().sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1) || b.day.localeCompare(a.day));
  const team = staff().filter((e) => ST.R.admin || e.code !== ST.ME.code);
  const rate = (code) => N0(empBy(code)?.salary) / (N0(ST.E.st.workDays) || 30);
  return `
  <div class="card"><h2>${ST.R.admin ? "جزاء أو منحة" : "اقتراح جزاء أو منحة"}</h2>
  <p class="note">${ST.R.admin ? "اللي بتسجله بيتعتمد على طول ويوصل للموظف إشعار بالقيمة والسبب." : "اقتراحك بيروح لمدير النظام يعتمده، وبعد الاعتماد بس بيوصل للموظف."} لو اخترت بند من اللائحة، الجزاء بيتقترح حسب عدد المرات في الشهر.</p>
  <form class="add" id="actForm">
    <label>الموظف<select name="code" required>${empOpts("", "اختار", team)}</select></label>
    <label>النوع<select name="kind">${opts(Object.entries(KIND_AR), "penalty")}</select></label>
    <label>بند اللائحة<select name="policyId">${opts(ST.S.policy.filter((p) => p.active).map((p) => [p.id, `${p.ref ? p.ref + " - " : ""}${p.title}`]), "", "بدون بند")}</select></label>
    <label>التاريخ<input type="date" name="day" required value="${today()}"></label>
    <label>أيام<input type="number" name="days" step="0.25" min="0" value="0"></label>
    <label>مبلغ (جنيه)<input type="number" name="amount" step="any" min="0" value="0"></label>
    <label class="wide">السبب (بيظهر للموظف)<input type="text" name="reason" required maxlength="500"></label>
    <div class="wide note" id="actHint"></div>
    <div><button class="btn primary" type="submit">${ST.R.admin ? "تسجيل" : "إرسال للاعتماد"}</button></div></form></div>
  <div class="tbl"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>النوع</th><th>القيمة</th><th>السبب</th><th>البند</th><th>الحالة</th><th>الموظف</th>${ST.R.admin ? "<th>القرار</th>" : ""}</tr></thead><tbody>
  ${list.map((a) => `<tr><td>${fmtDate(a.day)}</td><td>${esc(nameOf(a.code))}</td><td>${kindPill(a.kind)}</td><td>${actValue(a, rate(a.code))}</td><td class="wrap">${esc(a.reason)}</td>
    <td>${a.policyId ? esc(ST.S.policy.find((p) => p.id === a.policyId)?.title || "") + (a.occurrence ? ` (${a.occurrence})` : "") : ""}</td><td>${pill(ACT_ST[a.status])}</td>
    <td>${a.status !== "approved" ? "" : a.objection ? `<span class="pill p-warn">تظلم</span><div class="note" style="white-space:normal">${esc(a.objection)}</div>` : a.ackAt ? '<span class="pill p-ok">اطلع</span>' : '<span class="pill p-mute">لم يطلع</span>'}</td>
    ${ST.R.admin ? `<td><div class="row nowrap">${a.status !== "approved" ? `<button class="btn ok" data-adec="${a.id}" data-s="approved">اعتماد</button>` : ""}${a.status === "pending" ? `<button class="btn danger" data-adec="${a.id}" data-s="rejected">رفض</button>` : ""}${a.status === "approved" ? `<button class="btn danger" data-adec="${a.id}" data-s="cancelled">إلغاء</button>` : ""}</div>
      <input type="text" class="plain" data-anote="${a.id}" placeholder="ملاحظة / رد على التظلم" value="${esc(a.decisionNote)}" style="width:200px" aria-label="ملاحظة"></td>` : ""}</tr>`).join("") || `<tr><td colspan="${ST.R.admin ? 9 : 8}">${empty("gavel", "مفيش جزاءات أو منح الشهر ده")}</td></tr>`}
  </tbody></table></div>`;
}
