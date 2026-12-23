// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612231721";
import { prayerTimes, PRAYER_NAMES } from "../prayer.js?v=202612231721";
import { dueAlerts, prayersOn, placeOf } from "../alerts.js?v=202612231721";
import { ST } from "../state.js";
import { ROLES, empName, esc, icon, nameOf, opts, stepText, to12, today } from "../core.js";
import { empOpts, empty, fmtDate, fmtTs, mapLink } from "./common.js";

// Prayer reminders (step 2): for people marked Muslim who keep the switch on. The times come from prayer.js for
// the office location (Alexandria until it is set). Only the prayers that fall inside the person's work hours.
function prayerTimesToday() { const [y, m, d] = today().split("-").map(Number), [lat, lng] = placeOf(ST.E.st); return prayerTimes(y, m, d, lat, lng); }
function pushStatusLine() {
  if (ST.PUSHST === null) return '<p class="note">تنبيهات الموبايل: شغّل neon/027_push.sql في Neon عشان تتفعل.</p>';
  const ago = ST.PUSHST.last_run ? Math.max(0, Math.round((Date.now() - new Date(ST.PUSHST.last_run)) / 60000)) : null;
  const run = ago == null ? "المرسل لسه ما اشتغلش" : ago <= 3 ? "المرسل شغال دلوقتي" : `آخر تشغيل للمرسل من ${ago} دقيقة`;
  return `<p class="note">تنبيهات الموبايل: ${run}. ${ST.PUSHST.devices} جهاز عند ${ST.PUSHST.people} موظف، واتبعت النهارده ${ST.PUSHST.sent_today} تنبيه.</p>`;
}
function breakSettingsCard() {
  const rows = (ST.BRK || []).map((b) => `<tr><td>${esc(b.team)}</td><td class="num">${b.members}</td>
    <td><input type="time" data-bstart="${b.team_id}" value="${esc(b.start_time || "")}" aria-label="بداية بريك ${esc(b.team)}"></td>
    <td><input type="time" data-bend="${b.team_id}" value="${esc(b.end_time || "")}" aria-label="نهاية بريك ${esc(b.team)}"></td>
    <td><div class="row nowrap"><button type="button" class="btn sm primary" data-bsave="${b.team_id}">حفظ</button>${b.start_time ? `<button type="button" class="btn sm" data-bclear="${b.team_id}">مسح</button>` : ""}</div></td></tr>`).join("");
  return `<div class="card"><h2>${icon("clock")}البريك والصلاة</h2>
    <p class="note">البريك لكل فريق في وقت مختلف عشان الزحمة تتوزع. كل موظف بيشوف بريك فريقه في صفحته، وبيتنبه في بدايته ونهايته. مفيش تنبيه في الإجازات الأسبوعية والرسمية.</p>
    <form class="add">
      <label class="row" for="sBreakOn"><input id="sBreakOn" type="checkbox" data-sflag="breakOn"${ST.E.st.breakOn !== false ? " checked" : ""}> تفعيل تنبيه البريك</label>
      <label>مدة البريك الافتراضية (دقيقة)<input type="number" min="5" max="180" step="5" data-s="breakMin" value="${esc(ST.E.st.breakMin)}"></label>
      <label>تنبيه قبل نهاية البريك بـ (دقيقة، 0 = من غير)<input type="number" min="0" max="30" step="1" data-s="breakWarn" value="${esc(ST.E.st.breakWarn)}"></label>
      <label class="row" for="sPrayerOn"><input id="sPrayerOn" type="checkbox" data-sflag="prayerOn"${ST.E.st.prayerOn !== false ? " checked" : ""}> تفعيل تذكير الصلاة</label>
      <label>مدة الصلاة (دقيقة)<input type="number" min="5" max="60" step="5" data-s="prayerMin" value="${esc(ST.E.st.prayerMin)}"></label></form>
    <p class="note">تذكير الصلاة بيوصل للموظفين المسلمين (الديانة بتتحدد من صفحة بيانات الموظفين) في الظهر والعصر والمغرب، لو الصلاة جوه ساعات شغل الموظف. المواعيد بتتحسب على موقع المكتب${ST.E.st.office?.lat ? "" : " (لسه مش متسجل، فبنستخدم الإسكندرية: سجّله من نطاق المكتب)"}.
      مواعيد النهارده: ${(() => { const t = prayerTimesToday(); return ["dhuhr", "asr", "maghrib"].map((k) => `<span>${PRAYER_NAMES[k]} <b class="tabnum">${to12(t[k])}</b></span>`).join(" · "); })()}</p>
    ${ST.BRK === null ? '<p class="note">شغّل neon/026_break_prayer.sql في Neon الأول عشان تحدد بريك الفرق.</p>'
      : `<div class="tbl flat"><table><thead><tr><th>الفريق</th><th>عدد الأفراد</th><th>بداية البريك</th><th>نهاية البريك</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`}
    ${pushStatusLine()}</div>`;
}
// The admin names the first commissions owner, once, while nobody holds it (hr_com_role_guard).
function comBootCard() {
  if (!ST.R.admin || ST.VIEW || ST.S.users.some((u) => u.roles.includes("commissions"))) return "";
  const list = ST.S.users.filter((u) => u.id !== ST.ME.id && u.code);
  return `<div class="card"><h2>${icon("lock")}مسؤول العمولات</h2>
    <p class="note">العمولات مقفولة على الكل، حتى على مدير النظام. اختار مرة واحدة مين هيبقى مسؤول العمولات (المحاسب مثلا). بعد كده هو بس اللي يدي الصلاحية لغيره، ومش هتقدر تشوف العمولات ولا تغيّر ده من هنا.</p>
    <form class="row" id="comBootForm"><select name="user" required aria-label="مسؤول العمولات">${opts(list.map((u) => [u.id, `${nameOf(u.code) || u.name} (${u.email})`]), "", "اختار الموظف")}</select><button class="btn primary" type="submit">اعتمد</button></form></div>`;
}

export function settings() {
  const st = ST.E.st;
  const tierT = (k, label) => `<div class="card"><h2>${label}</h2><table><thead><tr><th>من (دقيقة)</th><th>الخصم (يوم)</th><th></th></tr></thead><tbody>
    ${st[k].map((t, i) => `<tr><td><input type="number" min="0" class="w-sm" data-tier="${k}" data-i="${i}" data-j="0" value="${esc(t[0])}" aria-label="${label}: الشريحة ${i + 1} من دقيقة"></td><td><input type="number" step="0.25" min="0" class="w-sm" data-tier="${k}" data-i="${i}" data-j="1" value="${esc(t[1])}" aria-label="${label}: الشريحة ${i + 1} الخصم بالأيام"></td><td>${i ? `<button class="btn danger sm" data-tdel="${k}" data-i="${i}">حذف</button>` : ""}</td></tr>`).join("")}
    </tbody></table><div><button class="btn" data-tadd="${k}">إضافة شريحة</button></div></div>`;
  const members = (id) => ST.S.employees.filter((e) => String(e.teamId) === String(id));
  const linked = new Set(ST.S.users.map((u) => u.code).filter(Boolean));
  const invOf = (code) => ST.S.invites.find((i) => i.code === code && !i.usedAt && Date.parse(i.expiresAt) > Date.now());
  const o = st.office || {};
  return `
  <div class="card"><h2>دخول الموظفين</h2>
  <p class="note">${linked.size} من ${ST.S.employees.filter((e) => e.active !== false).length} موظف ليهم حساب. اعمل كود تفعيل للموظف وابعتهوله واتساب: يعمل حساب بإيميله، وبعدين يكتب الكود فيتربط بنفسه. الكود بيشتغل مرة واحدة ولمدة 14 يوم.</p>
  <form class="add" id="invForm">
    <label>الموظف<select name="code" required>${empOpts("", "اختار", ST.S.employees.filter((e) => e.active !== false && !linked.has(e.code)))}</select></label>
    ${ROLES.filter(([r]) => r !== "admin").map(([r, l]) => `<label class="row" style="flex-direction:row;gap:6px;align-self:center"><input type="checkbox" name="role_${r}"> ${l}</label>`).join("")}
    <div><button class="btn primary" type="submit">اعمل كود تفعيل</button></div></form>
  ${ST.INVITE ? `<div class="card" style="background:var(--ok-soft)"><b>كود ${esc(nameOf(ST.INVITE.code))}: <span dir="ltr" style="font-size:20px;letter-spacing:2px">${esc(ST.INVITE.token)}</span></b>
    <textarea id="invMsg" rows="6" readonly style="width:100%">${esc(inviteText(ST.INVITE))}</textarea>
    <div class="row"><button class="btn" id="invCopy">نسخ الرسالة</button><a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(inviteText(ST.INVITE))}">إرسال واتساب</a></div></div>` : ""}
  <details><summary>الموظفين اللي لسه ملهمش حساب (${ST.S.employees.filter((e) => e.active !== false && !linked.has(e.code)).length})</summary>
    <div class="tbl flat"><table><tbody>${ST.S.employees.filter((e) => e.active !== false && !linked.has(e.code)).map((e) => `<tr><td>${esc(e.code)}</td><td>${esc(empName(e))}</td><td>${invOf(e.code) ? `<span class="pill p-warn">اتبعتله كود ينتهي ${fmtDate(invOf(e.code).expiresAt.slice(0, 10))}</span>` : '<span class="pill p-mute">مفيش كود</span>'}</td></tr>`).join("")}</tbody></table></div></details></div>

  <div class="card"><h2>لائحة الشركة</h2>
  <p class="note">كل بند ليه جزاء حسب عدد مرات تكراره في نفس الشهر. اكتب الجزاءات بالترتيب مفصولة بفاصلة، مثال: <b>إنذار، 0.25 يوم، 0.5 يوم، 1 يوم</b> أو <b>200 جنيه</b>. الموظف بيشوف اللائحة كاملة في صفحته.</p>
  <div class="tbl flat"><table><thead><tr><th>رقم</th><th>التصنيف</th><th>البند</th><th>التفاصيل</th><th>الجزاء بالتكرار</th><th>مفعّل</th><th></th></tr></thead><tbody>
  ${ST.S.policy.map((p) => `<tr><td><input type="text" data-pol="${p.id}" data-f="ref" value="${esc(p.ref)}" style="width:60px" aria-label="رقم"></td>
    <td><input type="text" data-pol="${p.id}" data-f="category" value="${esc(p.category)}" style="width:110px" aria-label="التصنيف"></td>
    <td><input type="text" data-pol="${p.id}" data-f="title" value="${esc(p.title)}" style="width:200px" aria-label="البند"></td>
    <td><input type="text" data-pol="${p.id}" data-f="body" value="${esc(p.body)}" style="width:260px" aria-label="التفاصيل"></td>
    <td><input type="text" data-pol="${p.id}" data-f="steps" value="${esc(p.steps.map(stepText).join("، "))}" style="width:220px" aria-label="الجزاء"></td>
    <td class="num"><input type="checkbox" data-pol="${p.id}" data-f="active"${p.active ? " checked" : ""} aria-label="مفعّل"></td>
    <td><button class="btn danger" data-poldel="${p.id}">حذف</button></td></tr>`).join("") || `<tr><td colspan="7">${empty("file-text", "مفيش بنود لسه", "ضيف أول بند من الفورم اللي تحت.")}</td></tr>`}
  </tbody></table></div>
  <form class="add" id="polForm"><label>رقم البند<input type="text" name="ref"></label><label>التصنيف<input type="text" name="category" placeholder="مواعيد / سلوك / عملاء"></label>
    <label>البند<input type="text" name="title" required></label><label>الجزاء بالتكرار<input type="text" name="steps" placeholder="إنذار، 0.25 يوم، 0.5 يوم"></label>
    <label class="wide">التفاصيل<input type="text" name="body"></label><div><button class="btn primary" type="submit">إضافة بند</button></div></form>
  <form class="add"><label>أقصى جزاءات في الشهر (أيام، 0 = بدون حد)<input type="number" step="0.5" min="0" data-s="maxPenaltyDays" value="${esc(st.maxPenaltyDays ?? 5)}"></label></form></div>

  <div class="card"><h2>موقع المكتب</h2>
  <p class="note">بيُستخدم عشان تسجيل التواجد يبين (داخل المكتب) أو المسافة منه. افتح الصفحة من المكتب واضغط الزرار.</p>
  <div class="row"><span>${o.lat ? `${Number(o.lat).toFixed(5)}, ${Number(o.lng).toFixed(5)} ${mapLink(o.lat, o.lng)}` : "مش متحدد"}</span>
    <label class="row field-inline">نطاق المكتب (متر)<input type="number" min="20" step="10" data-office="radius" value="${esc(o.radius || 150)}" style="width:90px"></label>
    <button class="btn" id="setOffice">استخدم موقعي الحالي</button></div></div>

  <div class="card"><h2>سجل التعديلات</h2><p class="note">كل تعديل في المرتبات والموظفين والجزاءات والصلاحيات واللائحة بيتسجل باسم اللي عمله.</p>
  ${ST.AUDIT ? auditView() : '<div><button class="btn" id="loadAudit">اعرض آخر 200 تعديل</button></div>'}</div>

  <div class="card"><h2>فحص الاتصال</h2><p class="note">لو الأرقام صفر أو فيه حاجة مش ظاهرة، اضغط الزرار وابعت صورة النتيجة.</p><div><button class="btn" id="diag">فحص الاتصال</button></div><div id="diagOut"></div></div>
  <div class="card"><h2>الفرق</h2>
  <p class="note">مدير الفريق بيوافق أو يرفض طلبات فريقه، وبيشوف حضورهم. لازم كمان يكون حسابه عليه دور (مدير فريق) تحت.</p>
  <div class="tbl flat"><table><thead><tr><th>الفريق</th><th>المدير</th><th>عدد الأفراد</th><th></th></tr></thead><tbody>
  ${ST.S.teams.map((t) => `<tr><td><input type="text" data-team="${t.id}" data-f="name" value="${esc(t.name)}" style="width:160px"></td>
    <td><select data-team="${t.id}" data-f="manager">${empOpts(t.manager, "بدون مدير")}</select></td><td class="num">${members(t.id).length}</td>
    <td><button class="btn danger" data-teamdel="${t.id}">حذف</button></td></tr>`).join("")}
  </tbody></table></div>
  <form class="row" id="teamForm"><input type="text" name="name" placeholder="اسم الفريق الجديد" required><button class="btn" type="submit">إضافة فريق</button></form></div>

  ${comBootCard()}
  <div class="card"><h2>المستخدمين والصلاحيات</h2>
  <p class="note">الموظفين اللي ليهم منصب: غيّر صلاحياتهم من (الهيكل الوظيفي) بدوسة على اسمهم، عشان (طبّق) القالب مايمسحش التعديل.</p>
  <p class="note">(شوف شاشته) بيفتحلك البوابة زي ما الشخص ده بيشوفها بالظبط، عرض بس من غير ما تقدر تعدّل حاجة باسمه. أي حد يعمل حساب من صفحة الدخول بيظهر هنا من غير صلاحيات. اربطه بكود الموظف بتاعه، وعلّم الأدوار اللي ليه. الموظف العادي مش محتاج أي دور: بيبعت طلباته ويشوف حضوره بس.</p>
  <div class="tbl flat"><table><thead><tr><th>الإيميل</th><th>الاسم</th><th>كود الموظف</th>${ROLES.map(([, l]) => `<th>${l}</th>`).join("")}<th></th></tr></thead><tbody>
  ${ST.S.users.map((u) => `<tr class="${!u.code && !u.roles.length ? "missing-name" : ""}"><td dir="ltr">${esc(u.email)}</td><td>${esc(u.name)}</td>
    <td><select data-user="${esc(u.id)}" data-f="code">${empOpts(u.code, "غير مربوط")}</select></td>
    ${ROLES.map(([r]) => `<td class="num"><input type="checkbox" data-user="${esc(u.id)}" data-role="${r}"${u.roles.includes(r) ? " checked" : ""}${u.id === ST.ME.id && r === "admin" ? " disabled" : ""} aria-label="${r}"></td>`).join("")}
    <td><div class="row nowrap">${u.id !== ST.ME.id && (u.code || u.roles.length) ? `<button class="btn" data-viewas="${esc(u.id)}">${icon("eye")}شوف شاشته</button>` : ""}${u.id !== ST.ME.id && u.email ? `<button class="btn" data-userreset="${esc(u.id)}" title="يبعت رابط تغيير الباسورد على إيميله">${icon("key")}رابط باسورد</button>` : ""}${u.id !== ST.ME.id && u.code ? `<button class="btn" data-userrelease="${esc(u.id)}" title="حساب جديد بإيميل تاني">${icon("refresh")}حساب جديد</button>` : ""}${u.id === ST.ME.id ? '<span class="note">انت</span>' : `<button class="btn danger" data-userdel="${esc(u.id)}">حذف</button>`}</div></td></tr>`).join("")}
  </tbody></table></div></div>

  <div class="card"><h2>المواعيد والقواعد</h2><form class="add">
    <label>ميعاد الحضور<input type="time" data-s="in" value="${esc(st.in)}"></label><label>ميعاد الانصراف<input type="time" data-s="out" value="${esc(st.out)}"></label>
    <label>عدد الأيام لحساب سعر اليوم<input type="number" data-s="workDays" value="${esc(st.workDays)}"></label>
    <label>خصم البصمة الناقصة (يوم)<input type="number" step="0.25" data-s="missDed" value="${esc(st.missDed)}"></label>
    <label>خصم الغياب بدون إذن (يوم)<input type="number" step="0.25" data-s="absDed" value="${esc(st.absDed)}"></label>
    <label class="row" for="sOffAbs"><input id="sOffAbs" type="checkbox" data-sflag="offAbsOn"${st.offAbsOn !== false ? " checked" : ""}> تخصم الإجازة الأسبوعية/الرسمية لو غياب قبلها ويوم بعدها</label>
    <label>رصيد الأذونات الشهري (ساعات)<input type="number" step="0.5" data-s="permAllowH" value="${esc(st.permAllowH)}"></label>
    <label>وحدة خصم الإذن (دقيقة)<input type="number" step="15" min="0" data-s="permUnit" value="${esc(st.permUnit)}"></label></form>
  <div class="row"><span class="note">الإجازة الأسبوعية:</span>${DAYS.map((d, i) => `<label class="row" style="gap:4px"><input type="checkbox" data-wk="${i}"${st.weekend.includes(i) ? " checked" : ""}>${d}</label>`).join("")}</div></div>
  ${breakSettingsCard()}
  <div class="tiers">${tierT("lateTiers", "شرائح خصم التأخير")}${tierT("earlyTiers", "شرائح خصم الانصراف المبكر")}
  <div class="card"><h2>الإجازات الرسمية</h2>${(st.holidays || []).slice().sort().map((h) => `<div class="row"><span>${h.split("-").reverse().join("/")}</span><button class="btn danger" data-hdel="${h}">حذف</button></div>`).join("")}
    <div class="row"><input type="date" id="hNew" aria-label="تاريخ الإجازة الرسمية الجديدة"><button class="btn" id="hAdd">${icon("plus")}إضافة</button></div></div></div>`;
}

const SITE = location.origin + location.pathname;
const inviteText = (i) => `أهلاً ${nameOf(i.code)}،
مرحبًا بيك في Everest Eco System، بوابة موظفي Everest Real Estate: حضورك ومرتبك وطلباتك ومهامك في مكان واحد.

إزاي تفعّل حسابك:
1) افتح الرابط ده: ${SITE}
2) اختار (حساب جديد)، اكتب إيميلك وباسورد 8 حروف على الأقل، واكتبه تاني للتأكيد.
3) اكتب كود التفعيل ده: ${i.token}

الكود بيشتغل مرة واحدة ولمدة 14 يوم، ومتبعتهوش لحد.
فريق الموارد البشرية - Everest Real Estate`;

const TBL_AR = { employees: "الموظفين", employee_pay: "الرواتب", payroll: "كشف المرتبات", overrides: "تعديل خصم", actions: "جزاءات ومنح", policy_items: "اللائحة", app_users: "الصلاحيات", settings: "الإعدادات", teams: "الفرق", invites: "أكواد التفعيل" };
const OP_AR = { INSERT: "إضافة", UPDATE: "تعديل", DELETE: "حذف" };
function auditView() {
  const who = (id) => ST.S.users.find((u) => u.id === id)?.email || (id ? id.slice(0, 8) : "النظام");
  const diff = (a) => {
    if (a.op !== "UPDATE") { const r = a.new || a.old || {}; return esc(r.code || r.name || r.title || r.email || ""); }
    return Object.keys(a.new || {}).filter((k) => JSON.stringify(a.old?.[k]) !== JSON.stringify(a.new[k]) && k !== "token_hash")
      .map((k) => `${esc(k)}: ${esc(JSON.stringify(a.old?.[k] ?? "")).slice(0, 40)} ← ${esc(JSON.stringify(a.new[k] ?? "")).slice(0, 40)}`).join("<br>");
  };
  return `<div class="tbl flat" style="max-height:420px"><table><thead><tr><th>الوقت</th><th>مين</th><th>الجدول</th><th>العملية</th><th>الكود</th><th>التغيير</th></tr></thead><tbody>
  ${ST.AUDIT.map((a) => `<tr><td>${fmtTs(a.at)}</td><td dir="ltr">${esc(who(a.actor))}</td><td>${TBL_AR[a.tbl] || esc(a.tbl)}</td><td>${OP_AR[a.op] || a.op}</td><td>${esc((a.new || a.old || {}).code || (a.new || a.old || {}).employee_code || "")}</td><td class="wrap">${diff(a)}</td></tr>`).join("")}
  </tbody></table></div>`;
}
