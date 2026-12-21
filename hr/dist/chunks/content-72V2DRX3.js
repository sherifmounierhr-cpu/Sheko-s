import{W as d,X as p,h as m,t as $}from"./chunk-4YNLAWWN.js";import{C as o,D as e,M as b,d as u,la as v,ma as y,y as s}from"./chunk-2VCYSG4Y.js";import"./chunk-JU7FXHWD.js";function g(){if(!s.TR||!u)return`<div class="banner">${o("alert-triangle")}جداول التدريب لسه مش ظاهرة. شغّل neon/003_training.sql في Neon SQL Editor.</div>`;let c=a=>(s.TR.templates[a]?.questions||[]).map(l=>(l.type==="text"?"نص: ":"")+l.text).join(`
`);return`
  <div class="card"><h2>${o("notebook")}إزاي تعمل اختبار من فيديو بـ NotebookLM</h2>
    <ol class="how"><li>افتح <a href="https://notebooklm.google.com/" target="_blank" rel="noopener noreferrer">NotebookLM</a> واعمل Notebook جديد، وضيف الفيديو من Google Drive كمصدر (Source).</li>
      <li>انسخ البرومبت اللي تحت والصقه في الشات بتاع NotebookLM.</li>
      <li>راجع الأسئلة، وانسخ الرد كله والصقه في خانة (الاختبار) تحت الفيديو هنا، واضغط (معاينة).</li>
      <li>لو عايز المتدرب يسأل NotebookLM عن الفيديو، شارك الـ Notebook معاه (Share) وحط اللينك في خانة لينك NotebookLM.</li></ol>
    <textarea id="nbPrompt" rows="6" readonly aria-label="برومبت NotebookLM">${e(y)}</textarea>
    <div><button class="btn" id="nbCopy">نسخ البرومبت</button></div></div>
  <div class="card"><h2>${o("plus")}إضافة فيديو تدريب</h2><form class="add" id="vidForm">
    <label>اسم الفيديو<input type="text" name="title" required maxlength="150"></label>
    <label>لينك الفيديو على Drive<input type="url" name="drive" required dir="ltr" placeholder="https://drive.google.com/..."></label>
    <label>لينك NotebookLM (اختياري)<input type="url" name="notebook" dir="ltr" placeholder="https://notebooklm.google.com/..."></label>
    <label>يفتح في الفترة<input type="number" name="period" min="1" max="30" value="1" required></label>
    <div><button class="btn primary" type="submit">إضافة</button></div></form>
    <p class="note">متنساش تخلي الفيديو على Drive متاح لأي حد معاه اللينك (Anyone with the link)، أو لإيميلات الموظفين.</p></div>
  ${s.TR.videos.map(a=>{let l=v(a.id),t=s.PREVIEW?.video===a.id?s.PREVIEW:null;return $(`video#v${a.id}`,`${e(a.title)} <span class="pill p-mute">الفترة ${a.period}</span>${l?` <span class="pill p-ok">${l.questions.length} سؤال</span>`:' <span class="pill p-warn">من غير اختبار</span>'}${a.active?"":' <span class="pill p-mute">متوقف</span>'}`,`
      <div class="add-grid">
        <label class="field">الاسم<input type="text" data-vid="${a.id}" data-f="title" value="${e(a.title)}"></label>
        <label class="field">لينك Drive<input type="url" dir="ltr" data-vid="${a.id}" data-f="drive_url" value="${e(a.drive)}"></label>
        <label class="field">لينك NotebookLM<input type="url" dir="ltr" data-vid="${a.id}" data-f="notebooklm_url" value="${e(a.notebook)}"></label>
        <label class="field">الفترة<input type="number" min="1" data-vid="${a.id}" data-f="period_n" value="${e(a.period)}"></label>
        <label class="field wide">ملخص يظهر للمتدرب<textarea rows="2" data-vid="${a.id}" data-f="summary">${e(a.summary)}</textarea></label>
        <label class="check"><input type="checkbox" data-vid="${a.id}" data-f="active"${a.active?" checked":""}> ظاهر للمتدربين</label></div>
      <h3>الاختبار</h3>
      ${l?`<div class="row"><label class="row field-inline">النجاح من<input type="number" class="w-sm" min="1" max="100" data-qz="${a.id}" data-f="pass" value="${e(l.pass)}">%</label>
        <label class="row field-inline">المحاولات<input type="number" class="w-sm" min="1" max="10" data-qz="${a.id}" data-f="attempts" value="${e(l.attempts)}"></label>
        <label class="row field-inline">الوقت (دقيقة)<input type="number" class="w-sm" min="1" max="120" data-qz="${a.id}" data-f="minutes" value="${e(l.minutes)}"></label>
        <button class="btn danger" data-qzdel="${a.id}">حذف الاختبار</button></div>
        <details><summary>عرض الأسئلة والإجابات</summary><ol class="qlist">${l.questions.map(i=>`<li>${e(i.q)}<ul>${i.options.map((r,n)=>`<li class="${n===i.answer?"key":""}">${e(r)}${n===i.answer?" (الصح)":""}</li>`).join("")}</ul></li>`).join("")}</ol></details>`:""}
      <label class="field">${l?"استبدل الأسئلة: الصق رد NotebookLM":"الصق رد NotebookLM هنا"}<textarea rows="6" id="qzText${a.id}">${e(t?.text||"")}</textarea></label>
      <div class="row"><button class="btn" data-qzprev="${a.id}">معاينة</button>${t&&!t.errors.length?`<button class="btn primary" data-qzsave="${a.id}">احفظ ${t.questions.length} سؤال</button>`:""}<button class="btn danger" data-viddel="${a.id}">حذف الفيديو</button></div>
      ${t?t.errors.length?`<div class="banner">${o("alert-triangle")}${t.errors.map(e).join(" · ")}</div>`:`<ol class="qlist">${t.questions.map(i=>`<li>${e(i.q)}<ul>${i.options.map((r,n)=>`<li class="${n===i.answer?"key":""}">${e(r)}</li>`).join("")}</ul>${i.why?`<span class="note">${e(i.why)}</span>`:""}</li>`).join("")}</ol>${t.summary?`<p class="note">الملخص هيتحفظ كمان: ${e(t.summary)}</p>`:""}`:""}`)}).join("")||m("video","لسه مفيش فيديوهات تدريب")}
  <div class="card"><h2>${o("clipboard-check")}أسئلة الاستبيانات</h2>
    <p class="note">كل سطر سؤال تقييم من 1 لـ 5. لو عايز السؤال إجابته كتابة، ابدأ السطر بـ (نص:). متحطش أي أسئلة عن الصحة أو الحالة النفسية.</p>
    <div class="grid2 even"><label class="field">استبيان المتدرب<textarea rows="8" id="tplSelf">${e(c("self"))}</textarea></label>
      <label class="field">تقييم المدرب<textarea rows="8" id="tplMentor">${e(c("mentor"))}</textarea></label></div>
    <div class="row"><button class="btn primary" id="tplSave">احفظ الأسئلة</button><span class="note">التعديل بيسري على الاستبيانات الجاية بس.</span></div></div>
  <div class="card"><h2>${o("settings")}الافتراضي للمتدرب الجديد</h2><div class="row">
    <label class="row field-inline">مدة التدريب<input type="number" class="w-sm" min="7" max="180" data-s="trainDays" value="${e(b(s.E.st.trainDays)||30)}"> يوم</label>
    <label class="row field-inline">استبيان كل<input type="number" class="w-sm" min="3" max="31" data-s="trainEvery" value="${e(b(s.E.st.trainEvery)||7)}"> يوم</label></div></div>
  <div class="card"><h2>${o("chart-bar")}أوزان التقييم المبدئي للمتدرب</h2>
    <p class="note">الدرجة من 100. لو جزء مفيهوش بيانات لسه، وزنه بيتوزع على الباقي. الدرجة توصية بس، والقرار ليك.</p>
    <div class="row">${d.map(([a,l,t])=>`<label class="row field-inline">${l}<input type="number" class="w-sm" min="0" max="100" data-s="${a}" value="${e(p(a,t))}">%</label>`).join("")}</div>
    <p class="note">المجموع الحالي: ${d.reduce((a,[l,,t])=>a+p(l,t),0)}%</p></div>`}export{g as content};
