// Balance-Logik prüfen (Belastung · Erholung · Schlaf aus Kineos eigenen Daten).
// Start: npm run qa
import { balanceDays, balanceVerdict, averageOf } from "../src/lib/balance";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

const now = new Date("2026-12-27T12:00:00");
const day = (n: number) => { const d = new Date(now); d.setDate(d.getDate() - n); return d.toISOString(); };

// 1) Ohne Daten: keine Werte, kein erfundener Messwert.
const empty = balanceDays({ sessions: [], breaks: [], readiness: [], now }, 7);
ok(empty.length === 7, "sieben Tage auch ohne Daten");
ok(empty.every((d) => d.strain.value === null && d.recovery.value === null && d.sleep.value === null), "ohne Daten keine Werte");
ok(balanceVerdict(empty[0]).key.includes("Keine Daten"), "ohne Daten ehrlicher Satz");

// 2) Eine Pause heute ergibt Belastung > 0, Erholung bleibt aus Muskel-Ampel.
const withBreak = balanceDays({ sessions: [], breaks: [{ at: day(0), minutes: 3 }], readiness: [], now }, 7);
ok((withBreak[0].strain.value ?? 0) > 0, "Pause zählt als Belastung");
ok(withBreak[0].sleep.value === null, "ohne Schlafangabe kein Schlafwert");

// 3) Tagesform: Schlaf 1/3/5 → niedriger/mittlerer/hoher Wert.
const mkReady = (sleep: 1 | 3 | 5) => [{ day: "2026-12-27", sleep, muscles: 3 as const, mind: 3 as const, energy: 3 as const }];
const bad = balanceDays({ sessions: [], breaks: [], readiness: mkReady(1), now }, 1)[0];
const good = balanceDays({ sessions: [], breaks: [], readiness: mkReady(5), now }, 1)[0];
ok((bad.sleep.value ?? 100) < (good.sleep.value ?? 0), "Schlaf 1 schlechter als Schlaf 5");
ok((bad.recovery.value ?? 0) > 0, "Erholung aus Tagesform berechnet");

// 4) Training mit RPE ergibt Belastung; hohe Belastung + niedrige Erholung → Warnsatz.
const hard = balanceDays({
  sessions: [{ at: day(0), title: "Ganzkörper", goal: "kraft", focus: "ganz", minutes: 80, items: [], rpe: 9 } as never],
  breaks: [],
  readiness: mkReady(1),
  now,
}, 1)[0];
ok((hard.strain.value ?? 0) > 50, "80 Minuten mit RPE 9 = hohe Belastung");
ok(["hoch", "mittel"].includes(hard.strain.level), "Belastungsstufe passt");

// 5) Mittel über Tage mit Werten; Tage ohne Werte zählen nicht mit.
const mixed = balanceDays({ sessions: [], breaks: [{ at: day(0), minutes: 3 }, { at: day(2), minutes: 3 }], readiness: [], now }, 7);
const avg = averageOf(mixed, (d) => d.strain);
ok(avg.n === 2, "nur Tage mit Werten zählen fürs Mittel");
ok((avg.value ?? 0) > 0, "Mittel hat einen Wert");

// 6) Werte bleiben im Bereich 0–100 (auch bei sehr langen Einheiten).
const huge = balanceDays({
  sessions: [{ at: day(0), title: "Lang", goal: "kraft", focus: "ganz", minutes: 600, items: [], rpe: 10 } as never],
  breaks: [{ at: day(0), minutes: 90 }],
  readiness: [],
  now,
}, 1)[0];
ok((huge.strain.value ?? 0) <= 100, "Belastung gedeckelt bei 100");

console.log(fails ? `${fails} Fehler` : "Balance (Belastung, Erholung, Schlaf): alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
