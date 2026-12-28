// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612281341";
import { ST } from "../state.js";
import { empBy, empName, entryOf, esc, icon, nameOf, opts, payRows, staff, today } from "../core.js";
import { repSales } from "./salesrep.js";
import { APP_ST, appPill, dayOf, empty, evalAlerts, evaluate, fmtDate, membersOf, money, myEvalCard, myPlan, pctTxt, planPill, planStats, weekLabel } from "./common.js";


// ---------------------------------------------------------------- reports
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const kpi = (label, value, cls = "") => `<div class="kpi ${cls}"><span>${label}</span><b>${value}</b></div>`;
const bar = (label, value, max, suffix = "") => `<div class="r"><span title="${esc(label)}">${esc(label)}</span><span class="track"><i style="width:${max ? Math.round((value / max) * 100) : 0}%"></i></span><span class="num">${value}${suffix}</span></div>`;
const LEVELS = [["exec", "الإدارة العليا", (r) => r.admin], ["hr", "الموارد البشرية", (r) => r.admin || r.recruiter], ["team", "مدير الفريق", (r) => r.admin || r.manager], ["sales", "المبيعات اليومي", (r) => r.admin || r.manager], ["me", "تقريري", (r) => !!r.code]];

export function reports() {
  const lv = LEVELS.filter(([, , f]) => f(ST.R));
  if (!lv.some(([k]) => k === ST.RLEVEL)) ST.RLEVEL = lv[0][0];
  const ym = ST.S.meta.month, title = lv.find(([k]) => k === ST.RLEVEL)[1];
  const body = { exec: repExec, hr: repHR, team: repTeam, me: repMe, sales: repSales }[ST.RLEVEL](ym);
  return `<div class="row no-print"><div class="seg" role="tablist" aria-label="مستوى التقرير">${lv.map(([k, l]) => `<button class="btn${k === ST.RLEVEL ? " primary" : ""}" role="tab" aria-selected="${k === ST.RLEVEL}" data-rlevel="${k}">${l}</button>`).join("")}</div><span class="spacer"></span><button class="btn" id="repPrint">طباعة / PDF</button></div>
  <div class="print-head"><img src="img/logo.png" alt="Everest" style="height:36px;width:auto"><div><b>تقرير ${title}</b><div class="note">شهر ${ym.split("-").reverse().join("/")} · اتطبع ${fmtDate(today())}</div></div></div>
  ${body}`;
}

function attendanceRows(list, ym) {
  return list.map((e) => ({ e, s: ST.E.summary(e, ym) })).filter((x) => !x.e.exempt);
}

function repExec(ym) {
  const emps = staff(), rows = attendanceRows(emps, ym), cm = rows.filter((x) => x.s.commit != null);
  const commit = cm.length ? Math.round((cm.reduce((a, x) => a + x.s.commit, 0) / cm.length) * 100) : 0;
  const abs = rows.reduce((a, x) => a + x.s.abs, 0), late = rows.reduce((a, x) => a + x.s.latec, 0);
  const pay = payRows(ym), payTot = pay.reduce((a, r) => a + r.rnd, 0);
  const acts = ST.S.actions.filter((a) => a.status === "approved"), pen = acts.filter((a) => a.kind === "penalty").length, bon = acts.filter((a) => a.kind === "bonus").length;
  const hires = emps.filter((e) => e.hireDate && e.hireDate.startsWith(ym)).length;
  const plans = ST.TR?.plans || [], act = plans.filter((p) => p.status === "active").length, passed = plans.filter((p) => p.status === "passed").length, ended = plans.filter((p) => p.status === "ended").length;
  const apps = (ST.REC?.apps || []).filter((a) => db.cairoDay(a.at).startsWith(ym));
  const funnel = [["طلبات", apps.length], ["مقابلات", apps.filter((a) => a.interview != null).length], ["عروض", apps.filter((a) => ["offer", "hired"].includes(a.status)).length], ["اتعينوا", apps.filter((a) => a.status === "hired").length]];
  const teamAvg = ST.S.teams.map((t) => { const codes = emps.filter((e) => String(e.teamId) === String(t.id)).map((e) => e.code); const xs = (ST.EV?.entries || []).filter((x) => codes.includes(x.code) && x.week === ST.EV.week.id).map((x) => x.rating); return [t.name, xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null]; }).filter(([, v]) => v != null);
  const risks = [
    ...rows.filter((x) => x.s.abs >= 3).sort((a, b) => b.s.abs - a.s.abs).slice(0, 5).map((x) => [`${empName(x.e)}: ${x.s.abs} أيام غياب`, "bad"]),
    ...(ST.EV ? evalAlerts(emps.map((e) => e.code)).filter(([, l]) => l === "bad").slice(0, 5).map(([c, , t]) => [`${c ? nameOf(c) + ": " : ""}${t}`, "bad"]) : []),
    ...plans.filter((p) => p.status === "active").map((p) => [p, evaluate(p)]).filter(([, r]) => r.score != null && r.score < 55).map(([p, r]) => [`متدرب ${nameOf(p.code)}: التقييم المبدئي ${r.score}`, "warn"]),
  ].slice(0, 10);
  return `
  <div class="kpis">${kpi("الموظفين", emps.length)}${kpi("تعيينات الشهر", hires)}${kpi("متدربين حاليًا", act)}${kpi("الالتزام بالمواعيد", commit + "%", commit >= 80 ? "ok" : commit < 60 ? "bad" : "")}${kpi("أيام غياب", abs, abs ? "bad" : "")}${kpi("مرات تأخير", late)}</div>
  <div class="grid2 even">
    <div class="card"><h2>${icon("cash")}المرتبات والإجراءات</h2><table class="kv"><tbody>
      <tr><th>صافي المرتبات (تقديري)</th><td><b>${money(payTot)}</b> جنيه</td></tr><tr><th>عدد اللي هيقبضوا</th><td>${pay.filter((r) => r.rnd > 0).length}</td></tr>
      <tr><th>جزاءات معتمدة</th><td>${pen}</td></tr><tr><th>منح استثنائية</th><td>${bon}</td></tr></tbody></table></div>
    <div class="card"><h2>${icon("user-check")}التوظيف والتدريب</h2><div class="rank">${funnel.map(([l, v]) => bar(l, v, Math.max(1, funnel[0][1]))).join("")}</div>
      <p class="note">التدريب: ${act} جاري · ${passed} اجتاز · ${ended} انتهى${act + passed + ended ? ` · نسبة الاجتياز ${pct(passed, passed + ended)}%` : ""}</p></div></div>
  ${teamAvg.length ? `<div class="card"><h2>${icon("star")}متوسط التقييم الأسبوعي للفرق (${weekLabel({ start: ST.EV.week.starts_on, end: ST.EV.week.ends_on })})</h2><div class="rank">${teamAvg.map(([n, v]) => bar(n, v, 5, " / 5")).join("")}</div></div>` : ""}
  <div class="card"><h2>${icon("alert-triangle")}أهم المخاطر</h2>${risks.length ? risks.map(([t, l]) => `<div class="act"><div class="row"><span class="pill ${l === "bad" ? "p-bad" : "p-warn"}">${l === "bad" ? "مهم" : "تابع"}</span><span>${esc(t)}</span></div></div>`).join("") : '<p class="note">مفيش مخاطر واضحة الشهر ده.</p>'}</div>`;
}

function repHR(ym) {
  const apps = ST.REC?.apps || [], open = apps.filter((a) => !["hired", "rejected", "withdrawn"].includes(a.status));
  const byPos = Object.entries(apps.reduce((m, a) => ((m[a.position] = (m[a.position] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const stale = open.filter((a) => Date.now() - Date.parse(a.statusAt || a.at) > 7 * 864e5);
  const plans = (ST.TR?.plans || []).filter((p) => p.status === "active"), late = plans.flatMap((p) => planStats(p).late.map((l) => `${nameOf(p.code)}: ${l}`));
  const pendReq = ST.S.perms.filter((p) => p.rawStatus === "pending").length, pendAct = ST.S.actions.filter((a) => a.status === "pending").length;
  let evalTot = 0, evalDone = 0;
  if (ST.EV) for (const a of ST.EV.assignments) for (const m of membersOf(a.team)) { evalTot++; if (entryOf(m.code, ST.EV.week.id, a.cat)) evalDone++; }
  return `
  <div class="kpis">${kpi("طلبات توظيف مفتوحة", open.length)}${kpi("مستنية أكتر من أسبوع", stale.length, stale.length ? "bad" : "")}${kpi("متدربين", plans.length)}${kpi("استبيانات متأخرة", late.length, late.length ? "bad" : "")}${kpi("أذونات مستنية", pendReq)}${kpi("جزاءات مستنية اعتماد", pendAct)}</div>
  <div class="grid2 even">
    <div class="card"><h2>${icon("user-check")}مراحل التوظيف</h2><div class="rank">${Object.entries(APP_ST).map(([k, [l]]) => bar(l, apps.filter((a) => a.status === k).length, Math.max(1, apps.length))).join("")}</div></div>
    <div class="card"><h2>${icon("briefcase")}الطلبات حسب الوظيفة</h2>${byPos.length ? `<div class="rank">${byPos.map(([p, n]) => bar(p, n, byPos[0][1])).join("")}</div>` : '<p class="note">مفيش طلبات لسه.</p>'}</div></div>
  ${stale.length ? `<div class="card"><h2>${icon("clock")}طلبات مستنية قرار من أكتر من أسبوع</h2>${stale.slice(0, 12).map((a) => `<div class="act"><div class="row">${appPill(a.status)}<b>${esc(a.name)}</b><span class="note">${esc(a.position)} · ${fmtDate(db.cairoDay(a.at))}</span></div></div>`).join("")}</div>` : ""}
  ${late.length ? `<div class="card"><h2>${icon("school")}استبيانات تدريب متأخرة</h2>${late.slice(0, 15).map((t) => `<p class="note">${esc(t)}</p>`).join("")}</div>` : ""}
  ${ST.EV ? `<div class="card"><h2>${icon("star")}التقييم الأسبوعي</h2><p>اتسجل ${evalDone} من ${evalTot} تقييم مطلوب الأسبوع ده (${pct(evalDone, evalTot)}%).</p></div>` : ""}`;
}

function repTeam(ym) {
  const teams = ST.R.admin ? ST.S.teams : ST.S.teams.filter((t) => t.manager === ST.ME.code);
  if (!ST.RTEAM || !teams.some((t) => String(t.id) === String(ST.RTEAM))) ST.RTEAM = teams[0]?.id ?? "";
  const t = teams.find((x) => String(x.id) === String(ST.RTEAM));
  if (!t) return empty("users", "مفيش فريق تحت إدارتك");
  const ms = staff().filter((e) => String(e.teamId) === String(t.id)), rows = attendanceRows(ms, ym);
  const wAvg = (code) => { const xs = (ST.EV?.entries || []).filter((x) => x.code === code && x.week === ST.EV.week.id).map((x) => x.rating); return xs.length ? (Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10) : "-"; };
  const trainees = (ST.TR?.plans || []).filter((p) => p.status === "active" && ms.some((e) => e.code === p.code));
  const plan = ST.EV?.plans.find((x) => x.team === t.id && x.month === ym);
  return `${teams.length > 1 ? `<label class="row field-inline no-print">الفريق<select id="repTeam">${opts(teams.map((x) => [x.id, x.name]), t.id)}</select></label>` : ""}
  <div class="kpis">${kpi("أعضاء الفريق", ms.length)}${kpi("أيام غياب", rows.reduce((a, x) => a + x.s.abs, 0))}${kpi("مرات تأخير", rows.reduce((a, x) => a + x.s.latec, 0))}${kpi("متدربين", trainees.length)}${kpi("أذونات مستنية", ST.S.perms.filter((p) => p.rawStatus === "pending" && ms.some((e) => e.code === p.code)).length)}</div>
  <div class="tbl"><table><thead><tr><th>الموظف</th><th>حضور</th><th>غياب</th><th>تأخير</th><th>الالتزام</th><th>التقييم الأسبوعي</th><th>جزاءات / منح</th></tr></thead><tbody>
  ${ms.map((e) => { const s = ST.E.summary(e, ym), a = ST.S.actions.filter((x) => x.code === e.code && x.status === "approved");
    return `<tr><td>${esc(empName(e))}</td><td class="num">${e.exempt ? "معفى" : `${s.pres}/${s.req}`}</td><td class="num">${s.abs || "-"}</td><td class="num">${s.latec || "-"}</td><td class="num">${s.commit == null ? "-" : Math.round(s.commit * 100) + "%"}</td><td class="num">${wAvg(e.code)}</td><td class="num">${a.filter((x) => x.kind !== "bonus").length} / ${a.filter((x) => x.kind === "bonus").length}</td></tr>`; }).join("")}
  </tbody></table></div>
  ${trainees.length ? `<div class="card"><h2>${icon("school")}المتدربين</h2>${trainees.map((p) => { const r = evaluate(p); return `<div class="act"><div class="row"><b>${esc(nameOf(p.code))}</b><span class="note">اليوم ${dayOf(p)} من ${p.days}</span><span class="pill ${r.cls}">${r.score ?? "-"} · ${r.band}</span></div></div>`; }).join("")}</div>` : ""}
  ${plan ? `<div class="card"><h2>${icon("list-details")}خطة الشهر</h2><p class="wrap">${esc(plan.tasks)}</p>${plan.vision ? `<p class="note">${esc(plan.vision)}</p>` : ""}</div>` : ""}`;
}

function repMe(ym) {
  const e = empBy(ST.ME.code); if (!e) return empty("alert-triangle", "حسابك مش مربوط بموظف");
  const s = ST.E.summary(e, ym), r = ST.E.toDate(e, ym), mine = (ST.EV?.entries || []).filter((x) => x.code === e.code);
  const p = myPlan();
  return `<div class="kpis">${kpi("حضور", `${s.pres}/${s.req}`)}${kpi("غياب", s.abs, s.abs ? "bad" : "")}${kpi("تأخير", s.latec)}${kpi("الالتزام", s.commit == null ? "-" : Math.round(s.commit * 100) + "%")}${kpi("المستحق لحد دلوقتي", money(r.netToDate))}</div>
  ${mine.length ? myEvalCard() : ""}
  ${p ? `<div class="card"><h2>${icon("school")}التدريب</h2><p>${planPill(p)} اليوم ${dayOf(p)} من ${p.days} · الاختبارات ${pctTxt(planStats(p).quiz)} · تقييم المدرب ${pctTxt(planStats(p).mentor)}</p></div>` : ""}`;
}
