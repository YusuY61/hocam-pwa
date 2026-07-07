// Hocam PWA — veri katmanı. Tüm durum tek IndexedDB blob'unda; bellekte diziler.
// Tarihler epoch-ms (number), tutarlar ₺ (number, tam sayı).

const DB_NAME = "hocam-db";
const STORE = "kv";
const KEY = "state";

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbLoad() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function dbSave(state) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(state, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function defaultState() {
  return {
    students: [],       // {id, name, age|null, fee, createdAt, parents:[{id,name,phone,createdAt}]}
    lessons: [],        // {id, studentId, startsAt, endsAt, location, note|null, isCompleted, isCanceled, canceledAt|null, createdAt}
    payments: [],       // {id, studentId, date, lessonCount, unitFee, fieldFee, amount, createdAt}
    savedLocations: [], // {id, name, lastUsedAt, usageCount}
    settings: { coachName: "Coach Semih" },
    flags: { didImportHistorical: false },
  };
}

export const store = {
  state: defaultState(),
  listeners: [],
  _saveTimer: null,

  async init() {
    const loaded = await dbLoad();
    if (loaded) {
      // eksik alanları default'la doldur (ileri uyumluluk)
      this.state = Object.assign(defaultState(), loaded);
      this.state.settings = Object.assign({ coachName: "Coach Semih" }, loaded.settings || {});
      this.state.flags = Object.assign({ didImportHistorical: false }, loaded.flags || {});
    }
  },

  subscribe(fn) { this.listeners.push(fn); },
  emit() { for (const fn of this.listeners) fn(); },

  // Değişiklikten sonra: kaydet (debounce) + yeniden çiz.
  commit() {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => dbSave(this.state).catch(() => {}), 120);
    this.emit();
  },

  // Kaydı bekleyip döndür (yedekleme/import sonrası).
  async flush() {
    clearTimeout(this._saveTimer);
    await dbSave(this.state);
  },

  replaceAll(newState) {
    this.state = Object.assign(defaultState(), newState);
  },
};
