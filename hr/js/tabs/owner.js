// The company owner's home: the company at a glance, what waits for a decision, the teams. No pay, no personal attendance.
import { ST } from "../state.js";
import { empBy, empName, esc, icon, staff } from "../core.js";
import { empty, fmtDate } from "./common.js";
import { isOpen } from "./shared-crm-leads.js";

export const isOwner = () => empBy(ST.ME?.code)?.position === "owner";

const go = (tab, label) => `<button class="btn sm" data-go="${tab}">${esc(label)}</button>`;

function todayCard() {
  const day = ST.LAST || "";
  const rows = day ? staff().filter((e) => !e.exempt).map((e) => ST.E.dayRow(e, day)).filter((r) => r.type === "يوم عمل" && !r.future) : [];
  const n = (re) => rows.filter((r) => re.test(r.status)).length;
  const absent = rows.filter((r) => r.status === "غياب").length, late = n(/تأخير|انصراف|ناقصة/), leave = rows.filter((r) => r.status === "إجازة").length;
  const present = rows.length - absent - late - leave;
  if (!rows.length) return `<div class="card"><h2>${icon("users")}الشركة النهارده</h2>${empty("clock", "لسه مفيش بصمات اتسجلت", "الأرقام بتظهر أول ما تتسجل بصمات اليوم.")}</div>`;
  return `<div class="card"><h2>${icon("users")}الشركة يوم ${esc(fmtDate(day))}</h2>
    <div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))">
      <div class="kpi ok"><span>حاضرين</span><b>${present}<small class="note"> / ${rows.length}</small></b></div>
      <div class="kpi"><span>متأخرين أو ناقصين</span><b>${late}</b></div>
      <div class="kpi ${absent ? "bad" : ""}"><span>غايبين</span><b>${absent}</b></div>
      <div class="kpi"><span>في إجازة</span><b>${leave}</b></div>
    </div><div class="row">${go("live", "الفريق مباشر")}${go("sum", "ملخص الحضور")}</div></div>`;
}

function waitingCard() {
  const items = [
    ["الأذونات والإجازات", ST.S.perms.filter((p) => p.rawStatus === "pending").length, "requests"],
    ["الجزاءات والمنح", ST.S.actions.filter((a) => a.status === "pending").length, "actions"],
    ["اجتماعات العملاء", ST.S.meetings.filter((m) => m.rawStatus === "pending").length, "meet"],
    ["طلبات توظيف جديدة", ST.REC?.apps.filter((a) => a.status === "new").length || 0, "recruit"],
  ].filter((x) => x[1] > 0);
  return `<div class="card"><h2>${icon("clipboard-check")}مستني قرارك</h2>
    ${items.length ? `<div class="tbl flat"><table><tbody>${items.map(([l, c, t]) => `<tr><td>${esc(l)}</td><td class="num"><span class="pill p-warn">${c}</span></td><td>${go(t, "افتح")}</td></tr>`).join("")}</tbody></table></div>`
      : empty("check", "مفيش حاجة مستنية قرارك")}</div>`;
}

function teamsCard(ym) {
  const by = new Map();
  for (const e of staff()) {
    if (e.exempt) continue;
    const s = ST.E.summary(e, ym); if (s.commit == null || !s.rows.some((r) => r.count > 0)) continue;
    const k = e.teamId || "";
    const t = by.get(k) || { name: ST.S.teams.find((x) => x.id === e.teamId)?.name || "من غير فريق", sum: 0, n: 0, abs: 0 };
    t.sum += s.commit; t.n++; t.abs += s.abs; by.set(k, t);
  }
  const list = [...by.values()].map((t) => ({ ...t, p: Math.round((t.sum / t.n) * 100) })).sort((a, b) => b.p - a.p);
  if (!list.length) return "";
  return `<div class="card"><h2>${icon("chart-bar")}التزام الفرق الشهر ده</h2><div class="cbars">
    ${list.map((t) => `<div class="cbar"><span title="${esc(t.name)}">${esc(t.name)}</span><span class="track"><i class="${t.p < 60 ? "low" : t.p < 80 ? "mid" : ""}" style="width:${t.p}%"></i></span><b class="num tabnum">${t.p}%</b></div>`).join("")}</div>
    <p class="note">نسبة الالتزام بمواعيد الحضور والانصراف. أقل فريق هو أول واحد تتابعه.</p>
    <div>${go("dash", "لوحة المتابعة")}</div></div>`;
}

function leadsCard(ym) {
  const L = ST.CRM?.leads; if (!L?.length) return "";
  const month = L.filter((l) => String(l.at || "").slice(0, 7) === ym), open = L.filter(isOpen);
  const idle = open.filter((l) => l.owner && !l.first).length, unassigned = open.filter((l) => !l.owner).length;
  return `<div class="card"><h2>${icon("phone")}الليدز</h2>
    <div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="kpi"><span>جديدة الشهر ده</span><b>${month.length}</b></div><div class="kpi"><span>مفتوحة</span><b>${open.length}</b></div>
      <div class="kpi ${idle ? "bad" : ""}"><span>موزعة ولسه ما اتكلمش فيها</span><b>${idle}</b></div><div class="kpi ${unassigned ? "bad" : ""}"><span>مش موزعة</span><b>${unassigned}</b></div></div>
    <div>${go("crm", "توزيع الليدز")}</div></div>`;
}

export function ownerHome(ym, bday = "") {
  const e = empBy(ST.ME.code);
  return `${bday}
  <div class="card hero"><img class="wm" src="img/mark-white.png" alt="">
    <div class="row"><div class="spacer"><h2>أهلاً ${esc(empName(e))}</h2><div class="note" data-date></div></div><b class="clock tabnum" data-clock aria-hidden="true"></b></div>
    <p class="note">الشركة في نظرة واحدة: الحضور، وما ينتظر قرارك، والتزام الفرق.</p>
    <div class="row"><button class="btn primary" data-go="org">${icon("sitemap")}الهيكل الوظيفي</button><button class="btn" data-go="reports">${icon("file-text")}التقارير</button></div></div>
  <div class="grid2">${todayCard()}${waitingCard()}</div>
  ${teamsCard(ym)}
  ${leadsCard(ym)}`;
}
