// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612201155";
import { ST } from "../state.js";
import { N0, esc, icon, opts, today } from "../core.js";
import { empOpts, fmtDate, has } from "./common.js";


export function emp() {
  let list = ST.S.employees;
  if (ST.empFilter === "nameless") list = list.filter((e) => !e.name?.trim());
  if (ST.empFilter === "exempt") list = list.filter((e) => e.exempt);
  if (ST.empFilter === "noteam") list = list.filter((e) => !has(e.teamId));
  if (ST.empFilter === "freelance") list = list.filter((e) => e.freelance);
  if (ST.empFilter === "left") list = list.filter((e) => e.active === false);
  const teamOpts = (sel) => opts(ST.S.teams.map((t) => [t.id, t.name]), sel, "بدون فريق");
  return `<div class="row"><label class="row field-inline">عرض <select id="empFilter">${opts([["nameless", "بدون اسم"], ["exempt", "مرفوع عنهم البصمة"], ["noteam", "بدون فريق"], ["freelance", "فريلانس"], ["left", "سابوا الشغل"]], ST.empFilter, "كل الموظفين")}</select></label>
  <p class="note">أي تعديل بيتحفظ على طول. الفرق ومديرينها بتتعدل من (الإعدادات والفرق).</p></div>
  <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الفريق</th><th>الوظيفة</th><th>حضور خاص</th><th>انصراف خاص</th><th>يوم راحة</th><th>مرفوع عنه البصمة</th><th>بصمة موبايل</th><th>شغال</th><th>نوع الشغل</th><th>تاريخ التعيين</th><th>الخبرة</th><th>الاسم بالكامل (للبنك)</th><th>الراتب</th><th>رقم الحساب</th><th>طريقة الصرف</th></tr></thead><tbody>
  ${list.map((e) => { const c = esc(e.code); return `<tr class="${!e.name?.trim() ? "missing-name" : ""}${e.active === false ? " off" : ""}"><td>${c}</td>
    <td><input type="text" data-e="${c}" data-f="name" value="${esc(e.name)}" style="width:160px"></td>
    <td><select data-e="${c}" data-f="teamId">${teamOpts(e.teamId)}</select></td>
    <td><input type="text" data-e="${c}" data-f="job" value="${esc(e.job)}" style="width:110px"></td>
    <td><input type="time" data-e="${c}" data-f="in" value="${esc(e.in)}"></td><td><input type="time" data-e="${c}" data-f="out" value="${esc(e.out)}"></td>
    <td><select data-e="${c}" data-f="off">${opts(DAYS.map((d, i) => [i, d]), e.off, "لا يوجد")}</select></td>
    <td class="num"><input type="checkbox" data-e="${c}" data-f="exempt"${e.exempt ? " checked" : ""} aria-label="مرفوع عنه البصمة"></td>
    <td class="num"><input type="checkbox" data-e="${c}" data-f="mobilePunch"${e.mobilePunch ? " checked" : ""} aria-label="بصمة موبايل"></td>
    <td class="num"><input type="checkbox" data-e="${c}" data-f="active"${e.active !== false ? " checked" : ""} aria-label="شغال">${e.active === false && e.leftOn ? `<div class="note">من ${fmtDate(e.leftOn)}</div>` : ""}</td>
    <td><select data-e="${c}" data-f="workType" aria-label="نوع الشغل">${opts([["staff", "موظف"], ["freelance", "فريلانس"]], e.workType)}</select></td>
    <td><input type="date" data-e="${c}" data-f="hireDate" value="${esc(e.hireDate)}"></td>
    <td><select data-e="${c}" data-f="experience">${opts([["experienced", "خبرة"], ["fresh", "بدون خبرة"]], e.experience, "-")}</select></td>
    <td><input type="text" data-e="${c}" data-f="fullName" value="${esc(e.fullName)}" style="width:190px"></td>
    <td><input type="number" data-e="${c}" data-f="salary" value="${esc(e.salary || "")}" style="width:90px"></td>
    <td><input type="text" dir="ltr" data-e="${c}" data-f="account" value="${esc(e.account)}" style="width:110px"></td>
    <td><select data-e="${c}" data-f="pay">${opts([["bank", "بنك"], ["cash", "نقدي"]], e.pay)}</select></td></tr>`; }).join("")}
  </tbody></table></div>
  <div class="card${ST.HIRE ? " hiring" : ""}" id="empCard"><h2>${icon("plus")}${ST.HIRE ? `تعيين ${esc(ST.HIRE.name)} من طلبات التوظيف` : "إضافة موظف"}</h2>
    ${ST.HIRE ? `<p class="note">الدرجة المبدئية ${ST.HIRE.auto ?? "-"} من 100 · المقابلة ${ST.HIRE.interview ?? "-"} من 90 · ${esc(ST.HIRE.decision)}. اكتب كود البصمة بتاعه وكمل الباقي. <button class="btn sm" data-hirecancel="1">إلغاء</button></p>` : ""}
    <form class="add" id="empForm">${ST.HIRE ? `<input type="hidden" name="app" value="${esc(ST.HIRE.id)}">` : ""}
    <label>كود البصمة<input type="text" name="code" required></label><label>الاسم<input type="text" name="name" required value="${esc(ST.HIRE?.name || "")}"></label>
    <label>الفريق<select name="teamId">${teamOpts("")}</select></label><label>الوظيفة<input type="text" name="job" value="${esc(ST.HIRE?.position || "")}"></label>
    <label>تاريخ التعيين<input type="date" name="hireDate" value="${today()}"></label>
    <fieldset class="wide choice"><legend>عنده خبرة في المبيعات العقارية؟</legend>
      <label><input type="radio" name="experience" value="experienced" required> أيوة، خبرة</label>
      <label><input type="radio" name="experience" value="fresh"> لأ، بدون خبرة (يدخل فترة تدريب)</label></fieldset>
    <fieldset class="wide meetbox" id="trainBox" hidden disabled><legend>فترة التدريب</legend><div class="add">
      <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${esc(N0(ST.E.st.trainDays) || 30)}" required></label>
      <label>استبيان متابعة كل (يوم)<input type="number" name="every" min="3" max="31" value="${esc(N0(ST.E.st.trainEvery) || 7)}" required></label>
      <label>المدرب<select name="mentor" id="trainMentor">${empOpts("", "من غير مدرب", ST.S.employees.filter((x) => x.active !== false))}</select></label>
      <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يحفظ مشاريع الساحل ويقفل أول حجز"></label>
      <p class="note wide" id="trainHint"></p></div></fieldset>
    <div><button class="btn primary" type="submit">إضافة</button></div></form></div>`;
}
