// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { DAYS, toMin, dur, monthDays, createEngine, readExport } from "../engine.js?v=202612231717";
import { ST } from "../state.js";
import { addDays, esc, icon, nameOf, opts, today } from "../core.js";
import { fmtDate, fmtTs, manages } from "./common.js";


// ---------------------------------------------------------------- to-do lists
const REPEAT = [["none", "مرة واحدة"], ["daily", "كل يوم شغل"], ["weekly", "كل أسبوع"]];

export const todoMine = (code = ST.ME.code) => ST.TODO.filter((t) => t.code === code);
export const isLate = (t) => t.status === "open" && t.due && t.due < today();
const canManageTodo = (t) => (t.by === ST.ME.id && t.code === ST.ME.code) || manages(t.code);
function dueTxt(t) {
  if (!t.due) return "";
  const d = t.due, td = today();
  if (t.status === "open" && d < td) return `<span class="pill p-bad">متأخرة من ${fmtDate(d)}</span>`;
  return `<span class="note">${d === td ? "النهارده" : d === addDays(td, 1) ? "بكرة" : `${DAYS[new Date(d + "T12:00:00Z").getUTCDay()]} ${fmtDate(d)}`}</span>`;
}
function todoItem(t) {
  if (ST.TODO_EDIT === t.id) return `<form class="todo-edit add" id="todoEdit${t.id}" data-todoform="${t.id}">
    <label class="wide">المهمة<input type="text" name="title" value="${esc(t.title)}" maxlength="200" required></label>
    <label>التسليم<input type="date" name="due" value="${esc(t.due)}"></label>
    <label>الأولوية<select name="priority">${opts([["normal", "عادي"], ["high", "عاجل"]], t.priority)}</select></label>
    <label>التكرار<select name="repeat">${opts(REPEAT, t.repeat)}</select></label>
    <label class="wide">ملاحظة<input type="text" name="note" value="${esc(t.note)}" maxlength="1000"></label>
    <div class="row"><button class="btn primary" type="submit">حفظ</button><button class="btn" type="button" data-todoedit="0">إلغاء</button></div></form>`;
  const done = t.status === "done", from = t.byCode && t.byCode !== t.code ? nameOf(t.byCode) : t.byCode ? "" : t.by && t.by !== ST.ME.id ? "الإدارة" : "";
  return `<div class="todo-item${isLate(t) ? " late" : ""}${done ? " done" : ""}">
    <input type="checkbox" id="td${t.id}" data-todo="${t.id}"${done ? " checked" : ""}>
    <label for="td${t.id}" class="grow"><span class="t">${t.priority === "high" ? '<span class="pill p-warn">عاجل</span> ' : ""}${esc(t.title)}</span>
      <span class="meta">${dueTxt(t)}${t.repeat !== "none" ? `<span class="pill p-mute">${icon("repeat")}${t.repeat === "daily" ? "يومي" : "أسبوعي"}</span>` : ""}${from ? `<span class="note">من: ${esc(from)}</span>` : ""}${done && t.doneAt ? `<span class="note">خلصت ${fmtTs(t.doneAt)}</span>` : ""}</span>
      ${t.note ? `<span class="note">${esc(t.note)}</span>` : ""}</label>
    ${canManageTodo(t) && !done ? `<button class="btn ghost icon-only" type="button" data-todoedit="${t.id}" aria-label="تعديل: ${esc(t.title)}">${icon("pencil")}</button><button class="btn ghost icon-only" type="button" data-todocancel="${t.id}" aria-label="شيل: ${esc(t.title)}">${icon("x")}</button>` : ""}</div>`;
}
export const todoList = (list) => list.map(todoItem).join("");
export const sortTodo = (a, b) => (a.due || "9999").localeCompare(b.due || "9999") || (a.priority === "high" ? -1 : 0) - (b.priority === "high" ? -1 : 0) || a.id - b.id;
export const todoForm = (id, code, pick = "") => `<form class="todo-add" id="${id}" data-code="${esc(code)}">
  ${pick}<input type="text" name="title" maxlength="200" required placeholder="مهمة جديدة، مثلًا: اتصل بـ 10 عملاء" aria-label="المهمة" class="grow">
  <input type="date" name="due" value="${today()}" aria-label="ميعاد التسليم">
  <select name="priority" aria-label="الأولوية">${opts([["normal", "عادي"], ["high", "عاجل"]], "normal")}</select>
  <select name="repeat" aria-label="التكرار">${opts(REPEAT, "none")}</select>
  <button class="btn primary" type="submit">${icon("plus")}إضافة</button></form>`;
