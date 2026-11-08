// Studio-Profil: welche Gewichte es im eigenen Studio wirklich gibt.
// Damit rundet der Coach Vorschläge auf echte Hantel-/Maschinenstufen und passt das Wiederholungsziel an,
// wenn ein Sprung zu groß ist. Außerdem: Alternativen, wenn ein Gerät belegt ist.
import { GYM, gById, type GymEx } from "@/data/gym";
import { available, lastPerf, type GymInput, type GymSession, type Workout } from "@/lib/gym-gen";

export interface Studio { db: number[]; kb: number[]; bar: number; plate: number; machine: number; cable: number; ez?: number; music?: string }
export type DbPreset = "fein" | "standard" | "zweieinhalb";

const seq = (from: number, to: number, step: number) => { const out: number[] = []; for (let v = from; v <= to + 1e-9; v += step) out.push(Math.round(v * 100) / 100); return out; };
export function dbList(p: DbPreset, max: number): number[] {
  const l = p === "fein" ? [...seq(1, 10, 1), ...seq(12, 60, 2)] : p === "standard" ? [...seq(2, 20, 2), ...seq(22.5, 60, 2.5)] : seq(2.5, 60, 2.5);
  return l.filter((v) => v <= max);
}
export const STUDIO_DEFAULT: Studio = { db: dbList("standard", 50), kb: [4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32], bar: 20, plate: 1.25, machine: 5, cable: 2.5, ez: 10 };
export const studioOf = (s?: Partial<Studio>): Studio => ({ ...STUDIO_DEFAULT, ...(s ?? {}) });
/** Welches Kurzhantel-Raster passt zur Liste? (für die Einstellungen) */
export function dbPresetOf(l: number[]): DbPreset | "eigen" {
  const max = l[l.length - 1] ?? 50;
  for (const p of ["fein", "standard", "zweieinhalb"] as DbPreset[]) { const r = dbList(p, max); if (r.length === l.length && r.every((v, i) => v === l[i])) return p; }
  return "eigen";
}

export type LoadKind = "db" | "kb" | "bar" | "machine" | "cable";
/** Wovon hängt das Gewicht dieser Übung ab? */
export function loadKind(ex?: GymEx): LoadKind | null {
  if (!ex || ex.unit !== "kg") return null;
  if (ex.equip.includes("langhantel")) return "bar";
  if (ex.equip.includes("kurzhantel")) return "db";
  if (ex.equip.includes("kettlebell")) return "kb";
  if (ex.equip.includes("kabel")) return "cable";
  if (ex.equip.includes("maschine")) return "machine";
  return null;
}
/** SZ-Stange statt Langhantel (leichtere Stange als Startgewicht). */
const EZ = new Set(["G-38", "G-88"]);
const barMin = (ex: GymEx, s: Studio) => (EZ.has(ex.id) ? s.ez ?? 10 : s.bar);
/** Kurzhanteln werden je Hand angegeben. */
export const perHand = (ex?: GymEx) => loadKind(ex) === "db";

const r2 = (v: number) => Math.round(v * 100) / 100;
/** Alle im Studio möglichen Lasten für eine Übung (aufsteigend). */
function ladder(ex: GymEx, s: Studio): number[] | null {
  const k = loadKind(ex);
  if (k === "db") return s.db.length ? s.db : null;
  if (k === "kb") return s.kb.length ? s.kb : null;
  return null;
}
function unitStep(ex: GymEx, s: Studio): number {
  const k = loadKind(ex);
  return k === "bar" ? s.plate * 2 : k === "machine" ? s.machine : k === "cable" ? s.cable : ex.step || 2.5;
}

/** Auf die nächste im Studio vorhandene Last runden. */
export function roundLoad(kg: number | null | undefined, ex: GymEx | undefined, s: Studio): number | null {
  if (kg == null || !ex) return kg ?? null;
  const l = ladder(ex, s);
  if (l) return l.reduce((best, v) => (Math.abs(v - kg) < Math.abs(best - kg) - 1e-9 ? v : best), l[0]);
  const st = unitStep(ex, s);
  if (loadKind(ex) === "bar") { const b = barMin(ex, s); return Math.max(b, r2(b + Math.round((kg - b) / st) * st)); }
  return Math.max(st, r2(Math.round(kg / st) * st));
}
/** Eine Stufe rauf oder runter – so wie es im Studio wirklich geht. */
export function stepLoad(kg: number | null, dir: 1 | -1, ex: GymEx | undefined, s: Studio): number {
  if (!ex) return Math.max(0, (kg ?? 0) + dir * 2.5);
  const l = ladder(ex, s);
  if (l) {
    if (kg == null) return l[0];
    const nx = dir > 0 ? l.find((v) => v > kg + 1e-9) : [...l].reverse().find((v) => v < kg - 1e-9);
    return nx ?? kg;
  }
  const st = unitStep(ex, s);
  const base = kg ?? (loadKind(ex) === "bar" ? barMin(ex, s) : 0);
  const min = loadKind(ex) === "bar" ? barMin(ex, s) : 0;
  return Math.max(min, r2(base + dir * st));
}
/** Kleinster möglicher Sprung von dieser Last aus (für Hinweise). */
export function jumpFrom(kg: number, ex: GymEx, s: Studio) { return r2(stepLoad(kg, 1, ex, s) - kg); }

/** Wiederholungsziel, wenn das Gewicht vom Plan abweicht (gleiche Anstrengung, Epley-Äquivalenz). */
export function fitReps(planKg: number, kg: number, lo: number, hi: number, rir: number): number {
  if (!planKg || !kg || Math.abs(planKg - kg) < 1e-9) return Math.round((lo + hi) / 2);
  const mid = (lo + hi) / 2;
  const e1 = planKg * (1 + (mid + rir) / 30);
  return Math.max(1, Math.min(30, Math.round(30 * (e1 / kg - 1) - rir)));
}

/** Plan an die vorhandenen Gewichte anpassen (Start eines Workouts). */
export function fitWorkout(w: Workout, s: Studio): Workout {
  return { ...w, items: w.items.map((it) => {
    if (it.kind !== "sets") return it;
    const ex = gById(it.exId);
    if (!loadKind(ex)) return it;
    return { ...it, suggestKg: roundLoad(it.suggestKg, ex, s), sets: it.sets.map((q) => (q.done || q.kg == null ? q : { ...q, kg: roundLoad(q.kg, ex, s) })) };
  }) };
}

/** Alternativen, wenn Gerät/Übung belegt ist – beste zuerst. */
export interface Alt { ex: GymEx; last: ReturnType<typeof lastPerf>; score: number; sameEquip: boolean }
export function rankAlternatives(exId: string, i: Pick<GymInput, "equipment" | "exclusions" | "level" | "skip">, sessions: GymSession[], avoid: string[] = [], limit = 6): Alt[] {
  const ex = gById(exId); if (!ex) return [];
  // Breite Suche (limit > 6): auch Übungen mit gleichem Hauptmuskel aus anderem Bewegungsmuster – z. B. wenn nur ein bestimmtes Gerät frei ist.
  const wide = limit > 6;
  return GYM.filter((g) => g.id !== exId && !avoid.includes(g.id) && (g.pattern === ex.pattern || (wide && g.pattern !== "mobil" && g.pattern !== "kondition" && g.muscles[0] === ex.muscles[0])) && available(g, i))
    .map((g) => {
      const shared = g.muscles.filter((m) => ex.muscles.includes(m)).length;
      const last = lastPerf(g.id, sessions);
      const sameEquip = g.equip[0] === ex.equip[0];
      const score = shared * 3 + (g.muscles[0] === ex.muscles[0] ? 2 : 0) + (last ? 2 : 0) - Math.abs(g.lvl - ex.lvl) + (g.compound === ex.compound ? 1 : 0);
      return { ex: g, last, score, sameEquip };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Autoregulation von Satz zu Satz (RIR-basiert, vgl. Helms et al. 2016; Graham & Cleather 2021 – APRE):
 * Ging der Satz deutlich leichter als geplant, steigt das Gewicht um eine (bei sehr viel Reserve zwei) Studio-Stufe(n);
 * war er deutlich zu schwer oder unter dem Wiederholungsziel, sinkt es um eine Stufe. Sonst bleibt es.
 */
export function autoAdjust(kg: number, reps: number, rir: number | null, tgt: { lo: number; hi: number; rir: number }, ex: GymEx | undefined, s: Studio): { kg: number; dir: 1 | -1 | 0; why: "leicht" | "schwer" | "" } {
  if (!ex || ex.unit !== "kg" || !kg) return { kg, dir: 0, why: "" };
  if (rir == null) { if (reps >= tgt.lo) return { kg, dir: 0, why: "" }; const n = stepLoad(kg, -1, ex, s); return n < kg ? { kg: n, dir: -1, why: "schwer" } : { kg, dir: 0, why: "" }; }
  if ((rir >= tgt.rir + 3 && reps >= tgt.lo) || (rir >= tgt.rir + 2 && reps >= tgt.hi)) return { kg: stepLoad(stepLoad(kg, 1, ex, s), 1, ex, s), dir: 1, why: "leicht" };
  if (rir >= tgt.rir + 2 || (rir >= tgt.rir + 1 && reps >= tgt.hi)) return { kg: stepLoad(kg, 1, ex, s), dir: 1, why: "leicht" };
  if (rir <= tgt.rir - 2 || reps < tgt.lo) { const n = stepLoad(kg, -1, ex, s); return n < kg ? { kg: n, dir: -1, why: "schwer" } : { kg, dir: 0, why: "" }; }
  return { kg, dir: 0, why: "" };
}
