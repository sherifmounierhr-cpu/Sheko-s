// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612241421";
import { LANG, LOCALE, setLang, startTranslation, tr, loadEnglish } from "../i18n.js?v=202612241421";
import { scopeAs, scopeEval, scopeTodos, scopeLive, scopeCrm, decidesFor, bossesOf } from "../viewas.js?v=202612241421";
import { ST } from "../state.js";
import { CAPS, OPEN, empBy, esc, icon, nameOf, normAr, opts, posOf, render, unitById } from "../core.js";
import { CATS, catName, empOpts, empty, fold, matchPill } from "./common.js";


// ---------------------------------------------------------------- company structure (neon/008_org.sql)
const KIND = [["dept", "قسم / إدارة"], ["sales", "فريق مبيعات"], ["team", "فريق"]];
const KIND_IC = { dept: "building", sales: "chart-bar", team: "users" };
const initials = (n) => String(n || "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
const kidsOf = (id) => ST.ORG.units.filter((u) => String(u.parent) === String(id)).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, "ar"));
function unitsBelow(id) { const out = [String(id)]; for (let i = 0; i < out.length; i++) for (const k of kidsOf(out[i])) if (!out.includes(String(k.id))) out.push(String(k.id)); return out; }
// the administration (neon/013_admin.sql): positions on the admin track sit beside the teams, not in them
const TRACK = [["admin", "الإدارة"], ["sales", "المبيعات"], ["staff", "عام"]];
const isAdm = (p) => posOf(p.position)?.track === "admin";
const peopleIn = (ids) => ST.ORG.people.filter((p) => ids.includes(String(p.unit)) && !isAdm(p));
const bossesIn = (code) => bossesOf(code, ST.ORG.people, ST.ORG.units);
const under = (code) => ST.ORG.people.filter((p) => p.code !== code && bossesIn(p.code).has(code));
// hr_manager_of: the direct manager, else the nearest unit head above
function managerOf(code) {
  const p = ST.ORG.people.find((x) => x.code === code); if (!p) return "";
  if (p.reports && ST.ORG.people.some((x) => x.code === p.reports)) return p.reports;
  for (let u = unitById(p.unit), n = 0; u && n < 20; u = unitById(u.parent), n++) if (u.head && u.head !== code) return u.head;
  return "";
}
// the roles a person gets: template + their additions - their removals (hr_person_roles)
function personRoles(code) {
  const e = empBy(code), tpl = posOf(e?.position)?.roles || [], minus = e?.minus || [];
  return [...new Set([...tpl, ...(e?.plus || [])])].filter((r) => !minus.includes(r));
}
function accState(code) {
  if (!ST.R.admin) return "";
  if (ST.S.users.some((u) => u.code === code)) return "";
  const inv = ST.S.invites.find((i) => i.code === code && !i.usedAt && (!i.expiresAt || Date.parse(i.expiresAt) > Date.now()));
  return inv ? '<span class="pill p-info">مستني يفعّل</span>' : '<span class="pill p-mute">مالوش حساب</span>';
}
function pchip(p, head = false, sub = "") {
  const pos = posOf(p.position), sel = ST.ORG_SEL === p.code;
  const inner = `<span class="av r${pos?.rank || 5}" aria-hidden="true">${esc(initials(p.name))}</span><span class="who"><b>${esc(p.name)}</b><small>${esc(pos?.title || p.job || "من غير منصب")}${sub ? ` · ${esc(sub)}` : ""}</small></span>${head ? '<span class="pill p-acc">رئيس</span>' : ""}${accState(p.code)}`;
  return ST.R.admin ? `<button type="button" class="pchip${head ? " head" : ""}${sel ? " sel" : ""}" data-person="${esc(p.code)}"${sel ? ' aria-pressed="true"' : ""}>${inner}</button>` : `<div class="pchip${head ? " head" : ""}">${inner}</div>`;
}
function unitBox(u, depth = 0) {
  const head = ST.ORG.people.find((p) => p.code === u.head);
  const members = ST.ORG.people.filter((p) => String(p.unit) === String(u.id) && p.code !== u.head && !isAdm(p)).sort((a, b) => (posOf(a.position)?.rank ?? 9) - (posOf(b.position)?.rank ?? 9) || a.name.localeCompare(b.name, "ar"));
  const total = peopleIn(unitsBelow(u.id)).length, kids = kidsOf(u.id);
  const many = members.length > 8;
  const list = `<div class="u-members">${members.map((p) => pchip(p)).join("")}</div>`;
  return `<section class="unit k-${u.kind}${depth ? " sub" : ""}${kids.length > 1 ? " wide" : ""}" aria-label="${esc(u.name)}">
    <header><span class="u-ic">${icon(KIND_IC[u.kind] || "users")}</span><h3>${esc(u.name)}</h3><span class="note">${total} ${total === 1 ? "شخص" : "شخص"}</span>
      ${ST.R.admin ? `<button type="button" class="btn ghost icon-only" data-unit="${u.id}" aria-label="تعديل ${esc(u.name)}">${icon("pencil")}</button>` : ""}</header>
    ${head ? `<div class="u-head">${pchip(head, true)}</div>` : ST.R.admin && u.kind !== "dept" ? `<p class="note warn-txt">${icon("alert-triangle")}مفيش رئيس للوحدة دي</p>` : ""}
    ${members.length ? (many ? `<details class="u-more"${OPEN.get("u" + u.id) ? " open" : ""} data-fold="u${u.id}"><summary>${members.length} عضو</summary>${list}</details>` : list) : ""}
    ${kids.length ? `<div class="u-kids">${kids.map((k) => unitBox(k, depth + 1)).join("")}</div>` : ""}</section>`;
}
// What a person can see and do, in plain words.
function accessText(code) {
  const p = ST.ORG.people.find((x) => x.code === code), pos = posOf(p?.position), u = ST.S.users.find((x) => x.code === code);
  const roles = u ? u.roles : personRoles(code), has = (r) => roles.includes(r) || roles.includes("admin");
  const out = [], boss = managerOf(code);
  out.push(boss ? `طلباته بتروح لـ ${nameOf(boss)}` : "مالوش مدير فوقه، فطلباته بتروح لصاحب صلاحية (يوافق على الشركة كلها) بس");
  if (has("viewall") || has("approveall")) out.push(`بيشوف الشركة كلها (${ST.ORG.people.length} موظف)`);
  else if (has("manager")) {
    const below = under(code), direct = below.filter((x) => x.reports === code).length, heads = ST.ORG.units.filter((x) => x.head === code).length;
    out.push(below.length ? `بيشوف ${below.length} موظف تحته${heads ? ` (رئيس ${heads === 1 ? "وحدة" : `${heads} وحدات`})` : ""}${direct ? `، منهم ${direct} بيتبعوه مباشرة` : ""}` : "دور مدير بس محدش تحته لسه (مش رئيس وحدة ومحدش بيتبعه)، فمش هيشوف حد");
  } else out.push("بيشوف صفحته بس");
  if (has("approveall")) out.push("بيوافق على الأذونات والإجازات ويقترح الجزاءات لأي حد في الشركة");
  else if (has("manager")) out.push("بيوافق على الأذونات والإجازات ويقترح الجزاءات للي تحته بس");
  if (has("viewall") && !has("approveall") && !roles.includes("admin")) out.push("مش بيوافق على حد برا اللي تحته");
  out.push(has("pay") ? "بيشوف المرتبات والحسابات البنكية" : "مش بيشوف المرتبات");
  if (has("recruiter")) out.push("بيدير التوظيف");
  if (has("uploader")) out.push("بيرفع ملف البصمة");
  if (has("meetings")) out.push("بيراجع اجتماعات العملاء كلها");
  if (has("org_view") && !has("viewall")) out.push("بيشوف الهيكل الوظيفي");
  if (has("emp_docs")) out.push("بيشوف ويسجّل بيانات الموظفين الشخصية (الرقم القومي وصور البطاقات)");
  if (has("evaluator")) { const a = u && ST.EV ? ST.EV.assignments.filter((x) => x.user === u.id) : []; out.push(a.length ? `بيقيّم: ${[...new Set(a.map((x) => catName(x.cat)))].join("، ")} لـ ${new Set(a.map((x) => x.team)).size} فريق` : "بيقيّم أسبوعيًا (لسه متعيّنلوش فرق)"); }
  return { lines: out, linked: !!u, user: u };
}
// what HR wrote when the person was hired (neon/011_cv_leavers.sql), loaded on demand
const PROFILES = new Map();
function profileBox(code) {
  if (!PROFILES.has(code)) {
    PROFILES.set(code, undefined);
    db.empProfile(code).then((x) => { PROFILES.set(code, x || null); render(); }).catch(() => PROFILES.set(code, null));
    return "";
  }
  const x = PROFILES.get(code); if (!x) return "";
  return `<div class="access"><h3>${icon("file-text")}من ملف التوظيف ${matchPill(x.match)}</h3>
    ${x.about ? `<p class="wrap">${esc(x.about)}</p>` : '<p class="note">مفيش نبذة متسجلة.</p>'}
    ${x.note ? `<p class="note">ملاحظة على الـ CV: ${esc(x.note)}</p>` : ""}
    <p class="note">قدّم على (${esc(x.position)}) · الدرجة المبدئية ${esc(x.auto)} · المقابلة ${x.interview ?? "-"}/90</p>
    ${x.cv ? `<button type="button" class="btn sm" data-appcv="${esc(x.app)}">${icon("file-text")}نزّل الـ CV</button>` : ""}</div>`;
}
function personPanel() {
  const p = ST.ORG.people.find((x) => x.code === ST.ORG_SEL); if (!p) return "";
  const e = empBy(p.code), unit = unitById(p.unit), a = accessText(p.code);
  return `<div class="card org-panel" id="orgPanel"><div class="row"><h2 class="spacer">${icon("user")}${esc(p.name)}</h2><button type="button" class="btn ghost icon-only" id="orgClose" aria-label="قفل">${icon("x")}</button></div>
    <form class="add" id="personForm" data-code="${esc(p.code)}">
      <label>المنصب<select name="position">${opts(ST.ORG.positions.map((x) => [x.key, x.title]), p.position, "من غير منصب")}</select></label>
      <label>الوحدة<select name="unit">${opts(ST.ORG.units.map((x) => [x.id, x.name]), p.unit, "من غير وحدة")}</select></label>
      <label class="field-inline"><input type="checkbox" name="head"${unit && unit.head === p.code ? " checked" : ""}> رئيس الوحدة دي</label>
      <label>مديره المباشر<select name="boss">${bossOpts(p)}</select></label>
      <div><button class="btn primary" type="submit">حفظ</button></div></form>
    <div class="access"><h3>${icon("shield-check")}صلاحياته</h3><ul>${a.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      ${a.linked ? "" : '<p class="note">لسه مالوش حساب. الصلاحيات دي هتتطبق لوحدها أول ما حسابه يتربط.</p>'}</div>
    ${rolesBox(p)}
    ${profileBox(p.code)}
    <div class="row">${a.linked ? `<button type="button" class="btn" data-viewas="${esc(a.user.id)}">${icon("eye")}شوف شاشته</button>` : `<button type="button" class="btn" data-go="set">${icon("key")}اعمله كود تفعيل</button>`}
      ${e?.job ? `<span class="note">الوظيفة في الملف: ${esc(e.job)}</span>` : ""}</div></div>`;
}
// who can be someone's direct manager: anyone working except themself and the people under them
function bossOpts(p) {
  const below = new Set(under(p.code).map((x) => x.code)), ok = ST.ORG.people.filter((x) => x.code !== p.code && !below.has(x.code));
  const lab = (x) => [x.code, `${x.name}${posOf(x.position) ? ` (${posOf(x.position).title})` : ""}`];
  const adm = ok.filter(isAdm), rest = ok.filter((x) => !isAdm(x));
  return `<option value="">${p.reports ? "مفيش (يشيله)" : "مفيش، يمشي على رئيس وحدته"}</option>${adm.length ? `<optgroup label="الإدارة">${opts(adm.map(lab), p.reports)}</optgroup>` : ""}${rest.length ? `<optgroup label="باقي الموظفين">${opts(rest.map(lab), p.reports)}</optgroup>` : ""}`;
}
// the person's permissions: the position's template, plus their own additions and removals
function rolesBox(p) {
  const e = empBy(p.code); if (!e) return "";
  const tpl = posOf(p.position)?.roles || [], plus = e.plus || [], minus = e.minus || [];
  const st = (k) => tpl.includes(k) ? (minus.includes(k) ? ["", "متشالة", "p-bad"] : [" checked", "من القالب", "p-mute"]) : plus.includes(k) ? [" checked", "إضافة", "p-ok"] : ["", "", ""];
  return `<form class="access" id="rolesForm" data-code="${esc(p.code)}"><h3>${icon("key")}صلاحيات ${esc(p.name)} بالظبط</h3>
    <p class="note">${posOf(p.position) ? `اللي عليها علامة جاية من قالب (${esc(posOf(p.position).title)}).` : "مالوش منصب، فمفيش قالب."} تقدر تزوّد أو تشيل لـ ${esc(p.name)} بس، ومش هتتمسح لما تطبّق القالب.</p>
    <div class="caps-list">${CAPS.map(([k, l, h]) => { const [c, tag, cls] = st(k); return `<label class="cap-row" title="${esc(h)}"><input type="checkbox" name="cap_${k}"${c}> <span>${l}</span>${tag ? `<span class="pill ${cls}">${tag}</span>` : ""}</label>`; }).join("")}</div>
    <div><button class="btn primary" type="submit">${icon("check")}حفظ الصلاحيات</button></div></form>`;
}
function unitPanel() {
  const isNew = ST.ORG_UNIT === "new", u = isNew ? { id: "", name: "", parent: "", kind: "sales", head: "", sort: 0 } : unitById(ST.ORG_UNIT); if (!u) return "";
  const banned = isNew ? [] : unitsBelow(u.id);
  return `<div class="card org-panel" id="orgPanel"><div class="row"><h2 class="spacer">${icon(isNew ? "plus" : "pencil")}${isNew ? "وحدة جديدة" : esc(u.name)}</h2><button type="button" class="btn ghost icon-only" id="orgClose" aria-label="قفل">${icon("x")}</button></div>
    <form class="add" id="unitForm" data-unit="${u.id}">
      <label>الاسم<input type="text" name="name" value="${esc(u.name)}" required maxlength="60"></label>
      <label>النوع<select name="kind">${opts(KIND, u.kind)}</select></label>
      <label>تابعة لـ<select name="parent">${opts(ST.ORG.units.filter((x) => !banned.includes(String(x.id))).map((x) => [x.id, x.name]), u.parent, "مش تابعة لحد (أعلى مستوى)")}</select></label>
      <label>رئيس الوحدة<select name="head">${opts(ST.ORG.people.map((x) => [x.code, `${x.name}${posOf(x.position) ? ` (${posOf(x.position).title})` : ""}`]), u.head, "مفيش")}</select></label>
      <label>الترتيب<input type="number" name="sort" value="${esc(u.sort)}" min="0" max="99" style="width:90px"></label>
      <div><button class="btn primary" type="submit">حفظ</button></div></form>
    <p class="note">رئيس الوحدة بيشوف كل اللي فيها وكل الوحدات اللي تحتها. لو حطيت فرق المبيعات تحت (التشغيل)، مدير التشغيل هيشوفهم كلهم.</p></div>`;
}
// Accounts that signed up but aren't linked to an employee yet, with a best guess.
function pendingCard() {
  const pend = ST.S.users.filter((u) => !u.code && !u.roles.includes("admin"));
  if (!pend.length) return "";
  const free = ST.S.employees.filter((e) => e.active !== false && !ST.S.users.some((u) => u.code === e.code));
  const guess = (u) => {
    const a = new Set(normAr(u.name).split(" ").filter((w) => w.length > 1)), mail = normAr(u.email.split("@")[0]);
    let best = "", score = 0;
    for (const e of free) { const ws = normAr(e.name + " " + e.fullName).split(" "); let sc = ws.filter((w) => a.has(w)).length * 2 + (mail.includes(normAr(e.code)) ? 3 : 0); if (sc > score) { score = sc; best = e.code; } }
    return best;
  };
  return `<div class="card"><h2>${icon("user-check")}مين لسه مستني <span class="badge">${pend.length}</span></h2>
    <p class="note">دول عملوا حساب ولسه مش مربوطين بموظف. اختار الموظف ومنصبه ودوس اربط: الصلاحيات بتتحط لوحدها حسب المنصب.</p>
    ${pend.map((u) => { const g = guess(u), ge = g ? empBy(g) : null; return `<form class="pend" data-pend="${esc(u.id)}">
      <div class="pend-who"><b>${esc(u.name || "بدون اسم")}</b><span class="note" dir="ltr">${esc(u.email)}</span>${g ? '<span class="pill p-ok">اقتراح</span>' : ""}</div>
      <select name="code" required aria-label="الموظف">${empOpts(g, "اختار الموظف", free)}</select>
      <select name="position" aria-label="المنصب">${opts(ST.ORG.positions.map((x) => [x.key, x.title]), ge?.position || "", "المنصب")}</select>
      <button class="btn primary" type="submit">${icon("check")}اربط</button></form>`; }).join("")}</div>`;
}
function orgAlerts() {
  const out = [];
  const noHead = ST.ORG.units.filter((u) => u.kind !== "dept" && !u.head);
  if (noHead.length) out.push(`${noHead.map((u) => esc(u.name)).join("، ")}: ${noHead.length === 1 ? "مالوش" : "مالهمش"} رئيس`);
  const noPos = ST.ORG.people.filter((p) => !p.position).length;
  if (noPos) out.push(`${noPos} موظف لسه من غير منصب، فمش هياخدوا صلاحيات تلقائي`);
  for (const u of ST.ORG.units.filter((x) => x.head)) { const acc = ST.S.users.find((x) => x.code === u.head); if (acc && !acc.roles.includes("manager") && !acc.roles.includes("viewall") && !acc.roles.includes("approveall") && !acc.roles.includes("admin")) out.push(`${esc(nameOf(u.head))} رئيس ${esc(u.name)} بس حسابه مالوش دور (مدير)، فمش هيشوف فريقه`); }
  const heads = new Set(ST.ORG.units.map((u) => u.head));
  for (const b of [...new Set(ST.ORG.people.map((p) => p.reports).filter((c) => c && !heads.has(c)))]) { const acc = ST.S.users.find((x) => x.code === b); if (acc && !["manager", "viewall", "approveall", "admin"].some((r) => acc.roles.includes(r))) out.push(`فيه ناس بيتبعوا ${esc(nameOf(b))} بس حسابه مالوش دور (مدير)، فمش هيشوفهم ولا يوافق على طلباتهم`); }
  if (ST.R.admin) {   // team managers who do not follow a sales manager yet
    const mgrs = ST.ORG.people.filter((p) => p.position === "salesmgr"), leads = ST.ORG.people.filter((p) => p.position === "lead");
    const loose = leads.filter((p) => !mgrs.some((m) => m.code === p.reports));
    if (mgrs.length && loose.length) out.push(`${loose.length} مدير فريق مش تابعين لمدير مبيعات (${loose.slice(0, 4).map((p) => esc(p.name)).join("، ")}${loose.length > 4 ? "…" : ""}). ${mgrs.map((m) => `<button type="button" class="btn sm" data-linklead="${esc(m.code)}">اربطهم بـ ${esc(m.name)}</button>`).join(" ")}`);
  }
  const alone = ST.ORG.people.filter((p) => isAdm(p) && (posOf(p.position)?.rank ?? 9) > 1 && !managerOf(p.code));
  if (alone.length) out.push(`${alone.map((p) => esc(p.name)).join("، ")}: ${alone.length === 1 ? "مالوش" : "مالهمش"} مدير مباشر، فالطلبات بتروح لصاحب صلاحية (يوافق على الشركة كلها) بس`);
  if (ST.EV) for (const t of ST.ORG.units.filter((x) => x.kind === "sales")) { const miss = CATS.filter(([c]) => !ST.EV.assignments.some((a) => a.team === t.id && a.cat === c)).map(([, l]) => l); if (miss.length) out.push(`${esc(t.name)}: مفيش مقيّم لـ ${miss.map(tr).join(LANG === "en" ? ", " : " و")}`); }
  return out.length ? `<div class="card org-alerts"><h2>${icon("alert-triangle")}محتاج انتباهك <span class="badge">${out.length}</span></h2><ul>${out.map((x) => `<li>${x}</li>`).join("")}</ul></div>` : `<div class="banner ok">${icon("check")}الهيكل متظبط: كل وحدة ليها رئيس، وكل حد ليه منصب.</div>`;
}
function templatesCard() {
  const count = (k) => ST.S.employees.filter((e) => e.position === k && ST.S.users.some((u) => u.code === e.code)).length;
  return fold("shield-check#orgTpl", "قوالب الصلاحيات حسب المنصب", `<p class="note">كل منصب ليه قالب. أي حد يتربط حسابه بموظف في المنصب ده بياخد القالب لوحده. لو عدّلت قالب، دوس (طبّق) عشان يتحدث عند اللي في المنصب دلوقتي. مناصب (الإدارة) بتظهر فوق في قسم الإدارة، مش جوه الفرق.</p>
    <div class="tbl flat"><table class="caps"><thead><tr><th>المنصب</th>${CAPS.map(([k, l, h]) => `<th title="${esc(h)}">${l}</th>`).join("")}<th>أعمدة التقييم</th><th></th></tr></thead><tbody>
    ${TRACK.map(([tk, tl]) => { const ps = ST.ORG.positions.filter((p) => (p.track || "staff") === tk); return ps.length ? `<tr class="grp"><th colspan="${CAPS.length + 3}">${tl}</th></tr>` + ps.map((p) => `<tr${ST.ORG_DIRTY.has(p.key) ? ' class="dirty"' : ""}><th scope="row">${p.key.startsWith("p_") ? `<input type="text" data-postitle="${p.key}" value="${esc(p.title)}" maxlength="60" aria-label="اسم المنصب" style="width:130px">` : esc(p.title)}
      <div class="row nowrap"><select class="sm" data-captrack="${p.key}" aria-label="${esc(p.title)}: القسم">${opts(TRACK, p.track || "staff")}</select><label class="mini-chk"><input type="checkbox" data-posnp="${p.key}"${p.noPunch ? " checked" : ""}>من غير بصمة</label>${p.key.startsWith("p_") && !count(p.key) && !ST.S.employees.some((e) => e.position === p.key) ? `<button type="button" class="btn ghost icon-only" data-posdel="${p.key}" aria-label="امسح ${esc(p.title)}">${icon("trash")}</button>` : ""}</div></th>
      ${CAPS.map(([k, l]) => `<td class="num"><input type="checkbox" data-cap="${p.key}|${k}"${p.roles.includes(k) ? " checked" : ""} aria-label="${esc(p.title)}: ${l}"></td>`).join("")}
      <td>${p.roles.includes("evaluator") ? `<div class="row nowrap">${CATS.map(([c, l]) => `<label class="mini-chk"><input type="checkbox" data-capcat="${p.key}|${c}"${p.evalCats.includes(c) ? " checked" : ""}>${l}</label>`).join("")}
        <select data-capscope="${p.key}" aria-label="${esc(p.title)}: نطاق التقييم">${opts([["below", "فرقه"], ["sales", "كل فرق المبيعات"]], p.evalScope === "none" ? "below" : p.evalScope)}</select></div>` : '<span class="note">-</span>'}</td>
      <td><button type="button" class="btn${ST.ORG_DIRTY.has(p.key) ? " primary" : ""}" data-apply="${p.key}">طبّق (${count(p.key)})</button></td></tr>`).join("") : ""; }).join("")}
    </tbody></table></div>
    <form class="row" id="orgPosForm"><input type="text" name="title" placeholder="اسم المنصب الجديد (مثلا: مدير مشتريات)" required maxlength="60" aria-label="اسم المنصب الجديد">
      <select name="track" aria-label="القسم">${opts(TRACK, "admin")}</select><button class="btn" type="submit">${icon("plus")}منصب جديد</button></form>
    <dl class="cap-help">${CAPS.map(([, l, h]) => `<div><dt>${l}</dt><dd>${h}</dd></div>`).join("")}</dl>`);
}
export function org() {
  const why = db.orgError ? `<div class="note" dir="ltr">${esc(db.orgError)}</div>` : "";
  if (!ST.ORG && db.orgError && db.orgReady) return ST.R.admin ? `<div class="banner bad">${icon("alert-triangle")}<div>الهيكل الوظيفي مش قادر يتحمّل. ابعت الرسالة دي للدعم الفني:${why}</div></div>` : empty("sitemap", "الهيكل الوظيفي مش متاح دلوقتي");
  if (!ST.ORG) return db.orgReady ? skelHtml() : (ST.R.admin ? `<div class="banner">${icon("alert-triangle")}<div>الهيكل الوظيفي لسه مش متفعل. شغّل neon/008_org.sql في Neon SQL Editor، وبعدين notify pgrst.${why}</div></div>` : empty("sitemap", "الهيكل الوظيفي لسه مش جاهز"));
  const roots = kidsOf(""), loose = ST.ORG.people.filter((p) => !isAdm(p) && (p.unit === "" || !unitById(p.unit)));
  const nUnits = ST.ORG.units.length, nPeople = ST.ORG.people.length;
  return `${ST.R.admin ? `${pendingCard()}${orgAlerts()}` : ""}
  <div class="row"><p class="note spacer">${nPeople} موظف في ${nUnits} ${nUnits === 1 ? "وحدة" : "وحدات"}${ST.R.admin ? "<span>. دوس على أي شخص أو وحدة عشان تعدّل.</span>" : ""}</p>
    ${ST.R.admin ? `<button type="button" class="btn" id="unitNew">${icon("plus")}وحدة جديدة</button>` : ""}</div>
  ${ST.R.admin && ST.ORG_SEL ? personPanel() : ""}${ST.R.admin && ST.ORG_UNIT ? unitPanel() : ""}
  <div class="org">
    ${adminSection()}
    <div class="org-roots">${roots.map((u) => unitBox(u)).join("") || empty("sitemap", "لسه مفيش وحدات")}</div>
    ${loose.length ? `<section class="unit loose" aria-label="من غير وحدة"><header><span class="u-ic">${icon("help")}</span><h3>من غير وحدة</h3><span class="note">${loose.length} شخص</span></header><div class="u-members">${loose.map((p) => pchip(p)).join("")}</div></section>` : ""}
  </div>
  ${salesMgrCard()}
  ${ST.R.admin ? templatesCard() : ""}`;
}
// each sales manager with the team managers under him and their teams (any number of sales managers, any number of teams each)
function salesMgrCard() {
  const mgrs = ST.ORG.people.filter((p) => p.position === "salesmgr"); if (!mgrs.length) return "";
  const leads = ST.ORG.people.filter((p) => p.position === "lead"), headed = (c) => ST.ORG.units.filter((u) => u.head === c);
  const size = (u) => ST.ORG.people.filter((p) => String(p.unit) === String(u.id)).length;
  const row = (l) => { const us = headed(l.code), n = us.reduce((a, u) => a + size(u), 0); return `<li>${esc(l.name)}${us.length ? ` · ${us.map((u) => esc(u.name)).join("، ")} (${n} فرد)` : ' <span class="note">مش رئيس فريق لسه</span>'}</li>`; };
  const loose = leads.filter((l) => !mgrs.some((m) => m.code === l.reports));
  return `<div class="card"><h2>${icon("sitemap")}مديرو المبيعات وفرقهم</h2>
    ${mgrs.map((m) => { const mine = leads.filter((l) => l.reports === m.code); return `<h3>${esc(m.name)} <span class="note">${mine.length} مدير فريق</span></h3><ul>${mine.map(row).join("") || '<li class="note">لسه مفيش مديرين فرق تابعين له</li>'}</ul>`; }).join("")}
    ${loose.length ? `<h3>مش تابعين لمدير مبيعات <span class="note">${loose.length}</span></h3><ul>${loose.map(row).join("")}</ul><p class="note">افتح كل واحد واختار "مديره المباشر".</p>` : ""}</div>`;
}
// الإدارة: owners, the GM, department heads and admin staff, drawn as who reports to whom
function adminSection() {
  const adm = ST.ORG.people.filter(isAdm); if (!adm.length) return "";
  const byRank = (a, b) => (posOf(a.position)?.rank ?? 9) - (posOf(b.position)?.rank ?? 9) || a.name.localeCompare(b.name, "ar");
  const inAdm = new Set(adm.map((p) => p.code)), seen = new Set();
  const headOf = (c) => ST.ORG.units.filter((u) => u.head === c).map((u) => u.name).join("، ");
  const node = (p) => {
    seen.add(p.code);
    const kids = adm.filter((x) => x.reports === p.code && !seen.has(x.code)).sort(byRank);
    const h = headOf(p.code), sub = h ? `رئيس ${h}` : p.reports && !inAdm.has(p.reports) ? `يتبع ${nameOf(p.reports)}` : "";
    return `<li>${pchip(p, false, sub)}${kids.length ? `<ul>${kids.map(node).join("")}</ul>` : ""}</li>`;
  };
  const tops = adm.filter((p) => !p.reports || !inAdm.has(p.reports)).sort(byRank);
  const tree = tops.map(node).join("") + adm.filter((p) => !seen.has(p.code)).map(node).join("");
  return `<section class="org-adm" aria-label="الإدارة"><header><span class="u-ic">${icon("building")}</span><h3>الإدارة</h3><span class="note">${adm.length} شخص</span></header>
    <ul class="adm-tree">${tree}</ul></section><div class="org-stem" aria-hidden="true"></div>`;
}
const skelHtml = () => '<div class="skel" aria-hidden="true"><i class="h"></i><i></i><i class="s"></i></div>';
