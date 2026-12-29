/* Versioned, local-only data interchange. Never read account or share keys. */
import { MeridielData } from "./model.js";
import { normalizeDate } from "./flight-utils.js";

const strings = ["airline", "craft", "seat", "flightNo", "reg", "notes"];
const check = (ok) => {
  if (!ok) throw new Error("Invalid Meridiel backup");
};
const timestamp = (n) => Number.isSafeInteger(n) && n >= 0;
const text = (s) => {
  check(s == null || typeof s === "string");
  return s || "";
};

function airport(code, point, atlas) {
  check(typeof code === "string" && /^[A-Z]{3}$/.test(code));
  const p = point ?? atlas.AIRPORTS[code];
  check(p && (!p.code || p.code === code));
  check(Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Number.isFinite(p.lng) && Math.abs(p.lng) <= 180);
  return {
    code, lat: p.lat, lng: p.lng,
    name: text(p.name), city: text(p.city), country: text(p.country), cc: text(p.cc),
  };
}

function readRecord(r, atlas) {
  check(r && typeof r === "object" && !Array.isArray(r));
  const { id, updatedAt = 0, deletedAt = 0 } = r;
  check((typeof id === "string" && id.trim().length > 0) || Number.isSafeInteger(id));
  check(timestamp(updatedAt) && timestamp(deletedAt));
  if (deletedAt) return { id, updatedAt, deletedAt };

  const date = normalizeDate(r.date);
  check(date && r.o !== r.d);
  const from = airport(r.o, r.from, atlas);
  const to = airport(r.d, r.to, atlas);
  const km = atlas.distKm(from, to);
  const row = {
    id, updatedAt, date, year: +date.slice(0, 4), o: from.code, d: to.code, from, to,
    km, miles: Math.round(km * .621371), dur: atlas.durMin(km),
  };
  for (const field of strings) row[field] = text(r[field]);
  if (r.fav != null) {
    check(typeof r.fav === "boolean");
    row.fav = r.fav;
  }
  if (r.photo) {
    check(typeof r.photo === "string" && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(r.photo));
    row.photo = r.photo;
  }
  return row;
}

export function exportBackup(records, atlas) {
  const flights = records.map((r) => readRecord(r, atlas));
  return JSON.stringify({ app: "meridiel", version: 1, exportedAt: new Date().toISOString(), flights });
}

export function previewBackup(source, current, atlas) {
  const data = JSON.parse(source.replace(/^\uFEFF/, ""));
  // v0 is the original bare array stored locally and in Drive.
  const legacy = Array.isArray(data);
  check(legacy || (data?.app === "meridiel" && data.version === 1));
  const rows = legacy ? data : data.flights;
  check(Array.isArray(rows));
  const ids = new Set();
  const incoming = rows.map((r) => {
    const record = readRecord(r, atlas);
    check(!ids.has(record.id));
    ids.add(record.id);
    return record;
  });
  const previous = new Map(current.map((r) => [r.id, r]));
  // Current log wins ties, with deletion precedence supplied by the common
  // merge policy. Absence in an older export never means deletion.
  const merged = MeridielData.mergeByFlightId(incoming, current);
  const counts = { added: 0, updated: 0, deleted: 0, tombstones: 0 };
  const changes = [];
  for (const row of merged) {
    const prev = previous.get(row.id);
    if (row === prev) continue;
    const action = row.deletedAt
      ? (prev && !prev.deletedAt ? "deleted" : "tombstones")
      : (prev && !prev.deletedAt ? "updated" : "added");
    counts[action]++;
    if (action !== "tombstones") changes.push({ action, flight: row.deletedAt ? prev : row });
  }
  return { merged, counts, changes };
}

function cell(value) {
  let str = String(value ?? "");
  // Keep formula-like text inert when opening the file in a spreadsheet.
  if (/^\s*[-=+@]/.test(str)) str = "'" + str;
  return '"' + str.replaceAll('"', '""') + '"';
}

export function exportCsv(records) {
  const rows = MeridielData.activeRecords(records).map((r) =>
    [r.date, r.o, r.d, ...strings.map((k) => r[k] === "—" ? "" : r[k])].map(cell).join(","));
  return "\uFEFFdate,from,to,airline,aircraft,seat,flight_no,registration,notes\r\n" + rows.join("\r\n") + "\r\n";
}
