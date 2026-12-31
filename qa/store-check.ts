// Härtung gespeicherter Stände: Ein halber/alter Stand darf die App nicht abstürzen lassen.
// Start: npm run qa
import { normalizeStored, asArray } from "../src/lib/store-harden";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

/* 1) Teilweises gym: sessions fehlt (der reale Absturz) */
const half = normalizeStored({ gym: { prefs: { goal: "aufbau" } }, history: [], favorites: [] } as Record<string, unknown>);
ok(Array.isArray((half as { gym?: { sessions?: unknown } }).gym?.sessions), "gym.sessions wird ergänzt");
ok(Array.isArray((half as { gym?: { tests?: unknown } }).gym?.tests), "gym.tests wird ergänzt");
ok(Array.isArray((half as { gym?: { body?: unknown } }).gym?.body), "gym.body wird ergänzt");
ok(Array.isArray((half as { gym?: { formLog?: unknown } }).gym?.formLog), "gym.formLog wird ergänzt");
ok(Array.isArray((half as { gym?: { events?: unknown } }).gym?.events), "gym.events wird ergänzt");
ok(Array.isArray((half as { gym?: { saved?: unknown } }).gym?.saved), "gym.saved wird ergänzt");

/* 2) Falscher Typ wird ersetzt, nicht übernommen */
const wrong = normalizeStored({ gym: { sessions: "kaputt", tests: null, body: 5, studio: "x" } } as Record<string, unknown>);
const g = (wrong as { gym?: Record<string, unknown> }).gym ?? {};
ok(Array.isArray(g.sessions), "string statt Array wird zu Array");
ok(Array.isArray(g.tests), "null wird zu Array");
ok(Array.isArray(g.body), "Zahl wird zu Array");
ok(g.studio && typeof g.studio === "object" && !Array.isArray(g.studio), "string statt Objekt wird zu Objekt");

/* 3) Gesunde Daten bleiben unangetastet */
const good = normalizeStored({
  history: [{ at: "2026-01-01" }], favorites: ["EX-1"], customRoutines: [{ id: "r1", name: "X", ids: [] }], blocked: [],
  gym: { sessions: [{ at: "2026-01-01", items: [] }], prefs: { goal: "aufbau" }, exNotes: { "G-1": "Loch 3" }, body: [{ d: "2026-01-01", waist: 90 }] },
} as Record<string, unknown>) as Record<string, unknown>;
ok((good.history as unknown[]).length === 1, "Verlauf bleibt");
ok((good.favorites as unknown[])[0] === "EX-1", "Favoriten bleiben");
ok(((good.gym as Record<string, unknown>).sessions as unknown[]).length === 1, "Sessions bleiben");
ok(((good.gym as Record<string, unknown>).exNotes as Record<string, string>)["G-1"] === "Loch 3", "Notizen bleiben");

/* 4) Idempotent: zweimal anwenden ändert nichts */
const once = JSON.stringify(normalizeStored({ gym: { prefs: {} } } as Record<string, unknown>));
const twice = JSON.stringify(normalizeStored(normalizeStored({ gym: { prefs: {} } } as Record<string, unknown>) as Record<string, unknown>));
ok(once === twice, "Normalisierung ist idempotent");

/* 5) Robust gegen Unsinn: kein Wurf */
for (const bad of [null, undefined, 0, "x", [], {}]) {
  let threw = false;
  try { normalizeStored(bad as unknown as Record<string, unknown>); } catch { threw = true; }
  ok(!threw, `kein Wurf bei ${JSON.stringify(bad)}`);
}

/* 6) asArray */
ok(asArray<number>([1, 2]).length === 2, "asArray gibt Array zurück");
ok(asArray<number>("x").length === 0, "asArray gibt leeres Array bei Nicht-Array");
ok(asArray<number>(undefined).length === 0, "asArray gibt leeres Array bei undefined");

console.log(fails ? `${fails} Fehler` : "Gespeicherte Stände gehärtet: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
