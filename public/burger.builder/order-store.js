/* global indexedDB, localStorage, navigator, BroadcastChannel, addEventListener, document */
const key = "milifix-burger-order";

export function createOrderStore(initialEntries, onChange, onReset) {
  let memory = { revision: 0, entries: initialEntries, cleared: [] };
  let fallbackStored = false;
  let channel;
  try { channel = new BroadcastChannel(key); } catch { /* use storage and visibility events */ }
  function forgetOrder() {
    memory = { revision: 0, entries: [], cleared: [] };
    fallbackStored = false;
    onReset(memory);
  }

  function openDatabase() {
    return new Promise(resolve => {
      try {
        const request = indexedDB.open(key, 1);
        request.onupgradeneeded = () => request.result.createObjectStore("cart");
        request.onsuccess = () => {
          const db = request.result;
          const resetConnection = () => {
            database = null;
            try { localStorage.removeItem(key); } catch { /* storage can be disabled */ }
            forgetOrder();
          };
          db.onclose = resetConnection;
          db.onversionchange = event => {
            db.close();
            database = null;
            if (event.newVersion === null) resetConnection();
          };
          resolve(db);
        };
        request.onerror = request.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  let database = openDatabase();

  function updated(snapshot, mutate) {
    if (mutate && snapshot.undo?.expires <= Date.now()) snapshot.undo = null;
    const result = mutate?.(snapshot);
    if (mutate) snapshot.revision++;
    return { snapshot, result };
  }

  async function transaction(mutate, sync = false) {
    if (!database && (mutate || sync)) database = openDatabase();
    if (!database) return { snapshot: memory };
    const db = await database;
    if (db) {
      return new Promise((resolve, reject) => {
        const tx = db.transaction("cart", "readwrite");
        const store = tx.objectStore("cart");
        const request = store.get("current");
        let outcome;
        tx.oncomplete = () => resolve(outcome);
        tx.onabort = () => reject(tx.error);
        request.onsuccess = () => {
          outcome = updated(request.result ?? memory, mutate);
          if (mutate || (!request.result && memory.entries.length)) store.put(outcome.snapshot, "current");
        };
      });
    }
    const fallback = () => {
      let snapshot;
      try {
        snapshot = JSON.parse(localStorage.getItem(key));
        if (!snapshot && fallbackStored) forgetOrder();
      } catch { /* storage can be disabled */ }
      const outcome = updated(snapshot ?? memory, mutate);
      memory = outcome.snapshot;
      if (snapshot) fallbackStored = true;
      if (mutate || (!snapshot && memory.entries.length)) {
        try {
          localStorage.setItem(key, JSON.stringify(memory));
          fallbackStored = true;
        } catch { /* keep the in-memory order */ }
      }
      return outcome;
    };
    return navigator.locks ? navigator.locks.request(key, fallback) : fallback();
  }

  const read = async () => (await transaction()).snapshot;
  const refresh = (sync = false) => transaction(undefined, sync).then(({ snapshot })=>onChange(snapshot)).catch(() => {});
  if (channel) channel.onmessage = () => refresh(true);
  addEventListener("storage", event => {
    if (event.key === key || event.key === key + "-revision" || event.key === null) refresh(event.newValue !== null);
  });
  addEventListener("pageshow", () => refresh());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
  return {
    read,
    async mutate(change) {
      const { snapshot, result } = await transaction(change);
      onChange(snapshot);
      channel?.postMessage(snapshot.revision);
      try { localStorage.setItem(key + "-revision", String(snapshot.revision)); } catch { /* broadcast may still work */ }
      return result;
    },
  };
}
