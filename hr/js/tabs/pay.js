// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { ST } from "../state.js";
import { empName, esc, icon, n2, noSalary, opts, payRows } from "../core.js";
import { fold, has, money } from "./common.js";

export function pay(ym) {
  const all = payRows(ym);
  let rows = all;
  if (ST.payFilter === "bank") rows = all.filter((r) => r.method === "bank");
  if (ST.payFilter === "cash") rows = all.filter((r) => r.method === "cash");
  if (ST.payFilter === "noacc") rows = all.filter((r) => r.method === "bank" && !r.e.account);
  if (ST.payFilter === "diff") rows = all.filter((r) => r.appr != null && Math.abs(r.appr - r.s.ddays) > 0.001);
  const nos = noSalary(ym);
  if (ST.payFilter === "nosal") rows = nos.map((e) => ST.E.payRow(e, ym));
  const T = (list, k) => list.reduce((a, r) => a + r[k], 0), pos = (list) => list.reduce((a, r) => a + Math.max(0, r.rnd), 0);
  const bank = all.filter((r) => r.method === "bank"), cash = all.filter((r) => r.method === "cash"), noAcc = bank.filter((r) => !r.e.account).length;
  const inp = (r, f, w = 80) => `<input type="number" step="any" style="width:${w}px" data-pay="${esc(r.e.code)}" data-f="${f}" value="${esc(has(r.p[f]) && (r.p[f] !== 0 || f === "approvedDays") ? r.p[f] : "")}" aria-label="${f}">`;
  const tableOf = (list) => `<div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الوظيفة</th><th>الراتب</th><th>سعر اليوم</th><th>عمولات</th><th>مردودات</th><th>الاستحقاقات</th><th>أيام الخصم المعتمدة</th><th>خصم التأخير</th><th>خصم مبلغ ثابت</th><th>خصومات إدارية</th><th>خصومات الأيام</th><th>تطبيق اللائحة</th><th>سلف</th><th>جزاءات / منح النظام</th><th>الاستقطاعات</th><th>الصافي</th><th>طريقة الصرف</th><th>رقم الحساب</th><th>ملاحظة</th></tr></thead><tbody>
  ${list.map((r) => { const c = esc(r.e.code), diff = r.appr != null && Math.abs(r.appr - r.s.ddays) > 0.001; return `<tr><td>${c}</td><td>${esc(empName(r.e))}${r.e.active === false && !r.e.leftOn ? '<div><span class="pill p-warn">آخر يوم شغل مش متسجل، المرتب كامل</span></div>' : ""}${r.leaveF < 1 ? `<div class="note">آخر يوم شغل ${esc(r.e.leftOn)}، مرتب بالنسبة</div>` : ""}</td><td>${esc(r.e.job)}</td>
    <td><input type="number" style="width:90px" data-e="${c}" data-f="salary" value="${esc(r.sal || "")}"></td><td class="num">${n2(r.rate)}</td><td>${inp(r, "commission")}</td><td>${inp(r, "ret")}</td><td class="num"><b>${money(r.earn)}</b></td>
    <td>${inp(r, "approvedDays", 70)}<div class="note">الحضور: ${n2(r.s.ddays)}${diff ? ' <span class="pill p-warn">مختلف</span>' : ""}</div></td>
    <td class="num">${money(r.late)}</td><td>${inp(r, "lateAmt")}</td><td>${inp(r, "adminDed")}</td><td>${inp(r, "daysDed")}</td><td>${inp(r, "regDed")}</td><td>${inp(r, "advance")}</td>
    <td class="num">${r.pen ? `<span class="pill p-bad">-${money(r.pen)}</span>` : ""}${r.bonus ? ` <span class="pill p-ok">+${money(r.bonus)}</span>` : ""}</td>
    <td class="num"><b>${money(r.ded)}</b></td><td class="num"><b>${r.rnd < 0 ? `<span class="pill p-bad">${money(r.rnd)}</span>` : money(r.rnd)}</b></td>
    <td><select data-e="${c}" data-f="pay">${opts([["bank", "بنك"], ["cash", "نقدي"]], r.method)}</select>${r.method === "bank" && !r.e.account ? '<div><span class="pill p-bad">مفيش رقم حساب</span></div>' : ""}</td>
    <td><input type="text" dir="ltr" style="width:110px" data-e="${c}" data-f="account" value="${esc(r.e.account)}"></td>
    <td><input type="text" class="plain" style="width:120px" data-pay="${c}" data-f="note" value="${esc(r.p.note || "")}"></td></tr>`; }).join("")}
  <tr><th></th><th>الإجمالي (${list.length})</th><th></th><th>${money(T(list, "sal"))}</th><th></th><th></th><th></th><th>${money(T(list, "earn"))}</th><th>${n2(T(list, "days"))}</th><th>${money(T(list, "late"))}</th><th></th><th></th><th></th><th></th><th></th><th>${T(list, "pen") || T(list, "bonus") ? `-${money(T(list, "pen"))} / +${money(T(list, "bonus"))}` : ""}</th><th>${money(T(list, "ded"))}</th><th>${money(T(list, "rnd"))}</th><th></th><th></th><th></th></tr>
  </tbody></table></div>`;
  return `
  <div class="kpis">
    <div class="kpi"><span>صافي الرواتب (بعد التقريب)</span><b>${money(pos(all))}</b></div>
    <div class="kpi ok"><span>تحويل بنكي (${bank.length} موظف)</span><b>${money(pos(bank))}</b></div>
    <div class="kpi"><span>نقدي (${cash.length} موظف)</span><b>${money(pos(cash))}</b></div>
    <div class="kpi"><span>إجمالي الاستحقاقات</span><b>${money(T(all, "earn"))}</b></div>
    <div class="kpi bad"><span>إجمالي الاستقطاعات</span><b>${money(T(all, "ded"))}</b></div></div>
  ${nos.length ? `<div class="banner">فيه ${nos.length} موظف مش ظاهرين في الكشف لأن مرتبهم لسه مش متسجل (${nos.slice(0, 5).map((e) => esc(empName(e))).join("، ")}${nos.length > 5 ? "…" : ""}). <button class="btn" data-payf="nosal">اعرضهم واكتب المرتب</button></div>` : ""}
  ${(() => { const gone = (ST.NOPUNCH || []).filter((x) => all.some((r) => r.e.code === x.code)); return gone.length ? `<div class="banner">فيه ${gone.length} موظف ظاهرين في الكشف وما بصموش من 14 يوم (${gone.slice(0, 5).map((x) => esc(x.name || x.code)).join("، ")}${gone.length > 5 ? "…" : ""}). لو سابوا الشغل علّمهم من هناك. <button class="btn" data-go="upload">افتح المراجعة</button></div>` : ""; })()}
  ${noAcc ? `<div class="banner">فيه ${noAcc} موظف طريقة صرفهم بنك ومالهمش رقم حساب. <button class="btn" data-payf="noacc">اعرضهم</button></div>` : ""}
  <div class="row"><label class="row field-inline">عرض <select id="payFilter">${opts([["bank", "تحويل بنكي"], ["cash", "نقدي"], ["noacc", "بنك من غير رقم حساب"], ["nosal", "من غير مرتب"], ["diff", "أيام الخصم مختلفة عن الحضور"]], ST.payFilter, "الكل")}</select></label>
    <span class="spacer"></span><button class="btn" id="exportPay">كشف المرتبات CSV</button><button class="btn" id="exportBank">ملف التحويل البنكي CSV</button><button class="btn" id="exportCash">كشف النقدي CSV</button></div>
  <p class="note">سعر اليوم = الراتب ÷ ${ST.E.st.workDays}. أيام الخصم المعتمدة من كشف المرتبات، ولو فاضية بتتحسب من الحضور. الصافي بيتقرب لأقرب 5 جنيه.</p>
  ${tableOf(rows.filter((r) => r.e.active !== false))}
  ${rows.some((r) => r.e.active === false) ? `<div class="card"><h2>${icon("user")}تركوا العمل (${rows.filter((r) => r.e.active === false).length})</h2><p class="note">اللي اتفصلوا أو سابوا الشغل، وليهم مرتب في الشهر ده لحد آخر يوم شغل.</p>${tableOf(rows.filter((r) => r.e.active === false))}</div>` : ""}
  ${howCalc()}`;
}

// how the net pay is worked out, written from the live settings so the text always matches the numbers
function howCalc() {
  const st = ST.E.st, tiers = (t) => t.filter((x) => x[1] > 0).map(([m, d]) => `من ${m} دقيقة: خصم ${n2(d)} يوم`).join("، ") || "مفيش";
  const rows = [
    ["سعر اليوم", `الراتب ÷ ${n2(st.workDays)} يوم (الرقم ده من الإعدادات، مش عدد أيام الشهر الفعلي).`],
    ["الاستحقاقات", "الراتب + العمولات + المردودات + المنح اللي اعتمدها المدير في (الجزاءات والمنح)."],
    ["أيام الخصم من الحضور", `بتتجمع يوم بيوم من البصمة: تأخير الحضور (${tiers(st.lateTiers)})، والانصراف المبكر (${tiers(st.earlyTiers)})، وبصمة ناقصة (${n2(st.missDed)} يوم)، وغياب بدون إذن أو إجازة (${n2(st.absDed)} يوم).`],
    ["الأذونات والمهام", `بتتخصم من التأخير والانصراف قبل ما يتحسب خصم. كل موظف ليه ${n2(st.permAllowH)} ساعة إذن في الشهر، وبعدها بيتحسب خصم. ووقت الاجتماع الخارجي المعتمد بيتحسب كأنه حضور.`],
    ["الإجازة بين غيابين", st.offAbsOn !== false ? `لو الموظف غاب يوم العمل قبل الإجازة الأسبوعية أو الرسمية ويوم العمل بعدها، الإجازة بتتخصم ${n2(st.absDed)} يوم. (القاعدة شغالة، وتقدر توقفها من الإعدادات).` : "قاعدة خصم الإجازة بين غيابين موقوفة من الإعدادات."],
    ["خصم الحضور (بالجنيه)", "أيام الخصم × سعر اليوم. لو كتبت (أيام الخصم المعتمدة) بتتحسب بيها بدل أيام النظام. ولو كتبت (خصم مبلغ ثابت) بيتاخد المبلغ ده بدل الحساب كله."],
    ["الاستقطاعات", "خصم الحضور + خصومات إدارية + خصومات الأيام + تطبيق اللائحة + السلف + الجزاءات المعتمدة. الجزاءات في الشهر لها حد أقصى " + n2(st.maxPenaltyDays) + " يوم من المرتب."],
    ["الصافي", "الاستحقاقات − الاستقطاعات، وبيتقرب لأقرب 5 جنيه (مثلا 7,203 تبقى 7,205)."],
    ["اللي سابوا الشغل", "الموظف اللي اتعلّم إنه ساب الشغل بيفضل في كشف الشهر اللي سابه فيه ويختفي من اللي بعده. في شهر الترك المرتب بيتحسب بنسبة الأيام لحد (آخر يوم شغل) ÷ أيام الشهر، والأيام بعده مش بتتحسب غياب. آخر يوم الشغل بيتسجل من آخر بصمة، وتقدر تعدله من صفحة الموظفين."],
    ["بدون مرتب", "الموظف اللي مرتبه صفر مش بيظهر في الكشف لحد ما تكتب مرتبه (التنبيه فوق الجدول بيعرضهم)."],
  ];
  return fold("file-text", "إزاي بيتحسب الراتب", `<div class="tbl flat"><table><tbody>${rows.map(([a, b]) => `<tr><th>${esc(a)}</th><td class="wrap">${esc(b)}</td></tr>`).join("")}</tbody></table></div>
    <p class="note">المثال: مرتب 9000 وسعر اليوم 300 (9000÷30)، وعليه 2 يوم خصم: الخصم 600 والصافي 8400.</p>`, true);
}
