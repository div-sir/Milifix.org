/* ============================================================
   MERIDIEL — Public share links (browser side)
   toSnapshot() decides what leaves the device: routes, the month of
   each flight and the airline. The server's schema is strict and
   rejects anything else, so the two must change together.
   ============================================================ */

export const SHARE_ENDPOINT = "/api/meridiel/share";
const STORE_KEY = "fa-share";
const ID_RE = /^[abcdefghjkmnpqrstuvwxyz23456789]{10}$/;
// Placeholder airline names the app stores when none was entered.
const PLACEHOLDER_AIRLINES = new Set(["Personal", "個人"]);

export function sharedIdFrom(loc) {
  const path = String(loc.pathname || "").match(/\/meridiel\/s\/([^/?#]+)\/?$/);
  const candidate = path ? path[1] : new URLSearchParams(loc.search || "").get("s");
  return candidate && ID_RE.test(candidate) ? candidate : null;
}

export function shareUrl(id, origin) {
  return `${origin}/meridiel/s/${id}`;
}

const round = (n) => Math.round(n * 1e4) / 1e4;
const usable = (p) => p && /^[A-Z]{3}$/.test(p.code || "") && isFinite(p.lat) && isFinite(p.lng);
const airport = (p) => ({
  code: p.code,
  city: String(p.city || "").slice(0, 80),
  country: String(p.country || "").slice(0, 80),
  cc: /^[a-z]{2}$/.test(p.cc || "") ? p.cc : "",
  lat: round(p.lat),
  lng: round(p.lng),
});

export function toSnapshot(flights) {
  return flights
    .filter((f) => f && usable(f.from) && usable(f.to) && /^\d{4}-\d{2}/.test(String(f.date || "")))
    .map((f) => {
      const airline = String(f.airline || "").trim();
      const entry = { month: String(f.date).slice(0, 7), from: airport(f.from), to: airport(f.to) };
      if (airline && !PLACEHOLDER_AIRLINES.has(airline)) entry.airline = airline.slice(0, 80);
      return entry;
    })
    .sort((a, b) => a.month.localeCompare(b.month));
}

// Rebuild app-shaped flights from a public snapshot.
export function fromSnapshot(snapshot, { distKm, durMin }) {
  return (snapshot.flights || []).map((f, i) => {
    const km = distKm(f.from, f.to);
    return {
      id: `shared-${i}`,
      date: f.month,
      year: +f.month.slice(0, 4),
      o: f.from.code,
      d: f.to.code,
      airline: f.airline || "—",
      craft: "—",
      seat: "—",
      from: { ...f.from },
      to: { ...f.to },
      km,
      miles: Math.round(km * 0.621371),
      dur: durMin(km),
    };
  });
}

export function newOwnerSecret() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function loadShareRecord(storage, key = STORE_KEY) {
  try {
    const record = JSON.parse(storage.getItem(key) || "null");
    return record && ID_RE.test(record.id) && /^[a-f0-9]{32}$/.test(record.owner) ? record : null;
  } catch (e) { return null; }
}

export function saveShareRecord(storage, record, key = STORE_KEY) {
  try {
    if (record) storage.setItem(key, JSON.stringify(record));
    else storage.removeItem(key);
  } catch (e) { /* private mode: the link still works, it just can't be edited later */ }
}

async function call(body) {
  const response = await fetch(SHARE_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "http");
    error.code = data.error || String(response.status);
    throw error;
  }
  return data;
}

export const createShare = (owner, name, flights) => call({ action: "create", owner, name, flights });
export const updateShare = (id, owner, name, flights) => call({ action: "update", id, owner, name, flights });
export const deleteShare = (id, owner) => call({ action: "delete", id, owner });

export async function fetchShare(id) {
  const response = await fetch(`${SHARE_ENDPOINT}?id=${encodeURIComponent(id)}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "http");
    error.code = response.status === 404 ? "missing" : data.error || String(response.status);
    throw error;
  }
  return data;
}
