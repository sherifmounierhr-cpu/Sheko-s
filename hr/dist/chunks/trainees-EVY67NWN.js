import{A as h,D as d,E as y,G as k,H as x,I as M,Y as O,h as R,j,n as E,p as b,t as m,y as p,z as T}from"./chunk-ZHDBQYJT.js";import{D as f,E as n,I as g,L as S,M as o,N as w,O as z,h as q,z as l}from"./chunk-EAKCGZQR.js";import"./chunk-ZKZ7E7P7.js";function L(){if(!l.TR||!q)return`<div class="banner">${f("alert-triangle")}جداول التدريب لسه مش ظاهرة. شغّل neon/003_training.sql في Neon SQL Editor، وبعدين حدّث الـ schema cache من صفحة Data API.</div>`;let c=l.TR.plans.filter(e=>e.status==="active"&&e.code!==l.ME.code),t=l.TR.plans.filter(e=>e.status!=="active"&&e.code!==l.ME.code),r=e=>{let a=y(e),$=S(e.code),u=T(e),D=Math.round(u/e.days*100),v=a.ps.filter(i=>i.from<=g()&&!h(e,i.n,"mentor")).at(0),B=e.code!==l.ME.code;return`<div class="card trainee"><div class="row"><b class="spacer">${n(o(e.code))}</b>${p(e)}</div>
      <div class="note">${n(E($?.teamId)?.name||"")}${$?.job?` · ${n($.job)}`:""}${e.mentor?` · المدرب: ${n(o(e.mentor))}`:" · من غير مدرب"}</div>
      <div><span class="track" role="progressbar" aria-label="تقدم ${n(o(e.code))}" aria-valuemin="0" aria-valuemax="${e.days}" aria-valuenow="${u}"><i style="width:${D}%"></i></span>
        <div class="note">اليوم ${u} من ${e.days} · الفترة ${a.cur||1} من ${a.ps.length}</div></div>
      <div class="mini"><div><span>الاختبارات</span><b>${d(a.quiz)}</b><small>${a.quizDone} من ${a.quizAll}</small></div><div><span>تقييم المدرب</span><b>${d(a.mentor)}</b></div><div><span>تقييمه لنفسه</span><b>${d(a.self)}</b></div></div>
      ${a.late.length?`<div class="banner">${f("alert-triangle")}متأخر: ${a.late.slice(0,3).join("، ")}${a.late.length>3?` و${a.late.length-3} كمان`:""}</div>`:""}
      ${F(e)}
      ${m(`school#tp${e.id}`,"التفاصيل والتقييم",`${M(e,a)}
        ${B&&v?`<h3>تقييم الفترة ${v.n}</h3>${k(e,v.n,"mentor")}`:""}
        ${a.ps.map(i=>h(e,i.n,"self")).filter(Boolean).map(i=>`<details><summary>إجابات المتدرب، الفترة ${i.n} (${d(i.score)})</summary>${x(i,"self")}</details>`).join("")}
        ${l.R.admin?`<h3>القرار</h3><form class="add" id="decForm${e.id}" data-plan="${e.id}">
          <label>القرار<select name="status" required>${z([["passed","اجتاز التدريب (يتثبت)"],["extend","مد فترة التدريب"],["ended","إنهاء التدريب"]],"","اختار")}</select></label>
          <label>المد كام يوم<input type="number" name="extend" min="1" max="90" value="15"></label>
          <label class="wide">السبب (بيوصل للموظف)<input type="text" name="note" required maxlength="300"></label>
          <div><button class="btn primary" type="submit">سجل القرار</button></div></form>`:""}`)}</div>`},s=l.S.employees.filter(e=>e.active!==!1&&!l.TR.plans.some(a=>a.code===e.code&&a.status==="active"));return`
  ${c.length?`<div class="cards">${c.map(r).join("")}</div>`:R("school","مفيش متدربين دلوقتي",l.R.admin?"لما تضيف موظف (بدون خبرة) من صفحة الموظفين، بيظهر هنا.":"")}
  ${l.R.admin?m("plus","ابدأ تدريب لموظف موجود",`<form class="add" id="planForm">
    <label>الموظف<select name="code" required>${b("","اختار",s)}</select></label>
    <label>يبدأ من<input type="date" name="start" value="${g()}" required></label>
    <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${n(w(l.E.st.trainDays)||30)}" required></label>
    <label>استبيان كل (يوم)<input type="number" name="every" min="3" max="31" value="${n(w(l.E.st.trainEvery)||7)}" required></label>
    <label>المدرب<select name="mentor">${b("","من غير مدرب",l.S.employees.filter(e=>e.active!==!1))}</select></label>
    <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يقفل أول حجز ويحفظ مشاريع الساحل"></label>
    <div><button class="btn primary" type="submit">ابدأ التدريب</button></div></form>`):""}
  ${t.length?m("list-details",`تدريبات خلصت (${t.length})`,`<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>من</th><th>المدة</th><th>النتيجة</th><th>الاختبارات</th><th>المدرب</th><th>السبب</th></tr></thead><tbody>
    ${t.map(e=>{let a=y(e);return`<tr><td>${n(o(e.code))}</td><td>${j(e.start)}</td><td>${e.days} يوم</td><td>${p(e)}</td><td>${d(a.quiz)}</td><td>${d(a.mentor)}</td><td class="wrap">${n(e.decisionNote)}</td></tr>`}).join("")}</tbody></table></div>`):""}`}function F(c){let t=O(c),r=t.parts.filter(s=>s.value!=null).sort((s,e)=>s.value-e.value)[0];return`<div class="evalbox"><div class="row"><b class="spacer">التقييم المبدئي</b>${t.score==null?"":`<b class="big-n">${t.score}</b>`}<span class="pill ${t.cls}">${t.band}</span></div>
    <div class="rank">${t.parts.map(s=>`<div class="r"><span>${s.label} <small class="note">(${s.w}%)</small></span><span class="track">${s.value==null?"":`<i class="${s.value<55?"low":s.value<70?"mid":""}" style="width:${s.value}%"></i>`}</span><span class="num">${s.value==null?"-":s.value}</span></div>`).join("")}</div>
    ${t.app?`<p class="note">وقت التوظيف: الدرجة المبدئية ${t.app.auto}/100${t.app.interview!=null?` · المقابلة ${t.app.interview}/90`:""}</p>`:""}
    <p class="note">${n(t.advice)}${r&&t.score!=null&&r.value<70?` أضعف جزء: ${r.label}.`:""}</p></div>`}export{L as trainees};
