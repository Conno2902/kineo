// Zweite Speicherschicht: IndexedDB neben localStorage.
//
// Warum: localStorage ist auf ~5 MB begrenzt, synchron und kann vom Browser bei
// Platzmangel geleert werden. IndexedDB ist größer und beständiger. Kineo bleibt
// beim localStorage als schneller Arbeitsspeicher-Nachbarn – zusätzlich wird jeder
// Stand gespiegelt. Fehlt lokal etwas (z. B. nach dem Aufräumen des Browsers), wird
// der Spiegel zurückgeholt.
//
// Ohne IndexedDB (Privatmodus, Webviews, QA ohne DOM) ist alles ein stiller No-Op.

const DB_NAME = "kineo";
const STORE = "kv";

let openPromise: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  if (openPromise) return openPromise;
  openPromise = new Promise((resolve) => {
    try {
      const f = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
      if (!f) { resolve(null); return; }
      const req = f.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        try { req.result.createObjectStore(STORE); } catch { /* schon da */ }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
  return openPromise;
}

/** Schreibt einen Wert in den Spiegel. Fehler bleiben still (Platz, Rechte, kein IDB). */
export async function mirrorWrite(key: string, value: string): Promise<void> {
  const db = await open();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch { resolve(); }
  });
}

/** Liest einen Wert aus dem Spiegel. `null`, wenn keiner da ist oder IDB fehlt. */
export async function mirrorRead(key: string): Promise<string | null> {
  const db = await open();
  if (!db) return null;
  return await new Promise<string | null>((resolve) => {
    try {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve(typeof req.result === "string" ? req.result : null);
      req.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch { resolve(null); }
  });
}

export async function mirrorDelete(key: string): Promise<void> {
  const db = await open();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch { resolve(); }
  });
}

/** Nur für QA: Verbindung schließen und beim nächsten Aufruf neu öffnen. */
export function closeMirrorForTest(): void {
  void openPromise?.then((db) => { try { db?.close(); } catch { /* egal */ } });
  openPromise = null;
}
