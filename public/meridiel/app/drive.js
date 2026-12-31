import { MeridielData } from "./model.js";

const files = "https://www.googleapis.com/drive/v3/files";
const legacy = "meridiel-flights.json";
const snapshot = "meridiel-flights-v2.json";
const merge = MeridielData.mergeByFlightId;

// Snapshots are immutable. Two devices may append concurrently, but neither
// can overwrite the other's file. Only retire v2 copies we actually merged,
// after Drive has acknowledged their successor. Older clients own legacy.
export function driveStore(request) {
  async function list() {
    const params = new URLSearchParams({
      spaces: "appDataFolder",
      fields: "nextPageToken,incompleteSearch,files(id,name)",
      q: "trashed=false and (name='" + legacy + "' or name='" + snapshot + "')",
    });
    const result = [];
    for (;;) {
      const r = await request(files + "?" + params);
      if (!r.ok) throw new Error("drive list " + r.status);
      const page = await r.json();
      if (page.incompleteSearch || !Array.isArray(page.files)) throw new Error("incomplete drive list");
      result.push(...page.files);
      if (!page.nextPageToken) return result.sort((a, b) => a.id.localeCompare(b.id));
      params.set("pageToken", page.nextPageToken);
    }
  }

  async function read() {
    // A concurrent writer may have compacted the list between LIST and GET.
    retry: for (let attempt = 0; attempt < 3; attempt++) {
      const entries = await list();
      let records = [];
      const included = [];
      for (const file of entries) {
        if (!file.id || (file.name !== snapshot && file.name !== legacy)) throw new Error("invalid drive entry");
        const r = await request(files + "/" + encodeURIComponent(file.id) + "?alt=media");
        if (r.status === 404) continue retry;
        if (!r.ok) throw new Error("drive load " + r.status);
        const data = await r.json();
        if (!Array.isArray(data) || data.some(f => !f || f.id == null)) throw new Error("invalid drive data");
        records = merge(data, records);
        if (file.name === snapshot) included.push(file.id);
      }
      return { records, included };
    }
    throw new Error("drive changed during read");
  }

  async function save(local) {
    const { records, included } = await read();
    const merged = merge(local, records);
    const body = JSON.stringify(merged);
    if (included.length < 2 && body === JSON.stringify(records)) return merged;

    const boundary = "meridiel" + Math.random().toString(36).slice(2);
    const multipart = [
      "--" + boundary, "Content-Type: application/json; charset=UTF-8", "",
      JSON.stringify({ name: snapshot, parents: ["appDataFolder"] }),
      "--" + boundary, "Content-Type: application/json", "", body,
      "--" + boundary + "--",
    ].join("\r\n");
    const r = await request("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
      method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + boundary }, body: multipart,
    });
    if (!r.ok) throw new Error("drive create " + r.status);
    const created = await r.json();
    if (!created.id || included.includes(created.id)) throw new Error("unconfirmed drive save");
    for (const id of included) {
      const retired = await request(files + "/" + encodeURIComponent(id), { method: "DELETE" });
      if (!retired.ok && retired.status !== 404) throw new Error("drive cleanup " + retired.status);
    }
    return merged;
  }

  return { load: async () => (await read()).records, save };
}
