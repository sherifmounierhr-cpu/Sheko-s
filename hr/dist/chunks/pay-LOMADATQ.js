import{i as a,o as m}from"./chunk-DIXNNE5W.js";import{D as h,G as c,J as v,N as b,ja as r,y as i}from"./chunk-QH4LZLWA.js";import"./chunk-JU7FXHWD.js";function F(f){let n=r(f),d=n;i.payFilter==="bank"&&(d=n.filter(t=>t.method==="bank")),i.payFilter==="cash"&&(d=n.filter(t=>t.method==="cash")),i.payFilter==="noacc"&&(d=n.filter(t=>t.method==="bank"&&!t.e.account)),i.payFilter==="diff"&&(d=n.filter(t=>t.appr!=null&&Math.abs(t.appr-t.s.ddays)>.001));let e=(t,s)=>t.reduce((l,k)=>l+k[s],0),o=t=>t.reduce((s,l)=>s+Math.max(0,l.rnd),0),$=n.filter(t=>t.method==="bank"),u=n.filter(t=>t.method==="cash"),y=$.filter(t=>!t.e.account).length,p=(t,s,l=80)=>`<input type="number" step="any" style="width:${l}px" data-pay="${h(t.e.code)}" data-f="${s}" value="${h(m(t.p[s])&&(t.p[s]!==0||s==="approvedDays")?t.p[s]:"")}" aria-label="${s}">`;return`
  <div class="kpis">
    <div class="kpi"><span>صافي الرواتب (بعد التقريب)</span><b>${a(o(n))}</b></div>
    <div class="kpi ok"><span>تحويل بنكي (${$.length} موظف)</span><b>${a(o($))}</b></div>
    <div class="kpi"><span>نقدي (${u.length} موظف)</span><b>${a(o(u))}</b></div>
    <div class="kpi"><span>إجمالي الاستحقاقات</span><b>${a(e(n,"earn"))}</b></div>
    <div class="kpi bad"><span>إجمالي الاستقطاعات</span><b>${a(e(n,"ded"))}</b></div></div>
  ${y?`<div class="banner">فيه ${y} موظف طريقة صرفهم بنك ومالهمش رقم حساب. <button class="btn" data-payf="noacc">اعرضهم</button></div>`:""}
  <div class="row"><label class="row field-inline">عرض <select id="payFilter">${b([["bank","تحويل بنكي"],["cash","نقدي"],["noacc","بنك من غير رقم حساب"],["diff","أيام الخصم مختلفة عن الحضور"]],i.payFilter,"الكل")}</select></label>
    <span class="spacer"></span><button class="btn" id="exportPay">كشف المرتبات CSV</button><button class="btn" id="exportBank">ملف التحويل البنكي CSV</button><button class="btn" id="exportCash">كشف النقدي CSV</button></div>
  <p class="note">سعر اليوم = الراتب ÷ ${i.E.st.workDays}. أيام الخصم المعتمدة من كشف المرتبات، ولو فاضية بتتحسب من الحضور. الصافي بيتقرب لأقرب 5 جنيه.</p>
  <div class="tbl"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الوظيفة</th><th>الراتب</th><th>سعر اليوم</th><th>عمولات</th><th>مردودات</th><th>الاستحقاقات</th><th>أيام الخصم المعتمدة</th><th>خصم التأخير</th><th>خصم مبلغ ثابت</th><th>خصومات إدارية</th><th>خصومات الأيام</th><th>تطبيق اللائحة</th><th>سلف</th><th>جزاءات / منح النظام</th><th>الاستقطاعات</th><th>الصافي</th><th>طريقة الصرف</th><th>رقم الحساب</th><th>ملاحظة</th></tr></thead><tbody>
  ${d.map(t=>{let s=h(t.e.code),l=t.appr!=null&&Math.abs(t.appr-t.s.ddays)>.001;return`<tr><td>${s}</td><td>${h(v(t.e))}</td><td>${h(t.e.job)}</td>
    <td><input type="number" style="width:90px" data-e="${s}" data-f="salary" value="${h(t.sal||"")}"></td><td class="num">${c(t.rate)}</td><td>${p(t,"commission")}</td><td>${p(t,"ret")}</td><td class="num"><b>${a(t.earn)}</b></td>
    <td>${p(t,"approvedDays",70)}<div class="note">الحضور: ${c(t.s.ddays)}${l?' <span class="pill p-warn">مختلف</span>':""}</div></td>
    <td class="num">${a(t.late)}</td><td>${p(t,"lateAmt")}</td><td>${p(t,"adminDed")}</td><td>${p(t,"daysDed")}</td><td>${p(t,"regDed")}</td><td>${p(t,"advance")}</td>
    <td class="num">${t.pen?`<span class="pill p-bad">-${a(t.pen)}</span>`:""}${t.bonus?` <span class="pill p-ok">+${a(t.bonus)}</span>`:""}</td>
    <td class="num"><b>${a(t.ded)}</b></td><td class="num"><b>${t.rnd<0?`<span class="pill p-bad">${a(t.rnd)}</span>`:a(t.rnd)}</b></td>
    <td><select data-e="${s}" data-f="pay">${b([["bank","بنك"],["cash","نقدي"]],t.method)}</select>${t.method==="bank"&&!t.e.account?'<div><span class="pill p-bad">مفيش رقم حساب</span></div>':""}</td>
    <td><input type="text" dir="ltr" style="width:110px" data-e="${s}" data-f="account" value="${h(t.e.account)}"></td>
    <td><input type="text" class="plain" style="width:120px" data-pay="${s}" data-f="note" value="${h(t.p.note||"")}"></td></tr>`}).join("")}
  <tr><th></th><th>الإجمالي (${d.length})</th><th></th><th>${a(e(d,"sal"))}</th><th></th><th></th><th></th><th>${a(e(d,"earn"))}</th><th>${c(e(d,"days"))}</th><th>${a(e(d,"late"))}</th><th></th><th></th><th></th><th></th><th></th><th>${e(d,"pen")||e(d,"bonus")?`-${a(e(d,"pen"))} / +${a(e(d,"bonus"))}`:""}</th><th>${a(e(d,"ded"))}</th><th>${a(e(d,"rnd"))}</th><th></th><th></th><th></th></tr>
  </tbody></table></div>`}export{F as pay};
