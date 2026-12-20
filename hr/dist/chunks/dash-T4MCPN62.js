import{h as B,j as g}from"./chunk-DZSY4IKV.js";import{D as y,J as k,fa as C,ga as x,q as A,y as h}from"./chunk-77DWB5UC.js";import"./chunk-3N73LPVJ.js";function K(w){let E=x().map(t=>h.E.summary(t,w)),M=E.filter(t=>!t.e.exempt&&t.rows.some(a=>a.count>0)),o=M.filter(t=>t.commit!=null),v=o.length?o.reduce((t,a)=>t+a.commit,0)/o.length:0,l=t=>E.reduce((a,s)=>a+s[t],0),j=h.S.perms.filter(t=>t.rawStatus==="pending"&&C(t)).length,D=A(w),b=D.map(t=>{let a=0,s=0,d=0,i=!1;for(let e of x()){if(e.exempt)continue;let n=h.E.dayRow(e,t);n.type!=="يوم عمل"||n.future||(i=!0,n.status==="غياب"?d++:/تأخير|انصراف|ناقصة/.test(n.status)?s++:n.status!=="إجازة"&&a++)}return{d:t,p:a,l:s,a:d,w:i}}),p=Math.max(1,...b.map(t=>t.p+t.l+t.a)),u=640,c=200,m=28,f=22,S=(u-m-8)/D.length,r=t=>c-f-t/p*(c-f-10),$="";b.forEach((t,a)=>{let s=m+a*S+2,d=S-4;if(!t.w){$+=`<rect x="${s}" y="${c-f-3}" width="${d}" height="3" fill="var(--line)"/>`;return}let i=0;[[t.p,"var(--ok)"],[t.l,"var(--warn)"],[t.a,"var(--bad)"]].forEach(([e,n])=>{e&&($+=`<rect x="${s}" y="${r(i+e)}" width="${d}" height="${r(i)-r(i+e)}" fill="${n}"><title>${g(t.d)}: ${e}</title></rect>`,i+=e)}),a%3===0&&($+=`<text x="${s+d/2}" y="${c-6}" text-anchor="middle">${Number(t.d.slice(8))}</text>`)});let H=[0,Math.round(p/2),p].map(t=>`<line x1="${m}" x2="${u-4}" y1="${r(t)}" y2="${r(t)}" stroke="var(--line)" stroke-dasharray="2 3"/><text x="${m-6}" y="${r(t)+4}" text-anchor="end">${t}</text>`).join(""),N=o.slice().sort((t,a)=>t.commit-a.commit),q=t=>{let a=Math.round(t.commit*100);return`<div class="r"><span title="${y(k(t.e))}">${y(k(t.e))}</span><span class="track"><i class="${a<60?"low":a<80?"mid":""}" style="width:${a}%"></i></span><span class="num">${a}%</span></div>`};return`
  ${j?`<div class="banner">فيه ${j} طلب مستني قرارك. <button class="btn" data-go="requests">راجع الطلبات</button></div>`:""}
  <div class="kpis">
    <div class="kpi"><span>موظفين بصموا الشهر ده</span><b>${M.length}</b></div>
    <div class="kpi ${v>=.8?"ok":v<.6?"bad":""}"><span>متوسط الالتزام بالمواعيد</span><b>${Math.round(v*100)}%</b></div>
    <div class="kpi bad"><span>أيام غياب</span><b>${l("abs")}</b></div>
    <div class="kpi"><span>مرات تأخير</span><b>${l("latec")}</b></div>
    <div class="kpi"><span>بصمات ناقصة</span><b>${l("miss")}</b></div>
    <div class="kpi"><span>اجتماعات عملاء</span><b>${l("meetC")}</b></div>
  </div>
  <div class="grid2">
    <div class="card"><h2>الحضور يوم بيوم</h2>
      <div class="legend"><span><i style="background:var(--ok)"></i>في الميعاد</span><span><i style="background:var(--warn)"></i>تأخير أو انصراف مبكر أو بصمة ناقصة</span><span><i style="background:var(--bad)"></i>غياب</span></div>
      <svg viewBox="0 0 ${u} ${c}" role="img" aria-label="الحضور يوم بيوم: أعلى يوم فيه ${p} موظف. التفاصيل في الجدول المخفي بعده." style="width:100%;height:auto">${H}${$}</svg>
      <table class="sr-only"><caption>الحضور يوم بيوم</caption><thead><tr><th>اليوم</th><th>في الميعاد</th><th>تأخير أو ناقصة</th><th>غياب</th></tr></thead><tbody>${b.filter(t=>t.w).map(t=>`<tr><td>${g(t.d)}</td><td>${t.p}</td><td>${t.l}</td><td>${t.a}</td></tr>`).join("")}</tbody></table></div>
    <div class="card"><h2>الأقل التزامًا بالمواعيد</h2><div class="rank">${N.slice(0,10).map(q).join("")||B("chart-bar","مفيش بيانات للشهر ده","ارفع ملف البصمة الأول.")}</div></div>
  </div>
  <div class="card"><h2>الأكثر التزامًا</h2><div class="rank">${N.slice().reverse().slice(0,10).map(q).join("")}</div></div>`}export{K as dash};
