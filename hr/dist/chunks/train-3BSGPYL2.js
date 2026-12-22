import{A as b,B as k,C as q,D as p,E as z,F as U,G as I,H as Q,I as Z,h as m,j as v,t as g,y,z as w}from"./chunk-FFQWA4GL.js";import{D as o,E as l,F as M,I as O,M as S,h as f,la as T,ma as j,z as r}from"./chunk-KRWIITJS.js";import"./chunk-ZKZ7E7P7.js";var u=s=>/^https:\/\/[^\s"'<>]+$/i.test(String(s||"").trim())?String(s).trim():"";function R(s,a,c){let t=j(s.id),i=t?k(a,t.id):[],n=q(i),e=i.some($=>$.passed),d=r.TR.views.some($=>$.code===a&&$.video===s.id),h=t?t.attempts-i.length:0;return`<div class="act vid${c?"":" locked"}"><div class="row">${o("video")}<b class="spacer">${l(s.title)}</b><span class="pill p-mute">الفترة ${s.period}</span>
      ${t?e?`<span class="pill p-ok">نجحت ${n}%</span>`:i.length?`<span class="pill p-warn">آخر نتيجة ${n}%</span>`:'<span class="pill p-info">فيه اختبار</span>':""}</div>
    ${s.summary?`<p class="note">${l(s.summary)}</p>`:""}
    ${c?`<div class="row"><a class="btn" href="${l(u(s.drive)||"#")}" target="_blank" rel="noopener noreferrer">${o("player-play")}شاهد الفيديو</a>
      ${u(s.notebook)?`<a class="btn" href="${l(u(s.notebook))}" target="_blank" rel="noopener noreferrer">${o("notebook")}اسأل عن الفيديو</a>`:""}
      ${d?`<span class="pill p-ok">${o("check")}شفته</span>`:`<button class="btn" data-watch="${s.id}">${o("check")}خلصت الفيديو</button>`}
      ${t&&!e&&h>0?`<button class="btn primary" data-quiz="${t.id}"${d?"":' disabled title="شوف الفيديو الأول"'}>${o("checklist")}${i.length?"حاول تاني":"ابدأ الاختبار"} (${t.count} سؤال، ${t.minutes} دقيقة)</button>`:""}
      ${t&&!e&&h<=0?'<span class="note">خلصت محاولاتك. مدربك هيراجع معاك.</span>':""}</div>`:`<p class="note">بيفتح مع الفترة ${s.period}.</p>`}</div>`}function _(){let s=r.QUIZ.data,a=r.QUIZ.result,c=Math.max(0,Math.round((r.QUIZ.deadline-Date.now())/1e3));return`<div class="card quiz" id="quizCard"><div class="row"><h2 class="spacer">${o("checklist")}الاختبار</h2>
    ${a?"":`<span class="pill p-info" aria-live="off">الوقت الباقي <b class="tabnum" data-quizclock>${M(Math.floor(c/60))}:${String(c%60).padStart(2,"0")}</b></span>`}
    <button class="btn" data-quizclose="1">${a?"رجوع":"إلغاء"}</button></div>
    ${a?`<div class="banner ${a.passed?"ok":""}" role="status">${o(a.passed?"check":"alert-triangle")}<b>${a.score}%</b> (${a.correct} من ${a.total}) · ${a.passed?"نجحت، برافو":a.left>0?`محتاج ${s.pass_mark}% عشان تنجح. باقيلك ${a.left} محاولة، راجع الفيديو وجرب تاني.`:"خلصت محاولاتك. مدربك هيراجع معاك النقط دي."}</div>`:`<p class="note">محتاج ${s.pass_mark}% عشان تنجح. المحاولة ${s.used+1} من ${s.max_attempts}.</p>`}
    <form id="quizForm">${s.questions.map((t,i)=>{let n=a?.review?.[i];return`<fieldset class="qq${n?n.right?" right":" wrong":""}"><legend>${i+1}. ${l(t.q)}</legend>${t.options.map((e,d)=>`<label class="${n&&n.answer===d?"key":""}"><input type="radio" name="q${i}" value="${l(d)}"${r.QUIZ.answers[i]===d?" checked":""}${a?" disabled":""}> ${l(e)}</label>`).join("")}
        ${n?`<p class="note">${n.right?"إجابة صح":"إجابة غلط"}${n.why?` · ${l(n.why)}`:""}</p>`:""}</fieldset>`}).join("")}
      ${a?"":`<div class="row"><button class="btn primary" type="submit">سلّم الإجابات</button><span class="note">${Object.keys(r.QUIZ.answers).length} من ${s.questions.length} متجاوب</span></div>`}</form></div>`}function F(){if(!r.TR||!f)return m("school","التدريب لسه مش متفعل","مدير النظام محتاج يشغل ملف التدريب.");let s=U();if(!s)return m("school","مفيش خطة تدريب ليك");let a=z(s),c=w(s),t=Math.round(c/s.days*100),i=a.ps.find(e=>e.from<=O()&&!b(s,e.n,"self")&&s.status==="active"),n=r.TR.videos.filter(e=>e.active);return`
  <div class="card hero"><img class="wm" src="img/mark-white.png" alt="">
    <div class="row"><div class="spacer"><h2>فترة التدريب</h2><div class="note">${y(s)} من ${v(s.start)} لـ ${v(T(s.start,s.days-1))}${s.mentor?` · المدرب: ${l(S(s.mentor))}`:""}</div></div></div>
    <div><span class="track" role="progressbar" aria-label="أيام التدريب اللي عدت" aria-valuemin="0" aria-valuemax="${s.days}" aria-valuenow="${c}"><i style="width:${t}%"></i></span>
      <div class="note">اليوم ${c} من ${s.days} · الفترة ${a.cur||1} من ${a.ps.length} · استبيان كل ${s.every} أيام</div></div>
    <div class="hero-stats">
      <div><span>الاختبارات</span><b class="tabnum">${p(a.quiz)}</b></div>
      <div><span>تقييم المدرب</span><b class="tabnum">${p(a.mentor)}</b></div>
      <div><span>تقييمي لنفسي</span><b class="tabnum">${p(a.self)}</b></div>
      <div><span>فيديوهات اتشافت</span><b class="tabnum">${r.TR.views.filter(e=>e.code===s.code).length} / ${n.length}</b></div>
    </div>
    ${s.goals?`<p class="note">الهدف: ${l(s.goals)}</p>`:""}</div>
  ${r.QUIZ&&r.QUIZ.code===s.code?_():""}
  ${i?`<div class="card"><h2>${o("clipboard-check")}استبيان الفترة ${i.n}</h2><p class="note">إجاباتك بتساعد مدربك يركز على اللي محتاجه. مفيش إجابة صح وغلط.</p>${I(s,i.n,"self")}</div>`:""}
  <div class="card"><h2>${o("video")}فيديوهات التدريب</h2>
    ${n.map(e=>R(e,s.code,e.period<=Math.max(a.cur,1)||s.status!=="active")).join("")||m("video","لسه مفيش فيديوهات","الإدارة هتضيف فيديوهات التدريب هنا.")}</div>
  <div class="card"><h2>${o("progress-check")}خطة الفترات</h2>${Z(s,a)}</div>
  ${g("message-circle","ملاحظات المدرب",a.ps.map(e=>b(s,e.n,"mentor")).filter(Boolean).map(e=>`<div class="act"><b>الفترة ${e.n} · ${p(e.score)}</b>${Q(e,"mentor")}</div>`).join("")||'<p class="note">لسه المدرب مسجلش ملاحظات.</p>')}
  ${s.decisionNote?`<div class="banner">${o("bell")}${l(s.decisionNote)}</div>`:""}`}export{F as train};
