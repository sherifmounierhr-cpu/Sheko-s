// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612201257";
import { ST } from "../state.js";
import { N0, empBy, esc, icon, nameOf, opts, today } from "../core.js";
import { answersView, dayOf, empOpts, empty, evaluate, fmtDate, fold, pctTxt, planPill, planStats, respOf, surveyForm, teamOf, timeline } from "./common.js";


export function trainees() {
  if (!ST.TR || !db.trainingReady) return `<div class="banner">${icon("alert-triangle")}جداول التدريب لسه مش ظاهرة. شغّل neon/003_training.sql في Neon SQL Editor، وبعدين حدّث الـ schema cache من صفحة Data API.</div>`;
  const running = ST.TR.plans.filter((p) => p.status === "active" && p.code !== ST.ME.code), done = ST.TR.plans.filter((p) => p.status !== "active" && p.code !== ST.ME.code);
  const card = (p) => {
    const st = planStats(p), e = empBy(p.code), d = dayOf(p), pct = Math.round((d / p.days) * 100);
    const due = st.ps.filter((x) => x.from <= today() && !respOf(p, x.n, "mentor")).at(0);
    const canMentor = p.code !== ST.ME.code;
    return `<div class="card trainee"><div class="row"><b class="spacer">${esc(nameOf(p.code))}</b>${planPill(p)}</div>
      <div class="note">${esc(teamOf(e?.teamId)?.name || "")}${e?.job ? ` · ${esc(e.job)}` : ""}${p.mentor ? ` · المدرب: ${esc(nameOf(p.mentor))}` : " · من غير مدرب"}</div>
      <div><span class="track" role="progressbar" aria-label="تقدم ${esc(nameOf(p.code))}" aria-valuemin="0" aria-valuemax="${p.days}" aria-valuenow="${d}"><i style="width:${pct}%"></i></span>
        <div class="note">اليوم ${d} من ${p.days} · الفترة ${st.cur || 1} من ${st.ps.length}</div></div>
      <div class="mini"><div><span>الاختبارات</span><b>${pctTxt(st.quiz)}</b><small>${st.quizDone} من ${st.quizAll}</small></div><div><span>تقييم المدرب</span><b>${pctTxt(st.mentor)}</b></div><div><span>تقييمه لنفسه</span><b>${pctTxt(st.self)}</b></div></div>
      ${st.late.length ? `<div class="banner">${icon("alert-triangle")}متأخر: ${st.late.slice(0, 3).join("، ")}${st.late.length > 3 ? ` و${st.late.length - 3} كمان` : ""}</div>` : ""}
      ${evalBlock(p)}
      ${fold(`school#tp${p.id}`, "التفاصيل والتقييم", `${timeline(p, st)}
        ${canMentor && due ? `<h3>تقييم الفترة ${due.n}</h3>${surveyForm(p, due.n, "mentor")}` : ""}
        ${st.ps.map((x) => respOf(p, x.n, "self")).filter(Boolean).map((r) => `<details><summary>إجابات المتدرب، الفترة ${r.n} (${pctTxt(r.score)})</summary>${answersView(r, "self")}</details>`).join("")}
        ${ST.R.admin ? `<h3>القرار</h3><form class="add" id="decForm${p.id}" data-plan="${p.id}">
          <label>القرار<select name="status" required>${opts([["passed", "اجتاز التدريب (يتثبت)"], ["extend", "مد فترة التدريب"], ["ended", "إنهاء التدريب"]], "", "اختار")}</select></label>
          <label>المد كام يوم<input type="number" name="extend" min="1" max="90" value="15"></label>
          <label class="wide">السبب (بيوصل للموظف)<input type="text" name="note" required maxlength="300"></label>
          <div><button class="btn primary" type="submit">سجل القرار</button></div></form>` : ""}`)}</div>`;
  };
  const cand = ST.S.employees.filter((e) => e.active !== false && !ST.TR.plans.some((p) => p.code === e.code && p.status === "active"));
  return `
  ${running.length ? `<div class="cards">${running.map(card).join("")}</div>` : empty("school", "مفيش متدربين دلوقتي", ST.R.admin ? "لما تضيف موظف (بدون خبرة) من صفحة الموظفين، بيظهر هنا." : "")}
  ${ST.R.admin ? fold("plus", "ابدأ تدريب لموظف موجود", `<form class="add" id="planForm">
    <label>الموظف<select name="code" required>${empOpts("", "اختار", cand)}</select></label>
    <label>يبدأ من<input type="date" name="start" value="${today()}" required></label>
    <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${esc(N0(ST.E.st.trainDays) || 30)}" required></label>
    <label>استبيان كل (يوم)<input type="number" name="every" min="3" max="31" value="${esc(N0(ST.E.st.trainEvery) || 7)}" required></label>
    <label>المدرب<select name="mentor">${empOpts("", "من غير مدرب", ST.S.employees.filter((e) => e.active !== false))}</select></label>
    <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يقفل أول حجز ويحفظ مشاريع الساحل"></label>
    <div><button class="btn primary" type="submit">ابدأ التدريب</button></div></form>`) : ""}
  ${done.length ? fold("list-details", `تدريبات خلصت (${done.length})`, `<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>من</th><th>المدة</th><th>النتيجة</th><th>الاختبارات</th><th>المدرب</th><th>السبب</th></tr></thead><tbody>
    ${done.map((p) => { const st = planStats(p); return `<tr><td>${esc(nameOf(p.code))}</td><td>${fmtDate(p.start)}</td><td>${p.days} يوم</td><td>${planPill(p)}</td><td>${pctTxt(st.quiz)}</td><td>${pctTxt(st.mentor)}</td><td class="wrap">${esc(p.decisionNote)}</td></tr>`; }).join("")}</tbody></table></div>`) : ""}`;
}

function evalBlock(p) {
  const r = evaluate(p), weakest = r.parts.filter((x) => x.value != null).sort((a, b) => a.value - b.value)[0];
  return `<div class="evalbox"><div class="row"><b class="spacer">التقييم المبدئي</b>${r.score == null ? "" : `<b class="big-n">${r.score}</b>`}<span class="pill ${r.cls}">${r.band}</span></div>
    <div class="rank">${r.parts.map((x) => `<div class="r"><span>${x.label} <small class="note">(${x.w}%)</small></span><span class="track">${x.value == null ? "" : `<i class="${x.value < 55 ? "low" : x.value < 70 ? "mid" : ""}" style="width:${x.value}%"></i>`}</span><span class="num">${x.value == null ? "-" : x.value}</span></div>`).join("")}</div>
    ${r.app ? `<p class="note">وقت التوظيف: الدرجة المبدئية ${r.app.auto}/100${r.app.interview != null ? ` · المقابلة ${r.app.interview}/90` : ""}</p>` : ""}
    <p class="note">${esc(r.advice)}${weakest && r.score != null && weakest.value < 70 ? ` أضعف جزء: ${weakest.label}.` : ""}</p></div>`;
}
