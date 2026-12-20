// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612201307";
import { ST } from "../state.js";
import { ago, empName, esc, icon, nameOf, opts, staff, today } from "../core.js";
import { STAGES, isOpen, leadAddForm, leads, nextBadge, ownerOptions, projName, salesOnly, sla, slaBadge, srcName, stagePill } from "./shared-crm-leads.js";
import { empty, fold } from "./common.js";

// suggestions: the sales people; until positions are set, everyone working
const salesPeople = () => { const s = salesOnly(); return s.length ? s : staff(); };

// distribution: the unassigned inbox with a suggestion per salesperson
function crmStats(code) {
  const ls = ST.CRM.leads.filter((l) => l.owner === code), o = ls.filter(isOpen), closed = ls.filter((l) => !isOpen(l));
  const firsts = ls.filter((l) => l.first && l.assignedAt).map((l) => Date.parse(l.first) - Date.parse(l.assignedAt));
  const present = (ST.S.punches[code] || []).some((t) => t.startsWith(today()));
  return { open: o.length, won: ls.filter((l) => l.stage === "won").length, closed: closed.length,
    conv: closed.length ? Math.round((ls.filter((l) => l.stage === "won").length / closed.length) * 100) : null,
    speed: firsts.length ? Math.round(firsts.reduce((a, b) => a + b, 0) / firsts.length / 60000) : null, present };
}
function suggest() {
  return salesPeople().map((e) => ({ e, s: crmStats(e.code) })).sort((a, b) => (b.s.present - a.s.present) || (a.s.open - b.s.open) || ((b.s.conv ?? 0) - (a.s.conv ?? 0)));
}
export function crm() {
  if (!ST.CRM || !db.crmReady) return leads();
  const inbox = ST.CRM.leads.filter((l) => !l.owner && isOpen(l)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const sug = suggest().slice(0, 4), f = ST.CRMF, q = f.q.trim();
  let list = ST.CRM.leads.filter((l) => l.owner);
  if (f.stage === "open") list = list.filter(isOpen); else if (f.stage) list = list.filter((l) => l.stage === f.stage);
  if (f.owner) list = list.filter((l) => l.owner === f.owner);
  if (q) list = list.filter((l) => l.name.includes(q) || l.phone.includes(q) || (l.campaign || "").includes(q));
  const breach = ST.CRM.leads.filter((l) => isOpen(l) && sla(l)?.late).length;
  const ownerOpts = salesPeople().map((e) => [e.code, empName(e)]);
  return `<div class="kpis"><div class="kpi${inbox.length ? " bad" : ""}"><span>مستنية توزيع</span><b>${inbox.length}</b></div><div class="kpi${breach ? " bad" : ""}"><span>عدّت الـ 6 ساعات من غير رد</span><b>${breach}</b></div>
    <div class="kpi"><span>مفتوحة مع السيلز</span><b>${ST.CRM.leads.filter((l) => l.owner && isOpen(l)).length}</b></div><div class="kpi"><span>تعاقدات آخر 90 يوم</span><b>${ST.CRM.leads.filter((l) => l.stage === "won").length}</b></div></div>
    <div class="card"><h2>${icon("bell")}مستنية توزيع <span class="badge">${inbox.length}</span></h2>
      <p class="note">${salesOnly().length ? "الترشيح: الحاضر النهارده الأول، وبعدين الأقل في العملاء المفتوحين، وبعدين الأعلى في التحويل." : "لحد ما تحدد مناصب فرق المبيعات في الهيكل الوظيفي، الترشيح بيبقى من كل الموظفين الحاضرين."}</p>
      ${inbox.map((l) => `<div class="act lead"><div class="row"><b class="spacer">${esc(l.name)}</b><span class="pill p-warn">مستني ${ago(l.at)}</span></div>
        <div class="note">${[l.phone, projName(l.project), srcName(l.source), l.campaign].filter(Boolean).map(esc).join(" · ")}</div>${l.notes ? `<div class="note">${esc(l.notes)}</div>` : ""}
        <div class="row">${sug.map(({ e, s }) => `<button class="btn sm" data-assign="${l.id}" data-to="${esc(e.code)}">${esc(empName(e))}<small class="note"> ${s.present ? "حاضر · " : ""}${s.open} مفتوح${s.conv != null ? ` · ${s.conv}%` : ""}</small></button>`).join("")}
          <select data-assignsel="${l.id}" aria-label="توزيع ${esc(l.name)}">${ownerOptions("", "حد تاني...")}</select>
          <button class="btn ghost sm" data-leadclose="${l.id}">مكرر / مش مناسب</button></div></div>`).join("") || '<p class="note">مفيش ليدز مستنية. كل حاجة اتوزعت.</p>'}</div>
    ${leadAddForm(true)}
    <div class="card"><h2>${icon("list-details")}كل العملاء مع السيلز</h2>
      <div class="row"><label class="row field-inline">السيلز<select id="crmOwner">${opts(ownerOpts, f.owner, "الكل")}</select></label>
        <label class="row field-inline">المرحلة<select id="crmStage">${opts([["open", "المفتوحة"], ...STAGES], f.stage, "الكل")}</select></label>
        <label class="row field-inline">بحث<input type="search" id="crmQ" value="${esc(f.q)}" placeholder="اسم أو موبايل أو حملة"></label></div>
      <div class="tbl flat"><table><thead><tr><th>العميل</th><th>الموبايل</th><th>المشروع</th><th>السيلز</th><th>المرحلة</th><th>الـ 6 ساعات</th><th>المتابعة</th><th>تحويل</th></tr></thead><tbody>
      ${list.slice(0, 300).map((l) => `<tr><td>${esc(l.name)}<div class="note">${esc(srcName(l.source))}${l.campaign ? " · " + esc(l.campaign) : ""}</div></td><td dir="ltr">${esc(l.phone)}</td><td>${esc(projName(l.project))}</td><td>${esc(nameOf(l.owner))}</td>
        <td>${stagePill(l.stage)}</td><td>${slaBadge(l) || (sla(l)?.done ? '<span class="pill p-ok">في الميعاد</span>' : "-")}</td><td>${nextBadge(l) || "-"}</td>
        <td>${isOpen(l) ? `<select data-assignsel="${l.id}" aria-label="تحويل ${esc(l.name)}">${ownerOptions(l.owner)}</select>` : "-"}</td></tr>`).join("") || `<tr><td colspan="8">${empty("list-details", "مفيش عملاء هنا")}</td></tr>`}</tbody></table></div></div>
    ${fold("upload#crmimport", "استيراد من Excel", `<p class="note">انسخ الأعمدة من Excel بالترتيب ده والزقها هنا (سطر لكل عميل): <b>الاسم، الموبايل، المصدر، الحملة، المشروع، كود السيلز، ملاحظات</b>. المصدر والحملة والمشروع والكود اختياريين. لو فيه أي غلطة مش هيتضاف ولا سطر، وهيقولك الغلط فين.</p>
      <form id="leadImportForm"><textarea name="rows" rows="6" dir="auto" style="width:100%" placeholder="أحمد محمد&#9;01012345678&#9;facebook&#9;حملة الساحل&#9;مشروع الساحل&#9;357"></textarea>
      <div id="importOut"></div><div><button class="btn primary" type="submit">استيراد</button></div></form>`)}
    ${ST.R.admin ? fold("building#crmprojects", `المشاريع (${ST.CRM.projects.length})`, `<div class="tbl flat"><table><tbody>${ST.CRM.projects.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.developer)}</td><td>${esc(p.area)}</td></tr>`).join("")}</tbody></table></div>
      <form class="add" id="projForm"><label>المشروع<input type="text" name="name" required maxlength="80"></label><label>المطور<input type="text" name="developer" maxlength="80"></label><label>المنطقة<input type="text" name="area" maxlength="60" placeholder="الساحل / الإسكندرية"></label><div><button class="btn" type="submit">${icon("plus")}إضافة</button></div></form>`) : ""}`;
}
