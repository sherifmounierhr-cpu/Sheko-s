import{a as Q,b as J,c as _,d as X,e as Z}from"./chunk-BYQGEZBD.js";import{A,E as T,F as L,S as K,T as G,V as z,g as F,h as M,i as g,j as E,m as W,o as Y,q as V,r as q,s as I,t as k}from"./chunk-DPRBZLK3.js";import{C as tt,D as c,E as p,F as N,G as h,H as f,I as S,K as R,L as C,N as m,Q as at,S as et,T as j,U as st,V as nt,W as D,X as ot,Y as it,a as H,c as O,fa as dt,g as U,ga as lt,l as x,ma as rt,r as P,s as y,sa as ct,ta as pt,w as B,z as t}from"./chunk-BFA62ACV.js";import"./chunk-6XFYYAH6.js";var ht=new URLSearchParams(location.search).has("punch"),mt=e=>/حاضر|مهمة|معفى/.test(e)?"ok":/تأخير|انصراف|ناقصة/.test(e)?"warn":e==="غياب"?"bad":e==="إجازة"?"info":"";function ft(e,o){let a=t.E.summary(e,o).rows,r=a[0].w,s=S(),i=[0,1,2,3,4,5,6].map(d=>`<span class="dn" aria-hidden="true">${"حنثرخجس"[d]}</span>`).join(""),l=Array.from({length:r},()=>'<span class="d blank" aria-hidden="true"></span>').join(""),b=a.map(d=>{let u=d.type!=="يوم عمل"||d.future?"":mt(d.status),v=[`${P[d.w]} ${E(d.d)}: ${d.status}`,d.pin!=null&&`دخول ${h(d.pin)}`,d.pout!=null&&`خروج ${h(d.pout)}`,d.fin&&`خصم ${f(d.fin)} يوم`].filter(Boolean).map(O).join(H==="en"?", ":"، ");return`<button type="button" class="d ${u}${d.d===s?" today":""}" data-tip="${p(v)}" aria-label="${p(v)}">${Number(d.d.slice(8))}</button>`}).join("");return`<div class="cal" role="group" aria-label="حضور الشهر يوم بيوم">${i}${l}${b}</div>
    <p class="cal-tip note" id="calTip" aria-live="polite">اضغط على أي يوم تشوف تفاصيله.</p>
    <div class="legend"><span><i style="background:var(--ok)"></i>في الميعاد</span><span><i style="background:var(--warn)"></i>تأخير أو ناقصة</span><span><i style="background:var(--bad)"></i>غياب</span><span><i style="background:var(--info)"></i>إجازة</span></div>`}function vt(){return j()?`<div class="card"><h2>${c("clock")}البريك</h2>
    <p>فريقك: <b>${p(t.BRK_ME.team)}</b>. بريكك من <b class="tabnum">${h(y(t.BRK_ME.start))}</b> لـ <b class="tabnum">${h(y(t.BRK_ME.end))}</b>
      <span class="pill p-acc" data-brkstate>${st()}</span></p>
    <label class="row" for="ntBreak"><input id="ntBreak" type="checkbox" data-notify="break"${t.NOTIFY?.break===!1?"":" checked"}> نبّهني عند بداية البريك ونهايته</label></div>`:""}function yt(){if(!D())return"";let e=nt(C(t.ME.code)),o=et(),a=m(t.E.st.prayerMin)||15;return`<div class="card"><h2>${c("clock")}الصلاة</h2>
    ${e.length?`<div class="row">${e.map(r=>`<span class="pill ${r.at+a<=o?"p-mute":"p-acc"}">${B[r.k]} <b class="tabnum">${h(r.at)}</b></span>`).join(" ")}</div>
      <p class="note" data-praystate>${ot()}</p>`:'<p class="note">مفيش صلاة جوه ساعات شغلك النهارده.</p>'}
    <p class="note">مدة الصلاة ${a} دقيقة، ومحسوبة من وقت الشغل ومش بتأثر على بصمتك.</p>
    <label class="row" for="ntPrayer"><input id="ntPrayer" type="checkbox" data-notify="prayer"${t.NOTIFY?.prayer===!1?"":" checked"}> ذكّرني بمواعيد الصلاة</label></div>`}function gt(){if(t.VIEW||!t.ME?.code||!t.PUSH||t.PUSH==="unsupported"||!(j()||D()))return"";let e={on:`<p>التنبيهات شغالة على الموبايل ده. هتوصلك حتى لو البوابة مقفولة.</p>
      <div class="row"><button type="button" class="btn" data-push="test"${t.PUSHBUSY?" disabled":""}>${c("bell")}جرّب تنبيه</button><button type="button" class="btn" data-push="off"${t.PUSHBUSY?" disabled":""}>إيقاف</button></div>`,off:`<p>فعّل التنبيهات عشان البريك والصلاة توصلك على الموبايل حتى لو البوابة مقفولة. هيطلب منك المتصفح الإذن.</p>
      <div class="row"><button type="button" class="btn primary" data-push="on"${t.PUSHBUSY?" disabled":""}>${c("bell")}فعّل التنبيهات</button></div>`,denied:'<p class="note">التنبيهات مقفولة من إعدادات المتصفح للموقع ده. افتح إعدادات الموقع، اسمح بالإشعارات، وارجع جرّب تاني.</p>',install:"<p>على الأيفون لازم تضيف البوابة لشاشة الرئيسية الأول: دوس زرار المشاركة، اختار (إضافة إلى الشاشة الرئيسية)، افتح البوابة من الأيقونة الجديدة، وبعدين فعّل التنبيهات من هنا.</p>"}[t.PUSH];return e?`<div class="card"><h2>${c("bell")}تنبيهات الجهاز</h2>${e}</div>`:""}function kt(){if(t.VIEW||!t.BDAY?.me||!t.ME?.code)return"";try{if(localStorage.getItem(it())==="1")return""}catch{}return`<div class="card bday" role="status">${c("gift")}<div class="grow"><b>كل سنة وانت طيب يا ${p(R(C(t.ME.code)))}</b>
    <p>النهارده عيد ميلادك. الشركة كلها بتتمنالك سنة حلوة ومليانة نجاح.</p></div>
    <button type="button" class="btn ghost icon-only" data-bday-hide aria-label="إخفاء">${c("x")}</button></div>`}var wt=e=>!!e&&!!e.phone&&!!e.national_id&&e.has_photo&&e.has_id_front;function Mt(){let e=t.MYPROF;if(t.VIEW||!t.ME?.code||!e||wt(e))return"";let o=(a,r)=>a?`<span class="pill p-ok">${r} اتسجلت</span>`:"";return`<form class="card" id="profForm" autocomplete="off"><h2>كمّل بياناتك</h2>
    <p class="note">الإدارة محتاجة بياناتك دي لملفك في الشركة. بتتشاف من الإدارة (والموبايل والصورة وتاريخ الميلاد من مديرك كمان)، ومحدش غيرهم.</p>
    <div class="grid-form">
      <label for="pfPhone">رقم الموبايل ${o(e.phone,"الرقم")}</label><input id="pfPhone" type="tel" name="phone" inputmode="tel" autocomplete="tel" placeholder="01012345678" value="${p(e.phone||"")}"${e.phone?"":" required"}>
      <label for="pfNid">الرقم القومي (14 رقم) ${o(e.national_id,"الرقم")}</label><input id="pfNid" type="text" name="nid" inputmode="numeric" maxlength="14" autocomplete="off" value="${p(e.national_id||"")}"${e.national_id?"":" required"}>
      <label for="pfPhoto">صورتك الشخصية ${o(e.has_photo,"الصورة")}</label><input id="pfPhoto" type="file" name="photo" accept="image/*"${e.has_photo?"":" required"}>
      <label for="pfFront">صورة البطاقة (الوش) ${o(e.has_id_front,"الصورة")}</label><input id="pfFront" type="file" name="front" accept="image/*"${e.has_id_front?"":" required"}>
      <label for="pfBack">صورة البطاقة (الضهر) ${o(e.has_id_back,"الصورة")}</label><input id="pfBack" type="file" name="back" accept="image/*">
    </div>
    ${e.consented?"":'<label class="row" for="pfConsent"><input id="pfConsent" type="checkbox" name="consent" required> بوافق إن الشركة تسجّل بياناتي دي وتستخدمها في شؤون الشغل بس.</label>'}
    <div class="row"><button type="submit" class="btn primary">حفظ بياناتي</button></div><p class="note" id="profMsg" role="status"></p></form>`}var $=e=>t.SHOW_PAY?g(e):'<span class="hidden-amt" aria-label="مخفي">•••••</span>';function It(e){let o=C(t.ME.code);if(!o)return t.R.admin?`${M("alert-triangle",`حسابك مربوط بالكود ${p(t.ME.code)} ومفيش موظف بالكود ده`,"اختار الكود الصح لحسابك من (الإعدادات والفرق) في جدول المستخدمين.")}<div class="row" style="justify-content:center"><button class="btn primary" data-go="set">افتح الإعدادات</button></div>`:M("alert-triangle","حسابك مربوط بكود موظف مش ظاهر","كلم مدير النظام يراجع ربط حسابك.");let a=t.E.toDate(o,e),r=a.s,s=t.E.st,i=t.E.permUsed(t.ME.code,e),l=m(s.permAllowH)*60,b=t.S.actions.filter(n=>n.code===t.ME.code&&n.status==="approved").sort((n,w)=>w.day.localeCompare(n.day)),d=b.filter(n=>!n.ackAt),u=[...new Set([...s.weekend,...Y(o.off)?[Number(o.off)]:[]])].map(n=>P[n]).join(" و "),v=t.S.checkins.find(n=>n.code===t.ME.code),bt=(s.lateTiers.find(n=>n[1]>0)?.[0]??1)-1,$t=Math.round(a.elapsed/a.total*100);return`
  ${kt()}
  <div class="card hero"><img class="wm" src="img/mark-white.png" alt="">
    <div class="row"><div class="spacer"><h2>أهلاً ${p(R(o))}</h2><div class="note" data-date></div></div><b class="clock tabnum" data-clock aria-hidden="true"></b></div>
    <div><div class="note">المستحق لحد ${a.upTo?E(a.upTo):"دلوقتي"} (تقديري)</div><div class="big tabnum">${$(a.netToDate)} <small>جنيه</small></div>
      <button type="button" class="btn sm pay-eye" data-pay-eye aria-pressed="${t.SHOW_PAY}">${c("eye")}${t.SHOW_PAY?"إخفاء المرتب":"إظهار المرتب"}</button></div>
    <div><span class="track" role="progressbar" aria-label="أيام الشهر اللي عدت" aria-valuemin="0" aria-valuemax="${a.total}" aria-valuenow="${a.elapsed}"><i style="width:${$t}%"></i></span>
      <div class="note">${a.elapsed} من ${a.total} يوم في الشهر · صافي الشهر المتوقع ${$(a.rnd)}</div></div>
    <div class="hero-stats">
      <div><span>خصم الحضور</span><b class="tabnum">${$(a.late)}</b></div>
      <div><span>جزاءات</span><b class="tabnum">${$(a.pen)}</b></div>
      <div><span>منح وعمولات</span><b class="tabnum">${$(a.bonus+m(a.p.commission)+m(a.p.ret))}</b></div>
      <div><span>رصيد الأذونات</span><b class="tabnum">${N(Math.max(0,l-i))}</b></div>
    </div>
    <div class="row"><button class="btn primary" data-go="field">${c("map-pin")}سجل تواجدي</button><button class="btn" data-go="mine">${c("calendar-event")}اطلب إذن أو إجازة</button>
    ${v?`<span class="note">آخر تسجيل: ${p(F(v.kind))} ${W(v.ts)}</span>`:""}</div></div>
  ${Mt()}
  ${vt()}
  ${yt()}
  ${gt()}
  ${Pt()}
  ${Ct()}
  ${d.length?`<div class="banner">${c("bell")}عندك ${d.length} ${d.length===1?"إجراء جديد":"إجراءات جديدة"} من الإدارة. راجعها في (الجزاءات والمنح) تحت وأكد إنك اطلعت.</div>`:""}
  ${z()}
  <div class="grid2">
    <div class="card"><h2>${c("calendar-event")}حضوري الشهر ده</h2>${ft(o,e)}
      <div class="kpis">
        <div class="kpi"><span>حضور</span><b>${r.pres}<small class="note"> / ${r.req}</small></b></div>
        <div class="kpi ${r.abs?"bad":""}"><span>غياب</span><b>${r.abs}</b></div>
        <div class="kpi"><span>تأخير</span><b>${r.latec}<small class="note"> مرة</small></b></div>
        <div class="kpi"><span>الالتزام</span><b>${r.commit==null?"-":Math.round(r.commit*100)+"%"}</b></div>
      </div>
      <div><button class="btn" data-go="mine">التفاصيل يوم بيوم</button></div></div>
    <div class="card"><h2>${c("clock")}مواعيدي</h2><table class="kv"><tbody>
      <tr><th>الحضور</th><td>${o.exempt?'<span class="pill p-info">معفى من البصمة</span>':h(y(o.in||s.in))}</td></tr>
      <tr><th>الانصراف</th><td>${o.exempt?"-":h(y(o.out||s.out))}</td></tr>
      <tr><th>الإجازة الأسبوعية</th><td>${u||"-"}</td></tr>
      <tr><th>رصيد الأذونات</th><td>${N(Math.max(0,l-i))} من ${f(s.permAllowH)} ساعة</td></tr>
      <tr><th>السماح في التأخير</th><td>${bt} دقيقة</td></tr>
      <tr><th>آخر يوم بصمة متسجل</th><td>${t.LAST?E(t.LAST):"-"}</td></tr></tbody></table></div>
  </div>
  ${k("gavel","الجزاءات والمنح",b.length?b.map(n=>`<div class="act">
    <div class="row">${q(n.kind)}<b>${I(n,a.rate)}</b><span class="note">${E(n.day)}</span>${n.ackAt?'<span class="pill p-mute">اطلعت</span>':""}</div>
    <div>${p(n.reason)}${n.policyId?` <span class="note">(${p(t.S.policy.find(w=>w.id===n.policyId)?.title||"بند لائحة")}${n.occurrence?` - مرة ${n.occurrence}`:""})</span>`:""}</div>
    ${n.objection?`<div class="note">تظلمك: ${p(n.objection)}</div>`:""}
    ${n.ackAt?"":`<div class="row"><button class="btn ok" data-ack="${n.id}">اطلعت</button><input type="text" data-objt="${n.id}" placeholder="عندك اعتراض؟ اكتبه هنا" class="grow" aria-label="تظلم"><button class="btn" data-obj="${n.id}">إرسال تظلم</button></div>`}
    ${V("actions",n.id)}</div>`).join("")+(a.penCapped?`<p class="note">الجزاءات اتحددت بحد أقصى ${f(s.maxPenaltyDays)} يوم في الشهر.</p>`:""):M("check","مفيش جزاءات أو منح الشهر ده"),d.length>0,d.length?`<span class="badge">${d.length}</span>`:"")}
  ${k("cash",`تفاصيل الراتب (${e.split("-").reverse().join("/")})`,`<table class="kv"><tbody>
    <tr><th>الراتب</th><td>${$(a.sal)}</td></tr><tr><th>المستحق عن ${a.elapsed} من ${a.total} يوم</th><td>${$(a.earned)}</td></tr>
    ${m(a.p.commission)?`<tr><th>عمولات</th><td>${$(a.p.commission)}</td></tr>`:""}${m(a.p.ret)?`<tr><th>مردودات</th><td>${$(a.p.ret)}</td></tr>`:""}
    ${a.bonus?`<tr><th>منح استثنائية</th><td>${$(a.bonus)}</td></tr>`:""}
    <tr><th>خصم الحضور (${f(a.days)} يوم × ${f(a.rate)})</th><td>- ${$(a.late)}</td></tr>
    ${a.pen?`<tr><th>جزاءات</th><td>- ${$(a.pen)}</td></tr>`:""}
    ${["adminDed","daysDed","regDed","advance"].map(n=>m(a.p[n])?`<tr><th>${{adminDed:"خصومات إدارية",daysDed:"خصم أيام",regDed:"تطبيق اللائحة",advance:"سلف"}[n]}</th><td>- ${$(a.p[n])}</td></tr>`:"").join("")}
    <tr><th>طريقة الصرف</th><td>${a.method==="bank"?`بنك <span dir="ltr">${p(o.account)}</span>`:"نقدي"}</td></tr></tbody></table>
    <p class="note">الأرقام تقديرية لحد ما الإدارة تعتمد كشف المرتبات.</p>`)}
  ${k("chart-bar","مقارنة الشهور",Et(),!!t.COMP)}
  ${t.S.policy.some(n=>n.active)?k("file-text","لائحة الشركة",`<div class="tbl flat"><table><thead><tr><th>رقم</th><th>البند</th><th>التفاصيل</th><th>الجزاء بالتكرار في الشهر</th></tr></thead><tbody>
    ${t.S.policy.filter(n=>n.active).map(n=>`<tr><td>${p(n.ref)}</td><td>${p(n.title)}${n.category?` <span class="note">(${p(n.category)})</span>`:""}</td><td class="wrap">${p(n.body)}</td><td>${n.steps.map((w,ut)=>`${ut+1}: ${dt(w)}`).join("، ")}</td></tr>`).join("")}
  </tbody></table></div>`):""}`}function Et(){if(!t.COMP)return`<div><button class="btn" id="loadComp">${c("chart-bar")}اعرض مقارنة الشهور</button></div>`;if(!t.COMP.length)return M("chart-bar","مفيش شهور سابقة لسه");let e=Math.max(1,...t.COMP.map(a=>Math.max(a.sal,a.rnd))),o=a=>a.split("-").reverse().join("/");return`<div class="bars" aria-hidden="true">${t.COMP.map(a=>`<div class="b"><span>${o(a.ym)}</span><span class="track"><i class="${a.days>2?"low":a.days>.5?"mid":""}" style="width:${Math.max(2,Math.min(100,Math.round(a.rnd/e*100)))}%"></i></span><b class="tabnum">${g(a.rnd)}</b></div>`).join("")}</div>
  <div class="legend" aria-hidden="true"><span><i style="background:var(--accent)"></i>خصم أقل من نص يوم</span><span><i style="background:var(--warn)"></i>لحد يومين</span><span><i style="background:var(--bad)"></i>أكتر من يومين</span></div>
  <div class="tbl flat"><table><caption class="sr-only">مقارنة صافي المرتب والخصومات بالشهور</caption><thead><tr><th>الشهر</th><th>غياب</th><th>تأخير (مرات / د)</th><th>أيام الخصم</th><th>جزاءات</th><th>منح</th><th>الصافي</th></tr></thead><tbody>
  ${t.COMP.map(a=>`<tr><td>${o(a.ym)}</td><td class="num">${a.abs}</td><td class="num">${a.latec} / ${a.latem}</td><td class="num">${f(a.days)}</td><td class="num">${a.pen?g(a.pen):"-"}</td><td class="num">${a.bonus?g(a.bonus):"-"}</td><td class="num"><b>${g(a.rnd)}</b></td></tr>`).join("")}
  </tbody></table></div>`}function St(){let e=[],o=(s,i,l)=>e.push({ic:s,text:i,go:l});if(!t.VIEW)for(let s of t.BDAY?.team||[])o("gift",s.days===0?`النهارده عيد ميلاد ${s.name}، ابعتله تهنئة`:`بكره عيد ميلاد ${s.name}، جهّز له تهنئة`);if(!t.VIEW&&t.NEWSTAFF?.length&&o("fingerprint",`${t.NEWSTAFF.length===1?"فيه موظف جديد":`فيه ${t.NEWSTAFF.length} موظفين جداد`} على جهاز البصمة محتاج استكمال بياناته`,"empdata"),t.R.admin||t.R.manager){let s=t.S.perms.filter(l=>l.rawStatus==="pending"&&lt(l)).length;s&&o("clipboard-check",`${s} ${s===1?"طلب إذن أو إجازة مستني":"طلبات أذونات وإجازات مستنية"} قرارك`,"requests");let i=t.S.meetings.filter(l=>l.rawStatus==="pending"&&at(l)).length;i&&o("briefcase",`${i} ${i===1?"اجتماع عميل مستني":"اجتماعات عملاء مستنية"} مراجعتك`,"meet")}if(t.R.admin){let s=t.S.actions.filter(i=>i.status==="pending"||i.objection&&!i.decisionNote).length;s&&o("gavel",`${s} ${s===1?"جزاء أو منحة أو تظلم مستني":"جزاءات ومنح وتظلمات مستنية"} قرارك`,"actions")}if(t.EV&&t.EVOPEN&&t.EV.week.starts_on===pt()){let s=0;for(let i of K().filter(l=>l.edit&&!t.R.admin))for(let l of G(i.team.id))for(let b of i.cats)ct(l.code,t.EV.week.id,b)||s++;s&&o("star",`باقي ${s} تقييم الأسبوع ده، آخر ميعاد الخميس 12 بالليل`,"weekly")}let a=t.TR&&L();if(a&&a.status==="active"){let s=T(a);s.ps.some(d=>d.from<=S()&&!A(a,d.n,"self"))&&o("clipboard-check","استبيان فترة التدريب مستنيك","train");let i=t.TR.videos.filter(d=>d.active&&d.period<=Math.max(s.cur,1)),l=i.filter(d=>!t.TR.views.some(u=>u.code===a.code&&u.video===d.id)).length;l&&o("video",`${l} ${l===1?"فيديو تدريب لسه متشافش":"فيديوهات تدريب لسه متشافتش"}`,"train");let b=i.map(d=>rt(d.id)).filter(Boolean).filter(d=>!t.TR.attempts.some(u=>u.code===a.code&&u.quiz===d.id&&u.passed)).length;b&&o("checklist",`${b} ${b===1?"اختبار":"اختبارات"} تدريب لسه محتاج تنجح فيها`,"train")}if(t.TR&&t.ME.code){let s=t.TR.plans.filter(i=>i.status==="active"&&i.mentor===t.ME.code&&T(i).ps.some(l=>l.from<=S()&&!A(i,l.n,"mentor"))).length;s&&o("school",`تقييم المدرب مستني لـ ${s} ${s===1?"متدرب":"متدربين"}`,"trainees")}if(t.REC&&(t.R.admin||t.R.recruiter)){let s=t.REC.apps.filter(i=>i.status==="new").length;s&&o("user-check",`${s} ${s===1?"طلب توظيف جديد":"طلبات توظيف جديدة"} محتاجة فرز`,"recruit")}let r=t.S.actions.filter(s=>s.code===t.ME.code&&s.status==="approved"&&!s.ackAt).length;return r&&o("bell",`${r} ${r===1?"إجراء من الإدارة محتاج":"إجراءات من الإدارة محتاجة"} تأكيد إنك اطلعت`,""),e}function Ct(){if(!x)return t.R.admin?`<div class="banner">${c("alert-triangle")}قائمة المهام لسه مش متفعلة. شغّل neon/007_todos.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`:"";let e=St(),o=Q(),a=o.filter(i=>i.status==="open").sort(X),r=o.filter(i=>i.status==="done"&&i.doneAt&&Date.now()-Date.parse(i.doneAt)<7*864e5).sort((i,l)=>l.doneAt.localeCompare(i.doneAt)),s=a.filter(J).length;return`<div class="card todo"><h2>${c("list-check")}مهامي <span class="note">${a.length?`${a.length} مفتوحة${s?` · <b class="bad-txt">${s} متأخرة</b>`:""}`:"مفيش مهام مفتوحة"}</span></h2>
    ${e.length?`<ul class="todo-auto" aria-label="من البوابة">${e.map(i=>`<li>${c(i.ic)}<span class="grow">${p(i.text)}</span>${i.go&&tt.some(([l,,b])=>l===i.go&&b(t.R))?`<button class="btn" data-go="${i.go}">افتح</button>`:""}</li>`).join("")}</ul>`:""}
    ${a.length?`<div class="todo-list">${_(a)}</div>`:e.length?"":'<p class="note">رتب شغلك هنا: اكتب المهمة وميعادها، وعلّم عليها لما تخلص.</p>'}
    ${Z("todoForm",t.ME.code)}
    ${r.length?k("check#tdone",`خلصت آخر 7 أيام (${r.length})`,`<div class="todo-list">${_(r)}</div>`):""}</div>`}function Pt(){if(t.VIEW||!t.PUNCH?.allowed)return"";let e=t.PUNCH.device,o=t.PUNCH.today||[],a=`<h2>${c("fingerprint")}بصمة الموبايل</h2>`,r=t.PUNCH_MSG?`<p class="note" id="punchMsg" role="status">${p(t.PUNCH_MSG)}</p>`:'<p class="note" id="punchMsg" role="status"></p>';return t.PUNCH_LOCK?t.PUNCH.consent?e?e.status==="pending"?`<div class="card">${a}<p><span class="pill p-warn">مستني موافقة الإدارة</span> ${p(e.label||"")}</p>
    <p class="note">أول ما الإدارة توافق على موبايلك هيوصلك إشعار وتقدر تبصم.</p></div>`:`<div class="card punch${ht?" want":""}" id="punchCard">${a}
    <div class="punch-row"><button class="btn primary punch-btn" type="button" data-punch="go">${c("fingerprint")}ابصم دلوقتي</button>
      <video id="punchCam" class="punch-cam" playsinline muted hidden aria-label="معاينة الكاميرا"></video></div>
    ${r}
    ${o.length?`<p class="note">بصمات النهارده من الموبايل: ${o.map(s=>`<b class="tabnum">${h(y(U(s.ts)))}</b>`).join(" · ")}</p>`:'<p class="note">جوه المكتب بس. هياخد بصمة الوش وصورة سيلفي وموقعك.</p>'}</div>`:`<div class="card">${a}
    <p>سجّل الموبايل ده مرة واحدة. هيطلب منك بصمة الوش أو الإصبع، وبعدها الإدارة توافق عليه.</p>
    <div><button class="btn primary" type="button" data-punch="register">${c("plus")}سجّل موبايلي</button></div>${r}</div>`:`<div class="card">${a}
    <p>عشان تبصم من موبايلك، مع كل بصمة بتتاخد صورة سيلفي صغيرة وموقعك.</p>
    <p class="note">الصورة بيشوفها مدير النظام ومديرك بس، وبتتمسح بعد 90 يوم. بصمة وشك نفسها بتفضل على موبايلك ومبتتبعتش لينا.</p>
    <div><button class="btn primary" type="button" data-punch="consent">موافق</button></div></div>`:`<div class="card">${a}<p class="note">الموبايل أو المتصفح ده مش بيدعم بصمة الوش أو الإصبع. افتح البوابة من موبايلك (Safari على الآيفون أو Chrome على الأندرويد) واتأكد إن عليه قفل شاشة ببصمة.</p></div>`}export{It as home};
