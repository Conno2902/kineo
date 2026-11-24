// Workout-Trailer (Welle 6): Kennzahlen und Bildstreifen eines Workouts – Übungen in Reihenfolge, Arbeitssätze, Hauptmuskeln, Minuten.
import { estItem, type Workout } from "@/lib/gym-gen";
import { gById, MUSCLE_LABEL, type GymEx, type Muscle } from "@/data/gym";
import { getLang } from "@/i18n";

/** Kennzahlen und Bildstreifen eines Workouts (auch für Tests). */
export function trailerData(w: Workout) {
  const ids: string[] = [];
  const muscles: Partial<Record<Muscle, number>> = {};
  let sets = 0;
  for (const it of w.items) {
    if (it.kind === "sets") {
      ids.push(it.exId);
      const n = it.sets.filter((s) => !s.warm).length; sets += n;
      gById(it.exId)?.muscles.forEach((m, k) => { if (m !== "ausdauer") muscles[m] = (muscles[m] ?? 0) + (k === 0 ? n : n / 2); });
    } else if (it.kind === "timed") {
      if (it.phase === "main") it.exIds.forEach((id) => ids.push(id));
    } else ids.push(it.exId);
  }
  const uniq = [...new Set(ids)].map((id) => gById(id)).filter((g): g is GymEx => !!g);
  const top = (Object.entries(muscles) as [Muscle, number][]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0]);
  const minutes = Math.max(1, Math.round(w.items.reduce((a, x) => a + estItem(x), 0) / 60));
  return { strip: uniq.slice(0, 6), exercises: uniq.length, blocks: w.items.length, sets, minutes, muscles: top };
}

