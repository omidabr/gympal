// GymPal storage: IndexedDB "gympal". Plain objects with id + updatedAt, so sync can be added later.
// Never touches localStorage (the old gym-plan app uses omid* keys on the same origin).
const NAME = 'gympal', VERSION = 2;
const STORES = ['workouts', 'notes', 'settings', 'plans'];
let dbp;

export function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function run(store, mode, fn) {
  return open().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const out = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(out && 'result' in out ? out.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

export const get = (store, id) => run(store, 'readonly', s => s.get(id));
export const getAll = store => run(store, 'readonly', s => s.getAll());
export const remove = (store, id) => run(store, 'readwrite', s => s.delete(id));
export function put(store, obj) {
  obj.updatedAt = Date.now();
  return run(store, 'readwrite', s => s.put(obj)).then(() => obj);
}
// keeps the record exactly as given (used by Restore, so a restored record keeps its own updatedAt)
export const putRaw = (store, obj) => run(store, 'readwrite', s => s.put(obj));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// settings are stored as {id:'key', value}
export const getSetting = (key, fallback) => get('settings', key).then(r => (r ? r.value : fallback));
export const setSetting = (key, value) => put('settings', { id: key, value });
