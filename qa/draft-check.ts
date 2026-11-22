// Plausibilität „Eigenes Workout“ aus der Studio-Bibliothek: zufällige Auswahlen (1–12 Übungen) × Ziel × Ablauf × Aufwärmen,
// beide Sprachen. Prüft Reihenfolge, Sätze/Wiederholungen je Ziel, Zirkel- und Supersatz-Aufbau, Zeitschätzung und Titel.
// Aufruf: bun qa/draft-check.ts
import { GEQUIP_LABEL, GYM, gById, type GEquip } from "../src/data/gym";
import { customWorkout, estItem, type DraftFormat, type DraftGoal, type GymInput } from "../src/lib/gym-gen";
import { setLang } from "../src/i18n";

const ALL = Object.keys(GEQUIP_LABEL) as GEquip[];
let errors = 0, n = 0;
const fail = (m: string) => { errors++; if (errors < 40) console.log("FAIL", m); };
const base: GymInput = { goal: "aufbau", focus: "ganz", minutes: 45, intensity: "normal", level: 2, equipment: ALL, exclusions: [], sessions: [], seed: 1, hyroxDiv: "open_m" };
let s = 12345;
const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const REPS: Record<DraftGoal, [number, number]> = { kraft: [4, 6], aufbau: [8, 12], fitness: [10, 15] };
const minutes: number[] = [];
for (const lang of ["de", "en"] as const) {
  setLang(lang);
  for (let k = 0; k < 1500; k++) {
    const size = 1 + Math.floor(rnd() * 12);
    const ids = Array.from({ length: size }, () => GYM[Math.floor(rnd() * GYM.length)].id);
    for (const goal of ["kraft", "aufbau", "fitness"] as DraftGoal[]) for (const format of ["klassisch", "supersatz", "zirkel"] as DraftFormat[]) for (const frame of [true, false]) {
      for (const intensity of ["locker", "normal", "hart"] as const) {
        let w;
        try { w = customWorkout(ids, { ...base, intensity }, { goal, format, frame }); } catch (e) { fail(`Absturz ${ids.join(",")} ${goal}/${format}: ${String(e)}`); continue; }
        n++;
        const tag = `${goal}/${format}/${frame ? "mit" : "ohne"} [${ids.join(",")}]`;
        if (!w.title) fail(`${tag}: kein Titel`);
        if (!w.items.length) fail(`${tag}: leer`);
        const total = w.items.reduce((a, x) => a + estItem(x), 0);
        if (!Number.isFinite(total) || total <= 0) fail(`${tag}: Zeitschätzung ${total}`);
        if (Math.abs(w.minutes - Math.max(5, Math.round(total / 60))) > 0) fail(`${tag}: Minuten ${w.minutes} ≠ Schätzung ${Math.round(total / 60)}`);
        minutes.push(w.minutes);
        // Rahmen: Aufwärmen zuerst, Ausklang zuletzt
        const first = w.items[0], last = w.items[w.items.length - 1];
        if (frame && !(first.kind === "timed" && first.phase === "warm")) fail(`${tag}: Aufwärmen fehlt`);
        if (frame && !(last.kind === "timed" && last.phase === "cool")) fail(`${tag}: Ausklang fehlt`);
        if (!frame && w.items.some((x) => x.kind === "timed" && x.phase !== "main")) fail(`${tag}: Rahmen trotz „ohne“`);
        const main = w.items.filter((x) => !(x.kind === "timed" && x.phase !== "main"));
        // alle gewählten Übungen kommen vor, keine fremden
        const used = main.flatMap((x) => (x.kind === "timed" ? x.exIds : [x.exId]));
        for (const id of ids) if (!used.includes(id)) fail(`${tag}: ${id} fehlt`);
        for (const id of used) if (!ids.includes(id) || !gById(id)) fail(`${tag}: fremde Übung ${id}`);
        if (format !== "zirkel") {
          // Reihenfolge wie gewählt (Duplikate erlaubt)
          const order = main.map((x) => (x.kind === "timed" ? x.exIds[0] : x.exId));
          if (order.join() !== ids.join()) fail(`${tag}: Reihenfolge ${order.join()} ≠ ${ids.join()}`);
          for (const x of main) if (x.kind === "sets") {
            const ex = gById(x.exId)!;
            if (!(x.lo > 0 && x.hi >= x.lo)) fail(`${tag}: Bereich ${x.lo}–${x.hi}`);
            if (!x.sets.length || x.sets.length > 5) fail(`${tag}: Sätze ${x.sets.length}`);
            if (ex.unit !== "sek" && ex.unit !== "m" && (x.lo !== REPS[goal][0] || x.hi !== REPS[goal][1])) fail(`${tag}: Wdh. ${x.lo}–${x.hi} für ${goal}`);
            if (!(x.rest >= 15 && x.rest <= 240)) fail(`${tag}: Pause ${x.rest}`);
          }
          if (format === "supersatz") {
            const sets = main.filter((x) => x.kind === "sets");
            sets.forEach((x, j) => { if (x.kind !== "sets") return; const want = j + 1 < sets.length || j % 2 === 1 ? `${String.fromCharCode(65 + Math.floor(j / 2))}${(j % 2) + 1}` : undefined; if (want && x.group !== want) fail(`${tag}: Gruppe ${x.group} statt ${want}`); });
          }
        } else {
          const circ = main.find((x) => x.kind === "timed" && !x.mob);
          const st = ids.filter((id) => gById(id)!.pattern !== "mobil");
          if (st.length && !(circ && circ.kind === "timed" && circ.exIds.join() === st.join() && circ.rounds % st.length === 0 && circ.rounds / st.length >= 3)) fail(`${tag}: Zirkel falsch aufgebaut`);
        }
      }
    }
  }
}
minutes.sort((a, b) => a - b);
console.log(`Eigenes Workout: ${n} Varianten geprüft (de/en), Dauer ${minutes[0]}–${minutes[minutes.length - 1]} Min (Median ${minutes[Math.floor(minutes.length / 2)]}), Fehler: ${errors}`);
if (errors) process.exit(1);
