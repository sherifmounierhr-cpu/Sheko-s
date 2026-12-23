import{h as s,m as d,p as n,t as o,x as r}from"./chunk-3CJQMJQO.js";import{D as p,E as c,L as l,M as b,O as m,ha as f,z as t}from"./chunk-DTKTW4TI.js";import"./chunk-6XFYYAH6.js";function T(e){let i=f();(!t.dailyEmp||!l(t.dailyEmp))&&(t.dailyEmp=i[0]?.code||"");let a=l(t.dailyEmp);return a?`<div class="row"><label class="row field-inline">الموظف <select id="dailyEmp">${n(t.dailyEmp,null,i)}</select></label>
    <label class="row field-inline">الحالة <select id="dailyFilter">${m(["غياب","تأخير","انصراف مبكر","بصمة ناقصة","مهمة خارجية","إجازة","حاضر","معفى"],t.dailyFilter,"الكل")}</select></label>
    <button class="btn" id="exportDaily">تصدير CSV</button></div>
  ${r(a,e,t.R.admin)}
  ${h()}
  ${t.R.admin?'<p class="note">اكتب في (تعديل الخصم) الرقم اللي انت عايزه بالأيام، أو 0 لإلغاء الخصم.</p>':""}`:s("users","مفيش موظفين ظاهرين ليك")}function h(){return t.PLIST?.length?o("fingerprint#plist",`بصمات الموبايل الشهر ده (${t.PLIST.length})`,`<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>الوقت</th><th>البعد عن المكتب</th><th>الصورة</th></tr></thead><tbody>
    ${[...t.PLIST].reverse().slice(0,300).map(e=>`<tr><td>${c(b(e.code))}</td><td>${d(e.ts)}</td><td class="num">${e.distance} متر</td>
      <td>${t.PPHOTO[e.id]?`<img class="punch-shot" src="data:image/jpeg;base64,${t.PPHOTO[e.id]}" alt="صورة البصمة">`:e.photo?`<button type="button" class="btn sm" data-pphoto="${e.id}">${p("eye")}شوف الصورة</button>`:'<span class="note">اتمسحت بعد 90 يوم</span>'}</td></tr>`).join("")}
    </tbody></table></div>`):""}export{T as daily};
