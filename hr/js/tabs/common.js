// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612231433";
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612231433";
import { ST } from "../state.js";
import { N0, OPEN, addDays, decides, empBy, empName, entryOf, esc, icon, n2, nameOf, opts, quizOf, to12, today } from "../core.js";


export const PERM_TYPES = ["إذن تأخير", "إذن انصراف مبكر", "إذن خلال اليوم", "إجازة اعتيادية", "إجازة عارضة", "إجازة مرضية", "إجازة بدون مرتب"];
export const STATUSES = ["معتمد", "قيد المراجعة", "مرفوض"];
export const RESULTS = ["حجز / تعاقد", "مهتم", "متابعة لاحقة", "غير مهتم", "لم يحضر العميل"];
export const SOURCES = ["فيسبوك", "إنستجرام", "جوجل", "تيك توك", "واتساب", "ترشيح (ريفرال)", "مكالمة واردة", "زيارة مباشرة", "معرض"];
export const KIND_AR = { penalty: "جزاء", warning: "إنذار", bonus: "منحة استثنائية" };
export const CHECK_KINDS = [["office", "في المكتب"], ["meeting", "اجتماع مع عميل"], ["site", "معاينة / موقع مشروع"], ["other", "مأمورية / أخرى"], ["leave", "مغادرة"]];
export const checkKind = (k) => CHECK_KINDS.find(([v]) => v === k)?.[1] || k;
export const empty = (ic, title, text = "") => `<div class="empty">${icon(ic)}<b>${esc(title)}</b>${text ? `<span>${text}</span>` : ""}</div>`;
export const money = (v) => Math.round(v).toLocaleString("en-US");
export const fmtDate = (d) => { const [, m, dd] = d.split("-"); return `${dd}/${m}`; };
export const mapLink = (lat, lng) => (lat == null ? "" : `<a href="https://maps.google.com/?q=${Number(lat)},${Number(lng)}" target="_blank" rel="noopener noreferrer">الخريطة</a>`);
// metres between two points
function dist(a, b) {
  const R = 6371000, r = (x) => (x * Math.PI) / 180, dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function officeTag(c) {
  const o = ST.E?.st.office; if (!o?.lat || c.lat == null) return "";
  const m = Math.round(dist(o, c));
  return m <= (N0(o.radius) || 150) ? '<span class="pill p-ok">داخل المكتب</span>' : `<span class="pill p-mute">${m >= 1000 ? (m / 1000).toFixed(1) + " كم" : m + " م"} من المكتب</span>`;
}
export const fmtTs = (ts) => `${fmtDate(db.cairoDay(ts))} ${to12(toMin(db.cairoTime(ts)))}`;
export const teamOf = (id) => ST.S.teams.find((t) => String(t.id) === String(id));
export const has = (v) => v !== "" && v != null;
export const empOpts = (sel, blank, list = ST.S.employees) => opts(list.map((e) => [e.code, `${e.code} - ${empName(e)}`]), sel, blank);

// a comment thread under a meeting or an action
export function thread(table, id) {
  const list = ST.CMT[`${table}|${id}`];
  if (!list) return "";
  return `<div class="thread">${list.map((c) => `<div class="cm${c.author_code && c.author_code === ST.ME.code ? " me" : ""}"><b>${esc(c.author_code ? nameOf(c.author_code) : "الإدارة")}</b> <span class="note">${fmtTs(c.created_at)}</span><div>${esc(c.body)}</div></div>`).join("")}
    <form class="row cform" data-ct="${table}" data-cid="${id}"><input type="text" name="body" maxlength="2000" placeholder="اكتب تعليق أو رد" required class="grow" aria-label="تعليق"><button class="btn" type="submit">إرسال</button></form></div>`;
}

export const kindPill = (k) => `<span class="pill ${k === "bonus" ? "p-ok" : k === "warning" ? "p-warn" : "p-bad"}">${KIND_AR[k] || k}</span>`;
export const actValue = (a, rate) => [a.days ? `${n2(a.days)} يوم` : "", a.amount ? `${money(a.amount)} جنيه` : ""].filter(Boolean).join(" + ") + (rate && a.days ? ` <span class="note">(${money(a.days * rate)} ج)</span>` : "");
export const fold = (ik, title, body, open = false, extra = "") => { const [ic, key = ic] = ik.split("#"); return `<details class="fold" data-fold="${key}"${OPEN.get(key) ?? open ? " open" : ""}><summary>${icon(ic)}<span>${title}</span>${extra}${icon("chevron-down", "chev")}</summary><div class="body">${body}</div></details>`; };
export const manages = (code) => ST.R.admin || decides(code);
export const PAY_M = [["transfer", "تحويل بنكي"], ["cash", "نقدي"], ["cheque", "شيك"], ["other", "أخرى"]];

export function pill(s) {
  const m = { "حاضر": "p-ok", "حاضر - مهمة خارجية": "p-ok", "مهمة خارجية": "p-info", "تأخير": "p-warn", "انصراف مبكر": "p-warn", "تأخير وانصراف مبكر": "p-warn", "بصمة ناقصة": "p-warn", "غياب": "p-bad", "إجازة": "p-acc", "إجازة أسبوعية": "p-mute", "إجازة رسمية": "p-mute", "لم يأتِ بعد": "p-mute", "معفى من البصمة": "p-info", "معتمد": "p-ok", "قيد المراجعة": "p-warn", "مرفوض": "p-bad" };
  return `<span class="pill ${m[s] || "p-mute"}">${esc(s)}</span>`;
}

export function dailyTable(e, ym, editable) {
  const s = ST.E.summary(e, ym);
  let rows = s.rows; if (ST.dailyFilter) rows = rows.filter((r) => r.status.includes(ST.dailyFilter));
  return `
  <div class="kpis">
    <div class="kpi"><span>أيام العمل</span><b>${s.req}</b></div><div class="kpi ${s.commit == null ? "" : s.commit >= 0.8 ? "ok" : s.commit < 0.6 ? "bad" : ""}"><span>الالتزام</span><b>${s.commit == null ? "-" : Math.round(s.commit * 100) + "%"}</b></div>
    <div class="kpi bad"><span>غياب</span><b>${s.abs}</b></div><div class="kpi"><span>تأخير (مرات / دقائق)</span><b>${s.latec} / ${s.latem}</b></div>
    <div class="kpi"><span>أيام الخصم</span><b>${n2(s.ddays)}</b></div></div>
  <div class="tbl"><table><thead><tr><th>التاريخ</th><th>اليوم</th><th>أول بصمة</th><th>آخر بصمة</th><th>ساعات</th><th>تأخير (د)</th><th>انصراف مبكر (د)</th><th>أذونات / اجتماعات (د)</th><th>الحالة</th><th>الخصم</th>${editable ? "<th>تعديل الخصم</th>" : ""}<th>ملاحظات</th></tr></thead><tbody>
  ${rows.map((r) => `<tr class="${r.type !== "يوم عمل" ? "off" : ""}"><td>${fmtDate(r.d)}</td><td>${DAYS[r.w]}</td><td>${to12(r.pin)}</td><td>${to12(r.pout)}</td><td class="num">${r.hrs == null ? "" : r.hrs.toFixed(1)}</td>
    <td class="num">${r.nlate || ""}</td><td class="num">${r.nearly || ""}</td><td class="num">${r.permMin + r.meetMin || ""}</td><td>${pill(r.status)}</td><td class="num">${r.fin ? n2(r.fin) : ""}</td>
    ${editable ? `<td><input type="number" step="0.25" min="0" style="width:80px" data-ov="${esc(r.key)}" value="${esc(r.ov?.ded ?? "")}" placeholder="${r.calc ? n2(r.calc) : "-"}" aria-label="تعديل خصم ${r.d}"></td>
    <td><input type="text" class="plain" style="width:180px" data-ovn="${esc(r.key)}" value="${esc(r.ov?.note || "")}" aria-label="ملاحظة ${r.d}"></td>` : `<td>${esc(r.ov?.note || "")}</td>`}</tr>`).join("")}
  </tbody></table></div>`;
}
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const PLAN_ST = { active: ["جاري", "p-acc"], passed: ["اجتاز التدريب", "p-ok"], ended: ["انتهى", "p-mute"] };
export const planPill = (p) => `<span class="pill ${PLAN_ST[p.status]?.[1] || "p-mute"}">${PLAN_ST[p.status]?.[0] || p.status}</span>`;
function periodsOf(p) {
  const out = [], n = Math.ceil(p.days / p.every);
  for (let i = 0; i < n; i++) out.push({ n: i + 1, from: addDays(p.start, i * p.every), to: addDays(p.start, Math.min((i + 1) * p.every, p.days) - 1) });
  return out;
}
// the period today falls in; past the end it stays on the last one
const curPeriod = (p) => { const t = today(); const ps = periodsOf(p); return t < p.start ? 0 : (ps.find((x) => x.from <= t && t <= x.to) || ps.at(-1)).n; };
export const dayOf = (p) => Math.max(0, Math.min(p.days, daysBetween(p.start, today()) + 1));
export const respOf = (p, n, side) => ST.TR.responses.find((r) => r.plan === p.id && r.n === n && r.side === side);
export const triesOf = (code, quizId) => ST.TR.attempts.filter((a) => a.code === code && a.quiz === quizId);
export const best = (list) => (list.length ? Math.max(...list.map((a) => a.score)) : null);
const avg = (xs) => { xs = xs.filter((x) => x != null); return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null; };
export const pctTxt = (v) => (v == null ? "-" : `${v}%`);
export function planStats(p) {
  const ps = periodsOf(p), cur = curPeriod(p), t = today();
  const vids = ST.TR.videos.filter((v) => v.active && v.period <= Math.max(cur, 1) && quizOf(v.id));
  const quiz = avg(vids.map((v) => best(triesOf(p.code, quizOf(v.id).id))));
  const quizDone = vids.filter((v) => triesOf(p.code, quizOf(v.id).id).length).length;
  // a survey is late two days after its period ends
  const late = ps.filter((x) => addDays(x.to, 2) < t && p.status === "active").flatMap((x) => [!respOf(p, x.n, "self") && `استبيان المتدرب ف${x.n}`, !respOf(p, x.n, "mentor") && `تقييم المدرب ف${x.n}`]).filter(Boolean);
  return { ps, cur, self: avg(ps.map((x) => respOf(p, x.n, "self")?.score)), mentor: avg(ps.map((x) => respOf(p, x.n, "mentor")?.score)), quiz, quizDone, quizAll: vids.length, late };
}
export const myPlan = () => ST.TR?.plans.find((p) => p.code === ST.ME.code && p.status === "active") || ST.TR?.plans.find((p) => p.code === ST.ME.code);

export function surveyForm(p, n, side) {
  const tpl = ST.TR.templates[side]; if (!tpl) return '<p class="note">مفيش أسئلة استبيان متسجلة. كلم مدير النظام.</p>';
  const old = respOf(p, n, side)?.answers || {};
  const scale = ["ضعيف", "مقبول", "جيد", "جيد جدًا", "ممتاز"];
  return `<form class="survey" id="surveyForm${p.id}" data-plan="${p.id}" data-n="${n}" data-side="${side}">
    ${tpl.questions.map((q, i) => q.type === "scale"
      ? `<fieldset class="scale"><legend>${i + 1}. ${esc(q.text)}</legend><div class="opts">${scale.map((l, k) => `<label><input type="radio" name="${esc(q.id)}" value="${esc(k + 1)}" required${Number(old[q.id]) === k + 1 ? " checked" : ""}><span><b>${k + 1}</b>${l}</span></label>`).join("")}</div></fieldset>`
      : `<label class="field">${i + 1}. ${esc(q.text)}<textarea name="${esc(q.id)}" rows="2" maxlength="600">${esc(old[q.id] || "")}</textarea></label>`).join("")}
    <div class="row"><button class="btn primary" type="submit">${respOf(p, n, side) ? "تحديث الإجابات" : "إرسال"}</button><span class="note">من 1 (ضعيف) لـ 5 (ممتاز).</span></div></form>`;
}
export function answersView(r, side) {
  const tpl = ST.TR.templates[side]; if (!r || !tpl) return "";
  return `<table class="kv"><tbody>${tpl.questions.filter((q) => r.answers[q.id] != null && r.answers[q.id] !== "").map((q) => `<tr><th>${esc(q.text)}</th><td class="wrap">${q.type === "scale" ? `<b>${esc(r.answers[q.id])}</b> / 5` : esc(r.answers[q.id])}</td></tr>`).join("")}</tbody></table>`;
}
export function timeline(p, st) {
  return `<ol class="steps">${st.ps.map((x) => { const s = respOf(p, x.n, "self"), m = respOf(p, x.n, "mentor"), now = x.n === st.cur && p.status === "active";
    const done = s && m, future = x.from > today();
    return `<li class="${done ? "done" : now ? "now" : future ? "future" : "open"}"><b>الفترة ${x.n}</b><span class="note">${fmtDate(x.from)} - ${fmtDate(x.to)}</span>
      <span class="row">${future ? '<span class="pill p-mute">لسه</span>' : `<span class="pill ${s ? "p-ok" : "p-warn"}">${s ? `المتدرب ${pctTxt(s.score)}` : "المتدرب ناقص"}</span><span class="pill ${m ? "p-ok" : "p-warn"}">${m ? `المدرب ${pctTxt(m.score)}` : "المدرب ناقص"}</span>`}</span></li>`; }).join("")}</ol>`;
}

// ---------------------------------------------------------------- recruitment
export const APP_ST = { new: ["جديد", "p-info"], screening: ["فرز", "p-mute"], interview: ["مقابلة", "p-acc"], offer: ["عرض / للتعيين", "p-ok"],
  hired: ["اتعين", "p-ok"], rejected: ["مرفوض", "p-bad"], withdrawn: ["انسحب", "p-mute"] };
export const appPill = (s) => `<span class="pill ${APP_ST[s]?.[1] || "p-mute"}">${APP_ST[s]?.[0] || s}</span>`;
export const MATCH = [["match", "مطابق"], ["partial", "مطابق جزئيًا"], ["mismatch", "مش مطابق"]];
const MATCH_PILL = { match: "p-ok", partial: "p-warn", mismatch: "p-bad" };
export const matchPill = (m) => (m ? `<span class="pill ${MATCH_PILL[m]}">الـ CV ${esc(MATCH.find(([k]) => k === m)?.[1])}</span>` : "");

// ---------------------------------------------------------------- weekly sales evaluation
export const CATS = [["media", "الميديا"], ["leads", "الليدز"], ["attitude", "الالتزام"], ["development", "التطوير"]];
export const catName = (c) => CATS.find(([k]) => k === c)?.[1] || c;
export const RATE_TXT = ["", "ضعيف", "مقبول", "جيد", "جيد جدًا", "ممتاز"];
export const ratePill = (n) => (n ? `<span class="pill ${n >= 4 ? "p-ok" : n === 3 ? "p-acc" : "p-bad"}" title="${RATE_TXT[n]}">${n}</span>` : '<span class="note">-</span>');
export const weekLabel = (w) => `${fmtDate(w.start)} - ${fmtDate(w.end)}`;

// which teams and columns the signed-in user rates (edit) or only follows (view)
export function evalScope() {
  if (ST.R.admin) return ST.S.teams.map((t) => ({ team: t, cats: CATS.map(([k]) => k), edit: true }));
  const mine = ST.EV.assignments.filter((a) => a.user === ST.ME.id), out = [];
  for (const t of ST.S.teams) {
    const cats = mine.filter((a) => a.team === t.id).map((a) => a.cat);
    if (cats.length) out.push({ team: t, cats: CATS.map(([k]) => k).filter((k) => cats.includes(k)), edit: true });
    else if (ST.R.manager && t.manager === ST.ME.code) out.push({ team: t, cats: CATS.map(([k]) => k), edit: false });
  }
  return out;
}
export const membersOf = (teamId) => ST.S.employees.filter((e) => e.active !== false && String(e.teamId) === String(teamId) && e.code !== ST.ME.code && e.code !== ST.S.teams.find((t) => t.id === teamId)?.manager);

export function evalAlerts(codes) {
  const st = ST.E.st, low = N0(st.evalLow) || 2, drop = N0(st.evalDrop) || 2, [w0, w1] = ST.EV.weeks, out = [];
  for (const code of codes) {
    const r = (w, c) => (w ? entryOf(code, w.id, c)?.rating : undefined);
    for (const [c, l] of CATS) {
      const a = r(w0, c), b = r(w1, c);
      if (a && b && a <= low && b <= low) out.push([code, "bad", `${l}: ${b} ثم ${a}، أسبوعين ورا بعض تحت المستوى`]);
      else if (a && b && b - a >= drop) out.push([code, "warn", `${l}: نزل من ${b} لـ ${a}`]);
    }
    const now = CATS.map(([c]) => r(w0, c)).filter(Boolean);
    if (now.length > 1 && Math.max(...now) >= 4 && Math.min(...now) <= 2) {
      const hi = CATS.filter(([c]) => r(w0, c) >= 4).map(([, l]) => l).join(" و"), lo = CATS.filter(([c]) => r(w0, c) && r(w0, c) <= 2).map(([, l]) => l).join(" و");
      out.push([code, "info", `قوي في ${hi} وضعيف في ${lo}: ركّز معاه على ${lo}`]);
    }
    const att = r(w0, "attitude"), e = empBy(code);
    if (att && att <= low && e) { const s = ST.E.summary(e, ST.S.meta.month); if (s.abs >= 2 || s.latec >= 4) out.push([code, "bad", `الالتزام ${att} ومعاه ${[s.abs ? `${s.abs} غياب` : "", s.latec ? `${s.latec} مرة تأخير` : ""].filter(Boolean).join(" و")} في البصمة الشهر ده`]); }
  }
  // one line for everyone with nothing last week, instead of a line each
  const none = w1 ? codes.filter((code) => !CATS.some(([c]) => entryOf(code, w1.id, c))) : [];
  if (none.length) out.push([null, "warn", `مفيش أي تقييم الأسبوع اللي فات لـ ${none.length} ${none.length > 10 ? "موظف" : "موظفين"}: ${none.slice(0, 8).map(nameOf).join("، ")}${none.length > 8 ? ` و${none.length - 8} كمان` : ""}`]);
  const order = { bad: 0, warn: 1, info: 2 };
  return out.sort((a, b) => order[a[1]] - order[b[1]]);
}

// the employee's own last 4 weeks, on their home page
export function myEvalCard() {
  if (!ST.EV || !db.evalReady || !ST.ME.code) return "";
  const ws = ST.EV.weeks.slice(0, 4).reverse(), mine = ST.EV.entries.filter((x) => x.code === ST.ME.code);
  if (!mine.length) return "";
  const notes = mine.filter((x) => x.note).sort((a, b) => b.week - a.week).slice(0, 6);
  return `<div class="card"><h2>${icon("star")}تقييمي الأسبوعي</h2><div class="tbl flat"><table><thead><tr><th>العمود</th>${ws.map((w) => `<th>${fmtDate(w.start)}</th>`).join("")}</tr></thead><tbody>
    ${CATS.map(([c, l]) => `<tr><th scope="row">${l}</th>${ws.map((w) => `<td class="num">${ratePill(entryOf(ST.ME.code, w.id, c)?.rating)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    ${notes.length ? `<div>${notes.map((x) => `<p class="note"><b>${catName(x.cat)}:</b> ${esc(x.note)}</p>`).join("")}</div>` : ""}</div>`;
}

// ---------------------------------------------------------------- initial evaluation (trainees)
export const W_KEYS = [["wQuiz", "الاختبارات", 30], ["wMentor", "تقييم المدرب", 25], ["wAtt", "الالتزام بالحضور", 20], ["wWeekly", "التقييم الأسبوعي", 15], ["wSelf", "التقييم الذاتي", 10]];
export const weightOf = (k, d) => (ST.E.st[k] == null || ST.E.st[k] === "" ? d : N0(ST.E.st[k]));
const BANDS = [[85, "ممتاز", "p-ok"], [70, "جيد", "p-acc"], [55, "يحتاج متابعة", "p-warn"], [0, "ضعيف", "p-bad"]];
const bandOf = (n) => BANDS.find(([m]) => n >= m);
const weeklyAvg = (code) => { const xs = (ST.EV?.entries || []).filter((x) => x.code === code).map((x) => ((x.rating - 1) / 4) * 100); return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null; };
const attScore = (code) => { const e = empBy(code); if (!e || e.exempt) return null; const s = ST.E.summary(e, ST.S.meta.month); return s.commit == null ? null : Math.round(s.commit * 100); };

// Weighted 0-100 from whatever parts exist; missing parts give their weight to the rest.
export function evaluate(p) {
  const st = planStats(p);
  const parts = [["wQuiz", st.quiz], ["wMentor", st.mentor], ["wAtt", attScore(p.code)], ["wWeekly", weeklyAvg(p.code)], ["wSelf", st.self]]
    .map(([k, v]) => { const [, label, d] = W_KEYS.find(([x]) => x === k); return { k, label, value: v, w: weightOf(k, d) }; });
  const have = parts.filter((x) => x.value != null && x.w > 0), wsum = have.reduce((a, x) => a + x.w, 0);
  const score = wsum ? Math.round(have.reduce((a, x) => a + x.value * x.w, 0) / wsum) : null;
  const app = ST.REC?.apps.find((a) => a.hired === p.code) || null;
  const [, band, cls] = score == null ? [0, "لسه بدري", "p-mute"] : bandOf(score);
  const doneShare = dayOf(p) / p.days;
  const advice = score == null ? "مفيش بيانات كفاية لسه."
    : score >= 70 ? (doneShare >= 0.8 ? "مقترح: التثبيت بعد انتهاء الفترة." : "ماشي كويس، كمّل بنفس الخطة.")
    : score >= 55 ? "مقترح: ركّز على أضعف جزء، ولو الفترة قربت تخلص مدّها 15 يوم."
    : "مقترح: جلسة مراجعة مع المدرب، وقرار المد أو الإنهاء في آخر الفترة.";
  return { score, band, cls, parts, coverage: parts.filter((x) => x.value != null).length, app, advice };
}
