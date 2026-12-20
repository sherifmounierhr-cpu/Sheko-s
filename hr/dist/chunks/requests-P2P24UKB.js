import{a as c,b as m,h as b,j as i,p,w as u}from"./chunk-QDCNPZRJ.js";import{D as l,F as o,L as h,N as d,fa as $,o as r,p as n,y as e}from"./chunk-C525LLOY.js";import"./chunk-3N73LPVJ.js";function E(f){let s=e.S.perms.slice().sort((t,a)=>(t.rawStatus==="pending"?0:1)-(a.rawStatus==="pending"?0:1)||a.from.localeCompare(t.from));return e.reqFilter&&(s=s.filter(t=>t.rawStatus===e.reqFilter)),`
  <div class="row"><label class="row field-inline">عرض <select id="reqFilter">${d([["pending","مستني قرار"],["approved","معتمد"],["rejected","مرفوض"]],e.reqFilter,"الكل")}</select></label>
  <p class="note">${e.R.admin?"انت شايف طلبات كل الموظفين.":"انت شايف طلبات فريقك بس. طلباتك انت بيوافق عليها مدير النظام."}</p></div>
  <div class="tbl"><table><thead><tr><th>الموظف</th><th>النوع</th><th>من</th><th>إلى</th><th>الوقت</th><th>المدة</th><th>من الرصيد</th><th>السبب</th><th>الحالة</th><th>القرار</th></tr></thead><tbody>
  ${s.map(t=>{let a=e.E.ledger[t.id];return`<tr><td>${l(h(t.code))}</td><td>${l(t.type)}</td><td>${i(t.from)}</td><td>${t.to?i(t.to):""}</td><td>${t.tFrom?`${o(r(t.tFrom))} - ${o(r(t.tTo))}`:""}</td><td class="num">${n(t.tFrom,t.tTo)||""}</td>
    <td class="num">${a?`${a.charge}${a.over?' <span class="pill p-bad">تجاوز الرصيد</span>':""}`:""}</td><td>${l(t.note)}</td><td>${u(t.status)}</td>
    <td>${$(t)?`<div class="row nowrap"><button class="btn ok" data-decide="${t.id}" data-s="معتمد">موافقة</button><button class="btn danger" data-decide="${t.id}" data-s="مرفوض">رفض</button>${t.rawStatus!=="pending"?`<button class="btn" data-decide="${t.id}" data-s="قيد المراجعة">إرجاع</button>`:""}</div><input type="text" class="plain" style="width:200px" data-dnote="${t.id}" placeholder="ملاحظة للموظف (اختياري)" aria-label="ملاحظة القرار">`:'<span class="note">-</span>'}
    ${t.decisionNote?`<div class="note">${l(t.decisionNote)}</div>`:""}</td></tr>`}).join("")||`<tr><td colspan="10">${b("clipboard-check","مفيش طلبات هنا","غيّر (عرض) لـ (الكل) عشان تشوف الطلبات اللي اتقرر فيها.")}</td></tr>`}
  </tbody></table></div>
  ${e.R.admin?`<div class="card"><h2>تسجيل إذن أو إجازة لموظف (مدير النظام)</h2><form class="add" id="permForm">
    <label>الموظف<select name="code" required>${p("","اختار")}</select></label>
    <label>النوع<select name="type">${d(c)}</select></label>
    <label>من تاريخ<input type="date" name="from" required></label><label>إلى تاريخ<input type="date" name="to"></label>
    <label>من الساعة<input type="time" name="tFrom"></label><label>إلى الساعة<input type="time" name="tTo"></label>
    <label>الحالة<select name="status">${d(m,"معتمد")}</select></label>
    <label class="wide">السبب<input type="text" name="note"></label><div><button class="btn primary" type="submit">إضافة</button></div></form></div>`:""}`}export{E as requests};
