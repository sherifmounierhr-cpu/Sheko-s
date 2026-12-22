// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612221123";
import { ST } from "../state.js";
import { empName, entryOf, esc, icon, nameOf, thisFriday, today } from "../core.js";
import { CATS, RATE_TXT, catName, empty, evalAlerts, evalScope, fold, membersOf, ratePill, weekLabel } from "./common.js";


export function weekly() {
  if (!ST.EV || !db.evalReady) return `<div class="banner">${icon("alert-triangle")}جداول التقييم الأسبوعي لسه مش ظاهرة. شغّل neon/005_sales_eval.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  const w = ST.EV.week, wk = { start: w.starts_on, end: w.ends_on }, scope = evalScope(), cur = w.starts_on === thisFriday();
  const editable = scope.filter((s) => s.edit);
  let total = 0, done = 0;
  for (const s of editable) for (const m of membersOf(s.team.id)) for (const c of s.cats) { total++; if (entryOf(m.code, w.id, c)) done++; }
  const pct = total ? Math.round((done / total) * 100) : 0;
  const thu = new Date(today() + "T12:00:00Z").getUTCDay() === 4;
  const status = ST.EVOPEN ? (cur ? `<span class="pill p-ok">مفتوح لحد الخميس 11:59 بالليل</span>` : `<span class="pill p-warn">اتفتح تاني مؤقتًا</span>`) : `<span class="pill p-mute">مقفول</span>`;
  const codes = [...new Set(scope.flatMap((s) => membersOf(s.team.id).map((m) => m.code)))];
  const alerts = evalAlerts(codes);
  const month = w.starts_on.slice(0, 7);
  const planTeams = scope.map((s) => s.team);
  return `
  <div class="card"><div class="row"><button class="btn sm" data-ewk="-7" aria-label="الأسبوع اللي قبله">${icon("chevron-down", "rot90")}</button>
    <div class="spacer wk-title"><h2>الأسبوع ${weekLabel(wk)}</h2><div class="row">${status}${!cur ? '<button class="btn sm" data-ewk="now">الأسبوع الحالي</button>' : ""}${!ST.EVOPEN && ST.R.admin ? `<button class="btn sm" data-ereopen="${w.id}">افتحه 48 ساعة</button>` : ""}</div></div>
    ${!cur ? `<button class="btn sm" data-ewk="7" aria-label="الأسبوع اللي بعده">${icon("chevron-down", "rotm90")}</button>` : ""}</div>
    ${editable.length ? `<div><span class="track" role="progressbar" aria-label="نسبة التقييمات اللي اتسجلت" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i class="${pct < 50 ? "low" : pct < 100 ? "mid" : ""}" style="width:${pct}%"></i></span>
      <div class="note">خلّصت ${done} من ${total} تقييم${thu && ST.EVOPEN && done < total ? ` · <b>النهارده آخر يوم، باقي ${total - done}</b>` : ""}</div></div>` : ""}</div>
  ${scope.length ? "" : empty("star", "مفيش فرق متعينة ليك", "مدير النظام بيحدد كل مقيّم بيقيّم أنهي فريق وأنهي عمود.")}
  ${scope.map((s) => { const ms = membersOf(s.team.id), can = s.edit && ST.EVOPEN;
    return `<div class="card"><div class="row"><h2 class="spacer">${icon("users")}${esc(s.team.name)}</h2>${!s.edit ? '<span class="pill p-mute">متابعة بس</span>' : ""}</div>
    ${ms.length ? `<div class="tbl flat"><table class="eval"><thead><tr><th>الموظف</th>${s.cats.map((c) => `<th>${catName(c)}</th>`).join("")}</tr></thead><tbody>
      ${ms.map((m) => `<tr><th scope="row">${esc(empName(m))}</th>${s.cats.map((c) => { const x = entryOf(m.code, w.id, c);
        return `<td>${can ? `<div class="rate" role="radiogroup" aria-label="تقييم ${esc(empName(m))}: ${catName(c)}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${x?.rating === n}" data-rate="${esc(m.code)}|${c}|${n}" title="${RATE_TXT[n]}">${n}</button>`).join("")}</div>
          <input type="text" class="enote" maxlength="500" placeholder="ملاحظة" value="${esc(x?.note || "")}" data-enote="${esc(m.code)}|${c}" aria-label="ملاحظة ${esc(empName(m))}: ${catName(c)}"${x ? "" : " disabled"}>`
          : `${ratePill(x?.rating)}${x?.note ? `<div class="note wrap">${esc(x.note)}</div>` : ""}`}</td>`; }).join("")}</tr>`).join("")}
    </tbody></table></div>` : '<p class="note">مفيش موظفين في الفريق ده.</p>'}</div>`; }).join("")}
  ${ST.R.admin || ST.R.manager ? `<div class="card"><div class="row"><h2 class="spacer">${icon("clipboard-check")}مين خلّص</h2>${ST.EVOPEN ? `<button class="btn" data-eremind="${w.id}">${icon("bell")}فكّر المتأخرين</button>` : ""}</div>
    <div class="tbl flat"><table><thead><tr><th>الفريق</th>${CATS.map(([, l]) => `<th>${l}</th>`).join("")}</tr></thead><tbody>
    ${scope.map((s) => { const ms = membersOf(s.team.id); return `<tr><th scope="row">${esc(s.team.name)}</th>${CATS.map(([c]) => { const d = ms.filter((m) => entryOf(m.code, w.id, c)).length, who = ST.EV.assignments.filter((a) => a.team === s.team.id && a.cat === c).map((a) => ST.S.users.find((u) => u.id === a.user)?.name || nameOf(ST.S.users.find((u) => u.id === a.user)?.code) || "").filter(Boolean).join("، ");
      return `<td><span class="pill ${!ms.length ? "p-mute" : d === ms.length ? "p-ok" : d ? "p-warn" : "p-bad"}">${d}/${ms.length}</span>${ST.R.admin ? `<div class="note">${esc(who) || "مفيش مقيّم"}</div>` : ""}</td>`; }).join("")}</tr>`; }).join("")}
    </tbody></table></div></div>` : ""}
  ${alerts.length ? `<div class="card"><h2>${icon("alert-triangle")}تنبيهات واقتراحات</h2>${alerts.slice(0, 15).map(([code, lv, txt]) => `<div class="act"><div class="row"><span class="pill ${lv === "bad" ? "p-bad" : lv === "warn" ? "p-warn" : "p-info"}">${lv === "bad" ? "مهم" : lv === "warn" ? "تابع" : "اقتراح"}</span>${code ? `<b>${esc(nameOf(code))}</b>` : ""}</div><div class="note">${esc(txt)}</div></div>`).join("")}</div>` : ""}
  ${planTeams.length ? fold("list-details#plans", `خطة الشهر للفرق (${month.split("-").reverse().join("/")})`, planTeams.map((t) => { const p = ST.EV.plans.find((x) => x.team === t.id && x.month === month) || {}; const canP = ST.R.admin || (ST.R.manager && t.manager === ST.ME.code);
    return canP ? `<form class="add-grid plan" data-team="${t.id}" data-month="${month}"><h3 class="wide">${esc(t.name)}</h3><label class="field wide">المهام المطلوبة<textarea name="tasks" rows="3" maxlength="3000">${esc(p.tasks || "")}</textarea></label><label class="field wide">الهدف / الرؤية<textarea name="vision" rows="2" maxlength="2000">${esc(p.vision || "")}</textarea></label><div><button class="btn" type="submit">احفظ خطة ${esc(t.name)}</button></div></form>`
      : `<div><h3>${esc(t.name)}</h3><p class="wrap">${esc(p.tasks || "مفيش خطة متسجلة")}</p>${p.vision ? `<p class="note">${esc(p.vision)}</p>` : ""}</div>`; }).join("<hr>")) : ""}
  ${ST.R.admin ? fold("settings#evalAssign", "مين يقيّم إيه", evalAssignEditor()) : ""}`;
}

function evalAssignEditor() {
  const evs = ST.S.users.filter((u) => u.roles.includes("evaluator") || u.roles.includes("admin") === false && ST.EV.assignments.some((a) => a.user === u.id));
  const hidden = ST.E.st.evalToEmployee === false;
  return `<p class="note">ادّي الشخص دور (التقييم الأسبوعي) من جدول المستخدمين في الإعدادات، أو من كود التفعيل، وبعدين علّم هنا هو بيقيّم أنهي فريق وأنهي عمود.</p>
    <label class="row field-inline"><input type="checkbox" id="evalVisible"${hidden ? "" : " checked"}> الموظف يشوف تقييماته وملاحظاتها في صفحته</label>
    ${evs.length ? evs.map((u) => `<details class="fold"><summary>${icon("user-check")}<span>${esc(u.name || nameOf(u.code) || u.email)}</span>${icon("chevron-down", "chev")}</summary><div class="body"><div class="tbl flat"><table><thead><tr><th>الفريق</th>${CATS.map(([, l]) => `<th>${l}</th>`).join("")}</tr></thead><tbody>
      ${ST.S.teams.map((t) => `<tr><th scope="row">${esc(t.name)}</th>${CATS.map(([c, l]) => `<td class="num"><input type="checkbox" data-asg="${esc(u.id)}|${t.id}|${c}"${ST.EV.assignments.some((a) => a.user === u.id && a.team === t.id && a.cat === c) ? " checked" : ""} aria-label="${esc(t.name)}: ${l}"></td>`).join("")}</tr>`).join("")}
      </tbody></table></div></div></details>`).join("") : empty("users", "مفيش حد بدور التقييم الأسبوعي لسه")}`;
}
