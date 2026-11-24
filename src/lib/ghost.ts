// Live-Vergleich mit dem letzten Mal (Welle 9): während des Satzes sehen, wo du gegen dich selbst stehst –
// Unterschied zum gleichen Satz vom letzten Mal, ab wie vielen Wiederholungen ein neuer Rekord fällt, und der „Geist“:
// die Gesamtleistung dieser Übung beim letzten Mal als Marke, die du heute überholen kannst.
import type { GUnit } from "@/data/gym";
import type { GymSet } from "@/lib/gym-gen";

/** Geschätztes Maximum wie im Player (Epley, bis 15 Wdh. gedeckelt). */
export const e1rmCap = (kg: number, reps: number) => kg * (1 + Math.min(reps, 15) / 30);

export interface SetDelta { dir: -1 | 0 | 1; kind: "kg" | "reps" | "same"; diff: number }
/** Unterschied geplanter/aktueller Satz ↔ gleicher Satz vom letzten Mal: zuerst Gewicht, sonst Wiederholungen. */
export function setDelta(cur: { kg: number | null; reps: number | null }, last: { kg: number | null; reps: number | null }, unit: GUnit): SetDelta | null {
  if (last.reps == null) return null;
  const useKg = (unit === "kg" || unit === "bw") && cur.kg != null && last.kg != null;
  if (useKg) {
    const d = Math.round(((cur.kg as number) - (last.kg as number)) * 100) / 100;
    if (Math.abs(d) > 1e-9) return { dir: d > 0 ? 1 : -1, kind: "kg", diff: Math.abs(d) };
  }
  if (cur.reps == null) return { dir: 0, kind: "same", diff: 0 };
  const r = cur.reps - last.reps;
  if (r === 0) return { dir: 0, kind: "same", diff: 0 };
  return { dir: r > 0 ? 1 : -1, kind: "reps", diff: Math.abs(r) };
}

/** Ab wie vielen Wiederholungen ist dieses Gewicht ein neuer Rekord? null = kein Rekord bekannt oder über 15 Wdh. */
export function prTarget(kg: number | null, best: number): number | null {
  if (!kg || kg <= 0 || !(best > 0)) return null;
  const r = Math.max(1, Math.floor(30 * ((best + 0.05) / kg - 1)) + 1);
  if (r > 15) return null;
  /* Sicherheitsnetz gegen Rundung: wirklich darüber? */
  return e1rmCap(kg, r) > best + 0.05 ? r : r + 1 <= 15 ? r + 1 : null;
}

/** Leistung einer Übung: kg × Wdh. (mit Gewicht), sonst Wiederholungen, Sekunden oder Meter. */
export function workOf(sets: GymSet[], unit: GUnit): number {
  let v = 0;
  for (const q of sets) {
    if (!q.done || q.warm || q.reps == null) continue;
    v += unit === "kg" ? (q.kg && q.kg > 0 ? q.kg * q.reps : q.reps) : q.reps;
  }
  return Math.round(v);
}

export interface GhostRace { today: number; next: number; last: number; pct: number; beaten: boolean; unit: "kg" | "reps" | "sek" | "m" }
/**
 * Geist-Rennen: heute erledigt (today), mit dem anstehenden Satz (next) gegen das letzte Mal (last).
 * Für Übungen mit Gewicht nur, wenn beide Male mit Gewicht trainiert wurde – sonst zählen Wiederholungen.
 */
export function ghostRace(todaySets: GymSet[], lastSets: GymSet[], unit: GUnit, planned?: { kg: number | null; reps: number | null } | null): GhostRace | null {
  const withKg = unit === "kg" && lastSets.some((q) => (q.kg ?? 0) > 0) && todaySets.every((q) => !q.done || q.warm || (q.kg ?? 0) > 0);
  const u: GUnit = withKg ? "kg" : unit === "kg" ? "bw" : unit;
  const last = workOf(lastSets.map((q) => ({ ...q, done: true })), u);
  if (!(last > 0)) return null;
  const today = workOf(todaySets, u);
  const add = planned && planned.reps != null ? (u === "kg" ? (planned.kg && planned.kg > 0 ? planned.kg * planned.reps : planned.reps) : planned.reps) : 0;
  const next = Math.round(today + Math.max(0, add));
  return { today, next, last, pct: Math.round((today / last - 1) * 100), beaten: today > last, unit: u === "kg" ? "kg" : u === "sek" ? "sek" : u === "m" ? "m" : "reps" };
}
