import{h as w,j as x,k as g,m as S,p as b}from"./chunk-GCF5KDM6.js";import{B as m,D as r,E as e,G as E,I as k,K as T,M as u,O,fa as _,r as h,v as y,w as v,x as f,z as a}from"./chunk-5A5SFAI4.js";import"./chunk-6XFYYAH6.js";function D(){let[d,s,l]=k().split("-").map(Number),[i,c]=f(a.E.st);return y(d,s,l,i,c)}function j(){if(a.PUSHST===null)return'<p class="note">تنبيهات الموبايل: شغّل neon/027_push.sql في Neon عشان تتفعل.</p>';let d=a.PUSHST.last_run?Math.max(0,Math.round((Date.now()-new Date(a.PUSHST.last_run))/6e4)):null;return`<p class="note">تنبيهات الموبايل: ${d==null?"المرسل لسه ما اشتغلش":d<=3?"المرسل شغال دلوقتي":`آخر تشغيل للمرسل من ${d} دقيقة`}. ${a.PUSHST.devices} جهاز عند ${a.PUSHST.people} موظف، واتبعت النهارده ${a.PUSHST.sent_today} تنبيه.</p>`}function N(){let d=(a.BRK||[]).map(s=>`<tr><td>${e(s.team)}</td><td class="num">${s.members}</td>
    <td><input type="time" data-bstart="${s.team_id}" value="${e(s.start_time||"")}" aria-label="بداية بريك ${e(s.team)}"></td>
    <td><input type="time" data-bend="${s.team_id}" value="${e(s.end_time||"")}" aria-label="نهاية بريك ${e(s.team)}"></td>
    <td><div class="row nowrap"><button type="button" class="btn sm primary" data-bsave="${s.team_id}">حفظ</button>${s.start_time?`<button type="button" class="btn sm" data-bclear="${s.team_id}">مسح</button>`:""}</div></td></tr>`).join("");return`<div class="card"><h2>${r("clock")}البريك والصلاة</h2>
    <p class="note">البريك لكل فريق في وقت مختلف عشان الزحمة تتوزع. كل موظف بيشوف بريك فريقه في صفحته، وبيتنبه في بدايته ونهايته. مفيش تنبيه في الإجازات الأسبوعية والرسمية.</p>
    <form class="add">
      <label class="row" for="sBreakOn"><input id="sBreakOn" type="checkbox" data-sflag="breakOn"${a.E.st.breakOn!==!1?" checked":""}> تفعيل تنبيه البريك</label>
      <label>مدة البريك الافتراضية (دقيقة)<input type="number" min="5" max="180" step="5" data-s="breakMin" value="${e(a.E.st.breakMin)}"></label>
      <label>تنبيه قبل نهاية البريك بـ (دقيقة، 0 = من غير)<input type="number" min="0" max="30" step="1" data-s="breakWarn" value="${e(a.E.st.breakWarn)}"></label>
      <label class="row" for="sPrayerOn"><input id="sPrayerOn" type="checkbox" data-sflag="prayerOn"${a.E.st.prayerOn!==!1?" checked":""}> تفعيل تذكير الصلاة</label>
      <label>مدة الصلاة (دقيقة)<input type="number" min="5" max="60" step="5" data-s="prayerMin" value="${e(a.E.st.prayerMin)}"></label></form>
    <p class="note">تذكير الصلاة بيوصل للموظفين المسلمين (الديانة بتتحدد من صفحة بيانات الموظفين) في الظهر والعصر والمغرب، لو الصلاة جوه ساعات شغل الموظف. المواعيد بتتحسب على موقع المكتب${a.E.st.office?.lat?"":" (لسه مش متسجل، فبنستخدم الإسكندرية: سجّله من نطاق المكتب)"}.
      مواعيد النهارده: ${(()=>{let s=D();return["dhuhr","asr","maghrib"].map(l=>`<span>${v[l]} <b class="tabnum">${E(s[l])}</b></span>`).join(" · ")})()}</p>
    ${a.BRK===null?'<p class="note">شغّل neon/026_break_prayer.sql في Neon الأول عشان تحدد بريك الفرق.</p>':`<div class="tbl flat"><table><thead><tr><th>الفريق</th><th>عدد الأفراد</th><th>بداية البريك</th><th>نهاية البريك</th><th></th></tr></thead><tbody>${d}</tbody></table></div>`}
    ${j()}</div>`}function I(){if(!a.R.admin||a.VIEW||a.S.users.some(s=>s.roles.includes("commissions")))return"";let d=a.S.users.filter(s=>s.id!==a.ME.id&&s.code);return`<div class="card"><h2>${r("lock")}مسؤول العمولات</h2>
    <p class="note">العمولات مقفولة على الكل، حتى على مدير النظام. اختار مرة واحدة مين هيبقى مسؤول العمولات (المحاسب مثلا). بعد كده هو بس اللي يدي الصلاحية لغيره، ومش هتقدر تشوف العمولات ولا تغيّر ده من هنا.</p>
    <form class="row" id="comBootForm"><select name="user" required aria-label="مسؤول العمولات">${O(d.map(s=>[s.id,`${u(s.code)||s.name} (${s.email})`]),"","اختار الموظف")}</select><button class="btn primary" type="submit">اعتمد</button></form></div>`}function Q(){let d=a.E.st,s=(t,n)=>`<div class="card"><h2>${n}</h2><table><thead><tr><th>من (دقيقة)</th><th>الخصم (يوم)</th><th></th></tr></thead><tbody>
    ${d[t].map(($,p)=>`<tr><td><input type="number" min="0" class="w-sm" data-tier="${t}" data-i="${p}" data-j="0" value="${e($[0])}" aria-label="${n}: الشريحة ${p+1} من دقيقة"></td><td><input type="number" step="0.25" min="0" class="w-sm" data-tier="${t}" data-i="${p}" data-j="1" value="${e($[1])}" aria-label="${n}: الشريحة ${p+1} الخصم بالأيام"></td><td>${p?`<button class="btn danger sm" data-tdel="${t}" data-i="${p}">حذف</button>`:""}</td></tr>`).join("")}
    </tbody></table><div><button class="btn" data-tadd="${t}">إضافة شريحة</button></div></div>`,l=t=>a.S.employees.filter(n=>String(n.teamId)===String(t)),i=new Set(a.S.users.map(t=>t.code).filter(Boolean)),c=t=>a.S.invites.find(n=>n.code===t&&!n.usedAt&&Date.parse(n.expiresAt)>Date.now()),o=d.office||{};return`
  <div class="card"><h2>دخول الموظفين</h2>
  <p class="note">${i.size} من ${a.S.employees.filter(t=>t.active!==!1).length} موظف ليهم حساب. اعمل كود تفعيل للموظف وابعتهوله واتساب: يعمل حساب بإيميله، وبعدين يكتب الكود فيتربط بنفسه. الكود بيشتغل مرة واحدة ولمدة 14 يوم.</p>
  <form class="add" id="invForm">
    <label>الموظف<select name="code" required>${b("","اختار",a.S.employees.filter(t=>t.active!==!1&&!i.has(t.code)))}</select></label>
    ${m.filter(([t])=>t!=="admin").map(([t,n])=>`<label class="row" style="flex-direction:row;gap:6px;align-self:center"><input type="checkbox" name="role_${t}"> ${n}</label>`).join("")}
    <div><button class="btn primary" type="submit">اعمل كود تفعيل</button></div></form>
  ${a.INVITE?`<div class="card" style="background:var(--ok-soft)"><b>كود ${e(u(a.INVITE.code))}: <span dir="ltr" style="font-size:20px;letter-spacing:2px">${e(a.INVITE.token)}</span></b>
    <textarea id="invMsg" rows="6" readonly style="width:100%">${e(A(a.INVITE))}</textarea>
    <div class="row"><button class="btn" id="invCopy">نسخ الرسالة</button><a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(A(a.INVITE))}">إرسال واتساب</a></div></div>`:""}
  <details><summary>الموظفين اللي لسه ملهمش حساب (${a.S.employees.filter(t=>t.active!==!1&&!i.has(t.code)).length})</summary>
    <div class="tbl flat"><table><tbody>${a.S.employees.filter(t=>t.active!==!1&&!i.has(t.code)).map(t=>`<tr><td>${e(t.code)}</td><td>${e(T(t))}</td><td>${c(t.code)?`<span class="pill p-warn">اتبعتله كود ينتهي ${x(c(t.code).expiresAt.slice(0,10))}</span>`:'<span class="pill p-mute">مفيش كود</span>'}</td></tr>`).join("")}</tbody></table></div></details></div>

  <div class="card"><h2>لائحة الشركة</h2>
  <p class="note">كل بند ليه جزاء حسب عدد مرات تكراره في نفس الشهر. اكتب الجزاءات بالترتيب مفصولة بفاصلة، مثال: <b>إنذار، 0.25 يوم، 0.5 يوم، 1 يوم</b> أو <b>200 جنيه</b>. الموظف بيشوف اللائحة كاملة في صفحته.</p>
  <div class="tbl flat"><table><thead><tr><th>رقم</th><th>التصنيف</th><th>البند</th><th>التفاصيل</th><th>الجزاء بالتكرار</th><th>مفعّل</th><th></th></tr></thead><tbody>
  ${a.S.policy.map(t=>`<tr><td><input type="text" data-pol="${t.id}" data-f="ref" value="${e(t.ref)}" style="width:60px" aria-label="رقم"></td>
    <td><input type="text" data-pol="${t.id}" data-f="category" value="${e(t.category)}" style="width:110px" aria-label="التصنيف"></td>
    <td><input type="text" data-pol="${t.id}" data-f="title" value="${e(t.title)}" style="width:200px" aria-label="البند"></td>
    <td><input type="text" data-pol="${t.id}" data-f="body" value="${e(t.body)}" style="width:260px" aria-label="التفاصيل"></td>
    <td><input type="text" data-pol="${t.id}" data-f="steps" value="${e(t.steps.map(_).join("، "))}" style="width:220px" aria-label="الجزاء"></td>
    <td class="num"><input type="checkbox" data-pol="${t.id}" data-f="active"${t.active?" checked":""} aria-label="مفعّل"></td>
    <td><button class="btn danger" data-poldel="${t.id}">حذف</button></td></tr>`).join("")||`<tr><td colspan="7">${w("file-text","مفيش بنود لسه","ضيف أول بند من الفورم اللي تحت.")}</td></tr>`}
  </tbody></table></div>
  <form class="add" id="polForm"><label>رقم البند<input type="text" name="ref"></label><label>التصنيف<input type="text" name="category" placeholder="مواعيد / سلوك / عملاء"></label>
    <label>البند<input type="text" name="title" required></label><label>الجزاء بالتكرار<input type="text" name="steps" placeholder="إنذار، 0.25 يوم، 0.5 يوم"></label>
    <label class="wide">التفاصيل<input type="text" name="body"></label><div><button class="btn primary" type="submit">إضافة بند</button></div></form>
  <form class="add"><label>أقصى جزاءات في الشهر (أيام، 0 = بدون حد)<input type="number" step="0.5" min="0" data-s="maxPenaltyDays" value="${e(d.maxPenaltyDays??5)}"></label></form></div>

  <div class="card"><h2>موقع المكتب</h2>
  <p class="note">بيُستخدم عشان تسجيل التواجد يبين (داخل المكتب) أو المسافة منه. افتح الصفحة من المكتب واضغط الزرار.</p>
  <div class="row"><span>${o.lat?`${Number(o.lat).toFixed(5)}, ${Number(o.lng).toFixed(5)} ${g(o.lat,o.lng)}`:"مش متحدد"}</span>
    <label class="row field-inline">نطاق المكتب (متر)<input type="number" min="20" step="10" data-office="radius" value="${e(o.radius||150)}" style="width:90px"></label>
    <button class="btn" id="setOffice">استخدم موقعي الحالي</button></div></div>

  <div class="card"><h2>سجل التعديلات</h2><p class="note">كل تعديل في المرتبات والموظفين والجزاءات والصلاحيات واللائحة بيتسجل باسم اللي عمله.</p>
  ${a.AUDIT?R():'<div><button class="btn" id="loadAudit">اعرض آخر 200 تعديل</button></div>'}</div>

  <div class="card"><h2>فحص الاتصال</h2><p class="note">لو الأرقام صفر أو فيه حاجة مش ظاهرة، اضغط الزرار وابعت صورة النتيجة.</p><div><button class="btn" id="diag">فحص الاتصال</button></div><div id="diagOut"></div></div>
  <div class="card"><h2>الفرق</h2>
  <p class="note">مدير الفريق بيوافق أو يرفض طلبات فريقه، وبيشوف حضورهم. لازم كمان يكون حسابه عليه دور (مدير فريق) تحت.</p>
  <div class="tbl flat"><table><thead><tr><th>الفريق</th><th>المدير</th><th>عدد الأفراد</th><th></th></tr></thead><tbody>
  ${a.S.teams.map(t=>`<tr><td><input type="text" data-team="${t.id}" data-f="name" value="${e(t.name)}" style="width:160px"></td>
    <td><select data-team="${t.id}" data-f="manager">${b(t.manager,"بدون مدير")}</select></td><td class="num">${l(t.id).length}</td>
    <td><button class="btn danger" data-teamdel="${t.id}">حذف</button></td></tr>`).join("")}
  </tbody></table></div>
  <form class="row" id="teamForm"><input type="text" name="name" placeholder="اسم الفريق الجديد" required><button class="btn" type="submit">إضافة فريق</button></form></div>

  ${I()}
  <div class="card"><h2>المستخدمين والصلاحيات</h2>
  <p class="note">الموظفين اللي ليهم منصب: غيّر صلاحياتهم من (الهيكل الوظيفي) بدوسة على اسمهم، عشان (طبّق) القالب مايمسحش التعديل.</p>
  <p class="note">(شوف شاشته) بيفتحلك البوابة زي ما الشخص ده بيشوفها بالظبط، عرض بس من غير ما تقدر تعدّل حاجة باسمه. أي حد يعمل حساب من صفحة الدخول بيظهر هنا من غير صلاحيات. اربطه بكود الموظف بتاعه، وعلّم الأدوار اللي ليه. الموظف العادي مش محتاج أي دور: بيبعت طلباته ويشوف حضوره بس.</p>
  <div class="tbl flat"><table><thead><tr><th>الإيميل</th><th>الاسم</th><th>كود الموظف</th>${m.map(([,t])=>`<th>${t}</th>`).join("")}<th></th></tr></thead><tbody>
  ${a.S.users.map(t=>`<tr class="${!t.code&&!t.roles.length?"missing-name":""}"><td dir="ltr">${e(t.email)}</td><td>${e(t.name)}</td>
    <td><select data-user="${e(t.id)}" data-f="code">${b(t.code,"غير مربوط")}</select></td>
    ${m.map(([n])=>`<td class="num"><input type="checkbox" data-user="${e(t.id)}" data-role="${n}"${t.roles.includes(n)?" checked":""}${t.id===a.ME.id&&n==="admin"?" disabled":""} aria-label="${n}"></td>`).join("")}
    <td><div class="row nowrap">${t.id!==a.ME.id&&(t.code||t.roles.length)?`<button class="btn" data-viewas="${e(t.id)}">${r("eye")}شوف شاشته</button>`:""}${t.id!==a.ME.id&&t.email?`<button class="btn" data-userreset="${e(t.id)}" title="يبعت رابط تغيير الباسورد على إيميله">${r("key")}رابط باسورد</button>`:""}${t.id!==a.ME.id&&t.code?`<button class="btn" data-userrelease="${e(t.id)}" title="حساب جديد بإيميل تاني">${r("refresh")}حساب جديد</button>`:""}${t.id===a.ME.id?'<span class="note">انت</span>':`<button class="btn danger" data-userdel="${e(t.id)}">حذف</button>`}</div></td></tr>`).join("")}
  </tbody></table></div></div>

  <div class="card"><h2>المواعيد والقواعد</h2><form class="add">
    <label>ميعاد الحضور<input type="time" data-s="in" value="${e(d.in)}"></label><label>ميعاد الانصراف<input type="time" data-s="out" value="${e(d.out)}"></label>
    <label>عدد الأيام لحساب سعر اليوم<input type="number" data-s="workDays" value="${e(d.workDays)}"></label>
    <label>خصم البصمة الناقصة (يوم)<input type="number" step="0.25" data-s="missDed" value="${e(d.missDed)}"></label>
    <label>خصم الغياب بدون إذن (يوم)<input type="number" step="0.25" data-s="absDed" value="${e(d.absDed)}"></label>
    <label class="row" for="sOffAbs"><input id="sOffAbs" type="checkbox" data-sflag="offAbsOn"${d.offAbsOn!==!1?" checked":""}> تخصم الإجازة الأسبوعية/الرسمية لو غياب قبلها ويوم بعدها</label>
    <label>رصيد الأذونات الشهري (ساعات)<input type="number" step="0.5" data-s="permAllowH" value="${e(d.permAllowH)}"></label>
    <label>وحدة خصم الإذن (دقيقة)<input type="number" step="15" min="0" data-s="permUnit" value="${e(d.permUnit)}"></label></form>
  <div class="row"><span class="note">الإجازة الأسبوعية:</span>${h.map((t,n)=>`<label class="row" style="gap:4px"><input type="checkbox" data-wk="${n}"${d.weekend.includes(n)?" checked":""}>${t}</label>`).join("")}</div></div>
  ${N()}
  <div class="tiers">${s("lateTiers","شرائح خصم التأخير")}${s("earlyTiers","شرائح خصم الانصراف المبكر")}
  <div class="card"><h2>الإجازات الرسمية</h2>${(d.holidays||[]).slice().sort().map(t=>`<div class="row"><span>${t.split("-").reverse().join("/")}</span><button class="btn danger" data-hdel="${t}">حذف</button></div>`).join("")}
    <div class="row"><input type="date" id="hNew" aria-label="تاريخ الإجازة الرسمية الجديدة"><button class="btn" id="hAdd">${r("plus")}إضافة</button></div></div></div>`}var M=location.origin+location.pathname,A=d=>`أهلاً ${u(d.code)}،
مرحبًا بيك في Everest Eco System، بوابة موظفي Everest Real Estate: حضورك ومرتبك وطلباتك ومهامك في مكان واحد.

إزاي تفعّل حسابك:
1) افتح الرابط ده: ${M}
2) اختار (حساب جديد)، اكتب إيميلك وباسورد 8 حروف على الأقل، واكتبه تاني للتأكيد.
3) اكتب كود التفعيل ده: ${d.token}

الكود بيشتغل مرة واحدة ولمدة 14 يوم، ومتبعتهوش لحد.
فريق الموارد البشرية - Everest Real Estate`,P={employees:"الموظفين",employee_pay:"الرواتب",payroll:"كشف المرتبات",overrides:"تعديل خصم",actions:"جزاءات ومنح",policy_items:"اللائحة",app_users:"الصلاحيات",settings:"الإعدادات",teams:"الفرق",invites:"أكواد التفعيل"},U={INSERT:"إضافة",UPDATE:"تعديل",DELETE:"حذف"};function R(){let d=l=>a.S.users.find(i=>i.id===l)?.email||(l?l.slice(0,8):"النظام"),s=l=>{if(l.op!=="UPDATE"){let i=l.new||l.old||{};return e(i.code||i.name||i.title||i.email||"")}return Object.keys(l.new||{}).filter(i=>JSON.stringify(l.old?.[i])!==JSON.stringify(l.new[i])&&i!=="token_hash").map(i=>`${e(i)}: ${e(JSON.stringify(l.old?.[i]??"")).slice(0,40)} ← ${e(JSON.stringify(l.new[i]??"")).slice(0,40)}`).join("<br>")};return`<div class="tbl flat" style="max-height:420px"><table><thead><tr><th>الوقت</th><th>مين</th><th>الجدول</th><th>العملية</th><th>الكود</th><th>التغيير</th></tr></thead><tbody>
  ${a.AUDIT.map(l=>`<tr><td>${S(l.at)}</td><td dir="ltr">${e(d(l.actor))}</td><td>${P[l.tbl]||e(l.tbl)}</td><td>${U[l.op]||l.op}</td><td>${e((l.new||l.old||{}).code||(l.new||l.old||{}).employee_code||"")}</td><td class="wrap">${s(l)}</td></tr>`).join("")}
  </tbody></table></div>`}export{Q as settings};
