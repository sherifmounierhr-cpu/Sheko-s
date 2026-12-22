// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612221026";
import { ST } from "../state.js";
import { empty, fmtDate } from "./common.js";
import { canDecide, empName, esc, staff } from "../core.js";


export function dash(ym) {
  const sums = staff().map((e) => ST.E.summary(e, ym));
  const active = sums.filter((s) => !s.e.exempt && s.rows.some((r) => r.count > 0));
  const cm = active.filter((s) => s.commit != null);
  const avg = cm.length ? cm.reduce((a, s) => a + s.commit, 0) / cm.length : 0;
  const tot = (k) => sums.reduce((a, s) => a + s[k], 0);
  const pending = ST.S.perms.filter((p) => p.rawStatus === "pending" && canDecide(p)).length;
  const days = monthDays(ym);
  const series = days.map((d) => { let p = 0, l = 0, a = 0, w = false; for (const e of staff()) { if (e.exempt) continue; const r = ST.E.dayRow(e, d); if (r.type !== "يوم عمل" || r.future) continue; w = true; if (r.status === "غياب") a++; else if (/تأخير|انصراف|ناقصة/.test(r.status)) l++; else if (r.status !== "إجازة") p++; } return { d, p, l, a, w }; });
  const max = Math.max(1, ...series.map((s) => s.p + s.l + s.a));
  const W = 640, H = 200, pl = 28, pb = 22, bw = (W - pl - 8) / days.length, y = (v) => H - pb - (v / max) * (H - pb - 10);
  let bars = "";
  series.forEach((s, i) => {
    const x = pl + i * bw + 2, w = bw - 4;
    if (!s.w) { bars += `<rect x="${x}" y="${H - pb - 3}" width="${w}" height="3" fill="var(--line)"/>`; return; }
    let base = 0;
    [[s.p, "url(#qgOk)"], [s.l, "url(#qgWarn)"], [s.a, "url(#qgBad)"]].forEach(([v, c]) => { if (!v) return; const h = y(base) - y(base + v); bars += `<g class="qbar"><rect x="${x}" y="${y(base + v)}" width="${w}" height="${h}" rx="${Math.min(w / 2, 5)}" fill="${c}"><title>${fmtDate(s.d)}: ${v}</title></rect>${h > 8 ? `<rect class="qgl" x="${x + w * .18}" y="${y(base + v) + 2}" width="${w * .26}" height="${h - 6}" rx="${w * .13}"/>` : ""}</g>`; base += v; });
    if (i % 3 === 0) bars += `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${Number(s.d.slice(8))}</text>`;
  });
  const grid = [0, Math.round(max / 2), max].map((t) => `<line x1="${pl}" x2="${W - 4}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)" stroke-dasharray="2 3"/><text x="${pl - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join("");
  const ranked = cm.slice().sort((a, b) => a.commit - b.commit);
  const rk = (s) => { const p = Math.round(s.commit * 100); return `<div class="r"><span title="${esc(empName(s.e))}">${esc(empName(s.e))}</span><span class="track"><i class="${p < 60 ? "low" : p < 80 ? "mid" : ""}" style="width:${p}%"></i></span><span class="num">${p}%</span></div>`; };
  return `
  ${pending ? `<div class="banner">فيه ${pending} طلب مستني قرارك. <button class="btn" data-go="requests">راجع الطلبات</button></div>` : ""}
  <div class="kpis">
    <div class="kpi"><span>موظفين بصموا الشهر ده</span><b>${active.length}</b></div>
    <div class="kpi ${avg >= 0.8 ? "ok" : avg < 0.6 ? "bad" : ""}"><span>متوسط الالتزام بالمواعيد</span><b>${Math.round(avg * 100)}%</b></div>
    <div class="kpi bad"><span>أيام غياب</span><b>${tot("abs")}</b></div>
    <div class="kpi"><span>مرات تأخير</span><b>${tot("latec")}</b></div>
    <div class="kpi"><span>بصمات ناقصة</span><b>${tot("miss")}</b></div>
    <div class="kpi"><span>اجتماعات عملاء</span><b>${tot("meetC")}</b></div>
  </div>
  <div class="grid2">
    <div class="card"><h2>الحضور يوم بيوم</h2>
      <div class="legend"><span><i style="background:var(--ok)"></i>في الميعاد</span><span><i style="background:var(--warn)"></i>تأخير أو انصراف مبكر أو بصمة ناقصة</span><span><i style="background:var(--bad)"></i>غياب</span></div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="الحضور يوم بيوم: أعلى يوم فيه ${max} موظف. التفاصيل في الجدول المخفي بعده." style="width:100%;height:auto"><defs>${[["qgOk", "#5ee6d8", "#0f7e76"], ["qgWarn", "#ffd76a", "#c99200"], ["qgBad", "#ff8d85", "#c93a30"]].map(([i, a, b]) => `<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("")}</defs>${grid}${bars}</svg>
      <table class="sr-only"><caption>الحضور يوم بيوم</caption><thead><tr><th>اليوم</th><th>في الميعاد</th><th>تأخير أو ناقصة</th><th>غياب</th></tr></thead><tbody>${series.filter((x) => x.w).map((x) => `<tr><td>${fmtDate(x.d)}</td><td>${x.p}</td><td>${x.l}</td><td>${x.a}</td></tr>`).join("")}</tbody></table></div>
    <div class="card"><h2>الأقل التزامًا بالمواعيد</h2><div class="rank">${ranked.slice(0, 10).map(rk).join("") || empty("chart-bar", "مفيش بيانات للشهر ده", "ارفع ملف البصمة الأول.")}</div></div>
  </div>
  <div class="card"><h2>الأكثر التزامًا</h2><div class="rank">${ranked.slice().reverse().slice(0, 10).map(rk).join("")}</div></div>`;
}
