// Daily / weekly / monthly sales report: one row per sales person. State lives in state.js (ST); data comes from db.salesReportData.
import { ST } from "../state.js";
import { SOURCES_CRM, addDays, empName, esc, icon, staff, today } from "../core.js";
import { empty, fmtDate, manages } from "./common.js";
import { salesOnly } from "./shared-crm-leads.js";

const MODES = [["day", "يومي"], ["week", "أسبوعي"], ["month", "شهري"]];
const dow = (d) => new Date(d + "T12:00:00Z").getUTCDay();
// [from, to) for the chosen day, its week (Saturday to Friday) or its month
export function srRange() {
  const day = ST.SR_DAY || today();
  if (ST.SR_MODE === "week") { const from = addDays(day, -((dow(day) + 1) % 7)); return [from, addDays(from, 7)]; }
  if (ST.SR_MODE === "month") { const from = day.slice(0, 8) + "01", d = new Date(from + "T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() + 1); return [from, d.toISOString().slice(0, 10)]; }
  return [day, addDays(day, 1)];
}
const NOT_ANSWERED = new Set(["no_answer", "busy", "wrong_number"]);
const srcName = (k) => SOURCES_CRM.find(([x]) => x === k)?.[1] || k;
const mins = (m) => { const t = (x) => { const [h, mi] = String(x).split(":").map(Number); return h * 60 + (mi || 0); }; return Math.max(0, t(m.to) - t(m.from)); };
const kindOf = (k) => (/معاينة/.test(k) ? "site" : /زووم|zoom|اونلاين|أونلاين/i.test(k) ? "zoom" : /المكتب/.test(k) && !/خارج/.test(k) ? "office" : /عميل/.test(k) ? "out" : "other");
const KIND_L = { site: "في الموقع", office: "في المكتب", out: "خارج المكتب", zoom: "زووم" };

export function repSales() {
  if (!ST.SR) return ST.SR_ERR ? `<div class="banner">${icon("alert-triangle")}معرفتش أجيب بيانات التقرير: ${esc(ST.SR_ERR)}</div>` : `<div class="skel" aria-hidden="true"><i class="h"></i><i></i><i class="s"></i></div>`;
  const [from, to] = srRange(), last = addDays(to, -1), day = ST.SR_DAY || today();
  const people = salesOnly().filter((e) => manages(e.code) && e.code !== ST.ME.code || ST.R.admin);
  const set = new Set(people.map((e) => e.code)), leads = (ST.CRM?.leads || []).filter((l) => set.has(l.owner));
  const inRange = (iso) => iso && iso >= `${from}T00:00:00+02:00` && iso < `${to}T00:00:00+02:00`;
  const rows = people.map((e) => {
    const acts = ST.SR.acts.filter((a) => a.code === e.code), calls = acts.filter((a) => a.kind === "call");
    const answered = calls.filter((a) => a.result && !NOT_ANSWERED.has(a.result)).length;
    const got = leads.filter((l) => l.owner === e.code && l.assignedAt && inRange(l.assignedAt));
    const src = {}; for (const l of got) src[l.source] = (src[l.source] || 0) + 1;
    const ms = ST.SR.meets.filter((m) => m.code === e.code), byKind = {}; for (const m of ms) { const k = kindOf(m.kind); byKind[k] = (byKind[k] || 0) + 1; }
    const meetMin = ms.reduce((a, m) => a + mins(m), 0);
    const booked = acts.filter((a) => a.result === "reserved").length + ms.filter((m) => /حجز|تعاقد/.test(m.result)).length;
    return { e, calls: calls.length, answered, got: got.length, src, ms, byKind, meetMin, booked, won: acts.filter((a) => a.result === "won").length };
  });
  const tot = (f) => rows.reduce((a, r) => a + f(r), 0);
  const gen = new Date().toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", dateStyle: "full", timeStyle: "short" });
  const kpi = (l, v) => `<div class="kpi"><span>${l}</span><b>${v}</b></div>`;
  const srcTxt = (s) => Object.entries(s).map(([k, n]) => `${esc(srcName(k))} ${n}`).join("، ") || "-";
  const kindTxt = (r) => Object.entries(r.byKind).map(([k, n]) => `${KIND_L[k] || "أخرى"} ${n}`).join("، ") || "-";
  const period = ST.SR_MODE === "day" ? fmtDate(day) : `${fmtDate(from)} إلى ${fmtDate(last)}`;
  return `<div class="row no-print"><div class="seg" role="tablist" aria-label="فترة التقرير">${MODES.map(([k, l]) => `<button class="btn${k === ST.SR_MODE ? " primary" : ""}" data-srmode="${k}">${l}</button>`).join("")}</div>
    <label class="row field-inline">اليوم<input type="date" id="srDay" value="${esc(day)}"></label></div>
  <div class="card"><h2>${icon("chart-bar")}تقرير المبيعات ${MODES.find(([k]) => k === ST.SR_MODE)[1]} · ${period}</h2>
    <p class="note">اتعمل أوتوماتيك: ${esc(gen)} (بتوقيت القاهرة)</p>
    <div class="kpis">${kpi("مكالمات", tot((r) => r.calls))}${kpi("اترد عليها", tot((r) => r.answered))}${kpi("ليدز استلموها", tot((r) => r.got))}${kpi("مقابلات", tot((r) => r.ms.length))}${kpi("حجوزات", tot((r) => r.booked))}${kpi("تعاقدات", tot((r) => r.won))}</div></div>
  <div class="card"><div class="tbl flat"><table><thead><tr><th>فرد المبيعات</th><th>مكالمات</th><th>اترد</th><th>ليدز</th><th>مصادر الليدز</th><th>مقابلات</th><th>نوعها</th><th>وقت في اجتماعات</th><th>حجوزات</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${esc(empName(r.e))}</td><td class="num">${r.calls}</td><td class="num">${r.answered}${r.calls ? ` <span class="note">(${Math.round((r.answered / r.calls) * 100)}%)</span>` : ""}</td><td class="num">${r.got}</td><td>${srcTxt(r.src)}</td><td class="num">${r.ms.length}</td><td>${kindTxt(r)}</td><td class="tabnum">${r.meetMin ? `${Math.floor(r.meetMin / 60)}:${String(r.meetMin % 60).padStart(2, "0")}` : "-"}</td><td class="num">${r.booked}</td></tr>`).join("") || `<tr><td colspan="9">${empty("users", "مفيش أفراد مبيعات تحت إدارتك")}</td></tr>`}</tbody></table></div>
    <p class="note">المكالمة "اترد عليها" = اللي نتيجتها غير (مردّش / مشغول / رقم غلط). الوقت في الاجتماعات بيتحسب من المقابلات المعتمدة، علشان تاخده في الاعتبار لما تقيّم عدد المكالمات.</p></div>`;
}
