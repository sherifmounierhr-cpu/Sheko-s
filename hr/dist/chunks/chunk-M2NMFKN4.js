import{j as i,m as p,u as c}from"./chunk-PCTCSE4J.js";import{C as l,D as a,H as d,L as u,N as s,ka as b,n as r,y as n}from"./chunk-3CZ77VL3.js";var m=[["none","مرة واحدة"],["daily","كل يوم شغل"],["weekly","كل أسبوع"]],O=(e=n.ME.code)=>n.TODO.filter(t=>t.code===e),$=e=>e.status==="open"&&e.due&&e.due<d(),y=e=>e.by===n.ME.id&&e.code===n.ME.code||c(e.code);function f(e){if(!e.due)return"";let t=e.due,o=d();return e.status==="open"&&t<o?`<span class="pill p-bad">متأخرة من ${i(t)}</span>`:`<span class="note">${t===o?"النهارده":t===b(o,1)?"بكرة":`${r[new Date(t+"T12:00:00Z").getUTCDay()]} ${i(t)}`}</span>`}function h(e){if(n.TODO_EDIT===e.id)return`<form class="todo-edit add" id="todoEdit${e.id}" data-todoform="${e.id}">
    <label class="wide">المهمة<input type="text" name="title" value="${a(e.title)}" maxlength="200" required></label>
    <label>التسليم<input type="date" name="due" value="${a(e.due)}"></label>
    <label>الأولوية<select name="priority">${s([["normal","عادي"],["high","عاجل"]],e.priority)}</select></label>
    <label>التكرار<select name="repeat">${s(m,e.repeat)}</select></label>
    <label class="wide">ملاحظة<input type="text" name="note" value="${a(e.note)}" maxlength="1000"></label>
    <div class="row"><button class="btn primary" type="submit">حفظ</button><button class="btn" type="button" data-todoedit="0">إلغاء</button></div></form>`;let t=e.status==="done",o=e.byCode&&e.byCode!==e.code?u(e.byCode):e.byCode?"":e.by&&e.by!==n.ME.id?"الإدارة":"";return`<div class="todo-item${$(e)?" late":""}${t?" done":""}">
    <input type="checkbox" id="td${e.id}" data-todo="${e.id}"${t?" checked":""}>
    <label for="td${e.id}" class="grow"><span class="t">${e.priority==="high"?'<span class="pill p-warn">عاجل</span> ':""}${a(e.title)}</span>
      <span class="meta">${f(e)}${e.repeat!=="none"?`<span class="pill p-mute">${l("repeat")}${e.repeat==="daily"?"يومي":"أسبوعي"}</span>`:""}${o?`<span class="note">من: ${a(o)}</span>`:""}${t&&e.doneAt?`<span class="note">خلصت ${p(e.doneAt)}</span>`:""}</span>
      ${e.note?`<span class="note">${a(e.note)}</span>`:""}</label>
    ${y(e)&&!t?`<button class="btn ghost icon-only" type="button" data-todoedit="${e.id}" aria-label="تعديل: ${a(e.title)}">${l("pencil")}</button><button class="btn ghost icon-only" type="button" data-todocancel="${e.id}" aria-label="شيل: ${a(e.title)}">${l("x")}</button>`:""}</div>`}var A=e=>e.map(h).join(""),k=(e,t)=>(e.due||"9999").localeCompare(t.due||"9999")||(e.priority==="high"?-1:0)-(t.priority==="high"?-1:0)||e.id-t.id,q=(e,t,o="")=>`<form class="todo-add" id="${e}" data-code="${a(t)}">
  ${o}<input type="text" name="title" maxlength="200" required placeholder="مهمة جديدة، مثلًا: اتصل بـ 10 عملاء" aria-label="المهمة" class="grow">
  <input type="date" name="due" value="${d()}" aria-label="ميعاد التسليم">
  <select name="priority" aria-label="الأولوية">${s([["normal","عادي"],["high","عاجل"]],"normal")}</select>
  <select name="repeat" aria-label="التكرار">${s(m,"none")}</select>
  <button class="btn primary" type="submit">${l("plus")}إضافة</button></form>`;export{O as a,$ as b,A as c,k as d,q as e};
