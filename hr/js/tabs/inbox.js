// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { ST } from "../state.js";
import { TABS, esc } from "../core.js";
import { empty, fmtTs } from "./common.js";


// ---------------------------------------------------------------- notifications
const NOTIF_GO = { com: "mycom", crm_leads: "leads", todos: "home", eval_weeks: "weekly", requests: "mine", actions: "home", meetings: "field", checkins: "field", training_plans: "train", applications: "recruit" };
export function inbox() {
  const goFor = (n) => { if (n.ref_table === "com" && /صلاحيات العمولات/.test(n.title)) return "com"; if (n.ref_table === "crm_leads" && /من الإعلانات/.test(n.title) && (ST.R.admin || ST.R.leads_assign)) return "crm"; if (n.ref_table === "actions" && (ST.R.admin || ST.R.manager) && n.kind !== "penalty" && n.kind !== "bonus" && n.kind !== "warning") return "actions"; if (n.ref_table === "requests" && n.kind === "request" && /قرارك/.test(n.title)) return "requests"; if (n.ref_table === "meetings" && /الفريق/.test(n.title)) return "live"; if (n.ref_table === "training_plans" && /مدرب$/.test(n.title)) return "trainees"; if (n.ref_table === "todos" && /خلّص/.test(n.title) && (ST.R.admin || ST.R.manager)) return "tasks"; return NOTIF_GO[n.ref_table]; };
  return `<div class="row"><p class="note spacer">الإشعارات بتتحدث كل دقيقة.</p></div>
  <div class="card">${ST.NOTIF.map((n) => { const g = goFor(n); return `<div class="notif${n.read_at ? "" : " new"}"><div class="row"><b>${esc(n.title)}</b><span class="note">${fmtTs(n.created_at)}</span>
    ${g && TABS.some(([k, , f]) => k === g && f(ST.R)) ? `<button class="btn" data-go="${g}">افتح</button>` : ""}</div>
    ${n.body ? `<div>${esc(n.body)}</div>` : ""}</div>`; }).join("") || empty("bell", "مفيش إشعارات لسه", "هيوصلك إشعار هنا لما طلب يتوافق عليه أو حد يعلق على اجتماعك.")}</div>`;
}
