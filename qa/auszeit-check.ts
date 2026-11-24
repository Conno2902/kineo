// Welle 7: Auszeit – Serie bleibt über Urlaub/Krankheit erhalten, Training an Auszeit-Tagen zählt, Beenden, „gerade zurück“.
// Aufruf: bun qa/auszeit-check.ts
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); },
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { workdayStreak, milestones } = await import("../src/lib/achievements");
const { activeAuszeit, afterWorkdays, endAuszeit, justBack, readAuszeiten, startAuszeit } = await import("../src/lib/auszeit");

let err = 0;
const bad = (m: string) => { err++; console.log("FEHLER", m); };
const D = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h, 0, 0);
const e = (d: Date) => ({ at: d.toISOString(), minutes: 3, ids: ["EX-009"], completed: true });
// Woche 1: Mo 16.11.–Mi 18.11. Pausen, Do/Fr Auszeit; Woche 2: Mo/Di Auszeit, Mi 25.11. Pause
const hist = [e(D(2026, 11, 16)), e(D(2026, 11, 17)), e(D(2026, 11, 18)), e(D(2026, 11, 25))];
if (workdayStreak(hist, D(2026, 11, 25, 15)) !== 1) bad(`ohne Auszeit erwartet 1, ist ${workdayStreak(hist, D(2026, 11, 25, 15))}`);
mem.set("kineo:auszeit", JSON.stringify([{ from: "2026-11-19", to: "2026-11-24", why: "urlaub" }]));
const s1 = workdayStreak(hist, D(2026, 11, 25, 15));
if (s1 !== 4) bad(`mit Auszeit erwartet 4, ist ${s1}`);
// Training an einem Auszeit-Tag zählt mit
const hist2 = [...hist, e(D(2026, 11, 20))];
if (workdayStreak(hist2, D(2026, 11, 25, 15)) !== 5) bad(`Training in der Auszeit erwartet 5, ist ${workdayStreak(hist2, D(2026, 11, 25, 15))}`);
// bester Lauf in den Meilensteinen ebenso
const ms = milestones(hist, 10, D(2026, 11, 25, 15));
if (!ms.length) bad("keine Meilensteine");
// heute in der Auszeit, noch keine Pause: Serie bleibt (zählt bis gestern)
if (workdayStreak(hist.slice(0, 3), D(2026, 11, 23, 12)) !== 3) bad(`in der Auszeit erwartet 3, ist ${workdayStreak(hist.slice(0, 3), D(2026, 11, 23, 12))}`);
// Start, aktiv, Beenden am selben Tag entfernt den Eintrag
mem.delete("kineo:auszeit");
const now = D(2026, 11, 24, 9);
startAuszeit("krank", afterWorkdays(5, now), now);
const a = activeAuszeit(now);
if (!a || a.from !== "2026-11-24" || a.to !== "2026-11-30" || a.why !== "krank") bad(`Start falsch: ${JSON.stringify(a)}`);
endAuszeit(now);
if (readAuszeiten().length !== 0) bad(`Beenden am ersten Tag sollte entfernen: ${JSON.stringify(readAuszeiten())}`);
// Beenden später kürzt bis gestern; danach „gerade zurück“
startAuszeit("urlaub", D(2026, 12, 4), now);
endAuszeit(D(2026, 11, 27, 9));
const r = readAuszeiten();
if (r.length !== 1 || r[0].to !== "2026-11-26") bad(`Kürzen falsch: ${JSON.stringify(r)}`);
if (!justBack(D(2026, 11, 27, 12))) bad("„gerade zurück“ nicht erkannt");
if (justBack(D(2026, 12, 3, 12))) bad("„gerade zurück“ zu lange");
// Überschneidungen werden zusammengeführt
mem.delete("kineo:auszeit");
startAuszeit("pause", D(2026, 11, 27), now); startAuszeit("urlaub", D(2026, 11, 30), now);
if (readAuszeiten().length !== 1) bad(`Überschneidung nicht zusammengeführt: ${JSON.stringify(readAuszeiten())}`);
console.log(err ? `${err} Fehler` : "Auszeit: alle Prüfungen bestanden");
process.exit(err ? 1 : 0);
