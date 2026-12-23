// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612231439";
import { ST } from "../state.js";
import { N0, NB_PROMPT, esc, icon, quizOf } from "../core.js";
import { W_KEYS, empty, fold, weightOf } from "./common.js";


export function content() {
  if (!ST.TR || !db.trainingReady) return `<div class="banner">${icon("alert-triangle")}جداول التدريب لسه مش ظاهرة. شغّل neon/003_training.sql في Neon SQL Editor.</div>`;
  const tplText = (side) => (ST.TR.templates[side]?.questions || []).map((q) => (q.type === "text" ? "نص: " : "") + q.text).join("\n");
  return `
  <div class="card"><h2>${icon("notebook")}إزاي تعمل اختبار من فيديو بـ NotebookLM</h2>
    <ol class="how"><li>افتح <a href="https://notebooklm.google.com/" target="_blank" rel="noopener noreferrer">NotebookLM</a> واعمل Notebook جديد، وضيف الفيديو من Google Drive كمصدر (Source).</li>
      <li>انسخ البرومبت اللي تحت والصقه في الشات بتاع NotebookLM.</li>
      <li>راجع الأسئلة، وانسخ الرد كله والصقه في خانة (الاختبار) تحت الفيديو هنا، واضغط (معاينة).</li>
      <li>لو عايز المتدرب يسأل NotebookLM عن الفيديو، شارك الـ Notebook معاه (Share) وحط اللينك في خانة لينك NotebookLM.</li></ol>
    <textarea id="nbPrompt" rows="6" readonly aria-label="برومبت NotebookLM">${esc(NB_PROMPT)}</textarea>
    <div><button class="btn" id="nbCopy">نسخ البرومبت</button></div></div>
  <div class="card"><h2>${icon("plus")}إضافة فيديو تدريب</h2><form class="add" id="vidForm">
    <label>اسم الفيديو<input type="text" name="title" required maxlength="150"></label>
    <label>لينك الفيديو على Drive<input type="url" name="drive" required dir="ltr" placeholder="https://drive.google.com/..."></label>
    <label>لينك NotebookLM (اختياري)<input type="url" name="notebook" dir="ltr" placeholder="https://notebooklm.google.com/..."></label>
    <label>يفتح في الفترة<input type="number" name="period" min="1" max="30" value="1" required></label>
    <div><button class="btn primary" type="submit">إضافة</button></div></form>
    <p class="note">متنساش تخلي الفيديو على Drive متاح لأي حد معاه اللينك (Anyone with the link)، أو لإيميلات الموظفين.</p></div>
  ${ST.TR.videos.map((v) => { const q = quizOf(v.id), pv = ST.PREVIEW?.video === v.id ? ST.PREVIEW : null;
    return fold(`video#v${v.id}`, `${esc(v.title)} <span class="pill p-mute">الفترة ${v.period}</span>${q ? ` <span class="pill p-ok">${q.questions.length} سؤال</span>` : ' <span class="pill p-warn">من غير اختبار</span>'}${v.active ? "" : ' <span class="pill p-mute">متوقف</span>'}`, `
      <div class="add-grid">
        <label class="field">الاسم<input type="text" data-vid="${v.id}" data-f="title" value="${esc(v.title)}"></label>
        <label class="field">لينك Drive<input type="url" dir="ltr" data-vid="${v.id}" data-f="drive_url" value="${esc(v.drive)}"></label>
        <label class="field">لينك NotebookLM<input type="url" dir="ltr" data-vid="${v.id}" data-f="notebooklm_url" value="${esc(v.notebook)}"></label>
        <label class="field">الفترة<input type="number" min="1" data-vid="${v.id}" data-f="period_n" value="${esc(v.period)}"></label>
        <label class="field wide">ملخص يظهر للمتدرب<textarea rows="2" data-vid="${v.id}" data-f="summary">${esc(v.summary)}</textarea></label>
        <label class="check"><input type="checkbox" data-vid="${v.id}" data-f="active"${v.active ? " checked" : ""}> ظاهر للمتدربين</label></div>
      <h3>الاختبار</h3>
      ${q ? `<div class="row"><label class="row field-inline">النجاح من<input type="number" class="w-sm" min="1" max="100" data-qz="${v.id}" data-f="pass" value="${esc(q.pass)}">%</label>
        <label class="row field-inline">المحاولات<input type="number" class="w-sm" min="1" max="10" data-qz="${v.id}" data-f="attempts" value="${esc(q.attempts)}"></label>
        <label class="row field-inline">الوقت (دقيقة)<input type="number" class="w-sm" min="1" max="120" data-qz="${v.id}" data-f="minutes" value="${esc(q.minutes)}"></label>
        <button class="btn danger" data-qzdel="${v.id}">حذف الاختبار</button></div>
        <details><summary>عرض الأسئلة والإجابات</summary><ol class="qlist">${q.questions.map((x) => `<li>${esc(x.q)}<ul>${x.options.map((o, k) => `<li class="${k === x.answer ? "key" : ""}">${esc(o)}${k === x.answer ? " (الصح)" : ""}</li>`).join("")}</ul></li>`).join("")}</ol></details>` : ""}
      <label class="field">${q ? "استبدل الأسئلة: الصق رد NotebookLM" : "الصق رد NotebookLM هنا"}<textarea rows="6" id="qzText${v.id}">${esc(pv?.text || "")}</textarea></label>
      <div class="row"><button class="btn" data-qzprev="${v.id}">معاينة</button>${pv && !pv.errors.length ? `<button class="btn primary" data-qzsave="${v.id}">احفظ ${pv.questions.length} سؤال</button>` : ""}<button class="btn danger" data-viddel="${v.id}">حذف الفيديو</button></div>
      ${pv ? (pv.errors.length ? `<div class="banner">${icon("alert-triangle")}${pv.errors.map(esc).join(" · ")}</div>` : `<ol class="qlist">${pv.questions.map((x) => `<li>${esc(x.q)}<ul>${x.options.map((o, k) => `<li class="${k === x.answer ? "key" : ""}">${esc(o)}</li>`).join("")}</ul>${x.why ? `<span class="note">${esc(x.why)}</span>` : ""}</li>`).join("")}</ol>${pv.summary ? `<p class="note">الملخص هيتحفظ كمان: ${esc(pv.summary)}</p>` : ""}`) : ""}`); }).join("") || empty("video", "لسه مفيش فيديوهات تدريب")}
  <div class="card"><h2>${icon("clipboard-check")}أسئلة الاستبيانات</h2>
    <p class="note">كل سطر سؤال تقييم من 1 لـ 5. لو عايز السؤال إجابته كتابة، ابدأ السطر بـ (نص:). متحطش أي أسئلة عن الصحة أو الحالة النفسية.</p>
    <div class="grid2 even"><label class="field">استبيان المتدرب<textarea rows="8" id="tplSelf">${esc(tplText("self"))}</textarea></label>
      <label class="field">تقييم المدرب<textarea rows="8" id="tplMentor">${esc(tplText("mentor"))}</textarea></label></div>
    <div class="row"><button class="btn primary" id="tplSave">احفظ الأسئلة</button><span class="note">التعديل بيسري على الاستبيانات الجاية بس.</span></div></div>
  <div class="card"><h2>${icon("settings")}الافتراضي للمتدرب الجديد</h2><div class="row">
    <label class="row field-inline">مدة التدريب<input type="number" class="w-sm" min="7" max="180" data-s="trainDays" value="${esc(N0(ST.E.st.trainDays) || 30)}"> يوم</label>
    <label class="row field-inline">استبيان كل<input type="number" class="w-sm" min="3" max="31" data-s="trainEvery" value="${esc(N0(ST.E.st.trainEvery) || 7)}"> يوم</label></div></div>
  <div class="card"><h2>${icon("chart-bar")}أوزان التقييم المبدئي للمتدرب</h2>
    <p class="note">الدرجة من 100. لو جزء مفيهوش بيانات لسه، وزنه بيتوزع على الباقي. الدرجة توصية بس، والقرار ليك.</p>
    <div class="row">${W_KEYS.map(([k, l, d]) => `<label class="row field-inline">${l}<input type="number" class="w-sm" min="0" max="100" data-s="${k}" value="${esc(weightOf(k, d))}">%</label>`).join("")}</div>
    <p class="note">المجموع الحالي: ${W_KEYS.reduce((a, [k, , d]) => a + weightOf(k, d), 0)}%</p></div>`;
}
