import{a as Z,b as tt,c as N,d as at,e as st}from"./chunk-I6WIBRSE.js";import{e as X}from"./chunk-UMSFCY5G.js";import{A as R,E as _,F as G,S as z,T as Q,V as J,g as L,h,i as M,j as f,m as W,o as Y,q,r as V,s as K,t as S}from"./chunk-7VVZHBAR.js";import{C as et,D as p,E as b,F as x,G as m,H as g,I as T,K as C,L as y,N as v,Q as nt,S as it,T as j,U as ot,V as dt,W as O,X as lt,Y as rt,a as H,c as U,fa as ct,g as B,ga as pt,ha as D,l as F,na as bt,r as A,s as w,ta as ut,ua as $t,w as I,z as t}from"./chunk-ZARFKBHC.js";import"./chunk-6XFYYAH6.js";var mt=()=>y(t.ME?.code)?.position==="owner",P=(e,s)=>`<button class="btn sm" data-go="${e}">${b(s)}</button>`;function kt(){let e=t.LAST||"",s=e?D().filter(c=>!c.exempt).map(c=>t.E.dayRow(c,e)).filter(c=>c.type==="يوم عمل"&&!c.future):[],a=c=>s.filter(r=>c.test(r.status)).length,i=s.filter(c=>c.status==="غياب").length,n=a(/تأخير|انصراف|ناقصة/),o=s.filter(c=>c.status==="إجازة").length,l=s.length-i-n-o;return s.length?`<div class="card"><h2>${p("users")}الشركة يوم ${b(f(e))}</h2>
    <div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))">
      <div class="kpi ok"><span>حاضرين</span><b>${l}<small class="note"> / ${s.length}</small></b></div>
      <div class="kpi"><span>متأخرين أو ناقصين</span><b>${n}</b></div>
      <div class="kpi ${i?"bad":""}"><span>غايبين</span><b>${i}</b></div>
      <div class="kpi"><span>في إجازة</span><b>${o}</b></div>
    </div><div class="row">${P("live","الفريق مباشر")}${P("sum","ملخص الحضور")}</div></div>`:`<div class="card"><h2>${p("users")}الشركة النهارده</h2>${h("clock","لسه مفيش بصمات اتسجلت","الأرقام بتظهر أول ما تتسجل بصمات اليوم.")}</div>`}function wt(){let e=[["الأذونات والإجازات",t.S.perms.filter(s=>s.rawStatus==="pending").length,"requests"],["الجزاءات والمنح",t.S.actions.filter(s=>s.status==="pending").length,"actions"],["اجتماعات العملاء",t.S.meetings.filter(s=>s.rawStatus==="pending").length,"meet"],["طلبات توظيف جديدة",t.REC?.apps.filter(s=>s.status==="new").length||0,"recruit"]].filter(s=>s[1]>0);return`<div class="card"><h2>${p("clipboard-check")}مستني قرارك</h2>
    ${e.length?`<div class="tbl flat"><table><tbody>${e.map(([s,a,i])=>`<tr><td>${b(s)}</td><td class="num"><span class="pill p-warn">${a}</span></td><td>${P(i,"افتح")}</td></tr>`).join("")}</tbody></table></div>`:h("check","مفيش حاجة مستنية قرارك")}</div>`}function Mt(e){let s=new Map;for(let i of D()){if(i.exempt)continue;let n=t.E.summary(i,e);if(n.commit==null||!n.rows.some(c=>c.count>0))continue;let o=i.teamId||"",l=s.get(o)||{name:t.S.teams.find(c=>c.id===i.teamId)?.name||"من غير فريق",sum:0,n:0,abs:0};l.sum+=n.commit,l.n++,l.abs+=n.abs,s.set(o,l)}let a=[...s.values()].map(i=>({...i,p:Math.round(i.sum/i.n*100)})).sort((i,n)=>n.p-i.p);return a.length?`<div class="card"><h2>${p("chart-bar")}التزام الفرق الشهر ده</h2><div class="cbars">
    ${a.map(i=>`<div class="cbar"><span title="${b(i.name)}">${b(i.name)}</span><span class="track"><i class="${i.p<60?"low":i.p<80?"mid":""}" style="width:${i.p}%"></i></span><b class="num tabnum">${i.p}%</b></div>`).join("")}</div>
    <p class="note">نسبة الالتزام بمواعيد الحضور والانصراف. أقل فريق هو أول واحد تتابعه.</p>
    <div>${P("dash","لوحة المتابعة")}</div></div>`:""}function St(e){let s=t.CRM?.leads;if(!s?.length)return"";let a=s.filter(l=>String(l.at||"").slice(0,7)===e),i=s.filter(X),n=i.filter(l=>l.owner&&!l.first).length,o=i.filter(l=>!l.owner).length;return`<div class="card"><h2>${p("phone")}الليدز</h2>
    <div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="kpi"><span>جديدة الشهر ده</span><b>${a.length}</b></div><div class="kpi"><span>مفتوحة</span><b>${i.length}</b></div>
      <div class="kpi ${n?"bad":""}"><span>موزعة ولسه ما اتكلمش فيها</span><b>${n}</b></div><div class="kpi ${o?"bad":""}"><span>مش موزعة</span><b>${o}</b></div></div>
    <div>${P("crm","توزيع الليدز")}</div></div>`}function ht(e,s=""){let a=y(t.ME.code);return`${s}
  <div class="card hero"><img class="wm" src="img/mark-white.png" alt="">
    <div class="row"><div class="spacer"><h2>أهلاً ${b(C(a))}</h2><div class="note" data-date></div></div><b class="clock tabnum" data-clock aria-hidden="true"></b></div>
    <p class="note">الشركة في نظرة واحدة: الحضور، وما ينتظر قرارك، والتزام الفرق.</p>
    <div class="row"><button class="btn primary" data-go="org">${p("sitemap")}الهيكل الوظيفي</button><button class="btn" data-go="reports">${p("file-text")}التقارير</button></div></div>
  <div class="grid2">${kt()}${wt()}</div>
  ${Mt(e)}
  ${St(e)}`}var Et=new URLSearchParams(location.search).has("punch"),Ct=e=>/حاضر|مهمة|معفى/.test(e)?"ok":/تأخير|انصراف|ناقصة/.test(e)?"warn":e==="غياب"?"bad":e==="إجازة"?"info":"";function Pt(e,s){let a=t.E.summary(e,s).rows,i=a[0].w,n=T(),o=[0,1,2,3,4,5,6].map(r=>`<span class="dn" aria-hidden="true">${"حنثرخجس"[r]}</span>`).join(""),l=Array.from({length:i},()=>'<span class="d blank" aria-hidden="true"></span>').join(""),c=a.map(r=>{let $=r.type!=="يوم عمل"||r.future?"":Ct(r.status),k=[`${A[r.w]} ${f(r.d)}: ${r.status}`,r.pin!=null&&`دخول ${m(r.pin)}`,r.pout!=null&&`خروج ${m(r.pout)}`,r.fin&&`خصم ${g(r.fin)} يوم`].filter(Boolean).map(U).join(H==="en"?", ":"، ");return`<button type="button" class="d ${$}${r.d===n?" today":""}" data-tip="${b(k)}" aria-label="${b(k)}">${Number(r.d.slice(8))}</button>`}).join("");return`<div class="cal" role="group" aria-label="حضور الشهر يوم بيوم">${o}${l}${c}</div>
    <p class="cal-tip note" id="calTip" aria-live="polite">اضغط على أي يوم تشوف تفاصيله.</p>
    <div class="legend"><span><i style="background:var(--ok)"></i>في الميعاد</span><span><i style="background:var(--warn)"></i>تأخير أو ناقصة</span><span><i style="background:var(--bad)"></i>غياب</span><span><i style="background:var(--info)"></i>إجازة</span></div>`}function Tt(){return j()?`<div class="card"><h2>${p("clock")}البريك</h2>
    <p>فريقك: <b>${b(t.BRK_ME.team)}</b>. بريكك من <b class="tabnum">${m(w(t.BRK_ME.start))}</b> لـ <b class="tabnum">${m(w(t.BRK_ME.end))}</b>
      <span class="pill p-acc" data-brkstate>${ot()}</span></p>
    <label class="row" for="ntBreak"><input id="ntBreak" type="checkbox" data-notify="break"${t.NOTIFY?.break===!1?"":" checked"}> نبّهني عند بداية البريك ونهايته</label></div>`:""}function At(){if(!O())return"";let e=dt(y(t.ME.code)),s=it(),a=v(t.E.st.prayerMin)||15;return`<div class="card"><h2>${p("clock")}الصلاة</h2>
    ${e.length?`<div class="row">${e.map(i=>`<span class="pill ${i.at+a<=s?"p-mute":"p-acc"}">${I[i.k]} <b class="tabnum">${m(i.at)}</b></span>`).join(" ")}</div>
      <p class="note" data-praystate>${lt()}</p>`:'<p class="note">مفيش صلاة جوه ساعات شغلك النهارده.</p>'}
    <p class="note">مدة الصلاة ${a} دقيقة، ومحسوبة من وقت الشغل ومش بتأثر على بصمتك.</p>
    <label class="row" for="ntPrayer"><input id="ntPrayer" type="checkbox" data-notify="prayer"${t.NOTIFY?.prayer===!1?"":" checked"}> ذكّرني بمواعيد الصلاة</label></div>`}function Rt(){if(t.VIEW||!t.ME?.code||!t.PUSH||t.PUSH==="unsupported"||!(j()||O()))return"";let e={on:`<p>التنبيهات شغالة على الموبايل ده. هتوصلك حتى لو البوابة مقفولة.</p>
      <div class="row"><button type="button" class="btn" data-push="test"${t.PUSHBUSY?" disabled":""}>${p("bell")}جرّب تنبيه</button><button type="button" class="btn" data-push="off"${t.PUSHBUSY?" disabled":""}>إيقاف</button></div>`,off:`<p>فعّل التنبيهات عشان البريك والصلاة توصلك على الموبايل حتى لو البوابة مقفولة. هيطلب منك المتصفح الإذن.</p>
      <div class="row"><button type="button" class="btn primary" data-push="on"${t.PUSHBUSY?" disabled":""}>${p("bell")}فعّل التنبيهات</button></div>`,denied:'<p class="note">التنبيهات مقفولة من إعدادات المتصفح للموقع ده. افتح إعدادات الموقع، اسمح بالإشعارات، وارجع جرّب تاني.</p>',install:"<p>على الأيفون لازم تضيف البوابة لشاشة الرئيسية الأول: دوس زرار المشاركة، اختار (إضافة إلى الشاشة الرئيسية)، افتح البوابة من الأيقونة الجديدة، وبعدين فعّل التنبيهات من هنا.</p>"}[t.PUSH];return e?`<div class="card"><h2>${p("bell")}تنبيهات الجهاز</h2>${e}</div>`:""}function vt(){if(t.VIEW||!t.BDAY?.me||!t.ME?.code)return"";try{if(localStorage.getItem(rt())==="1")return""}catch{}return`<div class="card bday" role="status">${p("gift")}<div class="grow"><b>كل سنة وانت طيب يا ${b(C(y(t.ME.code)))}</b>
    <p>النهارده عيد ميلادك. الشركة كلها بتتمنالك سنة حلوة ومليانة نجاح.</p></div>
    <button type="button" class="btn ghost icon-only" data-bday-hide aria-label="إخفاء">${p("x")}</button></div>`}var _t=e=>!!e&&!!e.phone&&!!e.national_id&&e.has_photo&&e.has_id_front;function Nt(){let e=t.MYPROF;if(t.VIEW||!t.ME?.code||!e||_t(e))return"";let s=(a,i)=>a?`<span class="pill p-ok">${i} اتسجلت</span>`:"";return`<form class="card" id="profForm" autocomplete="off"><h2>كمّل بياناتك</h2>
    <p class="note">الإدارة محتاجة بياناتك دي لملفك في الشركة. بتتشاف من الإدارة (والموبايل والصورة وتاريخ الميلاد من مديرك كمان)، ومحدش غيرهم.</p>
    <div class="grid-form">
      <label for="pfPhone">رقم الموبايل ${s(e.phone,"الرقم")}</label><input id="pfPhone" type="tel" name="phone" inputmode="tel" autocomplete="tel" placeholder="01012345678" value="${b(e.phone||"")}"${e.phone?"":" required"}>
      <label for="pfNid">الرقم القومي (14 رقم) ${s(e.national_id,"الرقم")}</label><input id="pfNid" type="text" name="nid" inputmode="numeric" maxlength="14" autocomplete="off" value="${b(e.national_id||"")}"${e.national_id?"":" required"}>
      <label for="pfPhoto">صورتك الشخصية ${s(e.has_photo,"الصورة")}</label><input id="pfPhoto" type="file" name="photo" accept="image/*"${e.has_photo?"":" required"}>
      <label for="pfFront">صورة البطاقة (الوش) ${s(e.has_id_front,"الصورة")}</label><input id="pfFront" type="file" name="front" accept="image/*"${e.has_id_front?"":" required"}>
      <label for="pfBack">صورة البطاقة (الضهر) ${s(e.has_id_back,"الصورة")}</label><input id="pfBack" type="file" name="back" accept="image/*">
    </div>
    ${e.consented?"":'<label class="row" for="pfConsent"><input id="pfConsent" type="checkbox" name="consent" required> بوافق إن الشركة تسجّل بياناتي دي وتستخدمها في شؤون الشغل بس.</label>'}
    <div class="row"><button type="submit" class="btn primary">حفظ بياناتي</button></div><p class="note" id="profMsg" role="status"></p></form>`}var u=e=>t.SHOW_PAY?M(e):'<span class="hidden-amt" aria-label="مخفي">•••••</span>';function oa(e){if(mt())return ht(e,vt());let s=y(t.ME.code);if(!s)return t.R.admin?`${h("alert-triangle",`حسابك مربوط بالكود ${b(t.ME.code)} ومفيش موظف بالكود ده`,"اختار الكود الصح لحسابك من (الإعدادات والفرق) في جدول المستخدمين.")}<div class="row" style="justify-content:center"><button class="btn primary" data-go="set">افتح الإعدادات</button></div>`:h("alert-triangle","حسابك مربوط بكود موظف مش ظاهر","كلم مدير النظام يراجع ربط حسابك.");let a=t.E.toDate(s,e),i=a.s,n=t.E.st,o=t.E.permUsed(t.ME.code,e),l=v(n.permAllowH)*60,c=t.S.actions.filter(d=>d.code===t.ME.code&&d.status==="approved").sort((d,E)=>E.day.localeCompare(d.day)),r=c.filter(d=>!d.ackAt),$=[...new Set([...n.weekend,...Y(s.off)?[Number(s.off)]:[]])].map(d=>A[d]).join(" و "),k=t.S.checkins.find(d=>d.code===t.ME.code),ft=(n.lateTiers.find(d=>d[1]>0)?.[0]??1)-1,gt=Math.round(a.elapsed/a.total*100);return`
  ${vt()}
  <div class="card hero"><img class="wm" src="img/mark-white.png" alt="">
    <div class="row"><div class="spacer"><h2>أهلاً ${b(C(s))}</h2><div class="note" data-date></div></div><b class="clock tabnum" data-clock aria-hidden="true"></b></div>
    <div><div class="note">المستحق لحد ${a.upTo?f(a.upTo):"دلوقتي"} (تقديري)</div><div class="big tabnum">${u(a.netToDate)} <small>جنيه</small></div>
      <button type="button" class="btn sm pay-eye" data-pay-eye aria-pressed="${t.SHOW_PAY}">${p("eye")}${t.SHOW_PAY?"إخفاء المرتب":"إظهار المرتب"}</button></div>
    <div><span class="track" role="progressbar" aria-label="أيام الشهر اللي عدت" aria-valuemin="0" aria-valuemax="${a.total}" aria-valuenow="${a.elapsed}"><i style="width:${gt}%"></i></span>
      <div class="note">${a.elapsed} من ${a.total} يوم في الشهر · صافي الشهر المتوقع ${u(a.rnd)}</div></div>
    <div class="hero-stats">
      <div><span>خصم الحضور</span><b class="tabnum">${u(a.late)}</b></div>
      <div><span>جزاءات</span><b class="tabnum">${u(a.pen)}</b></div>
      <div><span>منح وعمولات</span><b class="tabnum">${u(a.bonus+v(a.p.commission)+v(a.p.ret))}</b></div>
      <div><span>رصيد الأذونات</span><b class="tabnum">${x(Math.max(0,l-o))}</b></div>
    </div>
    <div class="row"><button class="btn primary" data-go="field">${p("map-pin")}سجل تواجدي</button><button class="btn" data-go="mine">${p("calendar-event")}اطلب إذن أو إجازة</button>
    ${k?`<span class="note">آخر تسجيل: ${b(L(k.kind))} ${W(k.ts)}</span>`:""}</div></div>
  ${Nt()}
  ${Tt()}
  ${At()}
  ${Rt()}
  ${Dt()}
  ${Ot()}
  ${r.length?`<div class="banner">${p("bell")}عندك ${r.length} ${r.length===1?"إجراء جديد":"إجراءات جديدة"} من الإدارة. راجعها في (الجزاءات والمنح) تحت وأكد إنك اطلعت.</div>`:""}
  ${J()}
  <div class="grid2">
    <div class="card"><h2>${p("calendar-event")}حضوري الشهر ده</h2>${Pt(s,e)}
      <div class="kpis">
        <div class="kpi"><span>حضور</span><b>${i.pres}<small class="note"> / ${i.req}</small></b></div>
        <div class="kpi ${i.abs?"bad":""}"><span>غياب</span><b>${i.abs}</b></div>
        <div class="kpi"><span>تأخير</span><b>${i.latec}<small class="note"> مرة</small></b></div>
        <div class="kpi"><span>الالتزام</span><b>${i.commit==null?"-":Math.round(i.commit*100)+"%"}</b></div>
      </div>
      <div><button class="btn" data-go="mine">التفاصيل يوم بيوم</button></div></div>
    <div class="card"><h2>${p("clock")}مواعيدي</h2><table class="kv"><tbody>
      <tr><th>الحضور</th><td>${s.exempt?'<span class="pill p-info">معفى من البصمة</span>':m(w(s.in||n.in))}</td></tr>
      <tr><th>الانصراف</th><td>${s.exempt?"-":m(w(s.out||n.out))}</td></tr>
      <tr><th>الإجازة الأسبوعية</th><td>${$||"-"}</td></tr>
      <tr><th>رصيد الأذونات</th><td>${x(Math.max(0,l-o))} من ${g(n.permAllowH)} ساعة</td></tr>
      <tr><th>السماح في التأخير</th><td>${ft} دقيقة</td></tr>
      <tr><th>آخر يوم بصمة متسجل</th><td>${t.LAST?f(t.LAST):"-"}</td></tr></tbody></table></div>
  </div>
  ${S("gavel","الجزاءات والمنح",c.length?c.map(d=>`<div class="act">
    <div class="row">${V(d.kind)}<b>${K(d,a.rate)}</b><span class="note">${f(d.day)}</span>${d.ackAt?'<span class="pill p-mute">اطلعت</span>':""}</div>
    <div>${b(d.reason)}${d.policyId?` <span class="note">(${b(t.S.policy.find(E=>E.id===d.policyId)?.title||"بند لائحة")}${d.occurrence?` - مرة ${d.occurrence}`:""})</span>`:""}</div>
    ${d.objection?`<div class="note">تظلمك: ${b(d.objection)}</div>`:""}
    ${d.ackAt?"":`<div class="row"><button class="btn ok" data-ack="${d.id}">اطلعت</button><input type="text" data-objt="${d.id}" placeholder="عندك اعتراض؟ اكتبه هنا" class="grow" aria-label="تظلم"><button class="btn" data-obj="${d.id}">إرسال تظلم</button></div>`}
    ${q("actions",d.id)}</div>`).join("")+(a.penCapped?`<p class="note">الجزاءات اتحددت بحد أقصى ${g(n.maxPenaltyDays)} يوم في الشهر.</p>`:""):h("check","مفيش جزاءات أو منح الشهر ده"),r.length>0,r.length?`<span class="badge">${r.length}</span>`:"")}
  ${S("cash",`تفاصيل الراتب (${e.split("-").reverse().join("/")})`,`<table class="kv"><tbody>
    <tr><th>الراتب</th><td>${u(a.sal)}</td></tr><tr><th>المستحق عن ${a.elapsed} من ${a.total} يوم</th><td>${u(a.earned)}</td></tr>
    ${v(a.p.commission)?`<tr><th>عمولات</th><td>${u(a.p.commission)}</td></tr>`:""}${v(a.p.ret)?`<tr><th>مردودات</th><td>${u(a.p.ret)}</td></tr>`:""}
    ${a.bonus?`<tr><th>منح استثنائية</th><td>${u(a.bonus)}</td></tr>`:""}
    <tr><th>خصم الحضور (${g(a.days)} يوم × ${g(a.rate)})</th><td>- ${u(a.late)}</td></tr>
    ${a.pen?`<tr><th>جزاءات</th><td>- ${u(a.pen)}</td></tr>`:""}
    ${["adminDed","daysDed","regDed","advance"].map(d=>v(a.p[d])?`<tr><th>${{adminDed:"خصومات إدارية",daysDed:"خصم أيام",regDed:"تطبيق اللائحة",advance:"سلف"}[d]}</th><td>- ${u(a.p[d])}</td></tr>`:"").join("")}
    <tr><th>طريقة الصرف</th><td>${a.method==="bank"?`بنك <span dir="ltr">${b(s.account)}</span>`:"نقدي"}</td></tr></tbody></table>
    <p class="note">الأرقام تقديرية لحد ما الإدارة تعتمد كشف المرتبات.</p>`)}
  ${S("chart-bar","مقارنة الشهور",xt(),!!t.COMP)}
  ${t.S.policy.some(d=>d.active)?S("file-text","لائحة الشركة",`<div class="tbl flat"><table><thead><tr><th>رقم</th><th>البند</th><th>التفاصيل</th><th>الجزاء بالتكرار في الشهر</th></tr></thead><tbody>
    ${t.S.policy.filter(d=>d.active).map(d=>`<tr><td>${b(d.ref)}</td><td>${b(d.title)}${d.category?` <span class="note">(${b(d.category)})</span>`:""}</td><td class="wrap">${b(d.body)}</td><td>${d.steps.map((E,yt)=>`${yt+1}: ${ct(E)}`).join("، ")}</td></tr>`).join("")}
  </tbody></table></div>`):""}`}function xt(){if(!t.COMP)return`<div><button class="btn" id="loadComp">${p("chart-bar")}اعرض مقارنة الشهور</button></div>`;if(!t.COMP.length)return h("chart-bar","مفيش شهور سابقة لسه");let e=Math.max(1,...t.COMP.map(a=>Math.max(a.sal,a.rnd))),s=a=>a.split("-").reverse().join("/");return`<div class="bars" aria-hidden="true">${t.COMP.map(a=>`<div class="b"><span>${s(a.ym)}</span><span class="track"><i class="${a.days>2?"low":a.days>.5?"mid":""}" style="width:${Math.max(2,Math.min(100,Math.round(a.rnd/e*100)))}%"></i></span><b class="tabnum">${M(a.rnd)}</b></div>`).join("")}</div>
  <div class="legend" aria-hidden="true"><span><i style="background:var(--accent)"></i>خصم أقل من نص يوم</span><span><i style="background:var(--warn)"></i>لحد يومين</span><span><i style="background:var(--bad)"></i>أكتر من يومين</span></div>
  <div class="tbl flat"><table><caption class="sr-only">مقارنة صافي المرتب والخصومات بالشهور</caption><thead><tr><th>الشهر</th><th>غياب</th><th>تأخير (مرات / د)</th><th>أيام الخصم</th><th>جزاءات</th><th>منح</th><th>الصافي</th></tr></thead><tbody>
  ${t.COMP.map(a=>`<tr><td>${s(a.ym)}</td><td class="num">${a.abs}</td><td class="num">${a.latec} / ${a.latem}</td><td class="num">${g(a.days)}</td><td class="num">${a.pen?M(a.pen):"-"}</td><td class="num">${a.bonus?M(a.bonus):"-"}</td><td class="num"><b>${M(a.rnd)}</b></td></tr>`).join("")}
  </tbody></table></div>`}function jt(){let e=[],s=(n,o,l)=>e.push({ic:n,text:o,go:l});if(!t.VIEW)for(let n of t.BDAY?.team||[])s("gift",n.days===0?`النهارده عيد ميلاد ${n.name}، ابعتله تهنئة`:`بكره عيد ميلاد ${n.name}، جهّز له تهنئة`);if(!t.VIEW&&t.NEWSTAFF?.length&&s("fingerprint",`${t.NEWSTAFF.length===1?"فيه موظف جديد":`فيه ${t.NEWSTAFF.length} موظفين جداد`} على جهاز البصمة محتاج استكمال بياناته`,"empdata"),t.R.admin||t.R.manager){let n=t.S.perms.filter(l=>l.rawStatus==="pending"&&pt(l)).length;n&&s("clipboard-check",`${n} ${n===1?"طلب إذن أو إجازة مستني":"طلبات أذونات وإجازات مستنية"} قرارك`,"requests");let o=t.S.meetings.filter(l=>l.rawStatus==="pending"&&nt(l)).length;o&&s("briefcase",`${o} ${o===1?"اجتماع عميل مستني":"اجتماعات عملاء مستنية"} مراجعتك`,"meet")}if(t.R.admin){let n=t.S.actions.filter(o=>o.status==="pending"||o.objection&&!o.decisionNote).length;n&&s("gavel",`${n} ${n===1?"جزاء أو منحة أو تظلم مستني":"جزاءات ومنح وتظلمات مستنية"} قرارك`,"actions")}if(t.EV&&t.EVOPEN&&t.EV.week.starts_on===$t()){let n=0;for(let o of z().filter(l=>l.edit&&!t.R.admin))for(let l of Q(o.team.id))for(let c of o.cats)ut(l.code,t.EV.week.id,c)||n++;n&&s("star",`باقي ${n} تقييم الأسبوع ده، آخر ميعاد الخميس 12 بالليل`,"weekly")}let a=t.TR&&G();if(a&&a.status==="active"){let n=_(a);n.ps.some(r=>r.from<=T()&&!R(a,r.n,"self"))&&s("clipboard-check","استبيان فترة التدريب مستنيك","train");let o=t.TR.videos.filter(r=>r.active&&r.period<=Math.max(n.cur,1)),l=o.filter(r=>!t.TR.views.some($=>$.code===a.code&&$.video===r.id)).length;l&&s("video",`${l} ${l===1?"فيديو تدريب لسه متشافش":"فيديوهات تدريب لسه متشافتش"}`,"train");let c=o.map(r=>bt(r.id)).filter(Boolean).filter(r=>!t.TR.attempts.some($=>$.code===a.code&&$.quiz===r.id&&$.passed)).length;c&&s("checklist",`${c} ${c===1?"اختبار":"اختبارات"} تدريب لسه محتاج تنجح فيها`,"train")}if(t.TR&&t.ME.code){let n=t.TR.plans.filter(o=>o.status==="active"&&o.mentor===t.ME.code&&_(o).ps.some(l=>l.from<=T()&&!R(o,l.n,"mentor"))).length;n&&s("school",`تقييم المدرب مستني لـ ${n} ${n===1?"متدرب":"متدربين"}`,"trainees")}if(t.REC&&(t.R.admin||t.R.recruiter)){let n=t.REC.apps.filter(o=>o.status==="new").length;n&&s("user-check",`${n} ${n===1?"طلب توظيف جديد":"طلبات توظيف جديدة"} محتاجة فرز`,"recruit")}let i=t.S.actions.filter(n=>n.code===t.ME.code&&n.status==="approved"&&!n.ackAt).length;return i&&s("bell",`${i} ${i===1?"إجراء من الإدارة محتاج":"إجراءات من الإدارة محتاجة"} تأكيد إنك اطلعت`,""),e}function Ot(){if(!F)return t.R.admin?`<div class="banner">${p("alert-triangle")}قائمة المهام لسه مش متفعلة. شغّل neon/007_todos.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`:"";let e=jt(),s=Z(),a=s.filter(o=>o.status==="open").sort(at),i=s.filter(o=>o.status==="done"&&o.doneAt&&Date.now()-Date.parse(o.doneAt)<7*864e5).sort((o,l)=>l.doneAt.localeCompare(o.doneAt)),n=a.filter(tt).length;return`<div class="card todo"><h2>${p("list-check")}مهامي <span class="note">${a.length?`${a.length} مفتوحة${n?` · <b class="bad-txt">${n} متأخرة</b>`:""}`:"مفيش مهام مفتوحة"}</span></h2>
    ${e.length?`<ul class="todo-auto" aria-label="من البوابة">${e.map(o=>`<li>${p(o.ic)}<span class="grow">${b(o.text)}</span>${o.go&&et.some(([l,,c])=>l===o.go&&c(t.R))?`<button class="btn" data-go="${o.go}">افتح</button>`:""}</li>`).join("")}</ul>`:""}
    ${a.length?`<div class="todo-list">${N(a)}</div>`:e.length?"":'<p class="note">رتب شغلك هنا: اكتب المهمة وميعادها، وعلّم عليها لما تخلص.</p>'}
    ${st("todoForm",t.ME.code)}
    ${i.length?S("check#tdone",`خلصت آخر 7 أيام (${i.length})`,`<div class="todo-list">${N(i)}</div>`):""}</div>`}function Dt(){if(t.VIEW||!t.PUNCH?.allowed)return"";let e=t.PUNCH.device,s=t.PUNCH.today||[],a=`<h2>${p("fingerprint")}بصمة الموبايل</h2>`,i=t.PUNCH_MSG?`<p class="note" id="punchMsg" role="status">${b(t.PUNCH_MSG)}</p>`:'<p class="note" id="punchMsg" role="status"></p>';return t.PUNCH_LOCK?t.PUNCH.consent?e?e.status==="pending"?`<div class="card">${a}<p><span class="pill p-warn">مستني موافقة الإدارة</span> ${b(e.label||"")}</p>
    <p class="note">أول ما الإدارة توافق على موبايلك هيوصلك إشعار وتقدر تبصم.</p></div>`:`<div class="card punch${Et?" want":""}" id="punchCard">${a}
    <div class="punch-row"><button class="btn primary punch-btn" type="button" data-punch="go">${p("fingerprint")}ابصم دلوقتي</button>
      <video id="punchCam" class="punch-cam" playsinline muted hidden aria-label="معاينة الكاميرا"></video></div>
    ${i}
    ${s.length?`<p class="note">بصمات النهارده من الموبايل: ${s.map(n=>`<b class="tabnum">${m(w(B(n.ts)))}</b>`).join(" · ")}</p>`:'<p class="note">جوه المكتب بس. هياخد بصمة الوش وصورة سيلفي وموقعك.</p>'}</div>`:`<div class="card">${a}
    <p>سجّل الموبايل ده مرة واحدة. هيطلب منك بصمة الوش أو الإصبع، وبعدها الإدارة توافق عليه.</p>
    <div><button class="btn primary" type="button" data-punch="register">${p("plus")}سجّل موبايلي</button></div>${i}</div>`:`<div class="card">${a}
    <p>عشان تبصم من موبايلك، مع كل بصمة بتتاخد صورة سيلفي صغيرة وموقعك.</p>
    <p class="note">الصورة بيشوفها مدير النظام ومديرك بس، وبتتمسح بعد 90 يوم. بصمة وشك نفسها بتفضل على موبايلك ومبتتبعتش لينا.</p>
    <div><button class="btn primary" type="button" data-punch="consent">موافق</button></div></div>`:`<div class="card">${a}<p class="note">الموبايل أو المتصفح ده مش بيدعم بصمة الوش أو الإصبع. افتح البوابة من موبايلك (Safari على الآيفون أو Chrome على الأندرويد) واتأكد إن عليه قفل شاشة ببصمة.</p></div>`}export{oa as home};
