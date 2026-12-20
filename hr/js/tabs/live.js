// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612201257";
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612201257";
import { ST } from "../state.js";
import { checkKind, empty, fmtDate, mapLink, officeTag, pill, thread } from "./common.js";
import { icon, canDecideMeet, empName, esc, nameOf, nowHM, nowMin, staff, to12 } from "../core.js";


// ---------------------------------------------------------------- live team board
const liveMeet = (m) => ({ id: m.id, code: m.code, kind: m.kind || "", client: m.client || "", project: m.project || "", place: m.place || "", result: m.result || "",
  date: m.date, tFrom: String(m.time_from).slice(0, 5), tTo: String(m.time_to).slice(0, 5), status: db.toAr(m.status), rawStatus: m.status,
  decisionNote: m.decision_note || "", lat: m.lat, lng: m.lng });
// Break overview (stage 4): every team's window, where it stands right now, and where the windows pile up.
function breakBoard() {
  const w = (ST.BRK || []).filter((b) => b.start_time && b.end_time).map((b) => ({ ...b, s: toMin(b.start_time), e: toMin(b.end_time) })).sort((a, b) => a.s - b.s || a.e - b.e);
  if (!w.length) return "";
  const n = nowMin(), inside = (x, t) => x.s <= t && t < x.e;
  const at = (t) => w.filter((x) => inside(x, t)).reduce((a, x) => a + x.members, 0);
  const total = w.reduce((a, x) => a + x.members, 0);
  let peak = 0, peakAt = w[0].s;
  for (const x of w) { const c = at(x.s); if (c > peak) { peak = c; peakAt = x.s; } }
  const state = (x) => n < x.s ? `<span class="pill p-mute">بعد ${x.s - n} دقيقة</span>` : n < x.e ? `<span class="pill p-ok">جاري، باقي ${x.e - n} دقيقة</span>` : '<span class="pill p-mute">خلص</span>';
  const clash = (x) => w.filter((y) => y !== x && y.s < x.e && x.s < y.e).map((y) => esc(y.team)).join("، ");
  return `<div class="card"><h2>${icon("clock")}بريك الفرق النهارده</h2>
    <p class="note">دلوقتي في البريك: ${at(n)} من ${total} موظف. أعلى زحمة ${peak} موظف في نفس الوقت الساعة ${to12(peakAt)}.</p>
    <div class="tbl flat"><table><thead><tr><th>الفريق</th><th>الأفراد</th><th>من</th><th>لـ</th><th>الحالة</th><th>بيتقاطع مع</th></tr></thead><tbody>
    ${w.map((x) => `<tr><td>${esc(x.team)}</td><td class="num">${x.members}</td><td class="tabnum">${to12(x.s)}</td><td class="tabnum">${to12(x.e)}</td><td>${state(x)}</td><td>${clash(x) || '<span class="note">مفيش</span>'}</td></tr>`).join("")}
    </tbody></table></div></div>`;
}
export function live() {
  if (!ST.LIVE) return '<p class="note">جاري التحميل...</p>';
  const now = toMin(nowHM()), lm = ST.LIVE.meetings.map(liveMeet);
  const rows = staff().filter((e) => e.code !== ST.ME.code || ST.R.admin).map((e) => {
    const last = ST.LIVE.checkins.find((c) => c.code === e.code);
    const ps = ST.LIVE.punches.filter((p) => p.code === e.code).map((p) => toMin(String(p.ts).replace("T", " ").slice(11, 16)));
    const ms = lm.filter((m) => m.code === e.code);
    const inMeet = ms.find((m) => m.rawStatus !== "rejected" && toMin(m.tFrom) <= now && now <= toMin(m.tTo));
    let st = '<span class="pill p-mute">لم يسجل</span>';
    if (inMeet) st = '<span class="pill p-info">في اجتماع</span>';
    else if (last?.kind === "leave") st = '<span class="pill p-mute">غادر</span>';
    else if (last) st = `<span class="pill p-ok">${esc(checkKind(last.kind))}</span>`;
    else if (ps.length) st = '<span class="pill p-ok">بصم</span>';
    return { e, last, ps, ms, st, rank: inMeet ? 0 : last ? 1 : ps.length ? 2 : 3 };
  }).sort((a, b) => a.rank - b.rank || empName(a.e).localeCompare(empName(b.e), "ar"));
  const pend = ST.S.meetings.filter((m) => m.rawStatus === "pending" && canDecideMeet(m));
  const todayRest = lm.filter((m) => !pend.some((p) => p.id === m.id));
  return `
  <div class="card hero"><div class="row"><h2 class="spacer">الفريق النهارده</h2><span class="note" data-date></span><b class="clock" data-clock></b></div>
  <p class="note">بيتحدث تلقائي كل 30 ثانية، آخر تحديث ${esc(ST.LIVE_AT)}. تسجيل التواجد بيظهر على طول، والبصمة بتظهر بعد رفع ملف الجهاز.</p>
  <div class="kpis"><div class="kpi"><span>سجلوا تواجد</span><b>${rows.filter((r) => r.last).length}</b></div><div class="kpi"><span>في اجتماع دلوقتي</span><b>${rows.filter((r) => r.rank === 0).length}</b></div>
    <div class="kpi"><span>اجتماعات النهارده</span><b>${lm.length}</b></div><div class="kpi ${rows.some((r) => r.rank === 3) ? "bad" : ""}"><span>لم يسجل</span><b>${rows.filter((r) => r.rank === 3).length}</b></div></div>
  <div><button class="btn" id="liveNow">تحديث دلوقتي</button></div></div>
  ${breakBoard()}
  <div class="tbl"><table><thead><tr><th>الموظف</th><th>الحالة</th><th>آخر تسجيل</th><th>المكان</th><th>البصمة</th><th>اجتماعات النهارده</th></tr></thead><tbody>
  ${rows.map((r) => `<tr><td>${esc(empName(r.e))}</td><td>${r.st}</td><td>${r.last ? to12(toMin(r.last.time)) : ""}</td>
    <td>${r.last ? `${esc(r.last.place)} ${mapLink(r.last.lat, r.last.lng)} ${officeTag(r.last)}` : ""}</td>
    <td>${r.ps.length ? `${to12(r.ps[0])}${r.ps.length > 1 ? ` - ${to12(r.ps[r.ps.length - 1])}` : ""}` : ""}</td>
    <td>${r.ms.map((m) => `${pill(m.status)} ${to12(toMin(m.tFrom))} ${esc(m.client)}`).join("<br>")}</td></tr>`).join("") || `<tr><td colspan="6">${empty("users", "مفيش موظفين في فريقك", "اطلب من مدير النظام يحددك كمدير لفريقك.")}</td></tr>`}
  </tbody></table></div>
  <div class="card"><h2>اجتماعات مستنية قرارك (${pend.length})</h2>${pend.map(meetCard).join("") || empty("check", "مفيش اجتماعات مستنية قرارك")}</div>
  <div class="card"><h2>باقي اجتماعات النهارده</h2>${todayRest.map(meetCard).join("") || empty("briefcase", "مفيش اجتماعات تانية النهارده")}</div>`;
}
function meetCard(m) {
  return `<div class="act"><div class="row">${pill(m.status)}<b>${esc(nameOf(m.code))}</b><span>${esc(m.kind)}${m.client ? ` - ${esc(m.client)}` : ""}</span><span class="note">${fmtDate(m.date)} ${to12(toMin(m.tFrom))} - ${to12(toMin(m.tTo))}</span>${mapLink(m.lat, m.lng)}</div>
    <div class="note">${[m.project, m.place, m.result].filter(Boolean).map(esc).join(" · ")}</div>
    ${m.rawStatus === "pending" && canDecideMeet(m) ? `<div class="row"><button class="btn ok" data-mdec="${m.id}" data-s="معتمد">اعتماد</button><button class="btn danger" data-mdec="${m.id}" data-s="مرفوض">رفض</button><input type="text" data-mnote="${m.id}" placeholder="رأيك أو ملاحظتك (اختياري)" class="grow" aria-label="ملاحظة"></div>` : ""}
    ${m.decisionNote ? `<div class="note">القرار: ${esc(m.decisionNote)}</div>` : ""}
    ${thread("meetings", m.id)}</div>`;
}
