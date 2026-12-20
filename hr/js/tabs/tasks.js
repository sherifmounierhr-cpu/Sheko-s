// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import * as db from "../db.js?v=202612201307";
import { ST } from "../state.js";
import { empName, esc, icon, nameOf, staff } from "../core.js";
import { empOpts, empty, manages, teamOf } from "./common.js";
import { isLate, sortTodo, todoForm, todoList, todoMine } from "./shared-home-tasks.js";


// Manager / admin: assign tasks and follow each person's list.
export function tasks() {
  if (!db.todoReady) return `<div class="banner">${icon("alert-triangle")}قائمة المهام لسه مش متفعلة. شغّل neon/007_todos.sql في Neon SQL Editor، وبعدين notify pgrst.</div>`;
  const team = staff().filter((e) => e.code !== ST.ME.code && manages(e.code));
  const wk = Date.now() - 7 * 864e5;
  const rows = team.map((e) => { const l = todoMine(e.code); return { e, open: l.filter((t) => t.status === "open").length, late: l.filter(isLate).length, done: l.filter((t) => t.status === "done" && t.doneAt && Date.parse(t.doneAt) >= wk).length }; })
    .sort((a, b) => b.late - a.late || b.open - a.open || empName(a.e).localeCompare(empName(b.e), "ar"));
  const sel = ST.TODO_EMP && team.some((e) => e.code === ST.TODO_EMP) ? ST.TODO_EMP : "";
  const list = sel ? todoMine(sel).filter((t) => t.status !== "cancelled").sort((a, b) => (a.status === "done") - (b.status === "done") || sortTodo(a, b)) : [];
  return `<div class="card"><h2>${icon("plus")}كلّف حد بمهمة</h2>
    ${team.length ? todoForm("todoTeamForm", "", `<select name="code" required aria-label="الموظف">${empOpts(sel, "اختار الموظف", team)}</select>`) : empty("users", "مفيش أعضاء في فريقك لسه")}
    <p class="note">الموظف بيوصله إشعار بالمهمة، وانت بيوصلك إشعار لما يخلصها. المهمة المتكررة بترجع لوحدها بالميعاد الجاي.</p></div>
  <div class="card"><h2>${icon("list-check")}مهام الفريق</h2>
    ${rows.length ? `<div class="tbl flat"><table><thead><tr><th>الموظف</th><th>مفتوحة</th><th>متأخرة</th><th>خلصت الأسبوع ده</th><th></th></tr></thead><tbody>
    ${rows.map((r) => `<tr${r.e.code === sel ? ' class="sel"' : ""}><td>${esc(empName(r.e))}<div class="note">${esc(teamOf(r.e.teamId)?.name || "")}</div></td><td class="num">${r.open}</td><td class="num">${r.late ? `<span class="pill p-bad">${r.late}</span>` : "0"}</td><td class="num">${r.done}</td>
      <td><button class="btn" data-todoemp="${esc(r.e.code)}"${r.e.code === sel ? ' aria-pressed="true"' : ""}>${r.e.code === sel ? "إخفاء" : "عرض"}</button></td></tr>`).join("")}</tbody></table></div>` : ""}</div>
  ${sel ? `<div class="card"><h2>${icon("user")}مهام ${esc(nameOf(sel))}</h2>${list.length ? `<div class="todo-list">${todoList(list)}</div>` : '<p class="note">مفيش مهام لسه.</p>'}</div>` : ""}`;
}
