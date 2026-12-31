// Sicherer Speicher: In manchen Umgebungen ist localStorage gesperrt (Privatmodus mancher
// Browser, Webviews, blockierte Cookies) – schon der Lesezugriff wirft dann einen Fehler und die
// App würde weiß bleiben. Dieser Schutz legt in dem Fall einen Speicher im Arbeitsspeicher an
// (die App läuft, die Daten sind bis zum Schließen da, die Oberfläche warnt), statt abzustürzen.
//
// Wird sehr früh geladen (src/lib/query-client.ts), weil src/main.tsx und src/App.tsx gesperrt sind.

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
  key(index: number): string | null;
  readonly length: number;
}

/** Speicher nur im Arbeitsspeicher – auch prüfbar (qa/storage-check.ts). */
export function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  const api: StorageLike = {
    getItem: (k) => (map.has(String(k)) ? map.get(String(k)) ?? null : null),
    setItem: (k, v) => { map.set(String(k), String(v)); },
    removeItem: (k) => { map.delete(String(k)); },
    clear: () => { map.clear(); },
    key: (i) => [...map.keys()][i] ?? null,
    get length() { return map.size; },
  };
  return api;
}

interface WindowLike {
  localStorage?: StorageLike;
}

/** Prüft, ob localStorage nutzbar ist; wenn nicht, ersetzt sie ein Speicher im Arbeitsspeicher.
 *  Gibt true zurück, wenn danach ein nutzbarer Speicher bereitsteht. */
export function makeStorageSafe(win: WindowLike | undefined): boolean {
  if (!win) return false;
  const probe = "__kineo_probe__";
  try {
    const s = win.localStorage;
    if (!s) throw new Error("fehlt");
    s.setItem(probe, "1");
    if (s.getItem(probe) !== "1") throw new Error("kaputt");
    s.removeItem(probe);
    return true;
  } catch {
    /* gesperrt oder defekt → Speicher im Arbeitsspeicher */
  }
  const mem = createMemoryStorage();
  try {
    Object.defineProperty(win, "localStorage", { value: mem, configurable: true, writable: true });
  } catch {
    try { win.localStorage = mem; } catch { return false; }
  }
  try {
    win.localStorage?.setItem(probe, "1");
    const ok = win.localStorage?.getItem(probe) === "1";
    win.localStorage?.removeItem(probe);
    return ok;
  } catch { return false; }
}

/** Wird beim Laden aufgerufen (Browser). Ergebnis ist "" = kein Speicher, "memory" = Notlösung. */
export const STORAGE_MODE: "persistent" | "memory" | "none" = (() => {
  if (typeof window === "undefined") return "none";
  try {
    const s = window.localStorage;
    s.setItem("__kineo_probe__", "1");
    s.removeItem("__kineo_probe__");
    return "persistent";
  } catch {
    return makeStorageSafe(window as unknown as WindowLike) ? "memory" : "none";
  }
})();

/** true, wenn nur der Arbeitsspeicher da ist (die Oberfläche kann darauf hinweisen). */
export const isMemoryStorage = (): boolean => STORAGE_MODE === "memory";
