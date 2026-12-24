// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612241421";
import { ST } from "../state.js";
import { N0, esc, icon, opts, today } from "../core.js";
import { empOpts, fmtDate, has } from "./common.js";
import { toEnglish } from "../names.js";


export function emp() {
  let list = ST.S.employees;
  if (ST.empFilter === "nameless") list = list.filter((e) => !e.name?.trim());
  if (ST.empFilter === "exempt") list = list.filter((e) => e.exempt);
  if (ST.empFilter === "noteam") list = list.filter((e) => !has(e.teamId));
  if (ST.empFilter === "freelance") list = list.filter((e) => e.freelance);
  if (ST.empFilter === "left") list = list.filter((e) => e.active === false);
  const THEAD = `<thead><tr><th>الكود</th><th>الاسم</th><th>الاسم بالإنجليزي</th><th>الفريق</th><th>الوظيفة</th><th>حضور خاص</th><th>انصراف خاص</th><th>يوم راحة</th><th>مرفوع عنه البصمة</th><th>بصمة موبايل</th><th>شغال</th><th>نوع الشغل</th><th>تاريخ التعيين</th><th>الخبرة</th><th>الاسم بالكامل (للبنك)</th><th>الراتب</th><th>رقم الحساب</th><th>طريقة الصرف</th></tr></thead>`;
  const rowsOf = (arr) => arr.map((e) => { const c = esc(e.code); return `<tr class="${!e.name?.trim() ? "missing-name" : ""}${e.active === false ? " off" : ""}"><td>${c}</td>
    <td><input type="text" data-e="${c}" data-f="name" value="${esc(e.nameAr ?? e.name)}" style="width:160px"></td>
    <td><input type="text" dir="ltr" data-e="${c}" data-f="nameEn" value="${esc(e.nameEnRaw)}" placeholder="${esc(toEnglish(e.nameAr ?? e.name))}" maxlength="80" style="width:160px" aria-label="الاسم بالإنجليزي"></td>
    <td><select data-e="${c}" data-f="teamId">${teamOpts(e.teamId)}</select></td>
    <td><input type="text" data-e="${c}" data-f="job" value="${esc(e.job)}" style="width:110px"></td>
    <td><input type="time" data-e="${c}" data-f="in" value="${esc(e.in)}"></td><td><input type="time" data-e="${c}" data-f="out" value="${esc(e.out)}"></td>
    <td><select data-e="${c}" data-f="off">${opts(DAYS.map((d, i) => [i, d]), e.off, "لا يوجد")}</select></td>
    <td class="num"><input type="checkbox" data-e="${c}" data-f="exempt"${e.exempt ? " checked" : ""} aria-label="مرفوع عنه البصمة"></td>
    <td class="num"><input type="checkbox" data-e="${c}" data-f="mobilePunch"${e.mobilePunch ? " checked" : ""} aria-label="بصمة موبايل"></td>
    <td class="num"><input type="checkbox" data-e="${c}" data-f="active"${e.active !== false ? " checked" : ""} aria-label="شغال">${e.active === false ? `<label class="note">آخر يوم شغل<input type="date" data-e="${c}" data-f="leftOn" value="${esc(e.leftOn || "")}"></label>` : ""}</td>
    <td><select data-e="${c}" data-f="workType" aria-label="نوع الشغل">${opts([["staff", "موظف"], ["freelance", "فريلانس"]], e.workType)}</select></td>
    <td><input type="date" data-e="${c}" data-f="hireDate" value="${esc(e.hireDate)}"></td>
    <td><select data-e="${c}" data-f="experience">${opts([["experienced", "خبرة"], ["fresh", "بدون خبرة"]], e.experience, "-")}</select></td>
    <td><input type="text" data-e="${c}" data-f="fullName" value="${esc(e.fullName)}" style="width:190px"></td>
    <td><input type="number" data-e="${c}" data-f="salary" value="${esc(e.salary || "")}" style="width:90px"></td>
    <td><input type="text" dir="ltr" data-e="${c}" data-f="account" value="${esc(e.account)}" style="width:110px"></td>
    <td><select data-e="${c}" data-f="pay">${opts([["bank", "بنك"], ["cash", "نقدي"]], e.pay)}</select></td></tr>`; }).join("");
  // people marked not working sit in their own table below (unless the filter already shows them)
  const gone = ST.empFilter ? [] : list.filter((e) => e.active === false), shown = ST.empFilter ? list : list.filter((e) => e.active !== false);
  const teamOpts = (sel) => opts(ST.S.teams.map((t) => [t.id, t.name]), sel, "بدون فريق");
  return `<div class="row"><label class="row field-inline">عرض <select id="empFilter">${opts([["nameless", "بدون اسم"], ["exempt", "مرفوع عنهم البصمة"], ["noteam", "بدون فريق"], ["freelance", "فريلانس"], ["left", "سابوا الشغل"]], ST.empFilter, "كل الموظفين")}</select></label>
  <p class="note">أي تعديل بيتحفظ على طول. الفرق ومديرينها بتتعدل من (الإعدادات والفرق).</p></div>
  <div class="card" id="empSheet"><h2>${icon("list-details")}شيت الموظفين (Excel)</h2>
    <p class="note">نزّل الشيت، عدّل فيه كل اللي إنت عايزه مرة واحدة، وارفعه تاني. الأسماء الإنجليزي اللي فاضية بتتملي بترجمة مقترحة تعدلها زي ما تحب. بيتضاف فيه رقم الموبايل (للي ليه صلاحية بيانات الموظفين)، وفي آخره أكواد البصمة اللي بصمت يومين أو أكتر من غير بيانات: اكتب اسمها وكمّل باقي البيانات وارفع، فتتضاف موظفين جدد.</p>
    <div class="row"><button class="btn" type="button" id="empExport">${icon("download")}تنزيل الشيت</button>
      <label class="btn" for="empImpFile">${icon("upload")}رفع شيت معدّل</label><input type="file" id="empImpFile" accept=".xlsx,.csv" hidden>
      <button class="btn" type="button" id="empFillEn">${icon("language")}ملّي الأسماء الإنجليزي الناقصة (${ST.S.employees.filter((e) => !e.nameEnRaw && e.nameAr?.trim()).length})</button></div>
    <div class="row"><button class="btn" type="button" id="empFillHire">${icon("calendar-event")}املا تاريخ الالتحاق من أول بصمة (${ST.S.employees.filter((e) => !e.hireDate && e.active !== false).length})</button>
      <span class="note">بيملي الفاضي بس، ولو عايز تغير تاريخ اكتبه في خانة تاريخ التعيين في الجدول.</span></div>
    ${empImport()}</div>
  <div class="tbl"><table>${THEAD}<tbody>
  ${rowsOf(shown)}
  </tbody></table></div>
  ${gone.length ? `<div class="card" id="empGone"><h2>${icon("user")}مش شغالين (${gone.length})</h2><p class="note">اللي متعلم عليهم (شغال = لا). لو عايز ترجّع حد، علّم له (شغال) من الجدول ده. المرتب بيتحسب لحد (آخر يوم شغل).</p>
  <div class="row"><button class="btn" type="button" id="empFixLeft">${icon("calendar-event")}صحّح آخر يوم شغل من آخر بصمة</button><span class="note">بيملي الفاضي وبيصحّح اللي بعد آخر بصمة، واللي اخترت تاريخه بإيدك وهو قبل آخر بصمة ما بيتغيرش.</span></div>
  <div class="tbl"><table>${THEAD}<tbody>${rowsOf(gone)}</tbody></table></div></div>` : ""}
  <div class="card${ST.HIRE ? " hiring" : ""}" id="empCard"><h2>${icon("plus")}${ST.HIRE ? `تعيين ${esc(ST.HIRE.name)} من طلبات التوظيف` : "إضافة موظف"}</h2>
    ${ST.HIRE ? `<p class="note">الدرجة المبدئية ${ST.HIRE.auto ?? "-"} من 100 · المقابلة ${ST.HIRE.interview ?? "-"} من 90 · ${esc(ST.HIRE.decision)}. اكتب كود البصمة بتاعه وكمل الباقي. <button class="btn sm" data-hirecancel="1">إلغاء</button></p>` : ""}
    <form class="add" id="empForm">${ST.HIRE ? `<input type="hidden" name="app" value="${esc(ST.HIRE.id)}">` : ""}
    <label>كود البصمة<input type="text" name="code" required></label><label>الاسم<input type="text" name="name" required value="${esc(ST.HIRE?.name || "")}"></label><label>الاسم بالإنجليزي<input type="text" name="nameEn" dir="ltr" maxlength="80" value="${esc(ST.HIRE?.nameEn || "")}"></label>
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

// preview of an uploaded employees sheet: what will change, and what must be fixed first
function empImport() {
  const x = ST.EMP_IMP; if (!x) return "";
  if (x.busy) return `<p class="note">بقرا ${esc(x.name)}...</p>`;
  const added = x.changes.filter((c) => c.add).length, sum = `${x.changes.length - added} موظف هيتعدّلوا${added ? `، و${added} موظف جديد هيتضافوا` : ""}، ${x.same} من غير تغيير${x.skipped ? `، و${x.skipped} كود جديد من غير اسم اتسابوا` : ""}`;
  return `<div class="card sunk"><h3>${esc(x.name)}</h3><p class="note">${sum}${x.errors.length ? `، و${x.errors.length} غلطة لازم تتصلح الأول` : ""}.</p>
    ${x.errors.length ? `<ul class="errs">${x.errors.slice(0, 30).map((er) => `<li>صف ${er.row}: ${esc(er.msg)}</li>`).join("")}</ul>` : ""}
    ${x.changes.length ? `<div class="tbl"><table><thead><tr><th>الكود</th><th>الموظف</th><th>التغيير</th></tr></thead><tbody>${x.changes.slice(0, 60).map((c) => `<tr><td>${esc(c.code)}</td><td>${esc(c.who)}</td><td>${c.diffs.map(([l, a, b]) => `${esc(l)}: ${esc(a)} ← <b>${esc(b)}</b>`).join("<br>")}</td></tr>`).join("")}</tbody></table></div>${x.changes.length > 60 ? `<p class="note">ومعاهم ${x.changes.length - 60} تانيين.</p>` : ""}` : ""}
    <div class="row"><button class="btn primary" type="button" data-empimp="apply"${x.errors.length || !x.changes.length ? " disabled" : ""}>${icon("check")}طبّق ${x.changes.length} تعديل</button><button class="btn" type="button" data-empimp="cancel">إلغاء</button></div></div>`;
}
