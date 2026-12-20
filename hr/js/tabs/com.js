// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612201124";
import { LANG, LOCALE, setLang, startTranslation, tr, loadEnglish } from "../i18n.js?v=202612201124";
import { ST } from "../state.js";
import { COMF, comDeal, comName, esc, icon, n2, normAr, opts, today } from "../core.js";
import { PAY_M, empty, fmtDate, fold, money } from "./common.js";

const COM_VIEWS = [["dash", "لوحة العمولات"], ["deals", "الصفقات"], ["claims", "المطالبات والفواتير"], ["payouts", "المستحقات والصرف"], ["set", "الإعدادات"]];
const COM_METHOD = [["developer", "مطور"], ["direct", "مباشر"], ["nawy", "ناوي"], ["resale", "ريسيل"], ["other", "أخرى"]];
const COM_STATUS = { reservation: ["حجز", "p-warn"], contract: ["متعاقد", "p-acc"], cancelled: ["اتلغى", "p-bad"] };
const ENT_ST = { due: ["مستحقة", "p-warn"], approved: ["معتمدة", "p-info"], paid: ["اتصرفت", "p-ok"], void: ["ملغية", "p-mute"] };
const COM_SLOTS = [["contract", "العقد"], ["id", "البطاقة"], ["claim", "خطاب المطالبة"], ["invoice", "الفاتورة"], ["receipt", "إيصال التحصيل"], ["other", "أخرى"]];
const comW = () => ST.R.commissions && !ST.VIEW;
const comParts = (id) => ST.COM.parts.filter((p) => p.deal === id).sort((a, b) => a.id - b.id);
const comShares = (id) => ST.COM.shares.filter((s) => s.deal === id);
const comRole = (k) => ST.COM.roles.find((r) => r.key === k);
const comLive = () => ST.COM.deals.filter((d) => d.status !== "cancelled");
// the part of a deal's commission left for staff shares, as in the accounts sheet: VAT taken out
// when the commission includes it (÷ 1.14), minus the 5% withheld at source, then the admin/collection fee
const comFactor = (d) => (d.vatIncl ? 1 / (1 + ST.COM.settings.vat) : 1) * (1 - (d.whtOn ? ST.COM.settings.wht : 0)) * (1 - d.adminFee);
function comBreak(d) {
  const { vat, wht } = ST.COM.settings, c = d.commission, base = d.vatIncl ? c / (1 + vat) : c, v = base * vat, w = d.whtOn ? base * wht : 0, fee = (base - w) * d.adminFee;
  return { c, base, vat: v, wht: w, fee, net: base - w - fee, invoice: (d.vatIncl ? c : c + v) - w };
}
function comNetBox(d) {
  const st = ST.COM.settings, b = comBreak(d), pc = (x) => n2(x * 100);
  return `<div class="com-net"><div><span>عمولة الشركة</span><b class="num">${money(b.c)}</b></div>
    ${d.vatIncl ? `<div><span>منها ضريبة القيمة المضافة ${pc(st.vat)}%</span><b class="num neg">- ${money(b.vat)}</b></div>
    <div><span>العمولة قبل الضريبة</span><b class="num">${money(b.base)}</b></div>` : `<div class="note"><span>ضريبة القيمة المضافة ${pc(st.vat)}% بتتضاف على الفاتورة</span><b class="num">+ ${money(b.vat)}</b></div>`}
    ${d.whtOn ? `<div><span>خصم من المنبع ${pc(st.wht)}%</span><b class="num neg">- ${money(b.wht)}</b></div>` : ""}
    ${d.adminFee ? `<div><span>مصاريف إدارة وتحصيل ${pc(d.adminFee)}%</span><b class="num neg">- ${money(b.fee)}</b></div>` : ""}
    <div class="total"><span>صافي العمولة للتقسيم</span><b class="num">${money(b.net)} ج</b></div>
    <div class="note"><span>صافي الفاتورة اللي هيتحصّل</span><b class="num">${money(b.invoice)}</b></div></div>`;
}
// a part's invoice: G includes VAT, N gets VAT on top; withholding is on the amount before VAT
function comInv(p) {
  const { vat, wht } = ST.COM.settings, base = p.type === "G" ? p.amount / (1 + vat) : p.amount;
  return { base, vat: base * vat, wht: p.wht ? base * wht : 0, gross: base * (1 + vat), net: base * (1 + vat) - (p.wht ? base * wht : 0) };
}
const comDesc = (d, i) => `عمولة تسويق عقاري - ${d.project || "-"} - ${d.unit || "-"} - العميل ${d.client}${comParts(d.id).length > 1 ? ` - الدفعة ${i + 1}` : ""}`;
const comStage = (p) => (p.collected ? ["اتحصّلت " + fmtDate(p.collected), "p-ok"] : p.sent ? (p.due && p.due < today() ? [`متأخرة ${dayDiff(p.due, today())} يوم`, "p-bad"] : ["الفاتورة اتبعتت", "p-info"]) : p.claim ? ["مستنية فاتورة", "p-warn"] : ["لسه ما اتطالبش", "p-mute"]);
const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

function comActions() {
  const out = [];
  for (const d of comLive()) {
    if (d.status === "reservation") out.push(["warn", `${d.client} (${d.project || "-"}) لسه حجز من ${dayDiff(d.sale, today())} يوم`, d.id]);
    if (!ST.COM.me.parts) continue;
    const ps = comParts(d.id);
    if (d.status === "contract" && !ps.length) out.push(["bad", `${d.client}: متعاقد ومفيش مطالبة متسجلة`, d.id]);
    ps.forEach((p, i) => {
      const tag = ps.length > 1 ? ` (الدفعة ${i + 1})` : "";
      if (p.claim && !p.sent && !p.collected) out.push(["warn", `${d.client}${tag}: اتطالب من ${dayDiff(p.claim, today())} يوم والفاتورة ما اتبعتتش`, d.id]);
      else if (p.sent && !p.collected && p.due && p.due < today()) out.push(["bad", `${d.client}${tag}: الفاتورة متأخرة ${dayDiff(p.due, today())} يوم عن ميعاد التحصيل`, d.id]);
      else if (!p.claim && d.status === "contract") out.push(["warn", `${d.client}${tag}: لسه ما اتطالبش`, d.id]);
    });
    if (d.status === "contract") { const have = new Set(ST.COM.files.filter((f) => f.deal === d.id).map((f) => f.slot)); const miss = ["contract", "id"].filter((s) => !have.has(s)); if (miss.length) out.push(["info", `${d.client}: ناقص ${miss.map((s) => COM_SLOTS.find(([k]) => k === s)[1]).map(tr).join(LANG === "en" ? ", " : " و")}`, d.id]); }
  }
  const due = ST.COM.ents.filter((e) => e.status === "due" && e.kind === "share"), appr = ST.COM.ents.filter((e) => e.status === "approved");
  if (due.length) out.push(["gold", `${money(due.reduce((a, e) => a + e.amount, 0))} ج اتحصّلت ومستنية اعتمادك (${new Set(due.map((e) => e.code)).size} موظف)`, "payouts"]);
  if (appr.length) out.push(["gold", `${money(appr.reduce((a, e) => a + e.amount, 0))} ج معتمدة ولسه ما اتصرفتش`, "payouts"]);
  return out;
}
function comDash() {
  const live = comLive(), parts = ST.COM.parts.filter((p) => live.some((d) => d.id === p.deal));
  const booked = live.reduce((a, d) => a + d.commission, 0), resv = live.filter((d) => d.status === "reservation").reduce((a, d) => a + d.commission, 0);
  const claimed = parts.filter((p) => p.claim || p.sent || p.collected).reduce((a, p) => a + p.amount, 0);
  const sent = parts.filter((p) => p.sent || p.collected).reduce((a, p) => a + comInv(p).gross, 0), coll = parts.filter((p) => p.collected).reduce((a, p) => a + comInv(p).net, 0);
  const owed = ST.COM.ents.filter((e) => e.status === "due" || e.status === "approved").reduce((a, e) => a + e.amount, 0);
  const paid = ST.COM.payouts.filter((p) => p.status === "paid").reduce((a, p) => a + p.amount, 0);
  const acts = comActions();
  const byDev = new Map(), bySales = new Map();
  for (const d of live.filter((x) => x.status === "contract")) {
    byDev.set(d.developer || "-", (byDev.get(d.developer || "-") || 0) + d.commission);
    const s = comShares(d.id).find((x) => x.role === "sales" || x.role === "self"); if (s) bySales.set(s.code, (bySales.get(s.code) || 0) + d.commission);
  }
  const bars = (m, nm) => { const rows = [...m].sort((a, b) => b[1] - a[1]).slice(0, 8), max = rows[0]?.[1] || 1; return rows.map(([k, v]) => `<div class="cbar"><span>${esc(nm(k))}</span><div class="track"><div class="fill" style="width:${(v / max) * 100}%"></div></div><span class="num">${money(v)}</span></div>`).join("") || '<p class="note">مفيش عقود لسه.</p>'; };
  const months = [...new Set(live.map((d) => d.sale.slice(0, 7)))].sort().reverse().slice(0, 6);
  return `<div class="pipe">
    <div><span>عمولات مسجلة</span><b>${money(booked)}</b><small>منها ${money(resv)} لسه حجز</small></div>
    ${ST.COM.me.parts ? `<div><span>اتطالب بيها</span><b>${money(claimed)}</b><small>${booked ? Math.round((claimed / booked) * 100) : 0}% من المسجل</small></div>
    <div><span>فواتير اتبعتت</span><b>${money(sent)}</b><small>شامل الضريبة</small></div>
    <div><span>اتحصّل</span><b>${money(coll)}</b><small>صافي بعد خصم المنبع</small></div>` : ""}
    ${ST.COM.me.shares ? `<div class="staff"><span>مستحق للموظفين</span><b>${money(owed)}</b><small>لسه ما اتصرفش</small></div>
    <div class="staff"><span>اتصرف للموظفين</span><b>${money(paid)}</b><small>كل الفترة</small></div>` : ""}</div>
  <div class="card"><h2>${icon("alert-triangle")}محتاج إجراء <span class="badge">${acts.length}</span></h2>
    ${acts.length ? `<ul class="com-acts">${acts.map(([s, t, go]) => `<li><span class="sev ${s}" aria-hidden="true"></span><span class="spacer">${esc(t)}</span><button class="btn sm" type="button" ${typeof go === "number" ? `data-comdeal="${go}"` : `data-comv="${go}"`}>افتح</button></li>`).join("")}</ul>` : '<p class="note">مفيش حاجة متأخرة.</p>'}</div>
  <div class="com-grid">
    <div class="card"><h2>${icon("chart-bar")}حسب المطور (عقود)</h2><div class="cbars">${bars(byDev, (k) => k)}</div></div>
    ${ST.COM.me.shares ? `<div class="card"><h2>${icon("users")}حسب السيلز (عقود)</h2><div class="cbars">${bars(bySales, comName)}</div></div>` : ""}
    <div class="card"><h2>${icon("calendar-event")}آخر الشهور</h2><div class="tbl flat"><table><thead><tr><th>الشهر</th><th>صفقات</th><th>مسجل</th><th>اتحصّل</th></tr></thead><tbody>
      ${months.map((m) => { const ds = live.filter((d) => d.sale.startsWith(m)); const c = parts.filter((p) => p.collected.startsWith(m)).reduce((a, p) => a + comInv(p).net, 0);
        return `<tr><td>${m.split("-").reverse().join("/")}</td><td class="num">${ds.length}</td><td class="num">${money(ds.reduce((a, d) => a + d.commission, 0))}</td><td class="num">${money(c)}</td></tr>`; }).join("") || '<tr><td colspan="4" class="note">لسه مفيش صفقات.</td></tr>'}</tbody></table></div></div>
  </div>`;
}
function comStages(d) {
  const ps = comParts(d.id), st = (f) => (ps.length && ps.every(f) ? "on" : ps.some(f) ? "half" : "");
  return `<span class="stages" title="تعاقد · مطالبة · فاتورة · تحصيل"><i class="${d.contract ? "on" : ""}"></i><i class="${st((p) => p.claim || p.sent || p.collected)}"></i><i class="${st((p) => p.sent || p.collected)}"></i><i class="${st((p) => p.collected)}"></i></span>`;
}
function comDeals() {
  if (ST.COM_DEAL) { const d = ST.COM_DEAL === "new" ? null : comDeal(ST.COM_DEAL); if (ST.COM_DEAL === "new" || d) return comDealPanel(d); ST.COM_DEAL = 0; }
  const q = normAr(COMF.q);
  const list = ST.COM.deals.filter((d) => (COMF.status === "open" ? d.status !== "cancelled" : !COMF.status || d.status === COMF.status)
    && (!q || normAr(`${d.client} ${d.unit} ${d.project} ${d.developer} ${d.ref}`).includes(q)));
  const tot = list.filter((d) => d.status !== "cancelled").reduce((a, d) => a + d.commission, 0);
  return `<div class="card"><div class="row"><h2 class="spacer">${icon("briefcase")}الصفقات</h2>${comW() ? `<button class="btn primary" type="button" data-comdeal="new">${icon("plus")}صفقة جديدة</button>` : ""}</div>
    <div class="row"><label class="row field-inline">الحالة<select id="comStatus">${opts([["open", "الشغالة"], ["contract", "متعاقد"], ["reservation", "حجز"], ["cancelled", "اتلغى"]], COMF.status, "الكل")}</select></label>
      <label class="row field-inline">بحث<input type="search" id="comQ" value="${esc(COMF.q)}" placeholder="العميل أو الوحدة أو المشروع"></label></div>
    <div class="tbl flat"><table><thead><tr><th>#</th><th>العميل</th><th>المشروع / الوحدة</th><th>السيلز</th><th>سعر الوحدة</th><th>النسبة</th><th>العمولة</th><th>المراحل</th><th>الحالة</th></tr></thead><tbody>
    ${list.map((d) => { const s = comShares(d.id).find((x) => x.role === "sales" || x.role === "self") || comShares(d.id)[0];
      return `<tr><td class="num">${d.id}</td><td><button class="btn ghost sm" type="button" data-comdeal="${d.id}">${esc(d.client)}</button></td><td>${esc(d.project || "-")}<div class="note">${esc([d.unit, d.developer].filter(Boolean).join(" · "))}</div></td>
        <td>${s ? esc(comName(s.code)) : '<span class="pill p-warn">مفيش</span>'}</td><td class="num">${money(d.price)}</td><td class="num">${n2(d.rate * 100)}%</td><td class="num"><b>${money(d.commission)}</b></td>
        <td>${ST.COM.me.parts ? comStages(d) : '<span class="note">-</span>'}</td><td><span class="pill ${COM_STATUS[d.status][1]}">${COM_STATUS[d.status][0]}</span></td></tr>`; }).join("") || `<tr><td colspan="9">${empty("briefcase", "مفيش صفقات هنا", comW() ? "دوس (صفقة جديدة) عشان تسجل أول صفقة." : "")}</td></tr>`}
    </tbody>${list.length ? `<tfoot><tr><td colspan="6">الإجمالي (من غير الملغي)</td><td class="num">${money(tot)}</td><td colspan="2"></td></tr></tfoot>` : ""}</table></div></div>`;
}
function comDealPanel(d) {
  const w = comW() && (!d || d.status !== "cancelled"), dis = w ? "" : " disabled";
  const projects = (ST.CRM?.projects || []).filter((p) => p.active);
  const v = d || { client: "", phone: "", project: "", developer: "", unit: "", price: "", rate: "", resale: 0, method: "developer", status: "reservation", sale: today(), contract: "", register: "", notes: "", ref: "" };
  const st = ST.COM.settings, base = d ? d.commission * comFactor(d) : 0;
  const tabs = [["deal", "الصفقة والوحدة"], ...(d && ST.COM.me.shares ? [["shares", "نصيب الموظفين"]] : []), ...(d && ST.COM.me.parts ? [["parts", "المطالبة والدفعات"], ["docs", "المستندات"]] : [])];
  const tab = tabs.some(([k]) => k === ST.COM_DTAB) ? ST.COM_DTAB : "deal";
  const shares = d ? comShares(d.id) : [], tot = shares.reduce((a, s) => a + s.pct, 0), parts = d ? comParts(d.id) : [], files = d ? ST.COM.files.filter((f) => f.deal === d.id) : [];
  const partsSum = parts.reduce((a, p) => a + p.amount, 0);
  const active = (ST.COM.people || []).filter((p) => p.active);
  return `<div class="card org-panel"><div class="row"><h2 class="spacer">${icon("briefcase")}${d ? `${esc(d.client)} <span class="note">#${d.id}</span>` : "صفقة جديدة"}</h2>
      ${d ? `<span class="pill ${COM_STATUS[d.status][1]}">${COM_STATUS[d.status][0]}</span>` : ""}<button class="btn ghost icon-only" type="button" data-comdeal="0" aria-label="رجوع للصفقات">${icon("x")}</button></div>
    ${tabs.length > 1 ? `<div class="com-seg" role="tablist" aria-label="أجزاء الصفقة">${tabs.map(([k, l]) => `<button type="button" role="tab" data-comdtab="${k}" aria-selected="${tab === k}">${l}</button>`).join("")}</div>` : ""}
    ${d?.status === "cancelled" ? `<div class="banner bad">${icon("alert-triangle")}الصفقة اتلغت: ${esc(d.cancelReason)}</div>` : ""}
    ${tab === "deal" ? `    <form class="add" id="comDealForm" data-deal="${d?.id || ""}">
      <label>العميل<input type="text" name="client" value="${esc(v.client)}" required maxlength="120"${dis}></label>
      <label>الموبايل<input type="tel" name="phone" value="${esc(v.phone)}" dir="ltr" maxlength="20"${dis}></label>
      <label>المشروع<input type="text" name="project" value="${esc(v.project)}" list="comProjects" maxlength="80"${dis}></label>
      <label>المطور<input type="text" name="developer" value="${esc(v.developer)}" maxlength="80"${dis}></label>
      <label>الوحدة<input type="text" name="unit" value="${esc(v.unit)}" maxlength="80"${dis}></label>
      <label>سعر الوحدة<input type="number" name="price" value="${esc(v.price)}" min="0" step="1000" required${dis}></label>
      <label>نسبة العمولة %<input type="number" name="rate" value="${d ? n2(d.rate * 100) : ""}" min="0" max="30" step="0.01" required${dis}></label>
      <label>عمولة ثابتة (ريسيل)<input type="number" name="resale" value="${esc(v.resale)}" min="0" step="100"${dis}></label>
      <label>طريقة البيع<select name="method"${dis}>${opts(COM_METHOD, v.method)}</select></label>
      <label>الحالة<select name="status"${dis}>${opts([["reservation", "حجز"], ["contract", "متعاقد"]], v.status === "cancelled" ? "contract" : v.status)}</select></label>
      <label>تاريخ البيع<input type="date" name="sale" value="${esc(v.sale)}" required${dis}></label>
      <label>تاريخ التعاقد<input type="date" name="contract" value="${esc(v.contract)}"${dis}></label>
      <label>السجل التجاري<input type="text" name="register" value="${esc(v.register)}" maxlength="40"${dis}></label>
      <fieldset class="wide com-ded"><legend>الخصومات قبل التقسيم على الموظفين</legend>
        <label class="field-inline"><input type="checkbox" name="vatIncl"${(d ? d.vatIncl : true) ? " checked" : ""}${dis}> العمولة شاملة ضريبة القيمة المضافة ${n2(st.vat * 100)}%</label>
        <label class="field-inline"><input type="checkbox" name="whtOn"${(d ? d.whtOn : true) ? " checked" : ""}${dis}> عليها خصم من المنبع ${n2(st.wht * 100)}%</label>
        <div class="row">${[[0, "من غير مصاريف"], [st.feeLow, `مصاريف إدارة وتحصيل ${n2(st.feeLow * 100)}%`], [st.feeHigh, `مصاريف إدارة وتحصيل ${n2(st.feeHigh * 100)}%`]].map(([fv, fl]) =>
          `<label class="field-inline"><input type="radio" name="fee" value="${fv}"${Math.abs((d ? d.adminFee : 0) - fv) < 1e-9 ? " checked" : ""}${dis}> ${fl}</label>`).join("")}</div></fieldset>
      <label class="wide">ملاحظات<input type="text" name="notes" value="${esc(v.notes)}" maxlength="2000"${dis}></label>
      ${w ? `<div><button class="btn primary" type="submit">${icon("check")}${d ? "حفظ" : "سجّل الصفقة"}</button></div>` : ""}</form>
    <datalist id="comProjects">${projects.map((p) => `<option value="${esc(p.name)}">${esc(p.developer)}</option>`).join("")}</datalist>
    ${d ? comNetBox(d) : ""}
    ${w && d && ST.COM.me.shares && ST.COM.me.parts ? fold("alert-triangle#comCancel", "إلغاء الصفقة", `<p class="note">الإلغاء بيلغي المستحقات اللي ما اتصرفتش، واللي اتصرف بيتعمله استرداد بيتخصم من صرف الموظف الجاي. مفيش رجوع بعده.</p>
      <form class="row" id="comCancelForm" data-deal="${d.id}"><input type="text" name="reason" required maxlength="500" placeholder="سبب الإلغاء" aria-label="سبب الإلغاء"><button class="btn danger" type="submit">ألغي الصفقة</button></form>`) : ""}
    ` : ""}
    ${tab === "shares" ? `${comNetBox(d)}
    <p class="note">النسبة من صافي العمولة بعد ضريبة القيمة المضافة والخصم من المنبع ومصاريف الإدارة والتحصيل، وبتتحسب على كل دفعة تتحصّل.</p>
    <div class="tbl flat"><table><thead><tr><th>الموظف</th><th>الدور</th><th>النسبة</th><th>تقريبًا من الصفقة كلها</th><th></th></tr></thead><tbody>
      ${shares.map((s) => `<tr><td>${esc(comName(s.code))}</td><td>${esc(comRole(s.role)?.title || s.role)}</td>
        <td>${w ? `<input type="number" data-comsharepct="${s.id}" value="${s.pct}" min="0.5" max="100" step="0.5" style="width:80px" aria-label="نسبة ${esc(comName(s.code))}">` : `${s.pct}%`}</td>
        <td class="num">${money((base * s.pct) / 100)}</td><td>${w && !ST.COM.ents.some((e) => e.deal === d.id && e.code === s.code && e.role === s.role) ? `<button class="btn ghost icon-only" type="button" data-comsharedel="${s.id}" aria-label="شيل">${icon("trash")}</button>` : ""}</td></tr>`).join("") || '<tr><td colspan="5" class="note">لسه محدش متحدد. ضيف السيلز وقائد الفريق.</td></tr>'}
    </tbody><tfoot><tr><td colspan="2">للموظفين ${n2(tot)}% · للشركة ${n2(100 - tot)}%</td><td></td><td class="num">${money((base * tot) / 100)}</td><td></td></tr></tfoot></table></div>
    ${w ? `<form class="row" id="comShareForm" data-deal="${d.id}"><select name="code" required aria-label="الموظف">${opts(active.map((p) => [p.code, p.name]), "", "اختار الموظف")}</select>
      <select name="role" required aria-label="الدور">${opts(ST.COM.roles.filter((r) => r.active).map((r) => [r.key, `${r.title} (${r.pct}%)`]), "")}</select>
      <input type="number" name="pct" min="0.5" max="100" step="0.5" placeholder="النسبة" style="width:90px" aria-label="النسبة (فاضي = نسبة الدور)"><button class="btn" type="submit">${icon("plus")}ضيف</button></form>` : ""}` : ""}
    ${tab === "parts" ? `    ${parts.length ? `<div class="tbl flat"><table><thead><tr><th>الدفعة</th><th>المبلغ</th><th>النوع</th><th>الصافي</th><th>الحالة</th><th></th></tr></thead><tbody>
      ${parts.map((p, i) => { const iv = comInv(p), [st, cls] = comStage(p); return `<tr><td>${i + 1}${p.ref ? `<div class="note">${esc(p.ref)}</div>` : ""}</td><td class="num">${money(p.amount)}</td>
        <td>${p.type === "G" ? "شامل الضريبة" : "صافي + ضريبة"}${p.wht ? '<div class="note">خصم منبع</div>' : ""}</td><td class="num">${money(iv.net)}</td><td><span class="pill ${cls}">${st}</span></td>
        <td><div class="row nowrap">${comStepBtn(p)}<button class="btn sm" type="button" data-copy="${esc(comDesc(d, i))}">${icon("copy")}وصف الفاتورة</button>${w && !p.collected ? `<button class="btn ghost icon-only" type="button" data-compartdel="${p.id}" aria-label="امسح الدفعة">${icon("trash")}</button>` : ""}</div></td></tr>`; }).join("")}
    </tbody></table></div>
    ${Math.abs(partsSum - d.commission) > 1 && d.status === "contract" ? `<p class="note warn-txt">${icon("alert-triangle")}مجموع الدفعات ${money(partsSum)} وعمولة الصفقة ${money(d.commission)}.</p>` : ""}` : `<p class="note">${d.status === "reservation" ? "لسه حجز. أول ما يتعاقد ضيف المطالبة." : "مفيش دفعات لسه."}</p>`}
    ${w ? `<form class="add" id="comPartForm" data-deal="${d.id}"><label>مبلغ الدفعة<input type="number" name="amount" min="1" step="1" value="${parts.length ? "" : Math.round(d.commission)}" required></label>
      <p class="note wide">${d.vatIncl ? "شامل الضريبة" : "صافي والضريبة بتتضاف"}${d.whtOn ? ` · خصم من المنبع ${n2(ST.COM.settings.wht * 100)}%` : ""}، زي الصفقة. بيتغيّر من تابة الصفقة.</p>
      <label>ميعاد التحصيل المتوقع<input type="date" name="due"></label><label>رقم المرجع<input type="text" name="ref" maxlength="60"></label>
      <div><button class="btn" type="submit">${icon("plus")}ضيف دفعة</button></div></form>` : ""}` : ""}
    ${tab === "docs" ? `    <div class="row">${COM_SLOTS.slice(0, 5).map(([k, l]) => `<span class="pill ${files.some((f) => f.slot === k) ? "p-ok" : "p-mute"}">${l}</span>`).join("")}</div>
    ${files.length ? `<div class="row">${files.map((f) => `<button class="btn sm" type="button" data-comfile="${f.id}">${icon("file-text")}${esc(f.name)}</button>`).join("")}</div>` : ""}
    ${w ? `<form class="row" id="comFileForm" data-deal="${d.id}"><select name="slot" aria-label="نوع المستند">${opts(COM_SLOTS, "contract")}</select>
      <input type="file" name="file" accept="application/pdf,image/jpeg,image/png" required aria-label="الملف"><button class="btn" type="submit">${icon("upload")}ارفع</button></form>
    <p class="note">PDF أو صورة، لحد 5 ميجا.</p>` : ""}` : ""}
  </div>`;
}
// the next step on a part, one button: claimed, invoice sent, collected
function comStepBtn(p) {
  if (!comW() || p.collected) return "";
  const [f, l] = !p.claim ? ["claim", "اتطالب"] : !p.sent ? ["sent", "اتبعتت الفاتورة"] : ["collected", "اتحصّلت"];
  return `<button class="btn sm${f === "collected" ? " primary" : ""}" type="button" data-comstep="${p.id}|${f}">${l}</button>`;
}
function comClaims() {
  const rows = comLive().flatMap((d) => comParts(d.id).map((p, i) => ({ d, p, i }))).sort((a, b) => !!a.p.collected - !!b.p.collected || String(a.p.due || "9").localeCompare(String(b.p.due || "9")));
  return `<div class="card"><h2>${icon("receipt")}المطالبات والفواتير</h2><p class="note">ضريبة القيمة المضافة ${n2(ST.COM.settings.vat * 100)}% · خصم من المنبع ${n2(ST.COM.settings.wht * 100)}%. أول ما دفعة تتعلّم (اتحصّلت)، نصيب كل موظف منها بيتحسب لوحده ويروح (المستحقات والصرف).</p>
    <div class="tbl flat"><table><thead><tr><th>العميل</th><th>الدفعة</th><th>المبلغ</th><th>قبل الضريبة</th><th>الضريبة</th><th>خصم المنبع</th><th>الصافي</th><th>مطالبة</th><th>فاتورة</th><th>تحصيل</th><th>الحالة</th><th></th></tr></thead><tbody>
    ${rows.map(({ d, p, i }) => { const iv = comInv(p), [st, cls] = comStage(p), n = comParts(d.id).length;
      return `<tr><td><button class="btn ghost sm" type="button" data-comdeal="${d.id}">${esc(d.client)}</button><div class="note">${esc(d.project || "")}</div></td><td>${n > 1 ? `${i + 1} من ${n}` : "كاملة"}</td>
        <td class="num">${money(p.amount)}<div class="note">${p.type === "G" ? "شامل" : "صافي"}</div></td><td class="num">${money(iv.base)}</td><td class="num">${money(iv.vat)}</td><td class="num">${iv.wht ? "-" + money(iv.wht) : "0"}</td><td class="num"><b>${money(iv.net)}</b></td>
        <td>${p.claim ? fmtDate(p.claim) : "-"}</td><td>${p.sent ? fmtDate(p.sent) : "-"}</td><td>${p.collected ? fmtDate(p.collected) : p.due ? `<span class="note">متوقع ${fmtDate(p.due)}</span>` : "-"}</td>
        <td><span class="pill ${cls}">${st}</span></td><td><div class="row nowrap">${comStepBtn(p)}<button class="btn ghost icon-only" type="button" data-copy="${esc(comDesc(d, i))}" aria-label="انسخ وصف الفاتورة">${icon("copy")}</button></div></td></tr>`; }).join("") || `<tr><td colspan="12">${empty("receipt", "مفيش دفعات لسه", "الدفعات بتتضاف من ملف الصفقة.")}</td></tr>`}
    </tbody></table></div></div>`;
}
function comPayouts() {
  const ents = ST.COM.ents.filter((e) => e.status !== "void");
  const people = [...new Set(ents.map((e) => e.code))];
  const sum = (c, f) => ents.filter((e) => e.code === c && f(e)).reduce((a, e) => a + e.amount, 0);
  const list = ents.filter((e) => !ST.COM_PERSON || e.code === ST.COM_PERSON).sort((a, b) => (a.status === "paid") - (b.status === "paid") || b.id - a.id);
  const pick = [...ST.COM_SEL].map((id) => ST.COM.ents.find((e) => e.id === id)).filter(Boolean), pickSum = pick.reduce((a, e) => a + e.amount, 0);
  const payable = pick.length && new Set(pick.map((e) => e.code)).size === 1 && pick.every((e) => e.status === "approved" || (e.kind === "clawback" && e.status === "due"));
  const w = comW(), dealOf = (id) => comDeal(id), partNo = (e) => { const ps = comParts(e.deal); return ps.length > 1 ? ` · دفعة ${ps.findIndex((p) => p.id === e.part) + 1} من ${ps.length}` : ""; };
  return `<div class="card"><div class="row"><h2 class="spacer">${icon("cash")}المستحقات والصرف</h2>
      ${w ? `<label class="field-inline"><input type="checkbox" id="comShow"${ST.COM.settings.show ? " checked" : ""}> إظهار العمولات للموظفين</label>` : `<span class="pill ${ST.COM.settings.show ? "p-acc" : "p-mute"}">${ST.COM.settings.show ? "ظاهرة للموظفين" : "مخفية عن الموظفين"}</span>`}</div>
    <p class="note">العمولة بتستحق بنسبة اللي اتحصّل من المطور. انت بتعتمد، وبتختار تظهرها للموظف ولا لأ، وبتسجّل إنها اتصرفت. مالهاش علاقة بالمرتب.${ST.COM.settings.show ? "" : " المفتاح مقفول دلوقتي، فمحدش من الموظفين شايف أي حاجة حتى اللي اتعلّم (ظاهرة)."}</p>
    <div class="com-people">${people.map((c) => `<button type="button" class="com-person" data-comperson="${esc(c)}" aria-pressed="${ST.COM_PERSON === c}"><b>${esc(comName(c))}</b>
      <span class="bal num">${money(sum(c, (e) => e.status !== "paid"))}</span><span class="note">لسه ليه</span><span class="row note"><span class="spacer">اتصرف</span><span class="num">${money(sum(c, (e) => e.status === "paid"))}</span></span></button>`).join("") || empty("cash", "مفيش مستحقات لسه", "المستحقات بتظهر هنا أول ما دفعة تتحصّل.")}</div></div>
  ${people.length ? `<div class="card"><div class="row"><h2 class="spacer">${ST.COM_PERSON ? `بنود ${esc(comName(ST.COM_PERSON))}` : "كل البنود"}</h2>${ST.COM_PERSON ? '<button class="btn sm" type="button" data-comperson="">الكل</button>' : ""}</div>
    <div class="tbl flat"><table><thead><tr>${w ? "<th></th>" : ""}<th>الموظف</th><th>الصفقة</th><th>الدور</th><th>النسبة</th><th>المبلغ</th><th>الحالة</th><th>للموظف</th></tr></thead><tbody>
    ${list.map((e) => { const d = dealOf(e.deal), po = ST.COM.payouts.find((p) => p.id === e.payout); return `<tr>${w ? `<td><input type="checkbox" data-compick="${e.id}"${ST.COM_SEL.has(e.id) ? " checked" : ""}${e.status === "paid" ? " disabled" : ""} aria-label="اختار"></td>` : ""}
      <td>${esc(comName(e.code))}</td><td>${esc(d?.client || "")}<div class="note">${e.kind === "clawback" ? "استرداد: الصفقة اتلغت بعد الصرف" : esc((d?.project || "") + partNo(e))}</div></td>
      <td>${esc(comRole(e.role)?.title || e.role)}</td><td class="num">${n2(e.pct)}%</td><td class="num"><b class="${e.amount < 0 ? "neg" : ""}">${money(e.amount)}</b></td>
      <td><span class="pill ${ENT_ST[e.status][1]}">${ENT_ST[e.status][0]}</span>${po ? `<div class="note">${fmtDate(po.paidOn)} · ${esc(PAY_M.find(([k]) => k === po.method)?.[1] || "")}</div>` : ""}</td>
      <td>${e.published ? '<span class="pill p-acc">ظاهرة</span>' : '<span class="pill p-mute">مخفية</span>'}</td></tr>`; }).join("")}
    </tbody></table></div></div>` : ""}
  ${w && people.length ? `<div class="com-bulk"><b>${pick.length ? `اخترت ${pick.length} بند · ${money(pickSum)} ج` : "اختار بنود من الجدول"}</b><span class="spacer"></span>
    <button class="btn" type="button" data-combulk="approve"${pick.some((e) => e.status === "due") ? "" : " disabled"}>اعتمد</button>
    <button class="btn" type="button" data-combulk="publish"${pick.length ? "" : " disabled"}>${icon("eye")}اظهرها للموظف</button>
    <button class="btn" type="button" data-combulk="hide"${pick.length ? "" : " disabled"}>${icon("eye-off")}اخفيها</button>
    <form class="row" id="comPayForm"><input type="date" name="date" value="${today()}" required aria-label="تاريخ الصرف"><select name="method" aria-label="طريقة الصرف">${opts(PAY_M, "transfer")}</select>
      <input type="text" name="ref" maxlength="80" placeholder="رقم التحويل (اختياري)" aria-label="المرجع" style="width:150px"><button class="btn primary" type="submit"${payable ? "" : " disabled"} title="لازم تكون معتمدة ولموظف واحد">${icon("check")}سجّل إنها اتصرفت</button></form></div>` : ""}
  ${ST.COM.payouts.length ? fold("receipt#comPaid", `سجل الصرف (${ST.COM.payouts.length})`, `<div class="tbl flat"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>المبلغ</th><th>الطريقة</th><th>المرجع</th><th>الحالة</th></tr></thead><tbody>
    ${ST.COM.payouts.map((p) => `<tr><td>${fmtDate(p.paidOn)}</td><td>${esc(comName(p.code))}</td><td class="num">${money(p.amount)}</td><td>${esc(PAY_M.find(([k]) => k === p.method)?.[1] || p.method)}</td><td>${esc(p.ref)}</td>
      <td>${p.status === "paid" ? '<span class="pill p-ok">اتصرف</span>' : `<span class="pill p-mute">اتلغى</span><div class="note">${esc(p.note)}</div>`}</td></tr>`).join("")}</tbody></table></div>
    ${w ? `<form class="row" id="comUnpayForm"><select name="id" required aria-label="الصرفية">${opts(ST.COM.payouts.filter((p) => p.status === "paid").map((p) => [p.id, `${fmtDate(p.paidOn)} · ${comName(p.code)} · ${money(p.amount)}`]), "", "صرفية اتسجلت غلط")}</select>
      <input type="text" name="reason" required maxlength="200" placeholder="السبب" aria-label="السبب"><button class="btn danger" type="submit">ألغي التسجيل</button></form>` : ""}`) : ""}`;
}
function comSettings() {
  const w = comW(), dis = w ? "" : " disabled", st = ST.COM.settings;
  const holders = (ST.COM.people || []).filter((p) => p.user);
  return `<div class="com-grid">
    <div class="card"><h2>${icon("percentage")}نسب الموظفين من عمولة الشركة</h2>
      <p class="note">بتتحسب من صافي العمولة قبل الضريبة. دي النسبة اللي بتتحط لوحدها لما تضيف حد على صفقة، وتقدر تغيّرها في الصفقة نفسها.</p>
      <div class="tbl flat"><table><thead><tr><th>الدور</th><th>النسبة</th><th>شغال</th></tr></thead><tbody>
      ${ST.COM.roles.map((r) => `<tr><td><input type="text" data-comroletitle="${r.key}" value="${esc(r.title)}" maxlength="60" aria-label="اسم الدور"${dis}></td>
        <td><input type="number" data-comrolepct="${r.key}" value="${r.pct}" min="0" max="100" step="0.5" style="width:80px" aria-label="نسبة ${esc(r.title)}"${dis}> %</td>
        <td><input type="checkbox" data-comroleon="${r.key}"${r.active ? " checked" : ""} aria-label="شغال"${dis}></td></tr>`).join("")}</tbody></table></div>
      ${w ? `<form class="row" id="comRoleForm"><input type="text" name="title" required maxlength="60" placeholder="دور جديد (مثلا: مدير المبيعات)" aria-label="دور جديد"><input type="number" name="pct" required min="0" max="100" step="0.5" style="width:80px" placeholder="%" aria-label="النسبة"><button class="btn" type="submit">${icon("plus")}ضيف</button></form>` : ""}</div>
    <div class="card"><h2>${icon("receipt")}الضرايب</h2>
      <form class="add" id="comSetForm"><label>ضريبة القيمة المضافة %<input type="number" name="vat" value="${n2(st.vat * 100)}" min="0" max="50" step="0.5"${dis}></label>
        <label>الخصم من المنبع %<input type="number" name="wht" value="${n2(st.wht * 100)}" min="0" max="50" step="0.5"${dis}></label>
        <label>مصاريف إدارة وتحصيل (الأقل) %<input type="number" name="feeLow" value="${n2(st.feeLow * 100)}" min="0" max="90" step="0.5"${dis}></label>
        <label>مصاريف إدارة وتحصيل (الأعلى) %<input type="number" name="feeHigh" value="${n2(st.feeHigh * 100)}" min="0" max="90" step="0.5"${dis}></label>
        ${w ? `<div><button class="btn primary" type="submit">حفظ</button></div>` : ""}</form>
      <p class="note">الضريبة اللي هنا بتتطبق على الدفعات اللي هتتحصّل من النهارده. اللي اتحسب قبل كده بيفضل زي ما هو.</p></div>
    <div class="card"><h2>${icon("lock")}مين يشوف العمولات</h2>
      <p class="note">مسؤول العمولات بيسجل ويعدل كل حاجة، و(يشوف العمولات) بيقرا بس. أي حد تاني، حتى المديرين ومدير النظام، مش بيشوف حاجة. والموظف بيشوف عمولته هو بس، ولما انت تظهرها له. أي تغيير هنا بيوصل إشعار لكل مسؤولين العمولات.</p>
      <p class="note">${ST.COM.me.primary ? "انت المسؤول الأساسي: انت بس اللي بتدي الصلاحيات وبتحدد كل واحد يشوف (نصيب الموظفين) و(المطالبة والدفعات) ولا لأ. أي حد جديد بيبتدي بالصفقة بس." : "المسؤول الأساسي بس هو اللي بيغيّر الصلاحيات واللي يشوفه كل واحد."}</p>
      <div class="tbl flat"><table><thead><tr><th>الموظف</th><th>مسؤول العمولات</th><th>يشوف العمولات</th><th>نصيب الموظفين</th><th>المطالبة والدفعات</th></tr></thead><tbody>
      ${holders.filter((p) => p.roles.length || ST.COM.me.primary).map((p) => `<tr><td>${esc(p.name)}${p.primary ? ' <span class="pill p-acc">المسؤول الأساسي</span>' : ""}${p.active ? "" : ' <span class="pill p-mute">مش شغال</span>'}</td>
        ${["commissions", "commissions_view"].map((r) => `<td><input type="checkbox" data-comgrant="${esc(p.user)}|${r}"${p.roles.includes(r) ? " checked" : ""}${w && ST.COM.me.primary && p.user !== ST.ME.id ? "" : " disabled"} aria-label="${esc(p.name)}"></td>`).join("")}
        ${["shares", "parts"].map((k) => `<td>${p.primary ? '<span class="note">كله</span>' : !p.roles.length ? "" : ST.COM.me.primary && p.user !== ST.ME.id ? `<input type="checkbox" data-comaccess="${esc(p.user)}|${k}"${p[k] ? " checked" : ""} aria-label="${esc(p.name)}">` : p[k] == null ? '<span class="note">-</span>' : p[k] ? "✓" : "✗"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>
    ${w ? comImportCard() : ""}
  </div>`;
}
export function com() {
  if (!db.comReady) return `<div class="banner">${icon("alert-triangle")}جداول العمولات لسه مش ظاهرة. شغّل neon/014_commissions.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  if (!ST.COM) return empty("lock", "العمولات مش متاحة لحسابك", "الصلاحية دي بيديها مسؤول العمولات بس.");
  const views = { dash: comDash, deals: comDeals, claims: comClaims, payouts: comPayouts, set: comSettings };
  const shown = COM_VIEWS.filter(([k]) => (k !== "claims" || ST.COM.me.parts) && (k !== "payouts" || ST.COM.me.shares));
  if (!shown.some(([k]) => k === ST.COMV)) ST.COMV = "dash";
  return `<div class="com-seg" role="tablist" aria-label="أقسام العمولات">${shown.map(([k, l]) => `<button type="button" role="tab" data-comv="${k}" aria-selected="${ST.COMV === k}">${l}</button>`).join("")}</div>
    ${ST.R.commissions ? "" : '<p class="note">صلاحيتك قراية بس.</p>'}${views[ST.COMV]()}`;
}
function comImportCard() {
  const x = ST.COM_IMP, r = x?.res;
  return `<div class="card full"><h2>${icon("upload")}نقل الدفتر القديم</h2>
    <p class="note">صدّر Excel من دفتر العمولات القديم (زرار تصدير) وارفعه هنا. هتشوف معاينة الأول، ومفيش حاجة بتتحفظ غير لما تدوس (استورد). الصفقة اللي موجودة بالفعل (نفس العميل والوحدة) بيتملا فيها الفاضي بس.</p>
    <label class="btn" for="comImpFile">${icon("upload")}اختار ملف Excel أو CSV</label><input type="file" id="comImpFile" accept=".xlsx,.csv" hidden>
    ${x?.busy ? `<p class="note">بقرا ${esc(x.name)}...</p>` : ""}
    ${r ? `<div class="kpis"><div class="kpi"><span>صفقات جديدة</span><b>${r.new}</b></div><div class="kpi"><span>صفقات هيتملا الفاضي فيها</span><b>${r.update}</b></div>
        <div class="kpi${r.errors.length ? " bad" : ""}"><span>أخطاء</span><b>${r.errors.length}</b></div><div class="kpi"><span>تنبيهات</span><b>${r.warnings.length}</b></div></div>
      ${r.errors.length ? `<div class="banner bad">${icon("alert-triangle")}<div>صلّح دول في الملف وارفعه تاني (مفيش حاجة اتحفظت):<ul>${r.errors.map((e) => `<li>سطر ${e.row}: ${esc(e.msg)}</li>`).join("")}</ul></div></div>` : ""}
      ${r.warnings.length ? `<details class="fold"><summary>${icon("alert-triangle")}<span>تنبيهات (${r.warnings.length})</span></summary><div class="body"><ul>${r.warnings.map((e) => `<li>${esc(e.msg)}</li>`).join("")}</ul></div></details>` : ""}
      <div class="tbl flat" style="max-height:320px;overflow:auto"><table><thead><tr><th>العميل</th><th>الوحدة</th><th>العمولة</th><th>اتحصّل</th><th></th></tr></thead><tbody>
        ${r.plan.slice(0, 500).map((p) => `<tr><td>${esc(p.client)}</td><td>${esc(p.unit || "-")}</td><td class="num">${money(Number(p.commission))}</td><td class="num">${money(Number(p.collected))}</td>
          <td>${p.action === "new" ? '<span class="pill p-ok">جديدة</span>' : '<span class="pill p-info">موجودة</span>'}</td></tr>`).join("")}</tbody></table></div>
      <label class="field-inline"><input type="checkbox" id="comImpPaid"${x.paid ? " checked" : ""}> نصيب الموظفين من الفلوس اللي اتحصّلت قبل كده يتسجل إنه اتصرف</label>
      <p class="note">لو شلت العلامة، نصيبهم هيظهر عندك في (المستحقات) مستني اعتماد وصرف. في الحالتين مش هيظهر للموظفين غير لما انت تظهره.</p>
      <div class="row"><button class="btn primary" type="button" data-comimport="apply"${r.errors.length ? " disabled" : ""}>${icon("check")}استورد ${x.rows.length} صفقة</button><button class="btn ghost" type="button" data-comimport="cancel">إلغاء</button></div>` : ""}
  </div>`;
}
