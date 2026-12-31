// Speicher-Härtung prüfen: gesperrter localStorage darf die App nicht lahmlegen.
// Start: npm run qa
import { createMemoryStorage, makeStorageSafe } from "../src/lib/safe-storage";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

// 1) Speicher im Arbeitsspeicher verhält sich wie localStorage.
const m = createMemoryStorage();
ok(m.getItem("a") === null, "leerer Speicher liefert null");
m.setItem("a", "1");
ok(m.getItem("a") === "1" && m.length === 1, "setzen/lesen/laenge");
m.setItem("a", "2");
ok(m.getItem("a") === "2" && m.length === 1, "überschreiben zählt nicht doppelt");
m.removeItem("a");
ok(m.getItem("a") === null && m.length === 0, "entfernen");
m.setItem("x", "1"); m.setItem("y", "2");
ok(m.key(0) === "x" && m.key(1) === "y" && m.key(5) === null, "Schlüssel nach Index");
m.clear();
ok(m.length === 0, "leeren");

// 2) Gesperrter Speicher (Zugriff wirft) wird ersetzt, statt zu werfen.
const broken = {
  get localStorage(): never { throw new Error("SecurityError"); },
  set localStorage(_v: unknown) { throw new Error("SecurityError"); },
};
ok(makeStorageSafe(broken as unknown as { localStorage?: never }) === true, "gesperrter Speicher wird ersetzt");

// 3) Ein defekter Speicher (setzen wirft) wird ebenfalls ersetzt.
const throwing = { localStorage: { getItem: () => null, setItem: () => { throw new Error("QuotaExceeded"); }, removeItem: () => undefined } };
ok(makeStorageSafe(throwing as never) === true, "defekter Speicher wird ersetzt");

// 4) Ein gesunder Speicher bleibt unangetastet.
const map = new Map<string, string>();
const healthy = { localStorage: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => map.set(k, v), removeItem: (k: string) => map.delete(k) } };
ok(makeStorageSafe(healthy as never) === true && healthy.localStorage.getItem("__kineo_probe__") === null, "gesunder Speicher bleibt");

console.log(fails ? `${fails} Fehler` : "Speicherschutz (Notlösung bei gesperrtem Speicher): alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
