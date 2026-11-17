// Plausibilität: gewählte Minuten vs. geschätzte Dauer je Ziel/Format (alle Geräte).
import { ALL_GEQUIP } from "../src/data/gym";
import { generateWorkout, STRENGTH_FORMATS, HIIT_FORMATS, CORE_FORMATS, MOB_FORMATS, HYROX_MODES, estItem, type GymInput, type GGoal } from "../src/lib/gym-gen";
const V: Record<string, readonly string[]> = { aufbau: STRENGTH_FORMATS, kraft: STRENGTH_FORMATS, fitness: STRENGTH_FORMATS, hiit: HIIT_FORMATS, hyrox: HYROX_MODES, core: CORE_FORMATS, mobil: MOB_FORMATS };
const out: string[] = [];
for (const [goal, vs] of Object.entries(V)) for (const v of [...vs, "auto"]) for (const minutes of [20, 30, 45, 60, 90]) {
  const r: number[] = [];
  for (const seed of [1, 7, 42]) {
    const i: GymInput = { goal: goal as GGoal, variant: v, focus: "ganz", minutes, intensity: "normal", level: 2, equipment: ALL_GEQUIP, exclusions: [], sessions: [], seed, hyroxDiv: "open_m" } as GymInput;
    const w = generateWorkout(i); r.push(w.items.reduce((a, it) => a + estItem(it), 0) / 60 / minutes);
  }
  const avg = r.reduce((a, b) => a + b, 0) / r.length;
  if (avg < 0.8 || avg > 1.2) out.push(`${goal}/${v} ${minutes}′ → ${(avg * minutes).toFixed(0)}′ (${(avg * 100).toFixed(0)}%)`);
}
console.log(out.length ? out.join("\n") : "alle innerhalb 80–120 %");
