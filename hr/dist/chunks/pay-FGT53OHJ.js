import{i as a,o as f}from"./chunk-53BKD2D4.js";import{E as h,H as c,K as y,O as r,ka as k,la as w,z as l}from"./chunk-YOROGL3O.js";import"./chunk-6XFYYAH6.js";function S($){let e=k($),s=e;l.payFilter==="bank"&&(s=e.filter(t=>t.method==="bank")),l.payFilter==="cash"&&(s=e.filter(t=>t.method==="cash")),l.payFilter==="noacc"&&(s=e.filter(t=>t.method==="bank"&&!t.e.account)),l.payFilter==="diff"&&(s=e.filter(t=>t.appr!=null&&Math.abs(t.appr-t.s.ddays)>.001));let o=w($);l.payFilter==="nosal"&&(s=o.map(t=>l.E.payRow(t,$)));let n=(t,d)=>t.reduce((i,x)=>i+x[d],0),b=t=>t.reduce((d,i)=>d+Math.max(0,i.rnd),0),u=e.filter(t=>t.method==="bank"),v=e.filter(t=>t.method==="cash"),m=u.filter(t=>!t.e.account).length,p=(t,d,i=80)=>`<input type="number" step="any" style="width:${i}px" data-pay="${h(t.e.code)}" data-f="${d}" value="${h(f(t.p[d])&&(t.p[d]!==0||d==="approvedDays")?t.p[d]:"")}" aria-label="${d}">`;return`
  <div class="kpis">
    <div class="kpi"><span>صافي الرواتب (بعد التقريب)</span><b>${a(b(e))}</b></div>
    <div class="kpi ok"><span>تحويل بنكي (${u.length} موظف)</span><b>${a(b(u))}</b></div>
    <div class="kpi"><span>نقدي (${v.length} موظف)</span><b>${a(b(v))}</b></div>
    <div class="kpi"><span>إجمالي الاستحقاقات</span><b>${a(n(e,"earn"))}</b></div>
    <div class="kpi bad"><span>إجمالي الاستقطاعات</span><b>${a(n(e,"ded"))}</b></div></div>
  ${o.length?`<div class="banner">فيه ${o.length} موظف مش ظاهرين في الكشف لأن مرتبهم لسه مش متسجل (${o.slice(0,5).map(t=>h(y(t))).join("، ")}${o.length>5?"…":""}). <button class="btn" data-payf="nosal">اعرضهم واكتب المرتب</button></div>`:""}
  ${m?`<div class="banner">فيه ${m} موظف طريقة صرفهم بنك ومالهمش رقم حساب. <button class="btn" data-payf="noacc">اعرضهم</button></div>`:""}
  <div class="row"><label class="row field-inline">عرض <select id="payFilter">${r([["bank","تحويل بنكي"],["cash","نقدي"],["noacc","بنك من غير رقم حساب"],["nosal","من غير مرتب"],["diff","أيام الخصم مختلفة عن الحضور"]],l.payFilter,"الكل")}</select></label>
    <span class="spacer"></span><button class="btn" id="exportPay">كشف المرتبات CSV</button><button class="btn" id="exportBank">ملف التحويل البنكي CSV</button><button class="btn" id="exportCash">كشف النقدي CSV</button></div>
  <p class="note">سعر اليوم = الراتب ÷ ${l.E.st.workDays}. أيام الخصم المعتمدة من كشف المرتبات، ولو فاضية بتتحسب من الحضور. الصافي بيتقرب لأقرب 5 جنيه.</p>
  <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الوظيفة</th><th>الراتب</th><th>سعر اليوم</th><th>عمولات</th><th>مردودات</th><th>الاستحقاقات</th><th>أيام الخصم المعتمدة</th><th>خصم التأخير</th><th>خصم مبلغ ثابت</th><th>خصومات إدارية</th><th>خصومات الأيام</th><th>تطبيق اللائحة</th><th>سلف</th><th>جزاءات / منح النظام</th><th>الاستقطاعات</th><th>الصافي</th><th>طريقة الصرف</th><th>رقم الحساب</th><th>ملاحظة</th></tr></thead><tbody>
  ${s.map(t=>{let d=h(t.e.code),i=t.appr!=null&&Math.abs(t.appr-t.s.ddays)>.001;return`<tr><td>${d}</td><td>${h(y(t.e))}</td><td>${h(t.e.job)}</td>
    <td><input type="number" style="width:90px" data-e="${d}" data-f="salary" value="${h(t.sal||"")}"></td><td class="num">${c(t.rate)}</td><td>${p(t,"commission")}</td><td>${p(t,"ret")}</td><td class="num"><b>${a(t.earn)}</b></td>
    <td>${p(t,"approvedDays",70)}<div class="note">الحضور: ${c(t.s.ddays)}${i?' <span class="pill p-warn">مختلف</span>':""}</div></td>
    <td class="num">${a(t.late)}</td><td>${p(t,"lateAmt")}</td><td>${p(t,"adminDed")}</td><td>${p(t,"daysDed")}</td><td>${p(t,"regDed")}</td><td>${p(t,"advance")}</td>
    <td class="num">${t.pen?`<span class="pill p-bad">-${a(t.pen)}</span>`:""}${t.bonus?` <span class="pill p-ok">+${a(t.bonus)}</span>`:""}</td>
    <td class="num"><b>${a(t.ded)}</b></td><td class="num"><b>${t.rnd<0?`<span class="pill p-bad">${a(t.rnd)}</span>`:a(t.rnd)}</b></td>
    <td><select data-e="${d}" data-f="pay">${r([["bank","بنك"],["cash","نقدي"]],t.method)}</select>${t.method==="bank"&&!t.e.account?'<div><span class="pill p-bad">مفيش رقم حساب</span></div>':""}</td>
    <td><input type="text" dir="ltr" style="width:110px" data-e="${d}" data-f="account" value="${h(t.e.account)}"></td>
    <td><input type="text" class="plain" style="width:120px" data-pay="${d}" data-f="note" value="${h(t.p.note||"")}"></td></tr>`}).join("")}
  <tr><th></th><th>الإجمالي (${s.length})</th><th></th><th>${a(n(s,"sal"))}</th><th></th><th></th><th></th><th>${a(n(s,"earn"))}</th><th>${c(n(s,"days"))}</th><th>${a(n(s,"late"))}</th><th></th><th></th><th></th><th></th><th></th><th>${n(s,"pen")||n(s,"bonus")?`-${a(n(s,"pen"))} / +${a(n(s,"bonus"))}`:""}</th><th>${a(n(s,"ded"))}</th><th>${a(n(s,"rnd"))}</th><th></th><th></th><th></th></tr>
  </tbody></table></div>`}export{S as pay};
