// Employees <-> Excel: one sheet to download, edit in bulk, and upload again.
// Only existing employee codes are updated; nothing here deletes anyone.
import { DAYS } from "./engine.js?v=202612231731";
import { makeXlsx } from "./xlsxwrite.js";
import { readSheets } from "./xlsx.js?v=202612231731";
import { toEnglish } from "./names.js";

const YES = "نعم", NO = "لا";
const COLS = [
  ["code", "كود البصمة", 14], ["name", "الاسم بالعربي", 26], ["nameEn", "الاسم بالإنجليزي", 26], ["team", "الفريق", 20], ["job", "الوظيفة", 20],
  ["phone", "رقم الموبايل", 15], ["in", "حضور خاص", 11], ["out", "انصراف خاص", 11], ["off", "يوم الراحة", 12], ["exempt", "مرفوع عنه البصمة", 16], ["mobilePunch", "بصمة موبايل", 13],
  ["active", "شغال", 9], ["workType", "نوع الشغل", 11], ["hireDate", "تاريخ التعيين", 14], ["experience", "الخبرة", 12],
  ["note", "ملاحظة (للقراءة بس)", 34],
];
const WT = { staff: "موظف", freelance: "فريلانس" }, EX = { experienced: "خبرة", fresh: "بدون خبرة" };
const rev = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
const norm = (s) => String(s ?? "").replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim().toLowerCase();

const ymd = (ts) => String(ts || "").slice(0, 10);
const fixPhone = (v) => {
  let t = String(v ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^0-9+]/g, "");
  t = t.replace(/^(\+20|0020|20)(1[0-9]{9})$/, "0$2");
  if (!t) return ""; if (/^1[0-9]{9}$/.test(t)) t = "0" + t;
  return /^01[0-9]{9}$/.test(t) ? t : null;
};

// phones: { code: number } for the people allowed to see them; unknown: fingerprint codes that punched but have no data yet
export function exportEmployees(S, { phones = {}, unknown = [] } = {}) {
  const team = (id) => S.teams.find((t) => t.id === id)?.name || "";
  const byCode = new Map(S.employees.map((e) => [String(e.code), e]));
  const noteOf = new Map(unknown.map((u) => [String(u.code), `بصم ${u.days} يوم${u.last_ts ? "، آخر بصمة " + ymd(u.last_ts) : ""}`]));
  const rows = [COLS.map((c) => c[1])], gone = [COLS.map((c) => c[1])];   // gone: people marked as no longer working, on a second sheet
  for (const e of S.employees) (e.active === false ? gone : rows).push([e.code, e.name, e.nameEnRaw || toEnglish(e.nameAr ?? e.name), team(e.teamId), e.job, phones[e.code] || "", e.in, e.out, e.off === "" ? "" : DAYS[e.off] || "",
    e.exempt ? YES : NO, e.mobilePunch ? YES : NO, e.active !== false ? YES : NO, WT[e.workType] || WT.staff, e.hireDate, EX[e.experience] || "",
    noteOf.has(String(e.code)) ? `${noteOf.get(String(e.code))}. الاسم لسه ناقص` : ""]);
  let fresh = 0;
  for (const u of unknown) {
    if (u.ignored || byCode.has(String(u.code))) continue;
    rows.push([u.code, "", "", "", "", "", "", "", "", NO, NO, YES, WT.staff, "", "", `كود جديد على الجهاز: ${noteOf.get(String(u.code))}. اكتب الاسم عشان يتضاف`]);
    fresh++;
  }
  const w = COLS.map((c) => c[2]);
  return { blob: makeXlsx(rows, "الموظفين", w, gone.length > 1 ? [{ name: "مش شغالين", rows: gone, widths: w }] : []), fresh, gone: gone.length - 1 };
}

const serialDate = (n) => new Date(Math.round((n - 25569) * 86400000)).toISOString().slice(0, 10);
const asDate = (v) => { if (v == null || v === "") return ""; if (typeof v === "number") return serialDate(v); const s = String(v).trim(); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null; };
const asTime = (v) => { if (v == null || v === "") return ""; if (typeof v === "number") { const m = Math.round((v % 1) * 1440); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; } const m = /^(\d{1,2}):(\d{2})/.exec(String(v).trim()); return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null; };
const asBool = (v) => { const s = norm(v); if (["نعم", "yes", "y", "true", "1", "x"].includes(s)) return true; if (["لا", "no", "n", "false", "0", ""].includes(s)) return false; return null; };

// -> { name, changes: [{ code, who, diffs: [[label, old, new]], fields: {key: value} }], errors: [{ row, msg }], same: n }
export async function readEmployeeSheet(file, S, phones = {}) {
  const sheets = await readSheets(file);
  // the first sheet is the working staff; a second sheet (مش شغالين) has the same columns
  const rows = [...(sheets[0]?.rows || []), ...sheets.slice(1).filter((x) => (x.rows[0] || []).map(norm).includes(norm(COLS[0][1]))).flatMap((x) => x.rows.slice(1))];
  const head = (rows[0] || []).map((h) => norm(h)), col = {};
  COLS.forEach(([k, label]) => { const i = head.indexOf(norm(label)); if (i >= 0) col[k] = i; });
  if (col.code == null) throw new Error("no code column");
  const byCode = new Map(S.employees.map((e) => [String(e.code), e])), teams = new Map(S.teams.map((t) => [norm(t.name), t.id]));
  const days = new Map(DAYS.map((d, i) => [norm(d), i])), wt = rev(WT), ex = rev(EX);
  const out = { name: file.name, changes: [], errors: [], same: 0, skipped: 0 };
  const BLANK = { name: "", nameAr: "", nameEnRaw: "", teamId: "", job: "", in: "", out: "", off: "", exempt: false, mobilePunch: false, active: true, workType: "staff", hireDate: "", experience: "" };
  const seen = new Set();
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r], g = (k) => (col[k] == null ? undefined : row[col[k]]);
    const code = String(g("code") ?? "").trim(); if (!code) continue;
    const known = byCode.get(code), bad = (m) => out.errors.push({ row: r + 1, msg: `${code}: ${m}` });
    // a code that punched but isn't an employee yet: it is added only when its Arabic name is filled in
    if (!known && !String(g("name") ?? "").trim()) { out.skipped++; continue; }
    const e = known || { ...BLANK, code };
    if (seen.has(code)) { bad("الكود متكرر في الشيت"); continue; } seen.add(code);
    const want = {}, diffs = [], put = (k, label, newV, oldV, shown = (x) => x) => { if (String(newV ?? "") !== String(oldV ?? "")) { want[k] = newV; diffs.push([label, shown(oldV) || "-", shown(newV) || "-"]); } };
    const label = (k) => COLS.find((c) => c[0] === k)[1];
    if (col.name != null) { const v = String(g("name") ?? "").trim(); if (!v) bad("الاسم بالعربي فاضي"); else put("name", label("name"), v, e.nameAr ?? e.name); }
    if (col.nameEn != null) { const v = String(g("nameEn") ?? "").trim(); if (v.length > 80) bad("الاسم الإنجليزي أطول من 80 حرف"); else put("nameEn", label("nameEn"), v, e.nameEnRaw ?? ""); }
    if (col.team != null) { const v = String(g("team") ?? "").trim(); if (!v) put("teamId", label("team"), "", e.teamId, (x) => S.teams.find((t) => t.id === x)?.name || ""); else if (!teams.has(norm(v))) bad(`الفريق "${v}" مش موجود`); else put("teamId", label("team"), teams.get(norm(v)), e.teamId, (x) => S.teams.find((t) => t.id === x)?.name || ""); }
    if (col.phone != null) { const raw = String(g("phone") ?? "").trim(); if (raw) { const v = fixPhone(raw); if (v === null) bad("رقم الموبايل لازم يبقى 11 رقم يبدأ بـ 01"); else put("phone", label("phone"), v, phones[code] || ""); } }
    if (col.job != null) put("job", label("job"), String(g("job") ?? "").trim(), e.job);
    for (const k of ["in", "out"]) if (col[k] != null) { const v = asTime(g(k)); if (v === null) bad(`${label(k)}: الوقت لازم يبقى مثل 09:00`); else put(k, label(k), v, e[k]); }
    if (col.off != null) { const v = String(g("off") ?? "").trim(); if (!v || ["لا يوجد", "-"].includes(v)) put("off", label("off"), "", e.off, (x) => (x === "" ? "" : DAYS[x])); else if (!days.has(norm(v))) bad(`يوم الراحة "${v}" مش يوم صحيح`); else put("off", label("off"), days.get(norm(v)), e.off, (x) => (x === "" ? "" : DAYS[x])); }
    for (const k of ["exempt", "mobilePunch", "active"]) if (col[k] != null) { const v = asBool(g(k)); if (v === null) bad(`${label(k)}: اكتب نعم أو لا`); else put(k, label(k), v, k === "active" ? e.active !== false : !!e[k], (x) => (x ? YES : NO)); }
    if (col.workType != null) { const v = wt[String(g("workType") ?? "").trim()]; if (!v) bad(`نوع الشغل لازم يبقى موظف أو فريلانس`); else put("workType", label("workType"), v, e.workType || "staff", (x) => WT[x]); }
    if (col.hireDate != null) { const v = asDate(g("hireDate")); if (v === null) bad("تاريخ التعيين لازم يبقى مثل 2026-01-31"); else put("hireDate", label("hireDate"), v, e.hireDate); }
    if (col.experience != null) { const t = String(g("experience") ?? "").trim(), v = t ? ex[t] : ""; if (t && !v) bad("الخبرة لازم تبقى خبرة أو بدون خبرة"); else put("experience", label("experience"), v, e.experience, (x) => EX[x] || ""); }
    if (!known) diffs.unshift(["موظف جديد", "", `كود ${code}`]);
    if (diffs.length) out.changes.push({ code, who: e.name || String(g("name") ?? "").trim(), add: !known, diffs, fields: want }); else out.same++;
  }
  return out;
}
