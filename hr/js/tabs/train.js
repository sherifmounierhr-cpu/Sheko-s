// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612221116";
import { ST } from "../state.js";
import { addDays, esc, fmtMin, icon, nameOf, quizOf, today } from "../core.js";
import { answersView, best, dayOf, empty, fmtDate, fold, myPlan, pctTxt, planPill, planStats, respOf, surveyForm, timeline, triesOf } from "./common.js";

// links stored by an admin open only when they are plain https
const safeUrl = (u) => (/^https:\/\/[^\s"'<>]+$/i.test(String(u || "").trim()) ? String(u).trim() : "");

function videoCard(v, code, open) {
  const q = quizOf(v.id), tries = q ? triesOf(code, q.id) : [], b = best(tries), passed = tries.some((a) => a.passed);
  const seen = ST.TR.views.some((x) => x.code === code && x.video === v.id);
  const left = q ? q.attempts - tries.length : 0;
  return `<div class="act vid${open ? "" : " locked"}"><div class="row">${icon("video")}<b class="spacer">${esc(v.title)}</b><span class="pill p-mute">الفترة ${v.period}</span>
      ${q ? (passed ? `<span class="pill p-ok">نجحت ${b}%</span>` : tries.length ? `<span class="pill p-warn">آخر نتيجة ${b}%</span>` : '<span class="pill p-info">فيه اختبار</span>') : ""}</div>
    ${v.summary ? `<p class="note">${esc(v.summary)}</p>` : ""}
    ${open ? `<div class="row"><a class="btn" href="${esc(safeUrl(v.drive) || "#")}" target="_blank" rel="noopener noreferrer">${icon("player-play")}شاهد الفيديو</a>
      ${safeUrl(v.notebook) ? `<a class="btn" href="${esc(safeUrl(v.notebook))}" target="_blank" rel="noopener noreferrer">${icon("notebook")}اسأل عن الفيديو</a>` : ""}
      ${seen ? `<span class="pill p-ok">${icon("check")}شفته</span>` : `<button class="btn" data-watch="${v.id}">${icon("check")}خلصت الفيديو</button>`}
      ${q && !passed && left > 0 ? `<button class="btn primary" data-quiz="${q.id}"${seen ? "" : " disabled title=\"شوف الفيديو الأول\""}>${icon("checklist")}${tries.length ? "حاول تاني" : "ابدأ الاختبار"} (${q.count} سؤال، ${q.minutes} دقيقة)</button>` : ""}
      ${q && !passed && left <= 0 ? '<span class="note">خلصت محاولاتك. مدربك هيراجع معاك.</span>' : ""}</div>`
    : `<p class="note">بيفتح مع الفترة ${v.period}.</p>`}</div>`;
}

function quizPanel() {
  const z = ST.QUIZ.data, res = ST.QUIZ.result;
  const secs = Math.max(0, Math.round((ST.QUIZ.deadline - Date.now()) / 1000));
  return `<div class="card quiz" id="quizCard"><div class="row"><h2 class="spacer">${icon("checklist")}الاختبار</h2>
    ${res ? "" : `<span class="pill p-info" aria-live="off">الوقت الباقي <b class="tabnum" data-quizclock>${fmtMin(Math.floor(secs / 60))}:${String(secs % 60).padStart(2, "0")}</b></span>`}
    <button class="btn" data-quizclose="1">${res ? "رجوع" : "إلغاء"}</button></div>
    ${res ? `<div class="banner ${res.passed ? "ok" : ""}" role="status">${icon(res.passed ? "check" : "alert-triangle")}<b>${res.score}%</b> (${res.correct} من ${res.total}) · ${res.passed ? "نجحت، برافو" : res.left > 0 ? `محتاج ${z.pass_mark}% عشان تنجح. باقيلك ${res.left} محاولة، راجع الفيديو وجرب تاني.` : "خلصت محاولاتك. مدربك هيراجع معاك النقط دي."}</div>` : `<p class="note">محتاج ${z.pass_mark}% عشان تنجح. المحاولة ${z.used + 1} من ${z.max_attempts}.</p>`}
    <form id="quizForm">${z.questions.map((q, i) => { const r = res?.review?.[i];
      return `<fieldset class="qq${r ? (r.right ? " right" : " wrong") : ""}"><legend>${i + 1}. ${esc(q.q)}</legend>${q.options.map((o, k) => `<label class="${r && r.answer === k ? "key" : ""}"><input type="radio" name="q${i}" value="${esc(k)}"${ST.QUIZ.answers[i] === k ? " checked" : ""}${res ? " disabled" : ""}> ${esc(o)}</label>`).join("")}
        ${r ? `<p class="note">${r.right ? "إجابة صح" : "إجابة غلط"}${r.why ? ` · ${esc(r.why)}` : ""}</p>` : ""}</fieldset>`; }).join("")}
      ${res ? "" : `<div class="row"><button class="btn primary" type="submit">سلّم الإجابات</button><span class="note">${Object.keys(ST.QUIZ.answers).length} من ${z.questions.length} متجاوب</span></div>`}</form></div>`;
}

export function train() {
  if (!ST.TR || !db.trainingReady) return empty("school", "التدريب لسه مش متفعل", "مدير النظام محتاج يشغل ملف التدريب.");
  const p = myPlan(); if (!p) return empty("school", "مفيش خطة تدريب ليك");
  const st = planStats(p), d = dayOf(p), pct = Math.round((d / p.days) * 100);
  const pend = st.ps.find((x) => x.from <= today() && !respOf(p, x.n, "self") && p.status === "active");
  const vids = ST.TR.videos.filter((v) => v.active);
  return `
  <div class="card hero"><img class="wm" src="img/mark-white.png" alt="">
    <div class="row"><div class="spacer"><h2>فترة التدريب</h2><div class="note">${planPill(p)} من ${fmtDate(p.start)} لـ ${fmtDate(addDays(p.start, p.days - 1))}${p.mentor ? ` · المدرب: ${esc(nameOf(p.mentor))}` : ""}</div></div></div>
    <div><span class="track" role="progressbar" aria-label="أيام التدريب اللي عدت" aria-valuemin="0" aria-valuemax="${p.days}" aria-valuenow="${d}"><i style="width:${pct}%"></i></span>
      <div class="note">اليوم ${d} من ${p.days} · الفترة ${st.cur || 1} من ${st.ps.length} · استبيان كل ${p.every} أيام</div></div>
    <div class="hero-stats">
      <div><span>الاختبارات</span><b class="tabnum">${pctTxt(st.quiz)}</b></div>
      <div><span>تقييم المدرب</span><b class="tabnum">${pctTxt(st.mentor)}</b></div>
      <div><span>تقييمي لنفسي</span><b class="tabnum">${pctTxt(st.self)}</b></div>
      <div><span>فيديوهات اتشافت</span><b class="tabnum">${ST.TR.views.filter((x) => x.code === p.code).length} / ${vids.length}</b></div>
    </div>
    ${p.goals ? `<p class="note">الهدف: ${esc(p.goals)}</p>` : ""}</div>
  ${ST.QUIZ && ST.QUIZ.code === p.code ? quizPanel() : ""}
  ${pend ? `<div class="card"><h2>${icon("clipboard-check")}استبيان الفترة ${pend.n}</h2><p class="note">إجاباتك بتساعد مدربك يركز على اللي محتاجه. مفيش إجابة صح وغلط.</p>${surveyForm(p, pend.n, "self")}</div>` : ""}
  <div class="card"><h2>${icon("video")}فيديوهات التدريب</h2>
    ${vids.map((v) => videoCard(v, p.code, v.period <= Math.max(st.cur, 1) || p.status !== "active")).join("") || empty("video", "لسه مفيش فيديوهات", "الإدارة هتضيف فيديوهات التدريب هنا.")}</div>
  <div class="card"><h2>${icon("progress-check")}خطة الفترات</h2>${timeline(p, st)}</div>
  ${fold("message-circle", "ملاحظات المدرب", st.ps.map((x) => respOf(p, x.n, "mentor")).filter(Boolean).map((r) => `<div class="act"><b>الفترة ${r.n} · ${pctTxt(r.score)}</b>${answersView(r, "mentor")}</div>`).join("") || '<p class="note">لسه المدرب مسجلش ملاحظات.</p>')}
  ${p.decisionNote ? `<div class="banner">${icon("bell")}${esc(p.decisionNote)}</div>` : ""}`;
}
