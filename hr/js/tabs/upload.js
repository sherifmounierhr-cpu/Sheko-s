// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612211225";
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612211225";
import { ST } from "../state.js";
import { ago, deviceStale, esc, icon, to12 } from "../core.js";
import { fmtDate, fmtTs } from "./common.js";

// admin: phones waiting for approval, and the ones in use
function punchDevCard() {
  if (!ST.PDEV) return "";
  const pend = ST.PDEV.filter((d) => d.status === "pending"), act2 = ST.PDEV.filter((d) => d.status === "active");
  return `<div class="card"><h2>${icon("fingerprint")}بصمة الموبايل${pend.length ? ` <span class="badge">${pend.length}</span>` : ""}</h2>
    <p class="note">الموظف اللي عليه علامة (بصمة موبايل) في صفحة الموظفين بيسجّل موبايله، وانت توافق عليه هنا. كل موظف ليه موبايل واحد: الموافقة على موبايل جديد بتوقف القديم.</p>
    ${ST.PDEV.length ? `<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>الموبايل</th><th>الحالة</th><th>آخر بصمة</th><th></th></tr></thead><tbody>
    ${[...pend, ...act2].map((d) => `<tr><td>${esc(d.name)} <span class="note">${esc(d.code)}</span></td><td>${esc(d.label || "-")}<div class="note">اتسجل ${fmtTs(d.created)}</div></td>
      <td>${d.status === "pending" ? '<span class="pill p-warn">مستني موافقة</span>' : '<span class="pill p-ok">شغال</span>'}</td><td>${d.last_used ? fmtTs(d.last_used) : "-"}</td>
      <td><div class="row nowrap">${d.status === "pending" ? `<button type="button" class="btn sm ok" data-pdev="${d.id}|active">وافق</button><button type="button" class="btn sm danger" data-pdev="${d.id}|revoked">ارفض</button>` : `<button type="button" class="btn sm danger" data-pdev="${d.id}|revoked">وقّفه</button>`}</div></td></tr>`).join("")}
    </tbody></table></div>` : '<p class="note">لسه مفيش موبايلات متسجلة.</p>'}</div>`;
}
function deviceCard() {
  if (ST.DEV == null) return ST.R.admin ? `<div class="card"><h2>${icon("fingerprint")}جهاز البصمة</h2><p class="note">${db.deviceError && !/schema cache|PGRST20|42883|42P01|does not exist/i.test(db.deviceError) ? "حصلت مشكلة وأنا بجيب حالة الجهاز:" : "الربط المباشر بالجهاز لسه مش متفعل. شغّل neon/009_device.sql في Neon SQL Editor، وبعدين notify pgrst."}</p>${db.deviceError ? `<p class="note" dir="ltr">${esc(db.deviceError)}</p>` : ""}</div>` : "";
  const rows = ST.DEV.map((d) => { const stale = deviceStale(d); return `<div class="dev${stale ? " stale" : ""}">
    <div class="row"><b class="spacer">${esc(d.name)} <span class="note" dir="ltr">${esc(d.serial)}</span></b>
      <span class="pill ${stale ? "p-bad" : d.lastSeen ? "p-ok" : "p-mute"}">${d.lastSeen ? `آخر اتصال: ${ago(d.lastSeen)}` : "مستني البرنامج يتركب على كمبيوتر المكتب"}</span>
      ${ST.R.admin ? `<button type="button" class="btn ghost icon-only" data-devdel="${esc(d.serial)}" aria-label="شيل الجهاز ${esc(d.serial)}">${icon("x")}</button>` : ""}</div>
    <div class="note">النهارده وصل ${d.today} بصمة${d.lastPunch ? ` · آخر بصمة ${fmtDate(String(d.lastPunch).slice(0, 10))} ${to12(toMin(String(d.lastPunch).slice(11, 16)))}` : ""}</div>
    ${d.error && (!d.lastSeen || Date.parse(d.errorAt) > Date.parse(d.lastSeen)) ? `<div class="banner">${icon("alert-triangle")}${esc(d.error)}</div>` : ""}
    ${stale ? `<p class="note bad-txt">الجهاز مبعتش حاجة من أكتر من نص ساعة. اتأكد إن كمبيوتر المكتب شغال ومتوصل بالشبكة.</p>` : ""}</div>`; }).join("");
  return `<div class="card"><h2>${icon("fingerprint")}جهاز البصمة</h2>
    <p class="note">برنامج صغير على كمبيوتر المكتب بيقرا البصمات من الجهاز كل 5 دقايق ويبعتها هنا لوحده. خطوات التركيب في tools/device/README.md.</p>
    ${rows || '<p class="note">لسه مفيش جهاز متسجل.</p>'}
    ${ST.R.admin ? `<form class="row" id="devForm"><input type="text" name="serial" required pattern="[A-Za-z0-9_\-]{3,40}" placeholder="الرقم التسلسلي (Serial Number)" aria-label="الرقم التسلسلي" dir="ltr"><input type="text" name="name" placeholder="اسمه، مثلًا: بصمة المكتب" aria-label="اسم الجهاز"><button class="btn primary" type="submit">${icon("plus")}سجّل الجهاز</button></form>` : ""}</div>`;
}
export function upload() {
  const counts = Object.entries(ST.S.punches).map(([c, l]) => [c, l.length]);
  return `${deviceCard()}<div class="card"><h2>رفع كشف البصمة</h2>
    <p class="note">ارفع ملف التصدير من جهاز البصمة (.xls زي ملف سبتمبر، أو CSV). البصمات المتكررة مش بتتضاف مرتين.${ST.R.admin ? " الأكواد الجديدة بتتضاف للموظفين." : " لو فيه أكواد جديدة، مدير النظام هيضيفهم للموظفين."}</p>
    <div class="row"><input type="file" id="imp" accept=".xls,.csv,.txt" aria-label="ملف البصمة"><span class="note" id="impMsg"></span></div></div>
  <div class="card"><h2>بصمات الشهر ده</h2><p class="note">${counts.reduce((a, [, n]) => a + n, 0)} بصمة لـ ${counts.length} كود. آخر يوم فيه بصمات: ${ST.LAST || "-"}.</p></div>
  ${ST.R.admin ? `${punchDevCard()}${noPunchCard()}` : ""}`;
}
// working people with no punch in the last 14 days of device data, and what to do with each (neon/019_no_punch.sql)
function noPunchCard() {
  if (!ST.NOPUNCH) return "";
  if (!ST.NOPUNCH.length) return `<div class="card"><h2>${icon("user-check")}مين مبيبصمش</h2><p class="note">كل الموظفين الشغالين ليهم بصمات في آخر 14 يوم.</p></div>`;
  return `<div class="card"><h2>${icon("fingerprint")}مبصموش من 14 يوم (${ST.NOPUNCH.length})</h2>
    <p class="note">مفيش ولا بصمة ليهم في آخر 14 يوم من بيانات الجهاز، وبيتحسبوا غياب. اختار لكل واحد: (ساب الشغل) بيقفل حسابه ويشيله من الحضور، ومن المرتبات من الشهر الجاي، وبياناته بتفضل، (فريلانس) بيشيله من الحضور والمرتبات وحسابه يفضل شغال، (معفى من البصمة) بيفضل في المرتبات من غير حضور.</p>
    <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الفريق</th><th>آخر بصمة</th><th></th></tr></thead><tbody>
    ${ST.NOPUNCH.map((x) => `<tr><td>${esc(x.code)}</td><td>${esc(x.name)}${x.job ? `<div class="note">${esc(x.job)}</div>` : ""}</td><td>${esc(ST.S.teams.find((t) => String(t.id) === String(x.team_id))?.name || "-")}</td>
      <td>${x.last_punch ? fmtDate(x.last_punch) : '<span class="pill p-mute">ولا بصمة خالص</span>'}</td>
      <td><div class="row nowrap"><button type="button" class="btn sm danger" data-nopunch="${esc(x.code)}|left">ساب الشغل</button><button type="button" class="btn sm" data-nopunch="${esc(x.code)}|freelance">فريلانس</button><button type="button" class="btn sm" data-nopunch="${esc(x.code)}|exempt">معفى من البصمة</button></div></td></tr>`).join("")}
    </tbody></table></div></div>`;
}
