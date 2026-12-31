import { AIRPORT_ALIASES } from "./airport-aliases.js";

export const defaults = { query: "", airport: "", year: "", fav: false, sort: "new" };

const normalize = (text) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const airportText = (p) => [p.code, p.name, p.city, p.country, AIRPORT_ALIASES[p.code]].join(" ");

export function filterLog(flights, filters) {
  const terms = normalize(filters.query.trim()).split(/\s+/).filter(Boolean);
  const results = flights.filter((f) => {
    if (filters.airport && f.from.code !== filters.airport && f.to.code !== filters.airport) return false;
    if (filters.year && String(f.year) !== filters.year) return false;
    if (filters.fav && !f.fav) return false;
    if (!terms.length) return true;
    const text = normalize([
      airportText(f.from), airportText(f.to), f.date, f.airline, f.flightNo,
      f.flightNo?.replace(/\s/g, ""), f.craft, f.reg, f.notes,
    ].join(" "));
    return terms.every((term) => text.includes(term));
  });
  return results.sort((a, b) => {
    if (filters.sort === "far" && a.km !== b.km) return b.km - a.km;
    return (filters.sort === "old" ? 1 : -1) * String(a.date).localeCompare(String(b.date));
  });
}

export function highlights(flights) {
  let longest;
  const airports = new Map();
  for (const f of flights) {
    if (!longest || f.km > longest.km) longest = f;
    for (const p of [f.from, f.to]) {
      if (!p.code) continue;
      const row = airports.get(p.code) || { ...p, visits: 0 };
      row.visits++;
      airports.set(p.code, row);
    }
  }
  const busiest = [...airports.values()].sort((a, b) => b.visits - a.visits || a.code.localeCompare(b.code));
  return { longest, busiest: busiest.slice(0, 3) };
}

export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}
