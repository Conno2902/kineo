// Prüft „leichter/schwerer“ im laufenden Player: Varianten respektieren Ausschlüsse, Hilfsmittel, Position, Sperren.
import { generate, shiftItem, hardExclusion, type GenInput } from "../src/data/movelet";
import { fitSpeech, estimateSpeech } from "../src/lib/coach";
let bad = 0, variants = 0, durations = 0, n = 0;
const base: GenInput = { minutes: 5, focus: "ganzkoerper", posMode: "gemischt", intensity: 2, energy: "normal", equipment: ["stuhl", "wand", "tisch"], chairStable: true, exclusions: [], blocked: [], experience: 2, floorOk: false, recent: [], seed: 1 };
for (const posMode of ["sitzen", "stehen", "gemischt"] as const) for (const ex of [[], ["knie_schonen"], ["schulter_schonen"]] as const) for (let seed = 1; seed < 40; seed++) {
  const i: GenInput = { ...base, posMode, exclusions: [...ex] as GenInput["exclusions"], seed, minutes: [3, 5, 10][seed % 3] };
  const r = generate(i);
  for (const dir of [1, -1] as const) {
    const taken = new Set(r.items.map((x) => x.ex.id));
    r.items.forEach((it, k) => {
      const a = shiftItem(it, i, dir, taken, seed + k); n++;
      if (a.ex.id !== it.ex.id) {
        variants++;
        const relaxed: GenInput = dir > 0 ? { ...i, intensity: 3, experience: 3 } : i;
        const why = hardExclusion(a.ex, relaxed);
        if (why) { bad++; console.log("Verstoß", it.ex.id, "→", a.ex.id, why); }
        if (dir < 0 && a.ex.int > it.ex.int) { bad++; console.log("leichter ist intensiver", it.ex.id, a.ex.id); }
        if (dir > 0 && a.ex.int < it.ex.int) { bad++; console.log("schwerer ist sanfter", it.ex.id, a.ex.id); }
      } else { durations++; if (dir > 0 ? a.secs <= it.secs : a.secs > it.secs) { if (!(dir < 0 && it.secs <= 15)) { bad++; console.log("Dauer falsch", it.ex.id, it.secs, a.secs); } } if (!a.adjCue) { bad++; console.log("kein Hinweis", it.ex.id); } }
      // zweite Stufe
      const b = shiftItem(a, i, dir, taken, seed + k + 7);
      if (Math.abs(b.level ?? 0) !== 2) { bad++; console.log("Stufe falsch", b.level); }
    });
  }
}
console.log(`Anpassungen: ${n}, davon Variante: ${variants}, Dauer/Ausführung: ${durations}`);
// Sprachausgabe: Kürzen auf verfügbare Zeit
const long = "Als Nächstes: Schulterdrücken. 3 Sätze, 8 bis 10 Wiederholungen. Start mit 20 Kilo. Zuerst ein lockerer Aufwärmsatz. Rumpf fest, beim Drücken ausatmen.";
const f = fitSpeech(long, 6);
if (estimateSpeech(f) > 6 || !f.startsWith("Als Nächstes")) { bad++; console.log("fitSpeech falsch", f); }
if (fitSpeech(long, 0.5) !== "") { bad++; console.log("fitSpeech sollte leer sein"); }
console.log(`gekürzt (6 s): „${f}“ ≈ ${estimateSpeech(f).toFixed(1)} s, voll ≈ ${estimateSpeech(long).toFixed(1)} s`);
console.log(bad ? `ERGEBNIS: ${bad} Fehler` : "ERGEBNIS: alles ok");
if (bad) process.exit(1);
