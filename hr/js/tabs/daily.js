// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { ST } from "../state.js";
import { dailyTable, empOpts, empty, fmtTs, fold } from "./common.js";
import { empBy, esc, icon, nameOf, opts, staff } from "../core.js";


export function daily(ym) {
  const list = staff();
  if (!ST.dailyEmp || !empBy(ST.dailyEmp)) ST.dailyEmp = list[0]?.code || "";
  const e = empBy(ST.dailyEmp); if (!e) return empty("users", "مفيش موظفين ظاهرين ليك");
  return `<div class="row"><label class="row field-inline">الموظف <select id="dailyEmp">${empOpts(ST.dailyEmp, null, list)}</select></label>
    <label class="row field-inline">الحالة <select id="dailyFilter">${opts(["غياب", "تأخير", "انصراف مبكر", "بصمة ناقصة", "مهمة خارجية", "إجازة", "حاضر", "معفى"], ST.dailyFilter, "الكل")}</select></label>
    <button class="btn" id="exportDaily">تصدير CSV</button></div>
  ${dailyTable(e, ym, ST.R.admin)}
  ${punchListCard()}
  ${ST.R.admin ? '<p class="note">اكتب في (تعديل الخصم) الرقم اللي انت عايزه بالأيام، أو 0 لإلغاء الخصم.</p>' : ""}`;
}
// the month's punches that came from phones, with the selfie on demand
function punchListCard() {
  if (!ST.PLIST?.length) return "";
  return fold("fingerprint#plist", `بصمات الموبايل الشهر ده (${ST.PLIST.length})`, `<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>الوقت</th><th>البعد عن المكتب</th><th>الصورة</th></tr></thead><tbody>
    ${[...ST.PLIST].reverse().slice(0, 300).map((m) => `<tr><td>${esc(nameOf(m.code))}</td><td>${fmtTs(m.ts)}</td><td class="num">${m.distance} متر</td>
      <td>${ST.PPHOTO[m.id] ? `<img class="punch-shot" src="data:image/jpeg;base64,${ST.PPHOTO[m.id]}" alt="صورة البصمة">` : m.photo ? `<button type="button" class="btn sm" data-pphoto="${m.id}">${icon("eye")}شوف الصورة</button>` : '<span class="note">اتمسحت بعد 90 يوم</span>'}</td></tr>`).join("")}
    </tbody></table></div>`);
}
