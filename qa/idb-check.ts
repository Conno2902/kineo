// IndexedDB-Spiegel prüfen: ohne IDB still, mit IDB schreiben/lesen/löschen.
// Start: npm run qa
import { closeMirrorForTest, mirrorDelete, mirrorRead, mirrorWrite } from "../src/lib/idb-mirror";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

/* 1) Ohne indexedDB ist alles ein stiller No-Op (so laufen QA und Webviews) */
const g = globalThis as { indexedDB?: unknown };
const hadIdb = "indexedDB" in g ? g.indexedDB : undefined;
try { delete (g as { indexedDB?: unknown }).indexedDB; } catch { g.indexedDB = undefined; }
closeMirrorForTest();
await mirrorWrite("a", "1");
ok((await mirrorRead("a")) === null, "ohne IDB: Lesen liefert null");
await mirrorDelete("a");
ok(true, "ohne IDB: Löschen wirft nicht");

/* 2) Minimale IDB-Attrappe: nur der Schlüssel-Wert-Store, mehr braucht der Spiegel nicht */
const store = new Map<string, string>();
function fakeRequest<T>(produce: () => T) {
  const req: Record<string, unknown> = { result: undefined };
  const run = () => {
    try { req.result = produce(); req.onsuccess?.(); } catch { req.onerror?.(); }
  };
  queueMicrotask(run);
  return req;
}
const fakeDb = {
  createObjectStore: () => undefined,
  transaction: () => ({
    objectStore: () => ({
      put: (v: string, k: string) => fakeRequest(() => { store.set(k, v); return k; }),
      get: (k: string) => fakeRequest(() => store.get(k) ?? undefined),
      delete: (k: string) => fakeRequest(() => { store.delete(k); return undefined; }),
    }),
    set oncomplete(fn: (() => void) | null) { if (fn) queueMicrotask(fn); },
    set onerror(_fn: (() => void) | null) { /* nicht nötig */ },
    set onabort(_fn: (() => void) | null) { /* nicht nötig */ },
  }),
};
g.indexedDB = {
  open: () => {
    const req: Record<string, unknown> = { result: fakeDb };
    queueMicrotask(() => { (req.onupgradeneeded as (() => void) | undefined)?.(); (req.onsuccess as (() => void) | undefined)?.(); });
    return req;
  },
};

closeMirrorForTest();
await mirrorWrite("movelet:v1", JSON.stringify({ history: [1] }));
ok((await mirrorRead("movelet:v1")) === JSON.stringify({ history: [1] }), "mit IDB: Schreiben und Lesen");
ok((await mirrorRead("fehlt")) === null, "mit IDB: unbekannter Schlüssel ist null");
await mirrorWrite("movelet:v1", "neu");
ok((await mirrorRead("movelet:v1")) === "neu", "mit IDB: Überschreiben gewinnt");
await mirrorDelete("movelet:v1");
ok((await mirrorRead("movelet:v1")) === null, "mit IDB: Löschen entfernt den Eintrag");

/* 3) Ein kaputter Schlüssel darf nicht werfen */
await mirrorWrite("", "");
ok((await mirrorRead("")) === "" || (await mirrorRead("")) === null, "leerer Schlüssel wirft nicht");

if (hadIdb === undefined) { try { delete g.indexedDB; } catch { g.indexedDB = undefined; } } else g.indexedDB = hadIdb;
closeMirrorForTest();

console.log(fails ? `${fails} Fehler` : "IndexedDB-Spiegel: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
