// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612221307";
import { ST } from "../state.js";
import { PERM_TYPES, dailyTable, empty, fmtDate, pill } from "./common.js";
import { N0, empBy, esc, fmtMin, n2, opts, to12 } from "../core.js";


// employee self-service: send requests, follow them, see own attendance
export function mine(ym) {
  const e = empBy(ST.ME.code);
  if (!e) return '<p class="note">حسابك مربوط بكود موظف مش ظاهر. كلم مدير النظام.</p>';
  const my = ST.S.perms.filter((p) => p.code === ST.ME.code).sort((a, b) => b.from.localeCompare(a.from));
  const used = ST.E.permUsed(ST.ME.code, ym), allow = N0(ST.E.st.permAllowH) * 60;
  return `
  <div class="card"><h2>طلب إذن أو إجازة</h2>
  <p class="note">رصيد الأذونات ${n2(ST.E.st.permAllowH)} ساعة في الشهر، المستخدم منه ${fmtMin(used)} والباقي ${fmtMin(Math.max(0, allow - used))}. الطلب بيروح لمدير فريقك يوافق عليه أو يرفضه.</p>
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
