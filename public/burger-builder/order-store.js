/* global indexedDB, localStorage, navigator, BroadcastChannel, addEventListener, document */
const key = "milifix-burger-order";

export function createOrderStore(initialEntries, onChange) {
  let memory = { revision: 0, entries: initialEntries, cleared: [] };
  let channel;
  try { channel = new BroadcastChannel(key); } catch { /* use storage and visibility events */ }
  const database = new Promise(resolve => {
    try {
      const request = indexedDB.open(key, 1);
      request.onupgradeneeded = () => request.result.createObjectStore("cart");
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  function updated(snapshot, mutate) {
    const result = mutate?.(snapshot);
    if (mutate) snapshot.revision++;
    return { snapshot, result };
  }

  async function transaction(mutate) {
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
          if (!request.result || mutate) store.put(outcome.snapshot, "current");
        };
      });
    }
    const fallback = () => {
      let snapshot;
      try { snapshot = JSON.parse(localStorage.getItem(key)); } catch { /* storage can be disabled */ }
      const outcome = updated(snapshot ?? memory, mutate);
      memory = outcome.snapshot;
      if (!snapshot || mutate) {
        try { localStorage.setItem(key, JSON.stringify(memory)); } catch { /* keep the in-memory order */ }
      }
      return outcome;
    };
    return navigator.locks ? navigator.locks.request(key, fallback) : fallback();
  }

  const read = async () => (await transaction()).snapshot;
  const refresh = () => read().then(onChange).catch(() => {});
  if (channel) channel.onmessage = refresh;
  addEventListener("storage", event => {
    if (event.key === key || event.key === key + "-revision") refresh();
  });
  addEventListener("pageshow", refresh);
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
