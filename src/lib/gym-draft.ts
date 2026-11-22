// Korb fürs eigene Studio-Workout (Auswahl aus der Bibliothek) – bleibt auf dem Gerät gemerkt, bis du startest oder leerst.
import { useCallback, useState } from "react";
import { gById } from "@/data/gym";
import type { DraftFormat, DraftGoal, DraftOpts } from "@/lib/gym-gen";

const KEY = "kineo:gym-draft";
export const MAX_DRAFT = 12;
export interface GymDraft extends DraftOpts { ids: string[] }
export const DRAFT_GOALS: DraftGoal[] = ["kraft", "aufbau", "fitness"];
export const DRAFT_FORMATS: DraftFormat[] = ["klassisch", "supersatz", "zirkel"];

const read = (defGoal: DraftGoal): GymDraft => {
  const base: GymDraft = { ids: [], goal: defGoal, format: "klassisch", frame: true };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null") as Partial<GymDraft> | null;
    if (!v || !Array.isArray(v.ids)) return base;
    return {
      ids: v.ids.filter((x): x is string => typeof x === "string" && !!gById(x)).slice(0, MAX_DRAFT),
      goal: DRAFT_GOALS.includes(v.goal as DraftGoal) ? (v.goal as DraftGoal) : defGoal,
      format: DRAFT_FORMATS.includes(v.format as DraftFormat) ? (v.format as DraftFormat) : "klassisch",
      frame: v.frame !== false,
    };
  } catch { return base; }
};

/** Korb fürs eigene Workout – bleibt auf dem Gerät gemerkt, bis du startest oder leerst. */
export function useGymDraft(defGoal: DraftGoal): [GymDraft, (fn: (d: GymDraft) => GymDraft) => void] {
  const [d, setD] = useState<GymDraft>(() => read(defGoal));
  const set = useCallback((fn: (d: GymDraft) => GymDraft) => {
    setD((o) => { const n = fn(o); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* voll */ } return n; });
  }, []);
  return [d, set];
}

