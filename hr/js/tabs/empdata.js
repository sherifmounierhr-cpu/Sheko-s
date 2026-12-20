// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { ST } from "../state.js";
import { N0, empBy, empName, esc, icon, opts, today } from "../core.js";
import { empOpts, empty, fmtDate } from "./common.js";

function newStaffCard() {
  if (ST.NEWSTAFF === null) return "";
  if (!ST.NEWSTAFF.length) return `<div class="card"><h2>${icon("fingerprint")}موظفين جدد على جهاز البصمة</h2><p class="note">مفيش موظف جديد محتاج استكمال دلوقتي.</p></div>`;
  const miss = (x) => [!x.has_employee ? "لسه مش موظف" : "", x.has_employee && !x.has_name ? "الاسم" : "", !x.has_salary ? "المرتب" : "", !x.has_phone ? "الموبايل" : "", x.has_employee && !x.has_religion ? "الديانة" : "",
    x.has_employee && x.experience !== "experienced" && !x.has_training ? "الخبرة أو التدريب" : ""].filter(Boolean).map((t) => `<span class="pill p-warn">${t}</span>`).join(" ");
  const rows = ST.NEWSTAFF.map((x) => `<tr><td>${esc(x.code)}</td><td>${esc(x.has_name ? x.name : "-")}</td><td>${fmtDate(String(x.first_seen).slice(0, 10))}</td><td>${miss(x)}</td>
    <td><div class="row nowrap">${ST.R.admin ? `<button type="button" class="btn sm primary" data-ns="${esc(x.code)}">${icon("pencil")}استكمال</button>` : ""}<button type="button" class="btn sm" data-nsx="${esc(x.code)}">تجاهل</button></div></td></tr>`).join("");
  return `<div class="card"><h2>${icon("fingerprint")}موظفين جدد على جهاز البصمة <span class="pill p-warn">${ST.NEWSTAFF.length}</span></h2>
    <p class="note">النظام اكتشف أكواد جديدة على الجهاز. ${ST.R.admin ? "دوس (استكمال) وكمّل الاسم والمرتب والموبايل، ولو مفيش خبرة حدد مدة التدريب، وبعدها ابعتله رابط التسجيل على واتساب." : "الأدمن هو اللي بيكمّل المرتب ومدة التدريب. تقدر تسجل الموبايل والبيانات الشخصية من الجدول اللي تحت."} (كود مش موظف؟ دوس تجاهل.)</p>
    <div class="tbl flat"><table><thead><tr><th>الكود</th><th>الاسم</th><th>ظهر على الجهاز</th><th>الناقص</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}
// Codes that punch regularly on the device but belong to nobody yet (neon/028_unknown_punches.sql).
// Completing one reuses the same panel as the new-staff list (data-ns).
function unknownCard() {
  if (ST.UNKNOWN === null) return "";
  const seen = new Set((ST.NEWSTAFF || []).map((x) => x.code));
  const all = ST.UNKNOWN.filter((x) => !seen.has(x.code)), live = all.filter((x) => !x.ignored), hid = all.length - live.length;
  const head = `<h2>${icon("fingerprint")}بصمات متكررة لأكواد مش متسجلة${live.length ? ` <span class="pill p-warn">${live.length}</span>` : ""}</h2>`;
  if (!all.length) return `<div class="card">${head}<p class="note">مفيش كود بيبصم بشكل متكرر من غير ما يكون ليه موظف.</p></div>`;
  const day = (t) => fmtDate(String(t).slice(0, 10));
  const row = (x) => `<tr${x.ignored ? ' class="muted"' : ""}><td>${esc(x.code)}</td><td>${x.has_employee ? `<span class="pill p-mute">اسم مؤقت</span>` : `<span class="pill p-warn">مش موظف</span>`}</td>
    <td>${esc(x.days_30)} يوم من آخر 30</td><td>${esc(x.punches)}</td><td>${day(x.first_ts)}</td><td>${day(x.last_ts)}</td>
    <td><div class="row nowrap">${x.ignored ? `<button type="button" class="btn sm" data-nsr="${esc(x.code)}">رجّعه</button>`
      : `${ST.R.admin ? `<button type="button" class="btn sm primary" data-ns="${esc(x.code)}">${icon("pencil")}استكمال</button>` : ""}<button type="button" class="btn sm" data-nsx="${esc(x.code)}">تجاهل</button>`}</div></td></tr>`;
  return `<div class="card">${head}
    <p class="note">أكواد بتبصم في يومين أو أكتر ومفيش موظف مسجل بيها. دوس (استكمال) وسجّل صاحب الكود، أو (تجاهل) لو كود تجربة.${hid ? ` فيه ${hid} متجاهل، ظاهرين تحت لو عايز ترجّعهم.` : ""}</p>
    <div class="tbl flat"><table><thead><tr><th>الكود</th><th>الحالة</th><th>الانتظام</th><th>عدد البصمات</th><th>أول بصمة</th><th>آخر بصمة</th><th></th></tr></thead>
    <tbody>${all.map(row).join("")}</tbody></table></div></div>`;
}
function nsPanel() {
  if (!ST.R.admin || !ST.NSOPEN) return "";
  const code = ST.NSOPEN, row = (ST.NEWSTAFF || []).find((x) => x.code === code), e = empBy(code);
  const name = e?.name?.trim() && !/^موظف [0-9A-Za-z]+$/.test(e.name.trim()) ? e.name.trim() : "";
  const fresh = (e?.experience || row?.experience) === "fresh";
  const since = row ? String(row.first_seen).slice(0, 10) : today();
  const wa = ST.NSWA?.code === code ? `<div class="banner ok">${icon("check")}<span class="spacer">الرسالة جاهزة. دوس (افتح واتساب) وابعتها بنفسك.</span>
    <a class="btn primary" href="${esc(ST.NSWA.url)}" target="_blank" rel="noopener">${icon("external-link")}افتح واتساب</a><button type="button" class="btn" data-nscopy>${icon("copy")}نسخ الرسالة</button></div>` : "";
  return `<section class="card" id="nsPanel" aria-label="استكمال بيانات ${esc(code)}"><h2>${icon("user-check")}استكمال بيانات ${esc(name || code)} <span class="note">(${esc(code)})</span></h2>
    <form class="add" id="nsForm" data-code="${esc(code)}" autocomplete="off">
      <label>الاسم<input type="text" name="name" required value="${esc(name)}"></label>
      <label>الوظيفة<input type="text" name="job" value="${esc(e?.job || "")}"></label>
      <label>الفريق<select name="teamId">${opts(ST.S.teams.map((t) => [t.id, t.name]), e?.teamId ?? "", "بدون فريق")}</select></label>
      <label>تاريخ التعيين<input type="date" name="hireDate" value="${esc(e?.hireDate || since)}"></label>
      <label>المرتب<input type="number" name="salary" min="0" step="50" placeholder="${row?.has_salary ? "متسجل" : ""}"></label>
      <label>طريقة الصرف<select name="pay">${opts([["bank", "بنك"], ["cash", "نقدي"]], e?.pay || "bank")}</select></label>
      <label>رقم الموبايل<input type="tel" name="phone" inputmode="tel" placeholder="01012345678"></label>
      <fieldset class="wide choice"><legend>عنده خبرة في المبيعات العقارية؟</legend>
        <label><input type="radio" name="experience" value="experienced" required${(e?.experience || row?.experience) === "experienced" ? " checked" : ""}> أيوة، خبرة</label>
        <label><input type="radio" name="experience" value="fresh"${fresh ? " checked" : ""}> لأ، بدون خبرة (يدخل فترة تدريب)</label></fieldset>
      <fieldset class="wide meetbox" id="nsTrainBox"${fresh && !row?.has_training ? "" : " hidden disabled"}><legend>فترة التدريب</legend><div class="add">
        <label>مدة التدريب (يوم)<input type="number" name="days" min="7" max="180" value="${esc(N0(ST.E.st.trainDays) || 30)}" required></label>
        <label>استبيان متابعة كل (يوم)<input type="number" name="every" min="3" max="31" value="${esc(N0(ST.E.st.trainEvery) || 7)}" required></label>
        <label>المدرب<select name="mentor">${empOpts("", "من غير مدرب", ST.S.employees.filter((x) => x.active !== false && x.code !== code))}</select></label>
        <label class="wide">هدف التدريب<input type="text" name="goals" maxlength="300" placeholder="مثال: يحفظ مشاريع الساحل ويقفل أول حجز"></label></div></fieldset>
      <div><button class="btn primary" type="submit">حفظ البيانات</button> <button type="button" class="btn" data-nsclose>إغلاق</button></div></form>
    <div class="row"><button type="button" class="btn" data-nswa="${esc(code)}">${icon("phone")}جهّز رسالة واتساب برابط التسجيل</button>
      <span class="note">بعد ما تحفظ الموبايل. الكود بيتعمل جديد في كل مرة.</span></div>${wa}</section>`;
}
function profPanel() {
  if (!ST.PROFSEL || !ST.PROFV) return "";
  const p = ST.PROFV, e = empBy(ST.PROFSEL), name = e ? empName(e) : ST.PROFSEL;
  const shot = (kind, label, has_) => {
    const k = `${ST.PROFSEL}|${kind}`;
    if (!has_) return `<span class="note">${label}: مش متسجلة</span>`;
    return ST.PROFIMG[k] ? `<figure class="prof-fig"><img class="prof-img" alt="${label}" src="data:image/jpeg;base64,${ST.PROFIMG[k]}"><figcaption>${label}</figcaption></figure>`
      : `<button type="button" class="btn sm" data-pimg="${esc(k)}">${icon("eye")}${label}</button>`;
  };
  return `<section class="card" aria-label="بيانات ${esc(name)}"><h2>${esc(name)} <span class="note">(${esc(ST.PROFSEL)})</span></h2>
    <table class="kv"><tbody><tr><th>الموبايل</th><td dir="ltr">${esc(p.phone || "-")}</td></tr><tr><th>الرقم القومي</th><td dir="ltr">${esc(p.national_id || "-")}</td></tr>
    <tr><th>تاريخ الميلاد</th><td>${p.birth_date ? esc(String(p.birth_date).slice(0, 10).split("-").reverse().join("/")) : "-"}</td></tr>
    <tr><th>الديانة (من صورة البطاقة)</th><td><select data-religion="${esc(ST.PROFSEL)}" aria-label="الديانة">${opts([["muslim", "مسلم"], ["christian", "مسيحي"], ["other", "غير ذلك"]], p.religion || "", "لسه ما اتحددتش")}</select></td></tr><tr><th>موافقة الموظف على تسجيل بياناته</th><td>${p.consented ? "موافق" : "لسه"}</td></tr></tbody></table>
    <div class="row">${shot("photo", "الصورة الشخصية", p.has_photo)}${shot("id_front", "البطاقة (الوش)", p.has_id_front)}${shot("id_back", "البطاقة (الضهر)", p.has_id_back)}</div>
    <form id="profAdminForm" data-code="${esc(ST.PROFSEL)}" autocomplete="off"><h3>تسجيل أو تعديل</h3><p class="note">اللي تسيبه فاضي بيفضل زي ما هو.</p>
      <div class="grid-form">
        <label for="paPhone">الموبايل</label><input id="paPhone" type="tel" name="phone" inputmode="tel" placeholder="01012345678">
        <label for="paNid">الرقم القومي</label><input id="paNid" type="text" name="nid" inputmode="numeric" maxlength="14">
        <label for="paBirth">تاريخ الميلاد (لو مفيش رقم قومي)</label><input id="paBirth" type="date" name="birth">
        <label for="paPhoto">الصورة الشخصية</label><input id="paPhoto" type="file" name="photo" accept="image/*">
        <label for="paFront">البطاقة (الوش)</label><input id="paFront" type="file" name="front" accept="image/*">
        <label for="paBack">البطاقة (الضهر)</label><input id="paBack" type="file" name="back" accept="image/*">
      </div>
      <div class="row"><button type="submit" class="btn primary">حفظ</button></div><p class="note" id="profAdminMsg" role="status"></p></form></section>`;
}
export function empdata() {
  const staff = newStaffCard() + unknownCard() + nsPanel();
  if (ST.PSTAT === null) return staff + empty("lock", "الصفحة دي لسه مش جاهزة", "شغّل neon/024_employee_data.sql في Neon الأول، وبعدين حدّث الصفحة.");
  const ok = (b) => (b ? '<span class="pill p-ok">متسجل</span>' : '<span class="pill p-mute">ناقص</span>');
  const done = ST.PSTAT.filter((x) => x.has_phone && x.has_nid && x.has_birth && x.has_photo && x.has_id && x.has_religion).length;
  const rows = ST.PSTAT.map((x) => `<tr${ST.PROFSEL === x.code ? ' class="dirty"' : ""}><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td>${ok(x.has_phone)}</td><td>${ok(x.has_nid)}</td><td>${ok(x.has_birth)}</td><td>${ok(x.has_religion)}</td><td>${ok(x.has_photo)}</td><td>${ok(x.has_id)}</td>
    <td><button type="button" class="btn sm" data-pf="${esc(x.code)}">${icon("pencil")}فتح</button></td></tr>`).join("");
  return `${staff}<p class="note">${done} من ${ST.PSTAT.length} موظف كملوا بياناتهم. الرقم القومي وصور البطاقات بتتشاف من الصفحة دي بس، وكل مرة حد يفتح صورة بطاقة بتتسجل.</p>
    <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الموبايل</th><th>الرقم القومي</th><th>تاريخ الميلاد</th><th>الديانة</th><th>الصورة الشخصية</th><th>صورة البطاقة</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>${profPanel()}`;
}
