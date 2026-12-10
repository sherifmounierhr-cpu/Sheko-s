// Prayer times for a place and a day, worked out in the browser: no outside service and nothing leaves the phone.
// Method of the Egyptian General Authority of Survey, with Asr at the standard shadow length. Only the three prayers
// that fall in work hours are made (Dhuhr, Asr, Maghrib); Fajr and Isha are not needed. Accurate to about a minute.
// Minutes are counted from local midnight in the given time zone (Cairo, with its summer time).

const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;

// the zone's offset from UTC in minutes on that day (summer time included)
function offsetMinutes(y, m, d, tz) {
  const t = new Date(Date.UTC(y, m - 1, d, 12));
  const g = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(t).map((p) => [p.type, p.value]));
  return (Date.UTC(Number(g.year), Number(g.month) - 1, Number(g.day), Number(g.hour), Number(g.minute)) - t.getTime()) / 60000;
}

// the sun's equation of time (minutes) and declination (radians) at an hour of the day (NOAA's series)
function sun(doy, hour) {
  const g = ((2 * Math.PI) / 365) * (doy - 1 + (hour - 12) / 24);
  return {
    eqt: 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)),
    dec: 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g),
  };
}

export function prayerTimes(y, m, d, lat, lng, tz = "Africa/Cairo") {
  const doy = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5), off = offsetMinutes(y, m, d, tz), L = rad(lat);
  const transit = (hour) => 720 - 4 * lng - sun(doy, hour).eqt + off;        // the sun crosses the meridian (minutes from midnight)
  const noon = transit(12);
  // the time the sun reaches an altitude, solved twice: the sun moves, so its values are taken at the event's own hour
  const after = (altOf) => {
    let t = noon;
    for (let i = 0; i < 2; i++) {
      const { dec } = sun(doy, t / 60), alt = altOf(dec);
      t = transit(t / 60) + 4 * deg(Math.acos((Math.sin(rad(alt)) - Math.sin(L) * Math.sin(dec)) / (Math.cos(L) * Math.cos(dec))));
    }
    return t;
  };
  return {
    dhuhr: Math.round(noon + 1),                                              // the method adds one minute after the meridian
    asr: Math.round(after((dec) => deg(Math.atan(1 / (1 + Math.tan(Math.abs(L - dec))))))),
    maghrib: Math.round(after(() => -0.833)),                                 // sunset (the sun's edge and refraction)
  };
}

export const PRAYER_NAMES = { dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب" };
