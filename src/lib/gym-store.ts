// Trainingsspeicher (Typen + Standardwerte) – leichtgewichtig, damit „Heute“ ihn ohne den Trainingsbereich laden kann.
import { ALL_GEQUIP, type GEquip, type HyroxDiv } from "@/data/gym";
import type { GFocus, GGoal, GIntensity, GymSession, Workout } from "@/lib/gym-gen";
import type { Block, ErgBench, Readiness, SavedWorkout } from "@/lib/gym-plan";

export interface GymPrefs { goal: GGoal; focus: GFocus | "auto"; minutes: number; intensity: GIntensity; equipment: GEquip[]; hyroxDiv: HyroxDiv; variants?: Partial<Record<GGoal, string>>; erg?: ErgBench }
export interface GymStore {
  sessions: GymSession[]; prefs: GymPrefs; health?: { at: string; flags: boolean; cleared: boolean };
  readiness?: Readiness; block?: Block; saved?: SavedWorkout[]; last?: Workout;
  /** Eingetragene Studio-Termine: Start (ms) → Outlook-Termin-ID */
  events?: Record<string, string>;
}
export const GYM_DEFAULT: GymStore = { sessions: [], prefs: { goal: "aufbau", focus: "auto", minutes: 60, intensity: "normal", equipment: ALL_GEQUIP, hyroxDiv: "open_m" } };

