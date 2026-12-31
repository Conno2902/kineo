// Welle 13 – Logik-Prüfung: Studio-Takt (Tempo, Zählung), Studio-Clips (vollständig, Einhand-Requisiten spiegelbar), Wochenblick der Rückmeldungen.
// Aufruf: bun qa/w13-check.ts   (Exit-Code 1 bei Fehlern)
import { GYM, sideMode, visualClip } from "../src/data/gym";
import { GYM_PHASES, gymRepSecs, gymTempo, pacerState } from "../src/data/gym-flow";
import { CLIPS, clipFor } from "../src/components/mannequin/clips";
import { STUDIO_CLIPS } from "../src/components/mannequin/clips-studio";
import { APP_STAND, weekLines, weekSummary, type FbEntry } from "../src/lib/feedback";

let ok = 0;
const fails: string[] = [];
const check = (c: boolean, m: string) => { if (c) ok++; else fails.push(m); };

// 1) Takt je Studio-Übung
const kinds = { reps: 0, hold: 0, flow: 0 };
for (const g of GYM) {
  const tp = gymTempo(g); kinds[tp.kind]++;
  check(tp.segs.length > 0 && tp.segs.every((s) => s.s > 0 && s.de && s.en), `${g.id}: Takt ohne Abschnitte`);
  if (tp.kind === "reps") {
    const len = gymRepSecs(tp);
    // Zählung: Start = Wiederholung 1, Abschnitt 0; nach genau einer Wiederholung = Wiederholung 2; Wort wechselt mit dem Abschnitt
    const a = pacerState(tp, 0), b = pacerState(tp, len + 0.01), c = pacerState(tp, tp.segs[0].s + 0.01);
    check(a.rep === 1 && a.seg === 0 && b.rep === 2, `${g.id}: Zählung im Takt falsch (${a.rep}/${b.rep})`);
    if (tp.segs.length > 1) check(c.seg === 1 && c.word === tp.segs[1].de, `${g.id}: Abschnittswechsel im Takt falsch`);
    // 8–12 Wiederholungen dauern 20–100 s
    check(len * 8 >= 12 && len * 12 <= 100, `${g.id}: Satzdauer unplausibel (${(len * 8).toFixed(0)}–${(len * 12).toFixed(0)} s)`);
  }
}
// 2) Phasen: Anteile ergeben 1, 2–5 Phasen, Texte zweisprachig
for (const [id, ph] of Object.entries(GYM_PHASES)) {
  check(GYM.some((g) => g.id === id), `${id}: Phasen für unbekannte Übung`);
  check(ph.length >= 2 && ph.length <= 5, `${id}: ${ph.length} Phasen (2–5)`);
  check(Math.abs(ph.reduce((a, p) => a + p.share, 0) - 1) < 0.011, `${id}: Phasenanteile ≠ 1`);
  check(ph.every((p) => p.de && p.en), `${id}: Phase ohne Übersetzung`);
}
// 3) Studio-Clips vollständig; Einhand-Requisiten nur in spiegelbaren Clips (Seitenwechsel nimmt das Gerät mit)
for (const [id, c] of Object.entries(STUDIO_CLIPS)) {
  check(c.keys.length >= 2, `${id}: weniger als 2 Posen`);
  if (Array.isArray(c.dur)) check(c.dur.length === c.keys.length, `${id}: ${c.dur.length} Dauern für ${c.keys.length} Posen`);
  check((c.peak ?? 1) < c.keys.length, `${id}: Zielpose außerhalb`);
  const one = (c.props ?? []).some((p) => p === "kettlebellL" || p === "dumbbellL" || p === "strapHandL" || p === "strapsFootR" || p === "bandFootL");
  if (one) check(!!c.mirror, `${id}: Einhand-Requisit, aber nicht spiegelbar`);
}
// 4) Jede Studio-Übung hat eine vorhandene 3D-Bewegung; einseitige mit Einhand-Clip sind als einseitig markiert
let mapped = 0;
for (const g of GYM) {
  const cid = visualClip(g); const r = clipFor(cid, false);
  check(!!r && !!CLIPS[cid] || !!r, `${g.id}: Clip ${cid} fehlt`);
  if (cid.startsWith("SX-")) mapped++;
  const one = (r?.clip.props ?? []).some((p) => p.endsWith("L") && p !== "kettlebellL" ? true : p === "kettlebellL");
  if (one && cid.startsWith("SX-")) check(sideMode(g.id) != null, `${g.id}: Einhand-Bewegung ${cid}, aber ohne Seitenangabe`);
}
// 5) Wochenblick
const now = new Date("2026-11-25T12:00:00Z");
const e = (d: number, cat: FbEntry["cat"], status: FbEntry["status"], exName?: string): FbEntry => ({ id: `x${d}${cat}`, at: new Date(now.getTime() - d * 864e5).toISOString(), cat, status, exName, screen: "Studio", device: "t", lang: "de", stand: APP_STAND });
const list = [e(1, "bild", "neu", "TRX-Kniebeuge"), e(2, "bild", "geplant", "TRX-Kniebeuge"), e(3, "tempo", "neu"), e(10, "seite", "umgesetzt", "Pistol Squat"), e(40, "idee", "umgesetzt")];
const w = weekSummary(list, now);
check(w.total === 3 && w.neu === 2 && w.geplant === 1 && w.umgesetzt === 1, `Wochenblick zählt falsch (${w.total}/${w.neu}/${w.geplant}/${w.umgesetzt})`);
check(w.cats[0]?.[0] === "bild" && w.cats[0]?.[1] === 2 && w.exercises[0]?.[0] === "TRX-Kniebeuge", "Wochenblick: häufigste Kategorie/Übung falsch");
const lines = weekLines(w, (s, v) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v?.[k] ?? "")));
check(lines.length >= 4 && lines[0].startsWith("3 Rückmeldungen") && lines.some((l) => l.includes("Bild passt nicht (2)")), "Wochenblick: Mail-Text unvollständig");
check(/^\d+\.\d+\.\d+/.test(APP_STAND), "App-Stand ohne Versionsnummer");

console.log(`Studio-Takt: Wiederholungen ${kinds.reps} · Halten ${kinds.hold} · eigenes Tempo ${kinds.flow} · Phasen ${Object.keys(GYM_PHASES).length} · eigene Studio-Clips ${Object.keys(STUDIO_CLIPS).length} (genutzt von ${mapped} Übungen)`);
if (fails.length) { console.log(`\nFEHLER (${fails.length}):\n` + fails.join("\n")); process.exit(1); }
console.log(`OK – ${ok} Prüfungen, 0 Fehler`);
