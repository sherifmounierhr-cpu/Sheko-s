import{c as s,d as r,f as p,g as b,h as i,j as $,k as n,l as h,m,q as u,w as v}from"./chunk-7U5JEYKA.js";import{D as f,E as t,G as o,L as y,O as l,s as d,z as a}from"./chunk-6SEPKXXK.js";import"./chunk-6XFYYAH6.js";function K(){if(!y(a.ME.code))return'<p class="note">حسابك مش مربوط بموظف.</p>';let g=a.S.checkins.filter(e=>e.code===a.ME.code),k=a.S.meetings.filter(e=>e.code===a.ME.code).sort((e,c)=>(c.date+c.tFrom).localeCompare(e.date+e.tFrom)),S=e=>Date.now()-Date.parse(e.ts)<9.5*6e4;return`
  <div class="card hero"><div class="row"><h2 class="spacer">سجل تواجدك</h2><span class="note" data-date></span><b class="clock" data-clock></b></div>
  <p class="note">لما تضغط، الموقع بيتسجل مرة واحدة بس والوقت من السيرفر. مفيش تتبع في الخلفية، ومديرك بيشوف التسجيل ويقدر يعلق عليه.</p></div>
  <div class="card"><h2>${f("map-pin")}أنا فين دلوقتي؟</h2>
  <form class="add" id="checkForm">
    <label>أنا دلوقتي<select name="kind">${l(p,"office")}</select></label>
    <label>المكان<input type="text" name="place" placeholder="مثال: مكتب سموحة / موقع المشروع"></label>
    <label class="wide">ملاحظة<input type="text" name="note"></label>
    <fieldset class="wide meetbox" id="meetBox" hidden disabled><legend>لو اجتماع مع عميل (بيروح لمديرك يعتمده)</legend><div class="add">
      <label>اسم العميل<input type="text" name="client" id="meetClient"></label><label>موبايل العميل<input type="tel" name="phone" dir="ltr"></label>
      <label>المشروع<input type="text" name="project"></label><label>مصدر العميل<select name="source">${l(r,"","-")}</select></label>
      <label>هيخلص حوالي<input type="time" name="tTo"></label><label>النتيجة<select name="result">${l(s,"","-")}</select></label></div></fieldset>
    <div><button class="btn primary" type="submit" id="checkBtn">سجل موقعي دلوقتي</button></div>
  </form></div>
  <div class="card"><h2>تسجيلاتي الشهر ده</h2><div class="tbl flat"><table><thead><tr><th>الوقت</th><th>النوع</th><th>المكان</th><th>الموقع</th><th>ملاحظة</th><th></th></tr></thead><tbody>
  ${g.map(e=>`<tr><td>${m(e.ts)}</td><td>${t(b(e.kind))}</td><td>${t(e.place)}</td><td>${n(e.lat,e.lng)} ${h(e)}${e.accuracy?` <span class="note">±${e.accuracy}م</span>`:""}</td><td>${t(e.note)}</td>
    <td>${S(e)?`<button class="btn danger" data-chkdel="${e.id}">إلغاء</button>`:""}</td></tr>`).join("")||`<tr><td colspan="6">${i("map-pin","مفيش تسجيلات الشهر ده","اضغط (سجل موقعي دلوقتي) فوق أول ما توصل.")}</td></tr>`}
  </tbody></table></div></div>
  <div class="card"><h2>اجتماعاتي</h2>
  ${k.map(e=>`<div class="act"><div class="row">${v(e.status)}<b>${t(e.kind||"اجتماع")}${e.client?` - ${t(e.client)}`:""}</b><span class="note">${$(e.date)} ${o(d(e.tFrom))} - ${o(d(e.tTo))}</span>${n(e.lat,e.lng)}</div>
    <div class="note">${[e.project,e.place,e.result].filter(Boolean).map(t).join(" · ")}</div>
    ${e.rawStatus==="pending"?`<div class="row"><label class="row field-inline">النتيجة<select data-myres="${e.id}">${l(s,e.result,"-")}</select></label><label class="row field-inline">خلص الساعة<input type="time" data-myto="${e.id}" value="${t(e.tTo)}"></label><button class="btn danger" data-mymdel="${e.id}">سحب</button></div>`:""}
    ${e.decisionNote?`<div class="note">رد المدير: ${t(e.decisionNote)}</div>`:""}
    ${u("meetings",e.id)}</div>`).join("")||i("briefcase","مفيش اجتماعات الشهر ده","لما تكون مع عميل، اختار (اجتماع مع عميل) واكتب بياناته.")}</div>`}export{K as field};
