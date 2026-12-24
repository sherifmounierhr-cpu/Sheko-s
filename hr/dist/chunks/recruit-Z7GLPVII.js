import{J as b,K as f,L as x,M as E,h as R,j as h,t as P}from"./chunk-CGKLTHQC.js";import{D as r,E as a,I as A,M as k,O as o,f as u,i as y,pa as m,qa as p,z as i}from"./chunk-IFTE3HNF.js";import{g,h as C}from"./chunk-6XFYYAH6.js";var q=["قوي تعيين","تعيين","مقابلة ثانية","قيد الانتظار","رفض"],j=t=>t>=80?["قوي","p-ok"]:t>=60?["جيد","p-acc"]:t>=40?["متوسط","p-warn"]:["ضعيف","p-bad"],D=t=>{let[n,s]=j(t);return`<span class="pill ${s}">${t} · ${n}</span>`},_=()=>`Everest Real Estate بتعين دلوقتي.
قدّم من هنا في 7 دقايق:
${m}`,S=t=>`https://wa.me/${String(t).replace(/^0/,"20").replace(/\D/g,"")}`;function w(t){let{day:n,time:s}=p(t.interviewAt);return`أهلاً ${t.name.trim().split(/\s+/)[0]}،
شكرًا لاهتمامك بالانضمام لـ Everest Real Estate.
يسعدنا ندعوك لمقابلة شخصية على وظيفة (${t.position}):

اليوم: ${n}
الساعة: ${s}
المكان: ${t.interviewPlace}

ياريت تأكد حضورك بالرد على الرسالة دي، ولو الميعاد مش مناسب قولنا ونحدد ميعاد تاني.
رقم طلبك: ${t.ref}

فريق الموارد البشرية - Everest Real Estate`}var U=()=>i.REC?.apps.filter(t=>t.interviewPlace).sort((t,n)=>String(n.invitedAt).localeCompare(String(t.invitedAt)))[0]?.interviewPlace||"";function V(){if(!i.REC||!y)return`<div class="banner">${r("alert-triangle")}جداول التوظيف لسه مش ظاهرة. شغّل neon/004_recruitment.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;if(i.APP){let e=i.REC.apps.find(l=>l.id===i.APP);if(e)return F(e);i.APP=null}let t=i.RF,n=t.q.trim(),s=i.REC.apps;t.status?s=s.filter(e=>e.status===t.status):s=s.filter(e=>!["rejected","withdrawn","hired"].includes(e.status)),t.position&&(s=s.filter(e=>e.position===t.position)),n&&(s=s.filter(e=>e.name.includes(n)||e.mobile.includes(n)||e.ref.includes(n.toUpperCase()))),t.sort==="score"&&(s=[...s].sort((e,l)=>l.auto-e.auto));let $=e=>i.REC.apps.filter(l=>l.status===e).length,v=i.REC.apps.filter(e=>Date.now()-Date.parse(e.at)<7*864e5).length;return`
  <div class="kpis">
    ${["new","interview","offer","hired"].map(e=>`<button class="kpi kpi-btn${t.status===e?" on":""}" data-rst="${e}" aria-pressed="${t.status===e}"><span>${b[e][0]}</span><b>${$(e)}</b></button>`).join("")}
    <div class="kpi"><span>طلبات آخر 7 أيام</span><b>${v}</b></div>
  </div>
  <div class="card"><h2>${r("user-check")}لينك التقديم</h2>
    <p class="note">ابعته في الإعلانات وجروبات الواتساب. المتقدم مش محتاج يعمل حساب، وأي طلب جديد بيوصلك إشعار.</p>
    <div class="row"><input type="text" readonly dir="ltr" value="${a(m)}" aria-label="لينك التقديم" class="w-xl spacer" id="applyUrl">
      <button class="btn" id="applyCopy">نسخ اللينك</button><a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(_())}">مشاركة واتساب</a>
      <a class="btn" target="_blank" rel="noopener" href="${a(m)}">افتح الفورم</a></div></div>
  <div class="row">
    <label class="row field-inline">الحالة<select id="rfStatus">${o(Object.entries(b).map(([e,[l]])=>[e,l]),t.status,"الجارية")}</select></label>
    <label class="row field-inline">الوظيفة<select id="rfPos">${o([...new Set(i.REC.apps.map(e=>e.position))].map(e=>[e,e]),t.position,"الكل")}</select></label>
    <label class="row field-inline">ترتيب<select id="rfSort">${o([["date","الأحدث"],["score","الأعلى درجة"]],t.sort)}</select></label>
    <label class="row field-inline">بحث<input type="search" id="rfQ" value="${a(t.q)}" placeholder="اسم أو موبايل أو رقم طلب"></label></div>
  <div class="tbl"><table><thead><tr><th>رقم الطلب</th><th>الاسم</th><th>الوظيفة</th><th>التاريخ</th><th>الدرجة المبدئية</th><th>المقابلة</th><th>القرار</th><th>الحالة</th><th></th></tr></thead><tbody>
    ${s.map(e=>`<tr><td dir="ltr">${a(e.ref)}</td><td>${a(e.name)}</td><td>${a(e.position)}</td><td>${h(u(e.at))}</td><td>${D(e.auto)}</td>
      <td class="num">${e.interview!=null?`${e.interview}/90`:"-"}</td><td>${a(e.decision)||"-"}</td><td>${f(e.status)}</td>
      <td><button class="btn sm" data-app="${e.id}">افتح</button></td></tr>`).join("")||`<tr><td colspan="9">${R("user-check","مفيش طلبات هنا",t.status||t.position||n?"غيّر الفلتر.":"انشر لينك التقديم وأول ما حد يقدّم هيظهر هنا.")}</td></tr>`}
  </tbody></table></div>
  ${i.R.admin?P("settings#positions","الوظايف المتاحة في الفورم",`<div class="tbl flat"><table><thead><tr><th>الوظيفة</th><th>ظاهرة</th></tr></thead><tbody>
    ${i.REC.positions.map(e=>`<tr><td><input type="text" data-pos="${e.id}" data-f="title" value="${a(e.title)}" class="w-lg"></td><td class="num"><input type="checkbox" data-pos="${e.id}" data-f="active"${e.active?" checked":""} aria-label="${a(e.title)} ظاهرة"></td></tr>`).join("")}
    </tbody></table></div><form class="add" id="posForm"><label>وظيفة جديدة<input type="text" name="title" required maxlength="80"></label><div><button class="btn" type="submit">${r("plus")}إضافة</button></div></form>`):""}`}function F(t){let n=t.answers,[s,$]=j(t.auto),v=e=>{let l=e.fields.flatMap(d=>d.type==="grid"?d.rows.map((c,I)=>[c,n[`${d.name}_${I}`]]):[[d.label,n[d.name]]]).filter(([,d])=>d);return l.length?`<div class="ans"><h3>${a(e.title)}</h3><table class="kv"><tbody>${l.map(([d,c])=>`<tr><th>${a(d)}</th><td class="wrap">${a(c)}</td></tr>`).join("")}</tbody></table></div>`:""};return`
  <div class="row no-print"><button class="btn" data-appback="1">${r("chevron-down","rot90")}رجوع للقايمة</button><span class="spacer"></span><button class="btn" id="appPrint">طباعة</button></div>
  <div class="card app-sum"><div class="row"><div class="spacer"><h2>${a(t.name)}</h2><div class="note"><span dir="ltr">${a(t.ref)}</span> · ${a(t.position)} · قدّم ${h(u(t.at))}</div></div>${f(t.status)}</div>
    <div class="mini"><div><span>الدرجة المبدئية</span><b>${t.auto}</b><small class="pill ${$}">${s}</small></div><div><span>المقابلة</span><b>${t.interview??"-"}</b><small>من 90</small></div><div><span>القرار</span><b class="sm">${a(t.decision)||"-"}</b></div></div>
    <div class="row no-print"><a class="btn" href="tel:${a(t.mobile)}">${a(t.mobile)}</a><a class="btn" target="_blank" rel="noopener noreferrer" href="${S(t.mobile)}">واتساب</a>${t.email?`<a class="btn" href="mailto:${a(t.email)}">إيميل</a>`:""}
      <span class="spacer"></span>${t.status!=="hired"?`<label class="row field-inline">نقل إلى<select id="appSt" data-id="${t.id}">${o(Object.entries(b).filter(([e])=>e!=="hired").map(([e,[l]])=>[e,l]),t.status)}</select></label>`:`<span class="note">اتعين بكود ${a(t.hired)} · ${a(k(t.hired))}</span>`}
      ${i.R.admin&&t.status!=="hired"?`<button class="btn primary" data-apphire="${t.id}">${r("user-check")}تعيين</button>`:""}
      ${i.R.admin&&t.status!=="hired"?`<button class="btn danger" data-appdel="${t.id}">${r("trash")}مسح الطلب</button>`:""}</div></div>
  <div class="grid2 even">
    <div class="card"><h2>${r("file-text")}الـ CV والنبذة</h2>
      <div class="row">${t.hasCv?`<button class="btn" data-appcv="${t.id}">${r("file-text")}نزّل الـ CV</button>`:'<span class="note">المتقدم مارفعش CV.</span>'}<span class="spacer"></span>${E(t.cvMatch)}</div>
      <form id="aboutForm" data-id="${t.id}" class="add-grid">
        <label class="field wide">نبذة عنه: خبرته وإمكانياته (بتظهر في ملفه لو اتعين)<textarea name="about" rows="4" maxlength="3000">${a(t.about)}</textarea></label>
        <label class="field">الـ CV مطابق لكلامه في الفورم؟<select name="match">${o(x,t.cvMatch,"لسه متراجعش")}</select></label>
        <label class="field">إيه اللي مختلف (لو فيه)<input type="text" name="note" value="${a(t.cvNote)}" maxlength="1000"></label>
        <div><button class="btn primary" type="submit">احفظ النبذة</button></div></form></div>
    <div class="card"><h2>${r("calendar-event")}دعوة المقابلة</h2>
      ${t.status==="hired"||t.status==="rejected"||t.status==="withdrawn"?`<p class="note">الطلب ده ${a(b[t.status][0])}.</p>`:`
      <form id="appInviteForm" data-id="${t.id}" class="add-grid">
        <label class="field">اليوم<input type="date" name="day" required value="${a(t.interviewAt?p(t.interviewAt).ymd:"")}" min="${A()}"></label>
        <label class="field">الساعة<input type="time" name="time" required value="${a(t.interviewAt?p(t.interviewAt).hm:"")}"></label>
        <label class="field wide">المكان<input type="text" name="place" required maxlength="200" value="${a(t.interviewPlace||U())}" placeholder="مثلًا: مكتب Everest، شارع ...، سموحة"></label>
        <div><button class="btn primary" type="submit">${t.interviewAt?"حدّث الميعاد":"احفظ الميعاد"}</button></div></form>`}
      ${t.interviewAt?`<p class="note">الميعاد: ${a(p(t.interviewAt).day)} الساعة ${a(p(t.interviewAt).time)} · ${a(t.interviewPlace)}</p>
      <div class="row no-print"><a class="btn ok" target="_blank" rel="noopener noreferrer" href="${S(t.mobile)}?text=${encodeURIComponent(w(t))}">${r("message-circle")}ابعت الدعوة واتساب</a>
        ${t.email?`<a class="btn" href="mailto:${a(t.email)}?subject=${encodeURIComponent("دعوة لمقابلة شخصية - Everest Real Estate")}&body=${encodeURIComponent(w(t))}">ابعتها إيميل</a>`:'<span class="note">مفيش إيميل متسجل.</span>'}</div>
      <details class="msg-preview"><summary>شوف الرسالة</summary><p class="wrap" data-noi18n lang="ar" dir="rtl">${a(w(t))}</p></details>`:'<p class="note">حدد اليوم والساعة والمكان، وبعدها هيظهرلك زرار يبعت الدعوة جاهزة على واتساب أو إيميل.</p>'}</div></div>
  <div class="grid2 even">
    <div class="card"><h2>${r("clipboard-check")}تقييم المقابلة</h2>
      <form id="intForm" data-id="${t.id}" class="int"><div class="tbl flat"><table><thead><tr><th>المعيار</th><th>الدرجة من 10</th></tr></thead><tbody>
        ${g.map((e,l)=>`<tr><td>${a(e)}</td><td><select name="s${l}" aria-label="${a(e)}">${o(Array.from({length:10},(d,c)=>[c+1,c+1]),t.scores[l]??"","-")}</select></td></tr>`).join("")}
        <tr class="total"><th>الإجمالي</th><th><output id="intTotal">${t.interview??0}</output> / 90</th></tr></tbody></table></div>
        <div class="add-grid"><label class="field">تاريخ المقابلة<input type="date" name="date" value="${a(t.intDate)}"></label><label class="field">مين عمل المقابلة<input type="text" name="by" value="${a(t.interviewer)}"></label>
        <label class="field wide">ملاحظات<textarea name="notes" rows="3" maxlength="3000">${a(t.notes)}</textarea></label></div>
        <div><button class="btn primary" type="submit">احفظ التقييم</button></div></form></div>
    <div class="card"><h2>${r("gavel")}القرار</h2>
      <form class="add" id="decAppForm" data-id="${t.id}"><label>القرار<select name="decision" required>${o(q.map(e=>[e,e]),t.decision,"اختار")}</select></label>
        <label class="wide">السبب / ملاحظة<input type="text" name="note" value="${a(t.decisionNote)}" maxlength="1000"></label>
        <div><button class="btn primary" type="submit">سجّل القرار</button></div></form>
      <p class="note">"تعيين" أو "قوي تعيين" بينقل الطلب لـ (عرض / للتعيين). "رفض" بيقفله. بعد ما توصل للاتفاق، دوس "تعيين" فوق عشان تضيفه للموظفين.</p></div></div>
  <div class="card answers"><h2>${r("file-text")}بيانات المتقدم</h2>${C.map(v).join("")}</div>`}export{V as recruit};
