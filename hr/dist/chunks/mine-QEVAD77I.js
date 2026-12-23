import{a as s,h as c,j as d,w as h,x as b}from"./chunk-TWQP3ELG.js";import{E as a,F as l,G as r,H as p,L as u,N as $,O as f,s as o,z as e}from"./chunk-INQPL272.js";import"./chunk-6XFYYAH6.js";function D(n){let m=u(e.ME.code);if(!m)return'<p class="note">حسابك مربوط بكود موظف مش ظاهر. كلم مدير النظام.</p>';let y=e.S.perms.filter(t=>t.code===e.ME.code).sort((t,v)=>v.from.localeCompare(t.from)),i=e.E.permUsed(e.ME.code,n),E=$(e.E.st.permAllowH)*60;return`
  <div class="card"><h2>طلب إذن أو إجازة</h2>
  <p class="note">رصيد الأذونات ${p(e.E.st.permAllowH)} ساعة في الشهر، المستخدم منه ${l(i)} والباقي ${l(Math.max(0,E-i))}. الطلب بيروح لمدير فريقك يوافق عليه أو يرفضه.</p>
  <form class="add" id="myReqForm">
    <label>النوع<select name="type">${f(s)}</select></label>
    <label>من تاريخ<input type="date" name="from" required></label>
    <label>إلى تاريخ (للإجازات)<input type="date" name="to"></label>
    <label>من الساعة<input type="time" name="tFrom"></label>
    <label>إلى الساعة<input type="time" name="tTo"></label>
    <label class="wide">السبب / العذر<input type="text" name="note" required></label>
    <div><button class="btn primary" type="submit">إرسال الطلب</button></div>
  </form></div>
  <div class="card"><h2>طلباتي</h2><div class="tbl flat"><table><thead><tr><th>النوع</th><th>من</th><th>إلى</th><th>الوقت</th><th>السبب</th><th>الحالة</th><th>رد المدير</th><th></th></tr></thead><tbody>
  ${y.map(t=>`<tr><td>${a(t.type)}</td><td>${d(t.from)}</td><td>${t.to?d(t.to):""}</td><td>${t.tFrom?`${r(o(t.tFrom))} - ${r(o(t.tTo))}`:""}</td><td>${a(t.note)}</td><td>${h(t.status)}</td><td>${a(t.decisionNote)}</td>
    <td>${t.rawStatus==="pending"?`<button class="btn danger" data-rdel="${t.id}">سحب الطلب</button>`:""}</td></tr>`).join("")||`<tr><td colspan="8">${c("calendar-event","مفيش طلبات الشهر ده","لو محتاج إذن أو إجازة، املا الفورم اللي فوق.")}</td></tr>`}
  </tbody></table></div></div>
  <h2>حضوري</h2>
  ${b(m,n,!1)}`}export{D as mine};
