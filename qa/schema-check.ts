// Datenschema-Migration prüfen. Start: node --experimental-strip-types qa/schema-check.ts
// Kernfrage: Bleibt ein gespeicherter Stand beim Aktualisieren der App heil, und
// überschreibt eine ältere Version niemals einen neueren Stand?
import { SCHEMA, migrateStored, shouldPersist } from "../src/lib/schema";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

interface Rem { on: boolean; mode: string; times: string[]; interval: number; max: number; from: string; to: string }
interface S {
  schema?: number;
  reminders: Rem;
  lunch: { on: boolean; from: string; to: string };
  history: { at: string }[];
  onboarded: boolean;
}

const DEFAULTS: S = {
  schema: SCHEMA,
  reminders: { on: false, mode: "zeiten", times: ["10:00", "13:00", "16:00"], interval: 60, max: 4, from: "08:30", to: "17:30" },
  lunch: { on: true, from: "12:00", to: "13:00" },
  history: [],
  onboarded: false,
};

// 1) Ein Stand aus Version 1, dem Felder fehlen, wird vollständig und behält seine Werte.
const v1 = {
  reminders: { on: true, times: ["09:00"] },        // mode/interval/max/from/to fehlen
  lunch: { from: "11:30" },                          // on/to fehlen
  history: [{ at: "2026-11-01" }],
  onboarded: true,
} as unknown as Partial<S>;
const r1 = migrateStored<S>(v1, DEFAULTS);
ok(r1.from === undefined, "alter Stand als unversioniert erkannt");
ok(r1.to === SCHEMA && r1.store.schema === SCHEMA, `auf SCHEMA ${SCHEMA} gehoben`);
ok(r1.changed, "Änderung gemeldet");
ok(r1.store.onboarded === true && r1.store.history.length === 1, "Daten erhalten");
ok(r1.store.reminders.on === true, "gesetzter Wert bleibt (on)");
ok(r1.store.reminders.times[0] === "09:00", "gesetzte Zeiten bleiben");
ok(r1.store.reminders.mode === "zeiten", "fehlendes Feld ergänzt (mode)");
ok(r1.store.reminders.from === "08:30", "fehlendes Feld ergänzt (from)");
ok(r1.store.lunch.from === "11:30", "gesetzte Mittagszeit bleibt");
ok(r1.store.lunch.on === true && r1.store.lunch.to === "13:00", "fehlende Mittagsfelder ergänzt");

// 2) Bereits aktueller Stand bleibt unverändert.
const cur = { ...r1.store };
const r2 = migrateStored<S>(cur, DEFAULTS);
ok(r2.from === SCHEMA && r2.to === SCHEMA, "aktueller Stand bleibt");
ok(!r2.changed, "keine Änderung bei aktuellem Stand");
ok(JSON.stringify(r2.store) === JSON.stringify({ ...DEFAULTS, ...cur }), "Werte unverändert");

// 3) Idempotenz: zweimal migrieren ändert nichts mehr.
const a = migrateStored<S>(v1, DEFAULTS).store;
const b = migrateStored<S>(a, DEFAULTS).store;
ok(JSON.stringify(a) === JSON.stringify(b), "Migration ist idempotent");

// 4) Ein NEUERER Stand wird nur gelesen, nie zurückgeschrieben.
type Future = S & { newField: string };
const future: Future = {
  ...(r1.store as S),
  schema: SCHEMA + 5,
  newField: "x",
} as Future;
const r3 = migrateStored<Future>(future, DEFAULTS as unknown as Future);
ok(r3.future === true, "neuerer Stand erkannt");
ok(!shouldPersist(r3), "neuerer Stand wird nicht überschrieben");
ok(r3.store.newField === "x", "unbekanntes Feld bleibt erhalten");
ok(r3.to === SCHEMA + 5, "Fassung bleibt die neuere");

// 5) Leerer/kaputter Stand ergibt die Standardwerte, ohne zu werfen.
const r4 = migrateStored<S>(null, DEFAULTS);
ok(r4.store.onboarded === false && r4.store.history.length === 0, "leerer Stand → Standardwerte");
ok(r4.store.schema === SCHEMA, "Standardstand trägt SCHEMA");
const r5 = migrateStored<S>(undefined, DEFAULTS);
ok(r5.store.schema === SCHEMA, "undefined → Standardwerte");

// 6) Ein normaler Stand darf zurückgeschrieben werden.
ok(shouldPersist(r1), "migrierter Stand wird gespeichert");

// 7) Die Migration lässt keinen Wert verschwinden (kein Feld wird stillschweigend geleert).
const before = { ...r1.store.reminders };
const after = migrateStored<S>(r1.store, DEFAULTS).store.reminders;
ok(JSON.stringify(before) === JSON.stringify(after), "Erinnerungen bleiben nach erneuter Migration gleich");

console.log(fails ? `${fails} Fehler` : "Datenschema: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
