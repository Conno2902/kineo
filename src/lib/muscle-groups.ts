// Muskelgruppen für die 3D-Muskelkarte (ohne three.js, damit Listen und Berechnungen im Hauptpaket bleiben können).
// Quelle: Studio-Übungen (GymEx.muscles – erster Eintrag = Hauptmuskel, weitere = mitarbeitend, wie in gym-analysis.ts)
// und Bewegungspausen (Exercise.regions – erste Region = Schwerpunkt).
import { t } from "@/i18n";
import { EXERCISES, type Region } from "@/data/movelet";
import { gById, type Muscle } from "@/data/gym";
import type { GymSession } from "@/lib/gym-gen";

export const MUSCLE_GROUPS = ["nacken", "brust", "ruecken", "schultern", "bizeps", "trizeps", "unterarme", "rumpf", "gesaess", "quadrizeps", "beinbeuger", "waden"] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export function mgLabel(g: MuscleGroup): string {
  switch (g) {
    case "nacken": return t("Nacken");
    case "brust": return t("Brust");
    case "ruecken": return t("Rücken");
    case "schultern": return t("Schultern");
    case "bizeps": return t("Bizeps");
    case "trizeps": return t("Trizeps");
    case "unterarme": return t("Unterarme");
    case "rumpf": return t("Rumpf & Bauch");
    case "gesaess": return t("Gesäß & Hüfte");
    case "quadrizeps": return t("Oberschenkel vorn");
    case "beinbeuger": return t("Oberschenkel hinten");
    case "waden": return t("Waden");
  }
}

const GYM_MAP: Record<Muscle, MuscleGroup[]> = {
  brust: ["brust"], ruecken: ["ruecken"], schultern: ["schultern"], bizeps: ["bizeps"], trizeps: ["trizeps"], quadrizeps: ["quadrizeps"],
  beinbeuger: ["beinbeuger"], gesaess: ["gesaess"], waden: ["waden"], rumpf: ["rumpf"], ausdauer: [],
};
/** Regionen der Bewegungspausen → Hauptgruppen (p) und mitarbeitende Gruppen (s). */
const REGION_MAP: Record<Region, { p: MuscleGroup[]; s: MuscleGroup[] }> = {
  nacken: { p: ["nacken"], s: ["schultern"] },
  schultern: { p: ["schultern"], s: ["ruecken", "nacken"] },
  bws: { p: ["ruecken"], s: ["schultern"] },
  ruecken: { p: ["ruecken"], s: ["rumpf"] },
  handgelenke: { p: ["unterarme"], s: [] },
  huefte: { p: ["gesaess"], s: ["rumpf"] },
  beine: { p: ["quadrizeps", "beinbeuger"], s: ["gesaess", "waden"] },
  sprunggelenke: { p: ["waden"], s: [] },
  ganzkoerper: { p: [], s: ["quadrizeps", "gesaess", "rumpf", "schultern"] },
  entspannung: { p: [], s: ["rumpf"] },
};

const isGroup = (s: string): s is MuscleGroup => (MUSCLE_GROUPS as readonly string[]).includes(s);
/** Nimmt Muskelgruppen, Studio-Muskeln (z. B. „ausdauer“) oder Pausen-Regionen und liefert Muskelgruppen. */
export function normalizeGroups(list: readonly string[]): MuscleGroup[] {
  const out = new Set<MuscleGroup>();
  for (const s of list) {
    if (isGroup(s)) out.add(s);
    else if (s in GYM_MAP) GYM_MAP[s as Muscle].forEach((g) => out.add(g));
    else if (s in REGION_MAP) REGION_MAP[s as Region].p.forEach((g) => out.add(g));
  }
  return [...out];
}

/** Haupt- und mitarbeitende Muskelgruppen einer Übung (Studio „G-…“ oder Bewegungspause „EX-…“). */
export function musclesForExercise(id: string): { primary: MuscleGroup[]; secondary: MuscleGroup[] } {
  const g = gById(id);
  let groups: MuscleGroup[][] = [];
  let sec: MuscleGroup[] = [];
  if (g) groups = g.muscles.map((m) => GYM_MAP[m]).filter((x) => x.length);
  else {
    const ex = EXERCISES.find((e) => e.id === id);
    if (ex) {
      groups = ex.regions.map((r) => REGION_MAP[r].p).filter((x) => x.length);
      sec = ex.regions.flatMap((r) => REGION_MAP[r].s);
    }
  }
  const primary = groups[0] ?? [];
  const secondary = [...new Set([...groups.slice(1).flat(), ...sec])].filter((x) => !primary.includes(x));
  return { primary, secondary };
}

export interface WeekHeat { heat: Record<MuscleGroup, number>; sets: Record<MuscleGroup, number>; sessions: number }
/**
 * Trainierte Muskeln der letzten 7 Tage: erledigte Arbeitssätze, Hauptmuskel 1 Satz, mitarbeitend 0,5 (wie gym-analysis.ts).
 * Intensität relativ zur meisttrainierten Gruppe, mindestens aber zu 8 Sätzen – eine kleine Woche bleibt so blass.
 */
export function weeklyHeat(sessions: GymSession[], now = Date.now()): WeekHeat {
  const sets = Object.fromEntries(MUSCLE_GROUPS.map((m) => [m, 0])) as Record<MuscleGroup, number>;
  const cut = now - 7 * 864e5;
  let n = 0;
  for (const s of sessions) {
    const at = new Date(s.at).getTime();
    if (!(at >= cut && at <= now)) continue;
    n++;
    for (const it of s.items) {
      const ex = gById(it.exId);
      if (!ex) continue;
      const done = it.sets.filter((q) => q.done && !q.warm).length;
      if (!done) continue;
      ex.muscles.forEach((m, j) => { for (const gr of GYM_MAP[m]) sets[gr] += j === 0 ? done : done * 0.5; });
    }
  }
  const max = Math.max(8, ...Object.values(sets));
  const heat = Object.fromEntries(MUSCLE_GROUPS.map((m) => [m, Math.min(1, sets[m] / max)])) as Record<MuscleGroup, number>;
  return { heat, sets, sessions: n };
}
