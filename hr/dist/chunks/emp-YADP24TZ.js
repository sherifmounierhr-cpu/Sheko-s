import{o as b,p as f}from"./chunk-4ZTJ3JYV.js";import{D as s,E as a,I as y,N as h,O as p,d as u,r as $,z as t}from"./chunk-2PVQAHIM.js";import"./chunk-6XFYYAH6.js";function A(){let e=t.S.employees;t.empFilter==="nameless"&&(e=e.filter(n=>!n.name?.trim())),t.empFilter==="exempt"&&(e=e.filter(n=>n.exempt)),t.empFilter==="noteam"&&(e=e.filter(n=>!b(n.teamId))),t.empFilter==="freelance"&&(e=e.filter(n=>n.freelance)),t.empFilter==="left"&&(e=e.filter(n=>n.active===!1));let r="<thead><tr><th>الكود</th><th>الاسم</th><th>الاسم بالإنجليزي</th><th>الفريق</th><th>الوظيفة</th><th>حضور خاص</th><th>انصراف خاص</th><th>يوم راحة</th><th>مرفوع عنه البصمة</th><th>بصمة موبايل</th><th>شغال</th><th>نوع الشغل</th><th>تاريخ التعيين</th><th>الخبرة</th><th>الاسم بالكامل (للبنك)</th><th>الراتب</th><th>رقم الحساب</th><th>طريقة الصرف</th></tr></thead>",c=n=>n.map(l=>{let d=a(l.code);return`<tr class="${l.name?.trim()?"":"missing-name"}${l.active===!1?" off":""}"><td>${d}</td>
    <td><input type="text" data-e="${d}" data-f="name" value="${a(l.nameAr??l.name)}" style="width:160px"></td>
    <td><input type="text" dir="ltr" data-e="${d}" data-f="nameEn" value="${a(l.nameEnRaw)}" placeholder="${a(u(l.nameAr??l.name))}" maxlength="80" style="width:160px" aria-label="الاسم بالإنجليزي"></td>
    <td><select data-e="${d}" data-f="teamId">${o(l.teamId)}</select></td>
    <td><input type="text" data-e="${d}" data-f="job" value="${a(l.job)}" style="width:110px"></td>
    <td><input type="time" data-e="${d}" data-f="in" value="${a(l.in)}"></td><td><input type="time" data-e="${d}" data-f="out" value="${a(l.out)}"></td>
    <td><select data-e="${d}" data-f="off">${p($.map((v,x)=>[x,v]),l.off,"لا يوجد")}</select></td>
    <td class="num"><input type="checkbox" data-e="${d}" data-f="exempt"${l.exempt?" checked":""} aria-label="مرفوع عنه البصمة"></td>
    <td class="num"><input type="checkbox" data-e="${d}" data-f="mobilePunch"${l.mobilePunch?" checked":""} aria-label="بصمة موبايل"></td>
    <td class="num"><input type="checkbox" data-e="${d}" data-f="active"${l.active!==!1?" checked":""} aria-label="شغال">${l.active===!1?`<label class="note">آخر يوم شغل<input type="date" data-e="${d}" data-f="leftOn" value="${a(l.leftOn||"")}"></label>`:""}</td>
    <td><select data-e="${d}" data-f="workType" aria-label="نوع الشغل">${p([["staff","موظف"],["freelance","فريلانس"]],l.workType)}</select></td>
    <td><input type="date" data-e="${d}" data-f="hireDate" value="${a(l.hireDate)}"></td>
    <td><select data-e="${d}" data-f="experience">${p([["experienced","خبرة"],["fresh","بدون خبرة"]],l.experience,"-")}</select></td>
    <td><input type="text" data-e="${d}" data-f="fullName" value="${a(l.fullName)}" style="width:190px"></td>
    <td><input type="number" data-e="${d}" data-f="salary" value="${a(l.salary||"")}" style="width:90px"></td>
    <td><input type="text" dir="ltr" data-e="${d}" data-f="account" value="${a(l.account)}" style="width:110px"></td>
    <td><select data-e="${d}" data-f="pay">${p([["bank","بنك"],["cash","نقدي"]],l.pay)}</select></td></tr>`}).join(""),i=t.empFilter?[]:e.filter(n=>n.active===!1),m=t.empFilter?e:e.filter(n=>n.active!==!1),o=n=>p(t.S.teams.map(l=>[l.id,l.name]),n,"بدون فريق");return`<div class="row"><label class="row field-inline">عرض <select id="empFilter">${p([["nameless","بدون اسم"],["exempt","مرفوع عنهم البصمة"],["noteam","بدون فريق"],["freelance","فريلانس"],["left","سابوا الشغل"]],t.empFilter,"كل الموظفين")}</select></label>
  <p class="note">أي تعديل بيتحفظ على طول. الفرق ومديرينها بتتعدل من (الإعدادات والفرق).</p></div>
  <div class="card" id="empSheet"><h2>${s("list-details")}شيت الموظفين (Excel)</h2>
    <p class="note">نزّل الشيت، عدّل فيه كل اللي إنت عايزه مرة واحدة، وارفعه تاني. الأسماء الإنجليزي اللي فاضية بتتملي بترجمة مقترحة تعدلها زي ما تحب. بيتضاف فيه رقم الموبايل (للي ليه صلاحية بيانات الموظفين)، وفي آخره أكواد البصمة اللي بصمت يومين أو أكتر من غير بيانات: اكتب اسمها وكمّل باقي البيانات وارفع، فتتضاف موظفين جدد.</p>
    <div class="row"><button class="btn" type="button" id="empExport">${s("download")}تنزيل الشيت</button>
      <label class="btn" for="empImpFile">${s("upload")}رفع شيت معدّل</label><input type="file" id="empImpFile" accept=".xlsx,.csv" hidden>
      <button class="btn" type="button" id="empFillEn">${s("language")}ملّي الأسماء الإنجليزي الناقصة (${t.S.employees.filter(n=>!n.nameEnRaw&&n.nameAr?.trim()).length})</button></div>
    <div class="row"><button class="btn" type="button" id="empFillHire">${s("calendar-event")}املا تاريخ الالتحاق من أول بصمة (${t.S.employees.filter(n=>!n.hireDate&&n.active!==!1).length})</button>
      <span class="note">بيملي الفاضي بس، ولو عايز تغير تاريخ اكتبه في خانة تاريخ التعيين في الجدول.</span></div>
    ${g()}</div>
  <div class="tbl"><table>${r}<tbody>
  ${c(m)}
  </tbody></table></div>
  ${i.length?`<div class="card" id="empGone"><h2>${s("user")}مش شغالين (${i.length})</h2><p class="note">اللي متعلم عليهم (شغال = لا). لو عايز ترجّع حد، علّم له (شغال) من الجدول ده. المرتب بيتحسب لحد (آخر يوم شغل).</p>
  <div class="row"><button class="btn" type="button" id="empFixLeft">${s("calendar-event")}صحّح آخر يوم شغل من آخر بصمة</button><span class="note">بيملي الفاضي وبيصحّح اللي بعد آخر بصمة، واللي اخترت تاريخه بإيدك وهو قبل آخر بصمة ما بيتغيرش.</span></div>
  <div class="tbl"><table>${r}<tbody>${c(i)}</tbody></table></div></div>`:""}
  <div class="card${t.HIRE?" hiring":""}" id="empCard"><h2>${s("plus")}${t.HIRE?`تعيين ${a(t.HIRE.name)} من طلبات التوظيف`:"إضافة موظف"}</h2>
    ${t.HIRE?`<p class="note">الدرجة المبدئية ${t.HIRE.auto??"-"} من 100 · المقابلة ${t.HIRE.interview??"-"} من 90 · ${a(t.HIRE.decision)}. اكتب كود البصمة بتاعه وكمل الباقي. <button class="btn sm" data-hirecancel="1">إلغاء</button></p>`:""}
    <form class="add" id="empForm">${t.HIRE?`<input type="hidden" name="app" value="${a(t.HIRE.id)}">`:""}
    <label>كود البصمة<input type="text" name="code" required></label><label>الاسم<input type="text" name="name" required value="${a(t.HIRE?.name||"")}"></label><label>الاسم بالإنجليزي<input type="text" name="nameEn" dir="ltr" maxlength="80" value="${a(t.HIRE?.nameEn||"")}"></label>
    <label>الفريق<select name="teamId">${o("")}</select></label><label>الوظيفة<input type="text" name="job" value="${a(t.HIRE?.position||"")}"></label>
    <label>تاريخ التعيين<input type="date" name="hireDate" value="${y()}"></label>
    <fieldset class="wide choice"><legend>عنده خبرة في المبيعات العقارية؟</legend>
      <label><input type="radio" name="experience" value="experienced" required> أيوة، خبرة</label>
      <label><input type="radio" name="experience" value="fresh"> لأ، بدون خبرة (يدخل فترة تدريب)</label></fieldset>
    <fieldset class="wide meetbox" id="trainBox" hidden disabled><legend>فترة التدريب</legend><div class="add">
      <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${a(h(t.E.st.trainDays)||30)}" required></label>
      <label>استبيان متابعة كل (يوم)<input type="number" name="every" min="3" max="31" value="${a(h(t.E.st.trainEvery)||7)}" required></label>
      <label>المدرب<select name="mentor" id="trainMentor">${f("","من غير مدرب",t.S.employees.filter(n=>n.active!==!1))}</select></label>
      <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يحفظ مشاريع الساحل ويقفل أول حجز"></label>
      <p class="note wide" id="trainHint"></p></div></fieldset>
    <div><button class="btn primary" type="submit">إضافة</button></div></form></div>`}function g(){let e=t.EMP_IMP;if(!e)return"";if(e.busy)return`<p class="note">بقرا ${a(e.name)}...</p>`;let r=e.changes.filter(i=>i.add).length,c=`${e.changes.length-r} موظف هيتعدّلوا${r?`، و${r} موظف جديد هيتضافوا`:""}، ${e.same} من غير تغيير${e.skipped?`، و${e.skipped} كود جديد من غير اسم اتسابوا`:""}`;return`<div class="card sunk"><h3>${a(e.name)}</h3><p class="note">${c}${e.errors.length?`، و${e.errors.length} غلطة لازم تتصلح الأول`:""}.</p>
    ${e.errors.length?`<ul class="errs">${e.errors.slice(0,30).map(i=>`<li>صف ${i.row}: ${a(i.msg)}</li>`).join("")}</ul>`:""}
    ${e.changes.length?`<div class="tbl"><table><thead><tr><th>الكود</th><th>الموظف</th><th>التغيير</th></tr></thead><tbody>${e.changes.slice(0,60).map(i=>`<tr><td>${a(i.code)}</td><td>${a(i.who)}</td><td>${i.diffs.map(([m,o,n])=>`${a(m)}: ${a(o)} ← <b>${a(n)}</b>`).join("<br>")}</td></tr>`).join("")}</tbody></table></div>${e.changes.length>60?`<p class="note">ومعاهم ${e.changes.length-60} تانيين.</p>`:""}`:""}
    <div class="row"><button class="btn primary" type="button" data-empimp="apply"${e.errors.length||!e.changes.length?" disabled":""}>${s("check")}طبّق ${e.changes.length} تعديل</button><button class="btn" type="button" data-empimp="cancel">إلغاء</button></div></div>`}export{A as emp};
