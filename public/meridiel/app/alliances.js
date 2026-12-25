/* ============================================================
   MERIDIEL — Airline alliance membership
   ------------------------------------------------------------
   Which alliance a flight counted toward, by the airline's IATA code
   and the flight's date. Membership changes over time (SAS moved to
   SkyTeam in 2024, ITA to Star Alliance in 2026, Asiana left when it
   merged into Korean Air), so each entry carries the dates it held;
   a past flight is counted where the airline stood *then*.

   Checked 2026-12 against recent published member lists (the official
   alliance sites could not be fetched from the build environment):
   Star Alliance 25, oneworld 15 (Alaska + Hawaiian as Alaska Air
   Group, listed separately here), SkyTeam 18. Update this file when an
   alliance changes; `test/meridiel-alliances.test.ts` pins the counts.
   Ranges are inclusive dates "YYYY-MM-DD"; open ends mean "still". A
   shared atlas only knows a flight's month, which is read as its 1st:
   right for switches on the 1st (SAS, ITA), and otherwise off by at
   most the days of the month in which an airline joined or left.
   ============================================================ */

export const ALLIANCES_CHECKED = "2026-12";

export const ALLIANCES = [
  { id: "star", slug: "star-alliance", name: "Star Alliance" },
  { id: "oneworld", slug: "oneworld", name: "oneworld" },
  { id: "skyteam", slug: "skyteam", name: "SkyTeam" },
];

// code → [[allianceId, fromDate|null, toDate|null], ...]
const M = (id, from = null, to = null) => [id, from, to];
const MEMBERSHIP = {
  // ---- Star Alliance ----
  A3: [M("star")], AC: [M("star")], CA: [M("star")], AI: [M("star")],
  NZ: [M("star")], NH: [M("star")], OS: [M("star")], AV: [M("star")],
  SN: [M("star")], CM: [M("star")], OU: [M("star")], MS: [M("star")],
  ET: [M("star")], BR: [M("star")], LO: [M("star")], LH: [M("star")],
  ZH: [M("star")], SQ: [M("star")], SA: [M("star")], LX: [M("star")],
  TP: [M("star")], TG: [M("star")], TK: [M("star")], UA: [M("star")],
  // ITA (code AZ, as Alitalia before it): SkyTeam until it left at the
  // end of April 2025, unaligned in between, Star Alliance from 2026-04-01.
  AZ: [M("skyteam", null, "2025-04-30"), M("star", "2026-04-01")],
  // Asiana left Star Alliance on 2026-12-16 when it merged into Korean Air.
  OZ: [M("star", null, "2026-12-15")],

  // ---- oneworld ----
  AA: [M("oneworld")], BA: [M("oneworld")], CX: [M("oneworld")],
  FJ: [M("oneworld")], AY: [M("oneworld")], IB: [M("oneworld")],
  JL: [M("oneworld")], MH: [M("oneworld")], WY: [M("oneworld")],
  QF: [M("oneworld")], QR: [M("oneworld")], AT: [M("oneworld")],
  RJ: [M("oneworld")], UL: [M("oneworld")],
  AS: [M("oneworld", "2021-03-31")],
  HA: [M("oneworld", "2026-04-23")], // via Alaska Air Group

  // ---- SkyTeam ----
  AR: [M("skyteam")], AM: [M("skyteam")], UX: [M("skyteam")],
  AF: [M("skyteam")], CI: [M("skyteam")], MU: [M("skyteam")],
  DL: [M("skyteam")], GA: [M("skyteam")], KQ: [M("skyteam")],
  KL: [M("skyteam")], KE: [M("skyteam")], ME: [M("skyteam")],
  SV: [M("skyteam")], RO: [M("skyteam")], VN: [M("skyteam")],
  VS: [M("skyteam")], MF: [M("skyteam")],
  // SAS: Star Alliance until 2024-08-31, SkyTeam from 2024-09-01.
  SK: [M("star", null, "2024-08-31"), M("skyteam", "2024-09-01")],
  // Former members, so older flights still count where they belonged.
  CZ: [M("skyteam", null, "2018-12-31")], // China Southern
  SU: [M("skyteam", null, "2022-04-27")], // Aeroflot, suspended
};

// Names people type (or that boarding passes and old imports carry) for
// the carriers whose flights most often have no flight number.
const NAME_ALIASES = {
  "長榮航空": "BR", "长荣航空": "BR", "エバー航空": "BR", "eva airways": "BR",
  "中華航空": "CI", "中华航空": "CI", "チャイナエアライン": "CI",
  "國泰航空": "CX", "国泰航空": "CX", "キャセイパシフィック航空": "CX",
  "日本航空": "JL", "日航": "JL", "jal": "JL",
  "全日空": "NH", "全日本空輸": "NH", "all nippon airways": "NH",
  "新加坡航空": "SQ", "シンガポール航空": "SQ",
  "大韓航空": "KE", "大韩航空": "KE", "韓亞航空": "OZ", "韩亚航空": "OZ",
  "聯合航空": "UA", "联合航空": "UA", "united": "UA",
  "達美航空": "DL", "达美航空": "DL", "delta": "DL",
  "美國航空": "AA", "美国航空": "AA", "american": "AA",
  "泰國航空": "TG", "泰国航空": "TG", "thai airways international": "TG",
  "越南航空": "VN", "土耳其航空": "TK", "漢莎航空": "LH", "汉莎航空": "LH",
  "法國航空": "AF", "法国航空": "AF", "荷蘭皇家航空": "KL", "英國航空": "BA",
  "卡達航空": "QR", "卡塔尔航空": "QR", "澳洲航空": "QF", "馬來西亞航空": "MH",
  "中國國際航空": "CA", "中国国际航空": "CA", "中國東方航空": "MU", "中国东方航空": "MU",
  "swiss international air lines": "LX", "sas scandinavian": "SK",
  "scandinavian airlines": "SK", "xiamen air": "MF", "ita airways": "AZ",
};

const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

/** IATA code for a flight: its flight number's prefix, else its airline name. */
export function airlineCodeOf(flight, airlineCodes) {
  const no = String(flight.flightNo || "").trim().toUpperCase();
  const m = no.match(/^([A-Z0-9]{2})\s*\d/);
  if (m && /[A-Z]/.test(m[1])) return m[1];
  const name = norm(flight.airline);
  if (!name) return "";
  if (NAME_ALIASES[name]) return NAME_ALIASES[name];
  return nameIndex(airlineCodes).get(name) || "";
}

// name → code, rebuilt only when the airline list grows (the full
// OpenFlights list is merged in after start-up).
const INDEXES = new WeakMap();
function nameIndex(airlineCodes) {
  if (!airlineCodes) return new Map();
  const hit = INDEXES.get(airlineCodes);
  if (hit && hit.size === airlineCodes.size) return hit.index;
  const index = new Map();
  for (const [code, n] of airlineCodes) {
    const key = norm(n);
    if (key && !index.has(key)) index.set(key, code);
  }
  INDEXES.set(airlineCodes, { size: airlineCodes.size, index });
  return index;
}

/** Alliance id ("star" | "oneworld" | "skyteam") for a code on a date ("YYYY-MM-DD" or "YYYY-MM"), or "". */
export function allianceFor(code, date) {
  const spans = MEMBERSHIP[code];
  if (!spans) return "";
  // A month-only date (shared atlases) is read as the 1st of that month.
  const raw = /^\d{4}-\d{2}/.test(date || "") ? date.slice(0, 10) : null;
  const at = raw && raw.length === 7 ? raw + "-01" : raw;
  for (const [id, from, to] of spans) {
    if (!at) { if (to === null) return id; continue; }
    if ((from === null || at >= from) && (to === null || at <= to)) return id;
  }
  return "";
}

/**
 * Segments and miles per alliance. `other` counts flights whose airline is
 * known but unaligned (or was, on that date); `unknown` those with no
 * recognisable airline at all, so the UI can say what it couldn't sort.
 */
export function allianceSummary(flights, airlineCodes) {
  const by = Object.fromEntries(ALLIANCES.map((a) => [a.id, { ...a, segments: 0, miles: 0, airlines: new Set() }]));
  let other = 0, unknown = 0, total = 0;
  for (const f of flights || []) {
    total++;
    const code = airlineCodeOf(f, airlineCodes);
    if (!code) { unknown++; continue; }
    const id = allianceFor(code, f.date);
    if (!id) { other++; continue; }
    by[id].segments++;
    by[id].miles += Number(f.miles) || 0;
    by[id].airlines.add(f.airline || code);
  }
  const rows = ALLIANCES.map((a) => {
    const r = by[a.id];
    return { ...r, airlines: [...r.airlines].sort(), share: total ? r.segments / total : 0 };
  }).filter((r) => r.segments > 0).sort((a, b) => b.segments - a.segments || b.miles - a.miles);
  return { rows, other, unknown, total };
}

/** Milifix page for an alliance (the travel guide is Traditional Chinese only). */
export function alliancePageUrl(alliance) {
  return `/zh/travel/programs/${alliance.slug}/`;
}

/** Exposed for tests: every code currently in each alliance. */
export function currentMembers(date) {
  const out = Object.fromEntries(ALLIANCES.map((a) => [a.id, []]));
  for (const code of Object.keys(MEMBERSHIP)) {
    const id = allianceFor(code, date);
    if (id) out[id].push(code);
  }
  return out;
}
