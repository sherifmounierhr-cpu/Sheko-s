// Split from the old single app.js. State lives in state.js (ST); shared helpers live in core.js.
import { ST } from "../state.js";
import { PAY_M, empty, fmtDate, money } from "./common.js";
import { esc } from "../core.js";

// what an employee sees (hr_my_commissions)
export function mycom() {
  const owed = ST.MYCOM.filter((x) => x.status !== "paid").reduce((a, x) => a + Number(x.amount), 0), paid = ST.MYCOM.filter((x) => x.status === "paid").reduce((a, x) => a + Number(x.amount), 0);
  const lab = (x) => (x.status === "paid" ? ["اتصرفت", "p-ok"] : x.status === "approved" ? ["معتمدة، هتتصرف قريب", "p-info"] : ["اتحصّلت، مستنية اعتماد", "p-warn"]);
  return `<div class="com-hero"><span>عمولاتك المستحقة</span><b class="num">${money(owed)} ج</b><span>اتصرفلك: ${money(paid)} ج</span></div>
  <div class="card">${ST.MYCOM.map((x) => { const [l, c] = lab(x); return `<div class="act"><div class="row"><b class="spacer">${esc(x.project || "-")}</b><span class="pill ${c}">${x.kind === "clawback" ? "استرداد" : l}</span></div>
    <div class="row note"><span class="spacer">${esc(x.unit || "")}${x.parts > 1 ? ` · دفعة ${x.part} من ${x.parts}` : ""} · ${esc(x.role || "")}</span><b class="num${Number(x.amount) < 0 ? " neg" : ""}">${money(Number(x.amount))} ج</b></div>
    ${x.paid_on ? `<div class="note">اتصرفت ${fmtDate(x.paid_on)} · ${esc(PAY_M.find(([k]) => k === x.method)?.[1] || "")}</div>` : ""}</div>`; }).join("") || empty("cash", "مفيش عمولات ظاهرة لك دلوقتي")}</div>`;
}
