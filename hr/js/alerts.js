// The alerts a person is due at a given minute: break start, a warning before it ends, break end, and the prayers
// that fall inside their work hours. One set of rules, used by the portal (an alert bar while it is open) and by the
// Neon Function that sends the same alerts to phones when the portal is closed (neon/027_push.sql, functions/push).
// Times are minutes from midnight in Cairo; `day` is the Cairo date as YYYY-MM-DD.
import { prayerTimes, PRAYER_NAMES } from "./prayer.js?v=202612231721";

export const GRACE = 2;   // an alert still counts if the minute it was due is up to two minutes old

const toMin = (t) => { if (!t) return null; const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
export const to12 = (m) => { if (m == null) return ""; let h = Math.floor(m / 60); const mm = String(m % 60).padStart(2, "0"), p = h >= 12 ? "م" : "ص"; h = h % 12 || 12; return `${h}:${mm} ${p}`; };
const N0 = (v) => Number(v) || 0;

// a working day: not a weekly day off (company or personal) and not an official holiday
export function isWorkDay(st, offDay, day) {
  const w = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)))).getUTCDay();
  if ((st.weekend || [5]).map(Number).includes(w)) return false;
  if (offDay !== "" && offDay != null && Number(offDay) === w) return false;
  return !(st.holidays || []).includes(day);
}

const PLACE_DEFAULT = [31.2001, 29.9187];   // Alexandria, until the office location is set
export const placeOf = (st) => (st.office?.lat && st.office?.lng ? [Number(st.office.lat), Number(st.office.lng)] : PLACE_DEFAULT);

// the prayers (Dhuhr, Asr, Maghrib) that fall inside the person's work hours that day
export function prayersOn(st, person, day) {
  const [y, m, d] = day.split("-").map(Number), [lat, lng] = placeOf(st), t = prayerTimes(y, m, d, lat, lng);
  const from = toMin(person.shiftIn || st.in), to = toMin(person.shiftOut || st.out);
  return ["dhuhr", "asr", "maghrib"].map((k) => ({ k, at: t[k] })).filter((p) => p.at >= from && p.at < to);
}

// person: { shiftIn, shiftOut, off, brk: { start, end } | null, wantBreak, wantPrayer, muslim }
export function dueAlerts({ st, person, day, nowMin }) {
  if (!isWorkDay(st, person.off, day)) return [];
  const out = [], due = (at) => nowMin >= at && nowMin <= at + GRACE;
  if (st.breakOn !== false && person.brk && person.wantBreak !== false) {
    const s = toMin(person.brk.start), e = toMin(person.brk.end), w = N0(st.breakWarn);
    if (due(s)) out.push({ kind: "start", at: s, title: "بدأ البريك", body: `لحد ${to12(e)} (${e - s} دقيقة)`, text: `بدأ البريك لحد ${to12(e)} (${e - s} دقيقة)` });
    if (w > 0 && e - w > s && due(e - w)) out.push({ kind: "warn", at: e - w, title: "البريك قرّب يخلص", body: `فاضل ${w} دقايق`, text: `فاضل ${w} دقايق على نهاية البريك` });
    if (due(e)) out.push({ kind: "end", at: e, title: "انتهى وقت البريك", body: "يلا نرجع للشغل", text: "انتهى وقت البريك، يلا نرجع للشغل" });
  }
  if (st.prayerOn !== false && person.muslim && person.wantPrayer !== false) {
    const len = N0(st.prayerMin) || 15;
    for (const p of prayersOn(st, person, day)) if (due(p.at)) out.push({ kind: `pray-${p.k}`, at: p.at, title: `حان وقت صلاة ${PRAYER_NAMES[p.k]}`, body: `عندك ${len} دقيقة`, text: `حان وقت صلاة ${PRAYER_NAMES[p.k]}، عندك ${len} دقيقة` });
  }
  return out;
}
