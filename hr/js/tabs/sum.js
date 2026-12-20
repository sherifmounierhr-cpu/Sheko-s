// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { ST } from "../state.js";
import { empName, esc, n2, staff } from "../core.js";
import { teamOf } from "./common.js";


export function sum(ym) {
  const sums = staff().map((e) => ST.E.summary(e, ym));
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
