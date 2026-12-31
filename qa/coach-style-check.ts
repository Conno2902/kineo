// Coach-Sprechstile prüfen: jeder Stil hat Sätze, alle Rollen sind belegt, Deutsch/Englisch deckungsgleich.
// Start: npm run qa
import { COACH_STYLES, styleLines, getCoachStyle, setCoachStyle } from "../src/lib/coach-style";
import { UI_EN } from "../src/i18n/ui-en";

/* Kleine Speicher-Attrappe: der Stil wird in localStorage gehalten. */
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, String(v)),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => void mem.clear(),
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() { return mem.size; },
};

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

/* 1) Vier Stile, eindeutige Kennungen */
ok(COACH_STYLES.length === 4, "vier Stile");
ok(new Set(COACH_STYLES.map((s) => s.id)).size === 4, "Kennungen eindeutig");
for (const s of COACH_STYLES) {
  ok(!!s.label && !!s.desc, `Label/Beschreibung vorhanden: ${s.id}`);
}

/* 2) Jede Rolle hat in jedem Stil mindestens einen Satz */
const ROLES = ["praise", "push", "pushLast", "hold10", "halfTime", "lastEx", "int10", "intMid", "blockDone"] as const;
for (const s of COACH_STYLES) {
  const L = styleLines(s.id);
  for (const r of ROLES) {
    ok(Array.isArray(L[r]) && L[r].length > 0, `${s.id}.${r} hat Sätze`);
    for (const line of L[r]) ok(typeof line === "string" && line.trim().length > 2, `${s.id}.${r}: Satz nicht leer`);
  }
  ok(typeof L.restStart(30) === "string" && L.restStart(30).includes("30"), `${s.id}.restStart setzt die Sekunden ein`);
  ok(typeof L.tenSeconds("Kniebeuge") === "string" && L.tenSeconds("Kniebeuge").includes("Kniebeuge"), `${s.id}.tenSeconds nennt die Übung`);
  ok(typeof L.tenSeconds(undefined, "80") === "string", `${s.id}.tenSeconds mit Gewicht`);
  ok(typeof L.tenSeconds() === "string", `${s.id}.tenSeconds ohne Angabe`);
}

/* 3) Kein Satz steckt in einer Endlosschleife fest: Stil unterscheidet sich hörbar */
const klar = JSON.stringify(styleLines("klar").praise);
const cool = JSON.stringify(styleLines("cool").praise);
const motiviert = JSON.stringify(styleLines("motiviert").praise);
ok(klar !== cool && klar !== motiviert && cool !== motiviert, "Stile klingen unterschiedlich");

/* 4) Jeder Satz hat eine englische Fassung (sonst sprechen EN-Nutzer Deutsch) */
for (const s of COACH_STYLES) {
  const L = styleLines(s.id);
  const lines = [...ROLES.flatMap((r) => L[r])];
  for (const line of lines) ok(!!UI_EN[line], `EN fehlt: ${line.slice(0, 60)}`);
}

/* 5) Vorgabe ist „klar“ */
try { localStorage.removeItem("kineo:coachStyle"); } catch { /* kein Speicher */ }
ok(getCoachStyle() === "klar", "Vorgabe ist klar");
setCoachStyle("cool");
ok(getCoachStyle() === "cool", "Stil wird gespeichert");
setCoachStyle("klar");

console.log(fails ? `${fails} Fehler` : "Coach-Sprechstile: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
