import{j as h,o as u,p as $}from"./chunk-TWQP3ELG.js";import{D as d,E as l,I as b,N as m,O as i,d as c,r as o,z as n}from"./chunk-INQPL272.js";import"./chunk-6XFYYAH6.js";function D(){let t=n.S.employees;n.empFilter==="nameless"&&(t=t.filter(e=>!e.name?.trim())),n.empFilter==="exempt"&&(t=t.filter(e=>e.exempt)),n.empFilter==="noteam"&&(t=t.filter(e=>!u(e.teamId))),n.empFilter==="freelance"&&(t=t.filter(e=>e.freelance)),n.empFilter==="left"&&(t=t.filter(e=>e.active===!1));let s=e=>i(n.S.teams.map(a=>[a.id,a.name]),e,"بدون فريق");return`<div class="row"><label class="row field-inline">عرض <select id="empFilter">${i([["nameless","بدون اسم"],["exempt","مرفوع عنهم البصمة"],["noteam","بدون فريق"],["freelance","فريلانس"],["left","سابوا الشغل"]],n.empFilter,"كل الموظفين")}</select></label>
  <p class="note">أي تعديل بيتحفظ على طول. الفرق ومديرينها بتتعدل من (الإعدادات والفرق).</p></div>
  <div class="card" id="empSheet"><h2>${d("list-details")}شيت الموظفين (Excel)</h2>
    <p class="note">نزّل الشيت، عدّل فيه كل اللي إنت عايزه مرة واحدة، وارفعه تاني. الأسماء الإنجليزي اللي فاضية بتتملي بترجمة مقترحة تعدلها زي ما تحب. بيتضاف فيه رقم الموبايل (للي ليه صلاحية بيانات الموظفين)، وفي آخره أكواد البصمة اللي بصمت يومين أو أكتر من غير بيانات: اكتب اسمها وكمّل باقي البيانات وارفع، فتتضاف موظفين جدد.</p>
    <div class="row"><button class="btn" type="button" id="empExport">${d("download")}تنزيل الشيت</button>
      <label class="btn" for="empImpFile">${d("upload")}رفع شيت معدّل</label><input type="file" id="empImpFile" accept=".xlsx,.csv" hidden>
      <button class="btn" type="button" id="empFillEn">${d("language")}ملّي الأسماء الإنجليزي الناقصة (${n.S.employees.filter(e=>!e.nameEnRaw&&e.nameAr?.trim()).length})</button></div>
    <div class="row"><button class="btn" type="button" id="empFillHire">${d("calendar-event")}املا تاريخ الالتحاق من أول بصمة (${n.S.employees.filter(e=>!e.hireDate&&e.active!==!1).length})</button>
      <span class="note">بيملي الفاضي بس، ولو عايز تغير تاريخ اكتبه في خانة تاريخ التعيين في الجدول.</span></div>
    ${y()}</div>
  <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الاسم بالإنجليزي</th><th>الفريق</th><th>الوظيفة</th><th>حضور خاص</th><th>انصراف خاص</th><th>يوم راحة</th><th>مرفوع عنه البصمة</th><th>بصمة موبايل</th><th>شغال</th><th>نوع الشغل</th><th>تاريخ التعيين</th><th>الخبرة</th><th>الاسم بالكامل (للبنك)</th><th>الراتب</th><th>رقم الحساب</th><th>طريقة الصرف</th></tr></thead><tbody>
  ${t.map(e=>{let a=l(e.code);return`<tr class="${e.name?.trim()?"":"missing-name"}${e.active===!1?" off":""}"><td>${a}</td>
    <td><input type="text" data-e="${a}" data-f="name" value="${l(e.nameAr??e.name)}" style="width:160px"></td>
    <td><input type="text" dir="ltr" data-e="${a}" data-f="nameEn" value="${l(e.nameEnRaw)}" placeholder="${l(c(e.nameAr??e.name))}" maxlength="80" style="width:160px" aria-label="الاسم بالإنجليزي"></td>
    <td><select data-e="${a}" data-f="teamId">${s(e.teamId)}</select></td>
    <td><input type="text" data-e="${a}" data-f="job" value="${l(e.job)}" style="width:110px"></td>
    <td><input type="time" data-e="${a}" data-f="in" value="${l(e.in)}"></td><td><input type="time" data-e="${a}" data-f="out" value="${l(e.out)}"></td>
    <td><select data-e="${a}" data-f="off">${i(o.map((r,p)=>[p,r]),e.off,"لا يوجد")}</select></td>
    <td class="num"><input type="checkbox" data-e="${a}" data-f="exempt"${e.exempt?" checked":""} aria-label="مرفوع عنه البصمة"></td>
    <td class="num"><input type="checkbox" data-e="${a}" data-f="mobilePunch"${e.mobilePunch?" checked":""} aria-label="بصمة موبايل"></td>
    <td class="num"><input type="checkbox" data-e="${a}" data-f="active"${e.active!==!1?" checked":""} aria-label="شغال">${e.active===!1&&e.leftOn?`<div class="note">من ${h(e.leftOn)}</div>`:""}</td>
    <td><select data-e="${a}" data-f="workType" aria-label="نوع الشغل">${i([["staff","موظف"],["freelance","فريلانس"]],e.workType)}</select></td>
    <td><input type="date" data-e="${a}" data-f="hireDate" value="${l(e.hireDate)}"></td>
    <td><select data-e="${a}" data-f="experience">${i([["experienced","خبرة"],["fresh","بدون خبرة"]],e.experience,"-")}</select></td>
    <td><input type="text" data-e="${a}" data-f="fullName" value="${l(e.fullName)}" style="width:190px"></td>
    <td><input type="number" data-e="${a}" data-f="salary" value="${l(e.salary||"")}" style="width:90px"></td>
    <td><input type="text" dir="ltr" data-e="${a}" data-f="account" value="${l(e.account)}" style="width:110px"></td>
    <td><select data-e="${a}" data-f="pay">${i([["bank","بنك"],["cash","نقدي"]],e.pay)}</select></td></tr>`}).join("")}
  </tbody></table></div>
  <div class="card${n.HIRE?" hiring":""}" id="empCard"><h2>${d("plus")}${n.HIRE?`تعيين ${l(n.HIRE.name)} من طلبات التوظيف`:"إضافة موظف"}</h2>
    ${n.HIRE?`<p class="note">الدرجة المبدئية ${n.HIRE.auto??"-"} من 100 · المقابلة ${n.HIRE.interview??"-"} من 90 · ${l(n.HIRE.decision)}. اكتب كود البصمة بتاعه وكمل الباقي. <button class="btn sm" data-hirecancel="1">إلغاء</button></p>`:""}
    <form class="add" id="empForm">${n.HIRE?`<input type="hidden" name="app" value="${l(n.HIRE.id)}">`:""}
    <label>كود البصمة<input type="text" name="code" required></label><label>الاسم<input type="text" name="name" required value="${l(n.HIRE?.name||"")}"></label><label>الاسم بالإنجليزي<input type="text" name="nameEn" dir="ltr" maxlength="80" value="${l(n.HIRE?.nameEn||"")}"></label>
    <label>الفريق<select name="teamId">${s("")}</select></label><label>الوظيفة<input type="text" name="job" value="${l(n.HIRE?.position||"")}"></label>
    <label>تاريخ التعيين<input type="date" name="hireDate" value="${b()}"></label>
    <fieldset class="wide choice"><legend>عنده خبرة في المبيعات العقارية؟</legend>
      <label><input type="radio" name="experience" value="experienced" required> أيوة، خبرة</label>
      <label><input type="radio" name="experience" value="fresh"> لأ، بدون خبرة (يدخل فترة تدريب)</label></fieldset>
    <fieldset class="wide meetbox" id="trainBox" hidden disabled><legend>فترة التدريب</legend><div class="add">
      <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${l(m(n.E.st.trainDays)||30)}" required></label>
      <label>استبيان متابعة كل (يوم)<input type="number" name="every" min="3" max="31" value="${l(m(n.E.st.trainEvery)||7)}" required></label>
      <label>المدرب<select name="mentor" id="trainMentor">${$("","من غير مدرب",n.S.employees.filter(e=>e.active!==!1))}</select></label>
      <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يحفظ مشاريع الساحل ويقفل أول حجز"></label>
      <p class="note wide" id="trainHint"></p></div></fieldset>
    <div><button class="btn primary" type="submit">إضافة</button></div></form></div>`}function y(){let t=n.EMP_IMP;if(!t)return"";if(t.busy)return`<p class="note">بقرا ${l(t.name)}...</p>`;let s=t.changes.filter(a=>a.add).length,e=`${t.changes.length-s} موظف هيتعدّلوا${s?`، و${s} موظف جديد هيتضافوا`:""}، ${t.same} من غير تغيير${t.skipped?`، و${t.skipped} كود جديد من غير اسم اتسابوا`:""}`;return`<div class="card sunk"><h3>${l(t.name)}</h3><p class="note">${e}${t.errors.length?`، و${t.errors.length} غلطة لازم تتصلح الأول`:""}.</p>
    ${t.errors.length?`<ul class="errs">${t.errors.slice(0,30).map(a=>`<li>صف ${a.row}: ${l(a.msg)}</li>`).join("")}</ul>`:""}
    ${t.changes.length?`<div class="tbl"><table><thead><tr><th>الكود</th><th>الموظف</th><th>التغيير</th></tr></thead><tbody>${t.changes.slice(0,60).map(a=>`<tr><td>${l(a.code)}</td><td>${l(a.who)}</td><td>${a.diffs.map(([r,p,f])=>`${l(r)}: ${l(p)} ← <b>${l(f)}</b>`).join("<br>")}</td></tr>`).join("")}</tbody></table></div>${t.changes.length>60?`<p class="note">ومعاهم ${t.changes.length-60} تانيين.</p>`:""}`:""}
    <div class="row"><button class="btn primary" type="button" data-empimp="apply"${t.errors.length||!t.changes.length?" disabled":""}>${d("check")}طبّق ${t.changes.length} تعديل</button><button class="btn" type="button" data-empimp="cancel">إلغاء</button></div></div>`}export{D as emp};
