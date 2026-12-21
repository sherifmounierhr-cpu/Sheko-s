import{j as r,o as m,p as c}from"./chunk-DIXNNE5W.js";import{C as o,D as l,H as u,M as n,N as i,n as p,y as t}from"./chunk-QH4LZLWA.js";import"./chunk-JU7FXHWD.js";function R(){let d=t.S.employees;t.empFilter==="nameless"&&(d=d.filter(e=>!e.name?.trim())),t.empFilter==="exempt"&&(d=d.filter(e=>e.exempt)),t.empFilter==="noteam"&&(d=d.filter(e=>!m(e.teamId))),t.empFilter==="freelance"&&(d=d.filter(e=>e.freelance)),t.empFilter==="left"&&(d=d.filter(e=>e.active===!1));let s=e=>i(t.S.teams.map(a=>[a.id,a.name]),e,"بدون فريق");return`<div class="row"><label class="row field-inline">عرض <select id="empFilter">${i([["nameless","بدون اسم"],["exempt","مرفوع عنهم البصمة"],["noteam","بدون فريق"],["freelance","فريلانس"],["left","سابوا الشغل"]],t.empFilter,"كل الموظفين")}</select></label>
  <p class="note">أي تعديل بيتحفظ على طول. الفرق ومديرينها بتتعدل من (الإعدادات والفرق).</p></div>
  <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الفريق</th><th>الوظيفة</th><th>حضور خاص</th><th>انصراف خاص</th><th>يوم راحة</th><th>مرفوع عنه البصمة</th><th>بصمة موبايل</th><th>شغال</th><th>نوع الشغل</th><th>تاريخ التعيين</th><th>الخبرة</th><th>الاسم بالكامل (للبنك)</th><th>الراتب</th><th>رقم الحساب</th><th>طريقة الصرف</th></tr></thead><tbody>
  ${d.map(e=>{let a=l(e.code);return`<tr class="${e.name?.trim()?"":"missing-name"}${e.active===!1?" off":""}"><td>${a}</td>
    <td><input type="text" data-e="${a}" data-f="name" value="${l(e.name)}" style="width:160px"></td>
    <td><select data-e="${a}" data-f="teamId">${s(e.teamId)}</select></td>
    <td><input type="text" data-e="${a}" data-f="job" value="${l(e.job)}" style="width:110px"></td>
    <td><input type="time" data-e="${a}" data-f="in" value="${l(e.in)}"></td><td><input type="time" data-e="${a}" data-f="out" value="${l(e.out)}"></td>
    <td><select data-e="${a}" data-f="off">${i(p.map((h,f)=>[f,h]),e.off,"لا يوجد")}</select></td>
    <td class="num"><input type="checkbox" data-e="${a}" data-f="exempt"${e.exempt?" checked":""} aria-label="مرفوع عنه البصمة"></td>
    <td class="num"><input type="checkbox" data-e="${a}" data-f="mobilePunch"${e.mobilePunch?" checked":""} aria-label="بصمة موبايل"></td>
    <td class="num"><input type="checkbox" data-e="${a}" data-f="active"${e.active!==!1?" checked":""} aria-label="شغال">${e.active===!1&&e.leftOn?`<div class="note">من ${r(e.leftOn)}</div>`:""}</td>
    <td><select data-e="${a}" data-f="workType" aria-label="نوع الشغل">${i([["staff","موظف"],["freelance","فريلانس"]],e.workType)}</select></td>
    <td><input type="date" data-e="${a}" data-f="hireDate" value="${l(e.hireDate)}"></td>
    <td><select data-e="${a}" data-f="experience">${i([["experienced","خبرة"],["fresh","بدون خبرة"]],e.experience,"-")}</select></td>
    <td><input type="text" data-e="${a}" data-f="fullName" value="${l(e.fullName)}" style="width:190px"></td>
    <td><input type="number" data-e="${a}" data-f="salary" value="${l(e.salary||"")}" style="width:90px"></td>
    <td><input type="text" dir="ltr" data-e="${a}" data-f="account" value="${l(e.account)}" style="width:110px"></td>
    <td><select data-e="${a}" data-f="pay">${i([["bank","بنك"],["cash","نقدي"]],e.pay)}</select></td></tr>`}).join("")}
  </tbody></table></div>
  <div class="card${t.HIRE?" hiring":""}" id="empCard"><h2>${o("plus")}${t.HIRE?`تعيين ${l(t.HIRE.name)} من طلبات التوظيف`:"إضافة موظف"}</h2>
    ${t.HIRE?`<p class="note">الدرجة المبدئية ${t.HIRE.auto??"-"} من 100 · المقابلة ${t.HIRE.interview??"-"} من 90 · ${l(t.HIRE.decision)}. اكتب كود البصمة بتاعه وكمل الباقي. <button class="btn sm" data-hirecancel="1">إلغاء</button></p>`:""}
    <form class="add" id="empForm">${t.HIRE?`<input type="hidden" name="app" value="${l(t.HIRE.id)}">`:""}
    <label>كود البصمة<input type="text" name="code" required></label><label>الاسم<input type="text" name="name" required value="${l(t.HIRE?.name||"")}"></label>
    <label>الفريق<select name="teamId">${s("")}</select></label><label>الوظيفة<input type="text" name="job" value="${l(t.HIRE?.position||"")}"></label>
    <label>تاريخ التعيين<input type="date" name="hireDate" value="${u()}"></label>
    <fieldset class="wide choice"><legend>عنده خبرة في المبيعات العقارية؟</legend>
      <label><input type="radio" name="experience" value="experienced" required> أيوة، خبرة</label>
      <label><input type="radio" name="experience" value="fresh"> لأ، بدون خبرة (يدخل فترة تدريب)</label></fieldset>
    <fieldset class="wide meetbox" id="trainBox" hidden disabled><legend>فترة التدريب</legend><div class="add">
      <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${l(n(t.E.st.trainDays)||30)}" required></label>
      <label>استبيان متابعة كل (يوم)<input type="number" name="every" min="3" max="31" value="${l(n(t.E.st.trainEvery)||7)}" required></label>
      <label>المدرب<select name="mentor" id="trainMentor">${c("","من غير مدرب",t.S.employees.filter(e=>e.active!==!1))}</select></label>
      <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يحفظ مشاريع الساحل ويقفل أول حجز"></label>
      <p class="note wide" id="trainHint"></p></div></fieldset>
    <div><button class="btn primary" type="submit">إضافة</button></div></form></div>`}export{R as emp};
