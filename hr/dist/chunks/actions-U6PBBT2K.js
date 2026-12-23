import{e as n,h as i,j as c,p as o,r as p,s as r,w as m}from"./chunk-3CJQMJQO.js";import{E as a,I as b,L as u,M as $,N as l,O as s,ha as y,z as e}from"./chunk-DTKTW4TI.js";import"./chunk-6XFYYAH6.js";var w={pending:"قيد المراجعة",approved:"معتمد",rejected:"مرفوض",cancelled:"ملغي"};function j(){let h=e.S.actions.slice().sort((t,d)=>(t.status==="pending"?0:1)-(d.status==="pending"?0:1)||d.day.localeCompare(t.day)),v=y().filter(t=>e.R.admin||t.code!==e.ME.code),f=t=>l(u(t)?.salary)/(l(e.E.st.workDays)||30);return`
  <div class="card"><h2>${e.R.admin?"جزاء أو منحة":"اقتراح جزاء أو منحة"}</h2>
  <p class="note">${e.R.admin?"اللي بتسجله بيتعتمد على طول ويوصل للموظف إشعار بالقيمة والسبب.":"اقتراحك بيروح لمدير النظام يعتمده، وبعد الاعتماد بس بيوصل للموظف."} لو اخترت بند من اللائحة، الجزاء بيتقترح حسب عدد المرات في الشهر.</p>
  <form class="add" id="actForm">
    <label>الموظف<select name="code" required>${o("","اختار",v)}</select></label>
    <label>النوع<select name="kind">${s(Object.entries(n),"penalty")}</select></label>
    <label>بند اللائحة<select name="policyId">${s(e.S.policy.filter(t=>t.active).map(t=>[t.id,`${t.ref?t.ref+" - ":""}${t.title}`]),"","بدون بند")}</select></label>
    <label>التاريخ<input type="date" name="day" required value="${b()}"></label>
    <label>أيام<input type="number" name="days" step="0.25" min="0" value="0"></label>
    <label>مبلغ (جنيه)<input type="number" name="amount" step="any" min="0" value="0"></label>
    <label class="wide">السبب (بيظهر للموظف)<input type="text" name="reason" required maxlength="500"></label>
    <div class="wide note" id="actHint"></div>
    <div><button class="btn primary" type="submit">${e.R.admin?"تسجيل":"إرسال للاعتماد"}</button></div></form></div>
  <div class="tbl"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>النوع</th><th>القيمة</th><th>السبب</th><th>البند</th><th>الحالة</th><th>الموظف</th>${e.R.admin?"<th>القرار</th>":""}</tr></thead><tbody>
  ${h.map(t=>`<tr><td>${c(t.day)}</td><td>${a($(t.code))}</td><td>${p(t.kind)}</td><td>${r(t,f(t.code))}</td><td class="wrap">${a(t.reason)}</td>
    <td>${t.policyId?a(e.S.policy.find(d=>d.id===t.policyId)?.title||"")+(t.occurrence?` (${t.occurrence})`:""):""}</td><td>${m(w[t.status])}</td>
    <td>${t.status!=="approved"?"":t.objection?`<span class="pill p-warn">تظلم</span><div class="note" style="white-space:normal">${a(t.objection)}</div>`:t.ackAt?'<span class="pill p-ok">اطلع</span>':'<span class="pill p-mute">لم يطلع</span>'}</td>
    ${e.R.admin?`<td><div class="row nowrap">${t.status!=="approved"?`<button class="btn ok" data-adec="${t.id}" data-s="approved">اعتماد</button>`:""}${t.status==="pending"?`<button class="btn danger" data-adec="${t.id}" data-s="rejected">رفض</button>`:""}${t.status==="approved"?`<button class="btn danger" data-adec="${t.id}" data-s="cancelled">إلغاء</button>`:""}</div>
      <input type="text" class="plain" data-anote="${t.id}" placeholder="ملاحظة / رد على التظلم" value="${a(t.decisionNote)}" style="width:200px" aria-label="ملاحظة"></td>`:""}</tr>`).join("")||`<tr><td colspan="${e.R.admin?9:8}">${i("gavel","مفيش جزاءات أو منح الشهر ده")}</td></tr>`}
  </tbody></table></div>`}export{j as actions};
