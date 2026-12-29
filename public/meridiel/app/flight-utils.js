// Accepts YYYY-MM-DD, YYYY/M/D and YYYY.M.D; returns ISO or null for
// anything that is not a real calendar date.
export function normalizeDate(value) {
  const m = String(value || "").trim().match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 1900 || mo < 1 || mo > 12 || d < 1) return null;
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return null;
  return `${m[1]}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function normFlightNo(v) { return String(v || "").replace(/\s+/g, "").toUpperCase(); }

// Two records describe the same flight when date, route and flight number
// all match (a missing flight number only matches another missing one).
export function flightKey(f) {
  return [f.date, String(f.o || "").toUpperCase(), String(f.d || "").toUpperCase(), normFlightNo(f.flightNo)].join("|");
}
