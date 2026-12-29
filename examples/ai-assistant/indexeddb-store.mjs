// Browser host adapter. NSH applications can instead use createNshRuntime().
export async function indexedDbStore(name = "maomi-agent") {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("state");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  db.onversionchange = () => db.close();
  function transaction(mode, operation) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction("state", mode);
      const request = operation(tx.objectStore("state"));
      tx.oncomplete = () => resolve(request.result ?? null);
      tx.onabort = () => reject(tx.error ?? new Error("transaction_aborted"));
    });
  }
  return {
    read: (key) => transaction("readonly", (s) => s.get(key)),
    write: (key, value) => transaction("readwrite", (s) => s.put(value, key)).then(() => {}),
    remove: (key) => transaction("readwrite", (s) => s.delete(key)).then(() => {}),
    keys: (prefix) => transaction("readonly", (s) => s.getAllKeys(IDBKeyRange.bound(prefix, prefix + "\uffff"))),
    close: () => db.close(),
  };
}
