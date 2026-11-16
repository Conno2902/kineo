// Energieverbrauch (kcal) – Schätzung nach MET-Werten aus dem „Compendium of Physical Activities“
// (Ainsworth et al. 2011, Med Sci Sports Exerc 43:1575–81; Neuauflage Herrmann et al. 2024, J Sport Health Sci 13:6–12).
// kcal = MET × Körpergewicht (kg) × Stunden. Ohne Herzfrequenz bleibt das eine Schätzung (typisch ±20–30 %).
import { gById } from "@/data/gym";
import type { GymSession, Workout, WItem } from "@/lib/gym-gen";
import { estItem } from "@/lib/gym-gen";
import type { GymStore } from "@/lib/gym-store";
import { metKcalPerHour, personOf } from "@/lib/person";

export const DEFAULT_KG = 75;
/** Ruhe-/Sitzwert: Sitzen am Schreibtisch ≈ 1,3 MET (Compendium „sitting, office work“). */
const SIT_MET = 1.3;

/** Gewicht aus dem Studio-Profil: zuletzt gemessenes Körpergewicht, sonst Profilangabe. */
export function bodyKg(gym?: { body?: { weight?: number }[]; profile?: { weight?: number } }): { kg: number; known: boolean } {
  const fromBody = [...(gym?.body ?? [])].reverse().find((b) => b.weight && b.weight > 30)?.weight;
  const kg = fromBody ?? (gym?.profile?.weight && gym.profile.weight > 30 ? gym.profile.weight : undefined);
  return kg ? { kg, known: true } : { kg: DEFAULT_KG, known: false };
}

/** Rechenbasis für alle kcal-Werte: k = kcal je MET-Stunde. Mit vollständigem Profil (Geschlecht, Alter, Größe, Gewicht)
 *  Grundumsatz/24 („korrigierte METs“, genauer), sonst Körpergewicht. Alle kcal-Funktionen erwarten k als „kg“-Argument. */
export function energyBase(gym?: Partial<GymStore>): { k: number; kg: number; known: boolean; corrected: boolean; range: number } {
  const p = personOf(gym);
  const m = metKcalPerHour(p);
  return { k: m.k, kg: p.kg ?? DEFAULT_KG, known: !!p.kg, corrected: m.corrected, range: m.corrected ? 0.15 : 0.2 };
}

/** MET je Baustein. Kraftsätze inklusive Satzpausen (Compendium: Krafttraining moderat 3,5 · kräftig 5,0–6,0). */
function itemMet(it: WItem, goal: string, intensity: string): number {
  if (it.kind === "station") return 8.0; // Hyrox-Lauf + Station, kräftig
  if (it.kind === "timed") {
    if (it.mob) return it.phase === "warm" ? 2.8 : 2.3; // dynamisch mobilisieren / dehnen
    if (it.phase === "warm") { const e = gById(it.exIds[0] ?? ""); return e?.pattern === "kondition" ? 5.0 : 3.5; }
    if (it.phase === "cool") return 2.5;
    const work = goal === "hiit" || goal === "hyrox" ? 9.0 : goal === "core" ? 4.0 : 7.0; // Intervall/Zirkel kräftig
    const share = it.workSec / Math.max(1, it.workSec + it.restSec);
    return work * share + 2.5 * (1 - share);
  }
  const ex = gById(it.exId);
  if (ex?.pattern === "kondition") return 7.0;
  if (ex?.pattern === "core") return 3.8;
  const base = intensity === "hart" ? 5.0 : intensity === "locker" ? 3.5 : 4.2;
  return ex?.compound ? base + 0.5 : base;
}

export interface KcalEst { kcal: number; low: number; high: number; net: number }
const est = (metMin: number, kg: number, minutes: number): KcalEst => {
  const kcal = (metMin / 60) * kg;
  return { kcal: Math.round(kcal), low: Math.round(kcal * 0.8), high: Math.round(kcal * 1.2), net: Math.max(0, Math.round(kcal - (SIT_MET * kg * minutes) / 60)) };
};

/** Geplantes Workout (Vorschau). */
export function kcalWorkout(w: Workout, kg: number): KcalEst {
  let metMin = 0, min = 0;
  for (const it of w.items) { const m = estItem(it) / 60; metMin += itemMet(it, w.goal, w.intensity) * m; min += m; }
  return est(metMin, kg, min);
}

const GOAL_MET: Record<string, number> = { kraft: 4.2, aufbau: 4.5, fitness: 5.0, hiit: 7.5, hyrox: 8.0, core: 3.8, mobil: 2.4 };
/** Abgeschlossene Einheit: tatsächliche Dauer × typischer Wert des Trainingsziels (Zirkel höher). */
export function kcalSession(s: GymSession, kg: number): number {
  const met = s.variant === "zirkel" || s.variant === "trx" || s.variant === "kettlebell" ? 6.5 : s.variant === "karten" || s.variant === "bench" || s.variant === "spiel" || s.variant === "koerper" ? 7.0 : GOAL_MET[s.goal] ?? 4.5;
  return Math.round(met * kg * (s.minutes / 60));
}

/** Büro-Pause: Intensität 1 = Dehnen/Mobilisieren (2,3 MET), 2 = leichte Gymnastik (2,8), 3 = zügig/Puls (3,8). */
export function kcalBreak(minutes: number, avgInt: number, kg: number): number {
  const met = avgInt >= 2.5 ? 3.8 : avgInt >= 1.5 ? 2.8 : 2.3;
  return Math.round(met * kg * (minutes / 60));
}
/** Mehrverbrauch gegenüber Sitzenbleiben – das ist der Teil, den die Pause wirklich „bringt“. */
export function kcalBreakNet(minutes: number, avgInt: number, kg: number): number {
  return Math.max(0, kcalBreak(minutes, avgInt, kg) - Math.round(SIT_MET * kg * (minutes / 60)));
}
