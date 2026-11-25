// Trainingsspeicher (Typen + Standardwerte) – leichtgewichtig, damit „Heute“ ihn ohne den Trainingsbereich laden kann.
import type { DeathByConfig, GameConfig, GameKind } from "@/lib/gym-games";
import { ALL_GEQUIP, type GEquip, type HyroxDiv } from "@/data/gym";
import type { GFocus, GGoal, GIntensity, GymSession, Workout } from "@/lib/gym-gen";
import type { Block, ErgBench, Readiness, SavedWorkout } from "@/lib/gym-plan";
import type { Studio } from "@/lib/gym-studio";
import type { Assessment, Profile } from "@/lib/gym-tests";
import type { CoachLogEntry } from "@/lib/gym-coach";
import type { DeckConfig } from "@/lib/gym-deck";

export interface GymPrefs { goal: GGoal; focus: GFocus | "auto"; minutes: number; intensity: GIntensity; equipment: GEquip[]; hyroxDiv: HyroxDiv; variants?: Partial<Record<GGoal, string>>; erg?: ErgBench; absFinisher?: boolean; mobPrep?: boolean; abs?: AbsPrefs; eqV?: number; skip?: string[] }
/** Sixpack-Einstellungen: auf der Matte (mit kleinen Hilfsmitteln) oder mit Studio-Geräten, Härte, Stufe, Dauer. */
export type AbsHard = "sanft" | "fordernd" | "hart" | "extrem";
export interface AbsPrefs { mat?: boolean; tools?: GEquip[]; hard?: AbsHard; level?: 0 | 1 | 2 | 3; minutes?: number }
/** Mit Version 2 neu hinzugekommene Geräte – werden bestehenden Profilen einmalig ergänzt. */
export const EQUIP_V2: GEquip[] = ["airbike", "crosstrainer", "stepper"];
/** Mit Version 3 neu: Widerstandsband, Mini-Band, Gymnastikball, Faszienrolle (in fast jedem Studio vorhanden). */
export const EQUIP_V3: GEquip[] = ["band", "miniband", "pezziball", "rolle"];
export interface GymStore {
  sessions: GymSession[]; prefs: GymPrefs; health?: { at: string; flags: boolean; cleared: boolean };
  readiness?: Readiness; block?: Block; saved?: SavedWorkout[]; last?: Workout;
  /** Welle 14: Tagesform je Tag (Schlaf, Kopf, Energie, Muskelkater) für den Wochenvergleich */
  formLog?: Readiness[];
  /** Eingetragene Studio-Termine: Start (ms) → Outlook-Termin-ID */
  events?: Record<string, string>;
  /** Vorhandene Gewichte im eigenen Studio */
  studio?: Studio;
  /** Notizen je Übung, z. B. Sitzeinstellung */
  exNotes?: Record<string, string>;
  /** Körpermaße (Taille in cm, Gewicht in kg) je Tag */
  body?: BodyEntry[];
  /** Körpergröße in cm (optional, für Taille-zu-Größe) */
  heightCm?: number;
  /** Leistungs-Checks (neuester zuletzt) und optionales Profil für Normwerte */
  tests?: Assessment[];
  profile?: Profile;
  /** Wöchentlich gemerkte Coach-Empfehlungen für den Rückblick */
  coachLog?: CoachLogEntry[];
  /** Zuletzt gespieltes Kartenspiel (Vorlage für das nächste Mal) */
  deck?: DeckConfig;
  /** Zuletzt gespielte Würfel- bzw. Glücksrad-Einstellung und „Death by …“. */
  games?: Partial<Record<GameKind, GameConfig>>;
  deathBy?: DeathByConfig;
}
export interface BodyEntry { d: string; waist?: number; weight?: number }
export const GYM_DEFAULT: GymStore = { sessions: [], prefs: { goal: "aufbau", focus: "auto", minutes: 60, intensity: "normal", equipment: ALL_GEQUIP, hyroxDiv: "open_m" } };

