import{b as s,c as i,d as b,h,j as r,k as u,p as $,w as m}from"./chunk-DPRBZLK3.js";import{A as f,E as e,G as o,M as y,O as a,Q as S,s as n,z as l}from"./chunk-BFA62ACV.js";import"./chunk-6XFYYAH6.js";function C(v){let d=l.R.meetings,g=l.S.meetings.filter(t=>t.date.startsWith(v)).sort((t,p)=>(p.date+p.tFrom).localeCompare(t.date+t.tFrom)),c=l.meetPrefill||{};return l.meetPrefill=null,`
  ${d?`<div class="card"><h2>تسجيل اجتماع أو مأمورية</h2>
  <p class="note">الاجتماع المعتمد وقته مش بيتحسب تأخير أو غياب.</p>
  <form class="add" id="meetForm">
    <label>الموظف<select name="code" required>${$(c.code||"","اختار")}</select></label>
    <label>التاريخ<input type="date" name="date" required value="${e(c.date||"")}"></label>
    <label>من<input type="time" name="tFrom" required value="${e(l.E.st.in)}"></label><label>إلى<input type="time" name="tTo" required></label>
    <label>نوع المهمة<select name="kind">${a(f)}</select></label>
    <label>اسم العميل<input type="text" name="client" id="meetClient"></label><label>موبايل العميل<input type="tel" name="phone" dir="ltr"></label>
    <label>المشروع<input type="text" name="project"></label><label>مكان الاجتماع<input type="text" name="place"></label>
    <label>مصدر العميل<select name="source">${a(b,"","-")}</select></label>
    <label>نتيجة الاجتماع<select name="result">${a(i,"","-")}</select></label>
    <label>ميعاد المتابعة<input type="date" name="follow"></label>
    <label>الحالة<select name="status">${a(s,"معتمد")}</select></label>
    <label class="wide">ملاحظات<input type="text" name="note"></label>
    <div><button class="btn primary" type="submit">إضافة الاجتماع</button></div></form></div>`:'<p class="note">انت شايف اجتماعات فريقك. التسجيل لمستخدم الاجتماعات.</p>'}
  ${l.S.meetings.some(t=>t.rawStatus==="pending"&&S(t))?'<div class="banner">فيه اجتماعات سجلها الموظفين من الموقع مستنية اعتماد. <button class="btn" data-go="live">راجعها</button></div>':""}
  <div class="tbl"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>الوقت</th><th>النوع</th><th>العميل</th><th>الموبايل</th><th>المشروع</th><th>المكان</th><th>المصدر</th><th>النتيجة</th><th>متابعة</th><th>الحالة</th><th>ملاحظات</th>${d?"<th></th>":""}</tr></thead><tbody>
  ${g.map(t=>`<tr><td>${r(t.date)}</td><td>${e(y(t.code))}</td><td>${o(n(t.tFrom))} - ${o(n(t.tTo))}</td><td>${e(t.kind)}</td><td>${e(t.client)}</td><td dir="ltr">${e(t.phone)}</td><td>${e(t.project)}</td><td>${e(t.place)} ${u(t.lat,t.lng)}</td><td>${e(t.source)}</td>
    <td>${d?`<select data-mres="${t.id}">${a(i,t.result,"-")}</select>`:e(t.result)}</td><td>${t.follow?r(t.follow):""}</td>
    <td>${d?`<select data-mstat="${t.id}">${a(s,t.status)}</select>`:m(t.status)}</td><td>${e(t.note)}</td>
    ${d?`<td><button class="btn danger" data-mdel="${t.id}">حذف</button></td>`:""}</tr>`).join("")||`<tr><td colspan="14">${h("briefcase","مفيش اجتماعات الشهر ده")}</td></tr>`}
  </tbody></table></div>`}export{C as meet};
