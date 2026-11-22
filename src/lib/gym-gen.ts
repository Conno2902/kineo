// Ad-hoc-Workout-Generator für den Trainingsmodus.
// Grundlage: ACSM Position Stand 2026 (Krafttraining), Milanović 2015 (HIIT), Hyrox-Regelwerk 25/26.
import type { Tag } from "@/data/movelet";
import { CORE_FN, GYM, MOB, gById, matOk, HYROX_STATIONS, HYROX_WEIGHTS, MUSCLE_LABEL, type CoreFn, type GEquip, type MobRegion, type MobType, type GymEx, type HyroxDiv, type Muscle, type Pattern } from "@/data/gym";
import { t, getLang } from "@/i18n";

export type GGoal = "kraft" | "aufbau" | "fitness" | "hiit" | "hyrox" | "core" | "mobil";
export type GFocus = "ganz" | "ober" | "unter" | "push" | "pull";
export type GIntensity = "locker" | "normal" | "hart";

export interface GymSet { kg: number | null; reps: number | null; rir: number | null; warm?: boolean; done?: boolean }
export interface SetsItem { kind: "sets"; exId: string; sets: GymSet[]; lo: number; hi: number; rir: number; rest: number; note?: string; suggestKg?: number | null; group?: string }
/** `rounds` = Anzahl Intervalle insgesamt; Intervall k nutzt exIds[k % exIds.length]. */
export interface TimedItem { kind: "timed"; title: string; exIds: string[]; workSec: number; restSec: number; rounds: number; note: string; phase: "warm" | "main" | "cool"; list?: string[]; mob?: boolean }
export interface StationItem { kind: "station"; runM: number; exId: string; amount: number; unit: string; load?: string; done?: boolean; splitSec?: number; estSec: number }
export type WItem = SetsItem | TimedItem | StationItem;
export interface Workout { id: string; title: string; goal: GGoal; focus: GFocus; minutes: number; intensity: GIntensity; items: WItem[]; why: string[]; variant?: string }

export interface LoggedEx { exId: string; sets: GymSet[] }
export interface GymSession { at: string; title: string; goal: GGoal; focus: GFocus; minutes: number; items: LoggedEx[]; splits?: number[]; rpe?: number; variant?: string; kcal?: number;
  /** Kartenspiel bzw. Workout auf Zeit: Kennung, Zeit (s), erledigte Aufgaben, Skalierung, alles geschafft? */
  game?: { kind: "deck" | "bench" | "wuerfel" | "rad" | "deathby"; id: string; sec: number; tasks: number; scale?: number; complete?: boolean; players?: number;
    /** „Death by …“: geschaffte Wiederholungen (eigene). */ score?: number } }

export interface GymInput {
  goal: GGoal; focus: GFocus; minutes: number; intensity: GIntensity; level: 1 | 2 | 3;
  equipment: GEquip[]; exclusions: Tag[]; sessions: GymSession[]; seed: number; hyroxDiv: HyroxDiv;
  /** Format/Variante: Kraft „klassisch|supersatz|zirkel“, HIIT-Format, Hyrox-Art, Core-Format – „auto“ wählt abwechslungsreich. */
  variant?: string;
  /** Bauch-Finisher (2 Supersätze) an Kraft-/Aufbau-/Fitness-Einheiten anhängen. */
  absFinisher?: boolean;
  /** Dynamisch mobilisieren vor und gezielt dehnen nach dem Training (Standard: an). */
  mobPrep?: boolean;
  /** Alles auf einer Matte am Platz – `equipment` sind dann nur die kleinen Hilfsmittel (Kurzhantel, Kettlebell, Wall Ball, Core-Bag). */
  mat?: boolean;
  /** Sixpack: Schwierigkeitsstufe 1–3 (überschreibt die automatische Phase). */
  absLevel?: 1 | 2 | 3;
  /** Sixpack „Extrem“: kürzeste Pausen, 0 Wdh. in Reserve und ein mechanischer Drop-Satz. */
  extreme?: boolean;
  /** Übungen, die es im eigenen Studio nicht gibt (IDs) – werden nie vorgeschlagen. */
  skip?: string[];
}

/** Ziel-Parameter je Trainingsziel (Wiederholungsbereich, Sätze, Pause in s). */
const PARAMS: Record<"kraft" | "aufbau" | "fitness", { lo: number; hi: number; setsC: number; setsI: number; restC: number; restI: number }> = {
  kraft: { lo: 4, hi: 6, setsC: 4, setsI: 3, restC: 180, restI: 90 },
  aufbau: { lo: 8, hi: 12, setsC: 3, setsI: 3, restC: 120, restI: 75 },
  fitness: { lo: 10, hi: 15, setsC: 3, setsI: 2, restC: 75, restI: 45 },
};
const RIR: Record<GIntensity, number> = { locker: 3, normal: 2, hart: 1 };

/** Übungs-Slots je Schwerpunkt (Reihenfolge = Priorität). */
const SLOTS: Record<GFocus, Pattern[]> = {
  ganz: ["knie", "druck_h", "zug_v", "huefte", "zug_h", "druck_v", "ausfall", "core", "arm_bi", "arm_tri"],
  ober: ["druck_h", "zug_v", "druck_v", "zug_h", "schulter", "arm_bi", "arm_tri", "core"],
  unter: ["knie", "huefte", "ausfall", "huefte", "knie", "wade", "core"],
  push: ["druck_h", "druck_v", "druck_h", "schulter", "arm_tri", "core"],
  pull: ["zug_v", "zug_h", "huefte", "zug_h", "arm_bi", "core"],
};

const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); };
const round = (kg: number, step: number) => (step > 0 ? Math.max(step, Math.round(kg / step) * step) : kg);

export function available(ex: GymEx, i: Pick<GymInput, "equipment" | "exclusions" | "level" | "skip">) {
  return ex.equip.every((q) => q === "koerper" || i.equipment.includes(q)) && ex.lvl <= i.level && !ex.contra.some((c) => i.exclusions.includes(c)) && !i.skip?.includes(ex.id);
}

/** Letzte Leistung einer Übung (nur Arbeitssätze). */
export function lastPerf(exId: string, sessions: GymSession[]) {
  for (let k = sessions.length - 1; k >= 0; k--) {
    const it = sessions[k].items.find((x) => x.exId === exId);
    const sets = it?.sets.filter((s) => !s.warm && s.done && s.reps != null);
    if (sets && sets.length) return { at: sessions[k].at, sets };
  }
  return null;
}

/** Doppelte Progression mit Wiederholungen in Reserve: erst Wiederholungen, dann Gewicht. */
/** Maximalkraft aus dem Leistungs-Check (geschätztes 1RM je Übung): Startgewicht, solange es für die Übung noch keine Trainingsdaten gibt. */
let BASE_1RM: Record<string, { e1rm: number; at: string }> = {};
export function setStrengthBaseline(tests: { at: string; results: Partial<Record<string, { raw: number; lift?: string }>> }[] | undefined) {
  const m: Record<string, { e1rm: number; at: string }> = {};
  (tests ?? []).forEach((a) => { const r = a.results.kraft; if (r?.lift && r.raw > 0) m[r.lift] = { e1rm: r.raw, at: a.at }; });
  BASE_1RM = m;
}

export function suggestKg(ex: GymEx, lo: number, hi: number, rir: number, sessions: GymSession[]): { kg: number | null; note: string } {
  const last = lastPerf(ex.id, sessions);
  const base = BASE_1RM[ex.id];
  if (!last && base && ex.unit === "kg") {
    // Epley rückwärts: Gewicht für hi Wiederholungen plus Reserve – bewusst am oberen Ende des Bereichs, also eher leichter
    const kg = Math.max(ex.step, round((base.e1rm / (1 + (hi + rir) / 30)) - ex.step / 2, ex.step));
    return { kg, note: t("Aus deinem Leistungs-Check (1RM ≈ {e} kg) für {lo}–{hi} Wdh. berechnet.", { e: Math.round(base.e1rm), lo, hi }) };
  }
  if (!last || ex.unit !== "kg") return { kg: null, note: ex.unit === "kg" ? t("Wähle ein Gewicht für {lo}–{hi} Wdh. mit etwa {rir} in Reserve.", { lo, hi, rir }) : "" };
  const top = Math.max(...last.sets.map((s) => s.kg ?? 0));
  const atTop = last.sets.filter((s) => (s.kg ?? 0) === top);
  const allHi = atTop.every((s) => (s.reps ?? 0) >= hi && (s.rir ?? rir) >= rir);
  const missed = atTop.some((s) => (s.reps ?? 0) < lo);
  const tooHard = atTop.some((s) => (s.reps ?? 0) < lo - 1 && (s.rir ?? 1) === 0);
  if (allHi) return { kg: round(top + ex.step, ex.step), note: t("Letztes Mal alle Sätze oben im Bereich – Gewicht steigern.") };
  if (tooHard) return { kg: round(top * 0.95, ex.step), note: t("Letztes Mal zu schwer – etwas leichter, saubere Technik.") };
  if (missed) return { kg: top, note: t("Gleiches Gewicht – Ziel: mehr Wiederholungen.") };
  return { kg: top, note: t("Gleiches Gewicht – je Satz eine Wiederholung mehr anpeilen.") };
}

/** Muskeln, die in den letzten 48 h belastet wurden (für Erholung und Vorschlag). */
export function recentMuscles(sessions: GymSession[], hours = 48): Set<Muscle> {
  const cut = Date.now() - hours * 3600_000;
  const out = new Set<Muscle>();
  sessions.filter((s) => new Date(s.at).getTime() >= cut).forEach((s) => s.items.forEach((it) => {
    const ex = gById(it.exId); if (ex && it.sets.some((x) => x.done && !x.warm)) ex.muscles.slice(0, 2).forEach((m) => out.add(m));
  }));
  return out;
}

/** Schwerpunkt-Vorschlag nach Erholung: Ganzkörper, sonst die ausgeruhte Körperhälfte. */
export function suggestFocus(sessions: GymSession[]): { focus: GFocus; reason: string } {
  const r = recentMuscles(sessions);
  const legs = ["quadrizeps", "beinbeuger", "gesaess"].some((m) => r.has(m as Muscle));
  const upper = ["brust", "ruecken", "schultern"].some((m) => r.has(m as Muscle));
  if (!legs && !upper) return { focus: "ganz", reason: t("Alles erholt – Ganzkörper ist ideal.") };
  if (legs && !upper) return { focus: "ober", reason: t("Beine in den letzten 48 h trainiert – heute Oberkörper.") };
  if (upper && !legs) return { focus: "unter", reason: t("Oberkörper in den letzten 48 h trainiert – heute Beine.") };
  return { focus: "ganz", reason: t("Viel trainiert – heute locker und ganzkörper.") };
}

const estSets = (it: SetsItem) => {
  const u = gById(it.exId)?.unit, avg = (it.lo + it.hi) / 2;
  const work = u === "m" ? avg * 0.35 : u === "sek" ? avg : avg * 3.5;
  return it.sets.reduce((a, s) => a + (s.warm ? 45 : work + it.rest), 0) + 60;
};
export const estItem = (it: WItem) => it.kind === "sets" ? estSets(it) : it.kind === "timed" ? it.rounds * (it.workSec + it.restSec) : it.estSec;

function warmup(pick: () => GymEx | undefined, ok: (g: GymEx) => boolean): TimedItem {
  const erg = pick();
  if (erg) return { kind: "timed", title: t("Aufwärmen · Puls"), exIds: [erg.id], workSec: 300, restSec: 0, rounds: 1, phase: "warm",
    note: t("Min 1–2 locker (du kannst dich noch unterhalten), Min 3–4 zügiger, die letzte Minute kurz knackig – danach bist du warm.") };
  // Kein Cardio-Gerät frei: konkrete Übungen am Platz statt „irgendwie warm machen“
  const pool = ["G-107", "G-130", "G-125", "G-150", "G-124", "G-126"].filter((x) => { const g = gById(x); return !!g && ok(g); });
  const ids = pool.slice(0, 4);
  const list = ids.map((x) => gById(x)!).map((g) => (MOB[g.id]?.side ? `${getName(g)} (${t("je Seite")})` : getName(g)));
  const exIds = ids.flatMap((x) => (MOB[x]?.side ? [x, x] : [x]));
  return { kind: "timed", title: t("Aufwärmen · Puls"), exIds, workSec: 40, restSec: 10, rounds: exIds.length, phase: "warm", mob: true, list,
    note: t("Jede Übung 40 s, ruhig steigern – Puls hoch, Gelenke warm.") };
}
const cooldown = (): TimedItem => ({ kind: "timed", title: t("Ausklang"), exIds: [], workSec: 180, restSec: 0, rounds: 1, phase: "cool",
  note: t("3 Min locker gehen oder radeln, ruhig atmen, die trainierten Muskeln sanft dehnen.") });

export const STRENGTH_FORMATS = ["klassisch", "supersatz", "triset", "zirkel", "emomkraft"] as const;
export const HIIT_FORMATS = ["10x1", "4x4", "30-30", "40-20", "pyramide", "amrap", "emom", "tabata", "koerper", "trx", "kettlebell"] as const;
export const HYROX_MODES = ["stationen", "compromised", "engine", "kraft", "simulation"] as const;
export const CORE_FORMATS = ["sixpack", "zirkel", "saetze", "tabata"] as const;
/** Cardio-Geräte (Aufwärmen, Intervalle, Ergometer-Wechsel). */
const CARDIO: GEquip[] = ["rudergeraet", "bike", "airbike", "skierg", "laufband", "crosstrainer", "stepper"];
export const MOB_FORMATS = ["flow", "huefte", "oberkoerper", "regeneration", "stretch", "faszien"] as const;
export const VARIANT_LABEL: Record<string, string> = {
  klassisch: "Klassische Sätze", supersatz: "Supersätze", zirkel: "Zirkel", "10x1": "10 × 1 Minute", "4x4": "4 × 4 Minuten", "30-30": "30/30-Intervalle", "40-20": "40/20-Intervalle",
  pyramide: "Pyramide", amrap: "AMRAP", emom: "EMOM", stationen: "Stationstraining", compromised: "Compromised Running", engine: "Ausdauer-Motor", kraft: "Hyrox-Kraft", simulation: "Simulation", saetze: "Rumpf in Sätzen", sixpack: "Sixpack-Programm", flow: "Ganzkörper-Flow", huefte: "Hüfte & Beine", oberkoerper: "Schultern & Rücken", regeneration: "Regeneration",
  triset: "Tri-Sätze", emomkraft: "EMOM-Kraft", tabata: "Tabata", koerper: "Körpergewicht-Zirkel", trx: "TRX-Zirkel", kettlebell: "Kettlebell-Zirkel",
  stretch: "Stretching lang", faszien: "Faszienrolle & Dehnen", karten: "Kartenspiel", bench: "Auf Zeit", eigen: "Eigenes Workout",
};
/** Hyrox-Vorbereitung: Station → passende Vorbereitungsübungen (nicht nur die Originalübung). */
const HYROX_PREP: string[][] = [
  ["G-54", "G-115", "G-104", "G-81"], ["G-57", "G-111", "G-04", "G-16"], ["G-58", "G-112", "G-34", "G-82"], ["G-59", "G-113", "G-63", "G-108"],
  ["G-53", "G-110", "G-33"], ["G-51", "G-102", "G-101", "G-52"], ["G-60", "G-114", "G-15", "G-14"], ["G-61", "G-103", "G-109", "G-64"],
];

const isAbsSession = (s: GymSession) => s.variant === "sixpack" || s.variant === "matte" || s.items.filter((x) => CORE_FN[x.exId] && x.sets.some((st) => st.done && !st.warm)).length >= 2;

/** Sixpack-Status: Phase 1–3 nach Einheiten der letzten 8 Wochen, Einheiten diese Woche, Stunden seit der letzten. */
export function sixpackStatus(sessions: GymSession[], now = Date.now()) {
  const abs = sessions.filter(isAbsSession);
  const n8 = abs.filter((s) => now - new Date(s.at).getTime() <= 56 * 864e5).length;
  const week = abs.filter((s) => now - new Date(s.at).getTime() <= 7 * 864e5).length;
  const last = abs.length ? new Date(abs[abs.length - 1].at).getTime() : null;
  const phase: 1 | 2 | 3 = n8 < 6 ? 1 : n8 < 12 ? 2 : 3;
  return { phase, n8, week, hoursSince: last == null ? null : (now - last) / 3600_000, toNext: phase === 3 ? 0 : (phase === 1 ? 6 : 12) - n8 };
}

export function generateWorkout(i: GymInput): Workout {
  const r = rng(i.seed);
  const ok = (ex: GymEx) => available(ex, i) && (!i.mat || matOk(ex));
  const shuffle = <T,>(a: T[]) => a.map((x) => [r(), x] as const).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
  const pickOne = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  // Abwechslung: Übungen der letzten 3 Einheiten werden seltener gewählt
  const recentCount = new Map<string, number>();
  i.sessions.slice(-3).forEach((s, k) => s.items.forEach((x) => recentCount.set(x.exId, (recentCount.get(x.exId) ?? 0) + (k + 1))));
  const recentVariants = i.sessions.slice(-3).map((s) => s.variant);
  const choose = <T extends string>(list: readonly T[], pref?: string) => (pref && pref !== "auto" && (list as readonly string[]).includes(pref) ? pref as T : pickOne(list.filter((v) => !recentVariants.includes(v)).length ? list.filter((v) => !recentVariants.includes(v)) : list));
  const ergs = () => shuffle(GYM.filter((g) => g.pattern === "kondition" && CARDIO.includes(g.equip[0]) && (g.unit === "m" || (g.unit === "sek" && (g.equip[0] === "crosstrainer" || g.equip[0] === "stepper"))) && ok(g)));
  const id = `W-${Date.now().toString(36)}`;
  const why: string[] = [];
  let variant = "";
  const items: WItem[] = i.mat ? [] : [warmup(() => ergs()[0], ok)];
  const mobPrep = i.mobPrep !== false && i.goal !== "mobil" && !i.mat;
  const mainBudget = Math.max(6 * 60, Math.max(8, i.minutes - 8) * 60 - (mobPrep ? (i.minutes >= 30 ? 240 : 150) : 0));
  /** Mobility-Übungen nach Art und Region; bevorzugt Muskeln aus `prefer`. */
  const mobPick = (type: MobType, regions: MobRegion[], n: number, prefer?: Set<Muscle>) =>
    GYM.filter((g) => MOB[g.id]?.type === type && ok(g) && MOB[g.id].region.some((x) => regions.includes(x)))
      .map((g) => ({ g, s: (prefer && g.muscles.some((m) => prefer.has(m)) ? 1 : 0) - 0.3 * (recentCount.get(g.id) ?? 0) + r() * 0.6 }))
      .sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.g);
  /** Zeitblock: einseitige Übungen bekommen je Seite ein eigenes Intervall. */
  const mobBlock = (title: string, list: GymEx[], workSec: number, restSec: number, passes: number, phase: TimedItem["phase"], note: string): TimedItem => {
    const ids = list.flatMap((g) => (MOB[g.id]?.side ? [g.id, g.id] : [g.id]));
    return { kind: "timed", title, exIds: ids, workSec, restSec, rounds: ids.length * passes, phase, note, mob: true,
      list: list.map((g) => (MOB[g.id]?.side ? `${getName(g)} (${t("je Seite")})` : getName(g))) };
  };
  if (i.mat) {
    const wu = ["G-126", "G-96", "G-124", "G-150"].map((x) => gById(x)).filter((g): g is GymEx => !!g && ok(g));
    if (wu.length) items.push(mobBlock(t("Aufwärmen auf der Matte"), wu, i.minutes <= 12 ? 20 : 30, 5, 1, "warm", t("Wirbelsäule und Hüfte mobilisieren, Puls leicht anheben – alles am Platz.")));
  }
  const focusRegions: MobRegion[] = i.focus === "unter" ? ["huefte", "beine"] : i.focus === "ganz" ? ["huefte", "wirbelsaeule", "schulter", "beine"] : ["schulter", "wirbelsaeule"];
  if (mobPrep) {
    const regs: MobRegion[] = i.goal === "hiit" || i.goal === "hyrox" ? ["huefte", "beine", "wirbelsaeule"] : i.goal === "core" ? ["huefte", "wirbelsaeule"] : focusRegions;
    const dyn = mobPick("dyn", regs, i.minutes >= 30 ? 3 : 2);
    if (dyn.length) items.push(mobBlock(t("Aufwärmen · Mobilisieren"), dyn, 30, 5, 1, "warm", t("Dynamisch, ohne lange zu halten – macht genau die Gelenke und Muskeln bereit, die heute arbeiten, ohne Kraft zu kosten.")));
  }
  const hard = i.intensity === "hart" ? t("sehr hart (9/10)") : i.intensity === "normal" ? t("hart (8/10)") : t("zügig (7/10)");
  const amountText = (ex: GymEx, scale = 1) => ex.unit === "m" ? `${Math.round((ex.pattern === "tragen" ? 50 : ex.equip[0] === "schlitten" ? 25 : 250) * scale)} m` : ex.unit === "sek" ? `${Math.round(30 * scale)} s` : t("{n} Wdh.", { n: Math.round((ex.compound ? 10 : 12) * scale) });

  /** Kraft-Block über Bewegungsmuster-Slots. */
  const strength = (goal: "kraft" | "aufbau" | "fitness", slots: Pattern[], format: string, budget: number) => {
    const p0 = PARAMS[goal];
    const p = i.minutes <= 20 ? { ...p0, setsC: 2, setsI: 2, restC: Math.min(p0.restC, 120) } : goal === "kraft" && i.minutes <= 45 ? { ...p0, setsC: 3, restC: 150 } : p0;
    const rir = RIR[i.intensity];
    const used = new Set<string>();
    const picked: GymEx[] = [];
    let spent = 0;
    const factor = format === "supersatz" ? 0.65 : format === "triset" ? (goal === "fitness" ? 0.72 : 0.55) : 1;
    for (let k = 0; k < slots.length * 2 && spent < budget; k++) {
      const pat = slots[k % slots.length];
      const firstHalf = k < 3;
      const cands = GYM.filter((g) => g.pattern === pat && ok(g) && !used.has(g.id) && (g.unit === "kg" || g.unit === "bw" || g.unit === "sek"))
        .map((g) => ({ g, s: (g.compound ? 1 : 0) * (firstHalf ? 1 : 0.3) + (goal === "kraft" && g.equip.includes("langhantel") ? 0.6 : 0)
          - 0.25 * (recentCount.get(g.id) ?? 0) + (g.lvl === i.level ? 0.1 : 0) + r() * 0.8 }))
        .sort((x, y) => y.s - x.s);
      const ex = cands[0]?.g;
      if (!ex) continue;
      if (format === "zirkel") { const cost = 60 * 3; if (spent + cost > budget && picked.length >= 3) break; used.add(ex.id); picked.push(ex); spent += cost; continue; }
      const sets = ex.compound ? p.setsC : p.setsI;
      const rest = ex.compound ? p.restC : p.restI;
      const isTime = ex.unit === "sek";
      const lo = isTime ? 30 : p.lo, hi = isTime ? 45 : p.hi;
      const sug = suggestKg(ex, lo, hi, rir, i.sessions);
      const list: GymSet[] = [];
      // Aufwärmsätze mit steigendem Gewicht (Rampe) – erste Grundübung voll, zweite Grundübung ein Anlaufsatz
      if (ex.compound && ex.unit === "kg" && goal !== "fitness") {
        const base = sug.kg;
        const w = (f: number) => (base ? round(base * f, ex.step) : null);
        const firstHeavy = !items.some((x) => x.kind === "sets" && x.sets.some((st) => st.warm));
        if (firstHeavy) {
          const ramp: [number, number][] = goal === "kraft" ? (base && base >= 60 ? [[0.4, 8], [0.6, 5], [0.75, 3], [0.85, 1]] : [[0.4, 8], [0.6, 5], [0.8, 2]]) : [[0.5, 8], [0.75, 4]];
          ramp.forEach(([f, reps]) => list.push({ kg: w(f), reps, rir: null, warm: true }));
        } else if (used.size <= 2 && base && base >= 30) list.push({ kg: w(0.6), reps: 5, rir: null, warm: true });
      }
      for (let n = 0; n < sets; n++) list.push({ kg: sug.kg, reps: null, rir: null });
      const item: SetsItem = { kind: "sets", exId: ex.id, sets: list, lo, hi, rir, rest, note: sug.note, suggestKg: sug.kg };
      const cost = estSets(item) * factor;
      if (spent + cost > budget + 120 && used.size >= 2) break;
      used.add(ex.id); spent += cost; items.push(item);
    }
    if (format === "zirkel" && picked.length) {
      const per = i.intensity === "locker" ? [30, 30] : i.intensity === "normal" ? [40, 20] : [45, 15];
      const rounds = Math.max(picked.length * 2, Math.floor(budget / 60 / picked.length) * picked.length);
      items.push({ kind: "timed", title: t("Kraft-Zirkel"), exIds: picked.map((e) => e.id), workSec: per[0], restSec: per[1], rounds, phase: "main",
        note: t("{w} s Übung, {p} s Wechsel – alle Stationen der Reihe nach, mehrere Runden. Gewicht so wählen, dass die Technik sauber bleibt.", { w: per[0], p: per[1] }),
        list: picked.map((e) => (getName(e))) });
      spent = budget;
    }
    if (format === "supersatz") {
      // Paare bilden: A1/A2, B1/B2 … – direkt im Wechsel, Pause erst nach dem Paar
      const sets = items.filter((x): x is SetsItem => x.kind === "sets");
      for (let k = 0; k + 1 < sets.length; k += 2) {
        const g = String.fromCharCode(65 + k / 2);
        sets[k].group = `${g}1`; sets[k + 1].group = `${g}2`;
        sets[k].rest = 20; sets[k + 1].rest = Math.max(60, Math.round(sets[k + 1].rest * 0.8));
      }
    }
    if (format === "triset") {
      // Dreiergruppen A1/A2/A3 …: drei Übungen für unterschiedliche Muskeln direkt hintereinander, Pause erst nach der Runde
      const sets = items.filter((x): x is SetsItem => x.kind === "sets");
      for (let k = 0; k + 2 < sets.length; k += 3) {
        const g = String.fromCharCode(65 + k / 3);
        [0, 1, 2].forEach((d) => { sets[k + d].group = `${g}${d + 1}`; sets[k + d].rest = d < 2 ? 15 : Math.max(75, Math.round(sets[k + 2].rest * 0.9)); });
      }
      // Rest (1–2 Übungen) als Supersatz bzw. normal
      const rest0 = sets.length - (sets.length % 3);
      if (sets.length % 3 === 2) { const g = String.fromCharCode(65 + rest0 / 3); sets[rest0].group = `${g}1`; sets[rest0 + 1].group = `${g}2`; sets[rest0].rest = 20; }
    }
    return { spent, rir, p };
  };

  /** EMOM-Kraft: 2–3 Grundübungen im Minutentakt (zu Beginn jeder Minute ein kurzer, schwerer Satz). */
  const emomStrength = (goal: "kraft" | "aufbau" | "fitness", slots: Pattern[], budget: number) => {
    const p = PARAMS[goal];
    const rir = RIR[i.intensity];
    const lifts: GymEx[] = [];
    for (const pat of slots) {
      if (lifts.length >= 3) break;
      const c = GYM.filter((g) => g.pattern === pat && g.compound && ok(g) && (g.unit === "kg" || g.unit === "bw") && !lifts.includes(g))
        .map((g) => ({ g, s: (g.equip.includes("langhantel") || g.equip.includes("kettlebell") ? 0.5 : 0) - 0.25 * (recentCount.get(g.id) ?? 0) + r() * 0.8 }))
        .sort((x, y) => y.s - x.s)[0]?.g;
      if (c) lifts.push(c);
    }
    if (!lifts.length) return strength(goal, slots, "klassisch", budget);
    const lo = goal === "kraft" ? 3 : goal === "aufbau" ? 6 : 8, hi = goal === "kraft" ? 5 : goal === "aufbau" ? 8 : 10;
    const total = Math.floor(budget / 60);
    // Lange Einheiten: zweiter EMOM-Block mit Ergänzungsübungen (andere Muster, etwas mehr Wiederholungen) statt endlos dieselben Grundübungen
    const extra: GymEx[] = [];
    if (total >= 44) for (const pat of [...slots].reverse()) {
      if (extra.length >= 3) break;
      const c = GYM.filter((g) => g.pattern === pat && ok(g) && (g.unit === "kg" || g.unit === "bw") && !lifts.includes(g) && !extra.includes(g))
        .map((g) => ({ g, s: (g.compound ? 0 : 0.3) - 0.25 * (recentCount.get(g.id) ?? 0) + r() * 0.8 })).sort((x, y) => y.s - x.s)[0]?.g;
      if (c) extra.push(c);
    }
    const two = extra.length >= 2;
    const minsA = two ? Math.max(lifts.length * 3, Math.floor(Math.min(30, total / 2 + 3) / lifts.length) * lifts.length)
      : Math.max(lifts.length * 3, Math.min(36, Math.floor(total / lifts.length) * lifts.length));
    const block = (ex: GymEx[], m: number, l: number, h: number, title: string) => {
      const list = ex.map((g) => { const kg = suggestKg(g, l, h, rir, i.sessions).kg; return `${l}–${h} × ${getName(g)}${kg ? ` · ${kg} kg` : ""}`; });
      items.push({ kind: "timed", title, exIds: ex.map((g) => g.id), workSec: 60, restSec: 0, rounds: m, phase: "main", list,
        note: t("Zu Beginn jeder Minute {lo}–{hi} saubere Wiederholungen, den Rest der Minute Pause. Die Übungen wechseln jede Minute. Wird es zu knapp: eine Wiederholung weniger, nie die Technik opfern.", { lo: l, hi: h }) });
    };
    block(lifts, minsA, lo, hi, t("EMOM-Kraft {m} Minuten", { m: minsA }));
    let spentE = minsA * 60;
    if (two) {
      const minsB = Math.max(extra.length * 3, Math.min(36, Math.floor((total - minsA - 3) / extra.length) * extra.length));
      block(extra, minsB, lo + 2, hi + 2, t("EMOM Block 2 · {m} Minuten", { m: minsB }));
      spentE += minsB * 60 + 180;
      why.push(t("Zwei EMOM-Blöcke: erst die schweren Grundübungen, nach 2–3 Minuten Pause Ergänzungsübungen mit etwas mehr Wiederholungen."));
    }
    return { spent: spentE, rir, p };
  };

  /** Bauch-Supersätze nach Funktion (Sixpack-Programm und Bauch-Finisher). */
  const absUsed = new Set<string>();
  const absPick = (fn: CoreFn, phase: number) => {
    const cap = Math.min(i.level, phase);
    const pool = GYM.filter((g) => CORE_FN[g.id] === fn && g.unit !== "m" && ok(g) && !absUsed.has(g.id));
    const score = (g: GymEx) => (fn === "flex" && g.unit === "kg" ? 0.8 : 0) + (g.lvl === cap ? 0.5 : g.lvl < cap ? 0.2 : -1.5)
      - 0.3 * (recentCount.get(g.id) ?? 0) + r() * 0.5;
    return pool.sort((a, b) => score(b) - score(a))[0];
  };
  const absPair = (fns: [CoreFn, CoreFn], phase: number, sets: number, rir: number, restAfter?: number) => {
    const letter = String.fromCharCode(65 + new Set(items.filter((x): x is SetsItem => x.kind === "sets" && !!x.group).map((x) => x.group!.slice(0, 1))).size);
    const out: SetsItem[] = [];
    for (const fn of fns) {
      const ex = absPick(fn, phase); if (!ex) continue;
      absUsed.add(ex.id);
      const isTime = ex.unit === "sek";
      const lo = isTime ? [20, 30, 40][phase - 1] : fn === "rot" || fn === "lat" ? 8 : phase === 1 ? 10 : 8;
      const hi = isTime ? [30, 45, 60][phase - 1] : fn === "rot" || fn === "lat" ? 12 : 15;
      const sug = suggestKg(ex, lo, hi, rir, i.sessions);
      const side = (fn === "rot" || fn === "lat") && !isTime ? t("Wiederholungen je Seite.") : "";
      const prog = !sug.kg && ex.unit === "bw" && (fn === "flex" || fn === "hip") ? t("Gehen {hi} Wdh. locker: Zusatzgewicht oder die schwerere Variante.", { hi }) : "";
      out.push({ kind: "sets", exId: ex.id, sets: Array.from({ length: fn === "flex" || fn === "hip" ? sets : Math.max(2, sets - (phase === 3 ? 1 : 0)) }, () => ({ kg: sug.kg, reps: null, rir: null })),
        lo, hi, rir, rest: 60, note: [sug.note, side, prog].filter(Boolean).join(" "), suggestKg: sug.kg });
    }
    if (out.length === 2) { out[0].group = `${letter}1`; out[1].group = `${letter}2`; out[0].rest = restAfter != null ? 15 : 20; out[1].rest = restAfter ?? (phase === 1 ? 75 : 60); }
    else if (out.length === 1 && restAfter != null) out[0].rest = restAfter;
    items.push(...out);
    return out.reduce((a, x) => a + estSets(x) * (out.length === 2 ? 0.65 : 1), 0);
  };
  const six = sixpackStatus(i.sessions);

  if (i.goal === "kraft" || i.goal === "aufbau" || i.goal === "fitness") {
    const fmts = i.goal === "kraft" ? ["klassisch", "klassisch", "supersatz"] : i.goal === "aufbau" ? ["klassisch", "supersatz"] : ["supersatz", "zirkel", "klassisch"];
    variant = i.variant && (STRENGTH_FORMATS as readonly string[]).includes(i.variant) ? i.variant : choose(fmts as unknown as readonly string[]);
    const finisher = !!i.absFinisher && variant !== "zirkel" && variant !== "emomkraft";
    const res = variant === "emomkraft" ? emomStrength(i.goal, SLOTS[i.focus], mainBudget) : strength(i.goal, SLOTS[i.focus].filter((x) => !(finisher && x === "core")), variant, mainBudget - (finisher ? 420 : 0));
    const { rir, p } = res;
    let spent = res.spent;
    if (finisher) {
      spent += absPair(["flex", six.phase === 1 ? "ext" : "hip"], six.phase, six.phase === 1 ? 2 : 3, Math.max(1, RIR[i.intensity] - 1));
      why.push(t("Bauch-Finisher: zwei Übungen im Supersatz – zählt für dein Sixpack-Wochenziel."));
    }
    if (mainBudget - spent >= 300 && i.goal !== "kraft" && variant !== "zirkel" && variant !== "emomkraft") {
      const erg = ergs()[0];
      if (erg) items.push({ kind: "timed", title: t("Finisher"), exIds: [erg.id], workSec: 30, restSec: 30, rounds: Math.min(8, Math.floor((mainBudget - spent) / 60)), phase: "main",
        note: t("30 s zügig, 30 s locker – ein kurzer Ausdauerreiz zum Schluss.") });
    }
    why.push(i.goal === "kraft" ? t("Kraft: schwere Grundübungen, {lo}–{hi} Wdh., lange Pausen.", p) : i.goal === "aufbau" ? t("Muskelaufbau: {lo}–{hi} Wdh., moderate Pausen.", p) : t("Fitness: {lo}–{hi} Wdh., kurze Pausen.", p));
    if (variant === "supersatz") why.push(t("Supersätze: zwei Übungen im direkten Wechsel – spart Zeit bei gleichem Trainingseffekt."));
    if (variant === "zirkel") why.push(t("Zirkel: alle Übungen nacheinander auf Zeit – Kraft und Puls zugleich."));
    if (variant === "triset") why.push(t("Tri-Sätze: drei Übungen für verschiedene Muskeln direkt nacheinander – noch dichter als Supersätze, Pause erst nach der Runde."));
    if (variant === "emomkraft") why.push(t("EMOM-Kraft: jede Minute ein kurzer, schwerer Satz – viele saubere Wiederholungen mit fester Pause, ideal für Technik und Kraft bei wenig Zeit."));
    if (variant !== "zirkel" && variant !== "emomkraft") why.push(t("Steuerung über Wiederholungen in Reserve: Ziel {rir}.", { rir }));
  } else if (i.goal === "hiit") {
    const main = mainBudget / 60;
    const pool = ergs();
    const ergA = pool[0], ergB = pool[1] ?? pool[0];
    const moves = shuffle(GYM.filter((g) => g.pattern === "kondition" && !CARDIO.includes(g.equip[0]) && g.equip[0] !== "schlitten" && ok(g)));
    /** Ausgewogene Auswahl: je Bewegungsmuster eine Übung (Reihenfolge = Priorität), dann auffüllen. */
    const balanced = (pool: GymEx[], pats: Pattern[], n: number) => {
      const out: GymEx[] = [];
      const sc = (g: GymEx) => -0.4 * (recentCount.get(g.id) ?? 0) + (g.lvl === i.level ? 0.2 : 0) + r();
      for (const pat of pats) { if (out.length >= n) break; const g = pool.filter((x) => x.pattern === pat && !out.includes(x)).sort((a, b) => sc(b) - sc(a))[0]; if (g) out.push(g); }
      pool.filter((x) => !out.includes(x)).sort((a, b) => sc(b) - sc(a)).forEach((g) => { if (out.length < n) out.push(g); });
      return out;
    };
    const noMob = (g: GymEx) => g.pattern !== "mobil" && g.unit !== "m" && ok(g);
    const bwPool = GYM.filter((g) => g.equip.every((q) => q === "koerper") && noMob(g) && ["kondition", "core", "druck_h", "knie", "ausfall", "druck_v", "arm_tri"].includes(g.pattern));
    const trxPool = GYM.filter((g) => g.equip.includes("schlinge") && noMob(g));
    const kbPool = GYM.filter((g) => g.equip.includes("kettlebell") && noMob(g));
    const fmts = HIIT_FORMATS.filter((f) => (f === "4x4" ? main >= 30 : f === "pyramide" ? main >= 18 : true)
      && (f === "amrap" || f === "emom" ? moves.length >= 2 : f === "tabata" ? moves.length + bwPool.length >= 4 : f === "koerper" ? bwPool.length >= 5 : f === "trx" ? trxPool.length >= 4 : f === "kettlebell" ? kbPool.length >= 4 : !!ergA));
    variant = choose(fmts.length ? fmts : (["40-20"] as const), i.variant);
    const ivals = (title: string, ex: GymEx[], w: number, p: number, n: number, note: string) => items.push({ kind: "timed", title, exIds: ex.map((e) => e.id), workSec: w, restSec: p, rounds: n, phase: "main", note });
    if (variant === "4x4") ivals(t("4 × 4 Minuten"), [ergA], 240, 180, 4, t("4 Min {hard}, 3 Min locker weiterbewegen.", { hard }));
    else if (variant === "10x1") { const n = Math.max(4, Math.min(10, Math.floor(main / 2))); ivals(t("{n} × 1 Minute", { n }), [ergA], 60, 60, n, t("1 Min {hard}, 1 Min locker.", { hard })); }
    else if (variant === "30-30") { const n = Math.max(8, Math.min(24, Math.floor(main))); ivals(t("30/30-Intervalle"), [ergA, ergB], 30, 30, n, t("30 s {hard}, 30 s locker – Geräte im Wechsel.", { hard })); }
    else if (variant === "40-20") { const ex = moves.slice(0, 4); const n = Math.max(ex.length * 2, Math.floor(main / ex.length) * ex.length); ivals(t("40/20-Intervalle"), ex, 40, 20, n, t("40 s Belastung, 20 s Pause, Übungen im Wechsel.")); }
    else if (variant === "pyramide") {
      [1, 2, 3, 2, 1].forEach((m, k) => ivals(t("Pyramide {k}/5 · {m} Min", { k: k + 1, m }), [k % 2 ? ergB : ergA], m * 60, Math.round(m * 30), 1, t("{m} Min {hard}, danach {p} s locker.", { m, hard, p: m * 30 })));
    } else if (variant === "amrap") {
      const ex = moves.slice(0, 3).concat(ergA ? [ergA] : []);
      const mins = Math.max(8, Math.min(30, Math.floor(main - 2)));
      items.push({ kind: "timed", title: t("AMRAP {m} Minuten", { m: mins }), exIds: ex.map((e) => e.id), workSec: mins * 60, restSec: 0, rounds: 1, phase: "main",
        note: t("So viele Runden wie möglich in {m} Minuten – gleichmäßiges Tempo, saubere Technik.", { m: mins }), list: ex.map((e) => `${amountText(e)} ${getName(e)}`) });
    } else if (variant === "tabata") {
      // Tabata: je Block 8 × 20 s maximal / 10 s Pause = 4 Minuten, danach kurz durchatmen
      const blocks = Math.max(2, Math.min(6, Math.floor(main / 4.5)));
      const pool = [...(ergA ? [ergA] : []), ...balanced([...moves, ...bwPool.filter((g) => g.pattern !== "core" || CORE_FN[g.id] === "hip")], ["kondition", "knie", "druck_h", "core", "kondition", "ausfall"], blocks)];
      pool.slice(0, blocks).forEach((ex, k) => ivals(t("Tabata {k}/{n}: {name}", { k: k + 1, n: blocks, name: getName(ex) }), [ex], 20, 10, 8,
        t("8 × 20 s so hart wie sauber möglich, 10 s Pause. Nach dem Block 1 Minute locker gehen und atmen.")));
    } else if (variant === "koerper" || variant === "trx" || variant === "kettlebell") {
      // Zirkel im Stil von Freeletics & Co.: ausgewogene Stationen, Zeitintervalle, mehrere Runden
      const cfg = variant === "koerper" ? { pool: bwPool, pats: ["kondition", "knie", "druck_h", "core", "ausfall", "kondition"] as Pattern[], n: 5 }
        : variant === "trx" ? { pool: trxPool, pats: ["knie", "zug_h", "druck_h", "core", "huefte", "kondition"] as Pattern[], n: 6 }
          : { pool: kbPool, pats: ["huefte", "knie", "druck_v", "kondition", "core", "zug_h"] as Pattern[], n: 5 };
      const ex = balanced(cfg.pool, cfg.pats, cfg.n);
      const [w, p] = i.intensity === "locker" ? [30, 30] : i.intensity === "normal" ? [40, 20] : [45, 15];
      const laps = Math.max(2, Math.min(8, Math.round((main * 60) / (ex.length * (w + p) + 60))));
      const title = variant === "koerper" ? t("Körpergewicht-Zirkel") : variant === "trx" ? t("TRX-Zirkel") : t("Kettlebell-Zirkel");
      items.push({ kind: "timed", title, exIds: ex.map((e) => e.id), workSec: w, restSec: p, rounds: laps * ex.length, phase: "main", list: ex.map(getName),
        note: t("{w} s Übung, {p} s Wechsel, {l} Runden – nach jeder Runde kurz durchatmen. Tempo so wählen, dass die Technik bis zur letzten Wiederholung sauber bleibt.", { w, p, l: laps }) });
      if (variant === "trx") why.push(t("TRX: Den Widerstand regelst du über den Körperwinkel – steiler ist leichter, flacher ist schwerer. Der Rumpf arbeitet bei jeder Übung mit."));
      if (variant === "kettlebell") why.push(t("Kettlebell: Schwünge und Umsetzen trainieren Hüftkraft, Griff und Ausdauer zugleich – wähle ein Gewicht, mit dem jede Wiederholung explosiv bleibt."));
      if (variant === "koerper") why.push(t("Körpergewicht-Zirkel: hohe Intensität ohne Geräte – trainiert Kraftausdauer und Herz-Kreislauf zugleich."));
    } else {
      const ex = moves.slice(0, 3);
      const n = Math.max(6, Math.floor(main));
      ivals(t("EMOM {n} Minuten", { n }), ex, 40, 20, n, t("Jede Minute: 40 s Übung, 20 s Pause, Übungen im Wechsel."));
    }
    // Restzeit sinnvoll füllen: kurzer 40/20-Block mit Ganzkörperübungen
    const used = items.slice(1).reduce((a, x) => a + estItem(x), 0);
    const left = Math.floor((mainBudget - used) / 60);
    if (left >= 6 && moves.length >= 2 && !["emom", "40-20"].includes(variant)) {
      const ex = moves.slice(0, 3);
      ivals(t("Zusatzblock 40/20"), ex, 40, 20, Math.floor(left / ex.length) * ex.length || left, t("40 s Belastung, 20 s Pause, Übungen im Wechsel."));
    }
    if (variant === "tabata") why.push(t("Tabata: 20 s maximal, 10 s Pause, 8 Runden – das klassische Protokoll steigert aerobe und anaerobe Leistung zugleich."));
    why.push(t("HIIT verbessert die Ausdauer mindestens so gut wie lockeres Dauertraining – in weniger Zeit."));
  } else if (i.goal === "core") {
    variant = i.variant && i.variant !== "auto" ? choose(CORE_FORMATS, i.variant) : recentVariants[recentVariants.length - 1] === "sixpack" && r() < 0.35 ? choose(["zirkel", "saetze"] as const) : "sixpack";
    const core = shuffle(GYM.filter((g) => g.pattern === "core" && ok(g))).sort((a, b) => (recentCount.get(a.id) ?? 0) - (recentCount.get(b.id) ?? 0));
    const carry = shuffle(GYM.filter((g) => g.pattern === "tragen" && ok(g)))[0];
    if (variant === "sixpack") {
      // Härte 1–4 (sanft, fordernd, hart, extrem) und Stufe 1–3 (Übungsauswahl) – getrennt einstellbar
      const stage = i.extreme && i.intensity === "hart" ? 4 : i.intensity === "hart" ? 3 : i.intensity === "normal" ? 2 : 1;
      const ph = i.absLevel ?? six.phase;
      const rir = [3, 2, 1, 0][stage - 1];
      const restB = [75, 60, 45, 30][stage - 1];
      const budget = i.mat ? Math.max(5 * 60, i.minutes * 60 - items.reduce((a2, x) => a2 + estItem(x), 0) - 90) : mainBudget;
      if (i.minutes <= 12) {
        // Express: 4 Funktionen im Zirkel – unterer Bauch zuerst, Halteübung zuletzt
        const list = (["hip", "flex", "rot", "ext"] as CoreFn[]).map((fn) => { const ex = absPick(fn, ph); if (ex) absUsed.add(ex.id); return ex; }).filter((g): g is GymEx => !!g);
        const [w, p] = [[30, 30], [40, 20], [45, 15], [50, 10]][stage - 1];
        const rounds = Math.max(list.length * 2, Math.round(budget / ((w + p) * Math.max(1, list.length))) * list.length);
        if (list.length) items.push({ kind: "timed", title: t("Sixpack-Express"), exIds: list.map((g) => g.id), workSec: w, restSec: p, rounds, phase: "main",
          note: t("{w} s Übung, {p} s Wechsel – Reihenfolge: unterer Bauch, gerader Bauch, Schräge, Stabilität.", { w, p }), list: list.map(getName) });
        why.push(t("Express: alle vier Bauchfunktionen im Zirkel – kurz, aber vollständig."));
      } else {
        const sets = i.minutes <= 15 ? 2 : stage === 1 ? (i.minutes >= 30 ? 3 : 2) : ph === 3 || stage === 4 ? 4 : 3;
        const reserve = stage === 4 ? 150 : stage === 3 && budget >= 14 * 60 ? 240 : stage === 2 && budget >= 22 * 60 ? 180 : 0;
        const order: [CoreFn, CoreFn][] = [["hip", "flex"], ["rot", "lat"], ["ext", "flex"], ["hip", "rot"], ["flex", "lat"], ["rot", "ext"]];
        const pairCost = sets * (2 * 40 + 15 + restB) + 100;
        let spent = 0;
        for (const pair of order) {
          if (spent > 0 && spent + pairCost > budget - reserve) break;
          const before = items.length;
          absPair(pair, ph, sets, rir, restB);
          spent += items.slice(before).reduce((a2, x) => a2 + estItem(x), 0) * 0.92;
        }
        // Zeit übrig (z. B. kleine Übungsauswahl): Zirkel aus den heutigen Übungen
        const usedIds = [...absUsed];
        const spare = budget - reserve - spent;
        if (spare >= 240 && usedIds.length >= 3) {
          const ids = usedIds.slice(0, 4);
          const [w, p] = [[30, 30], [40, 20], [40, 20], [45, 15]][stage - 1];
          const rounds = Math.floor(spare / ((w + p) * ids.length)) * ids.length;
          if (rounds >= ids.length) {
            items.push({ kind: "timed", title: t("Sixpack-Zirkel"), exIds: ids, workSec: w, restSec: p, rounds, phase: "main",
              note: t("Die Übungen von heute noch einmal im Zirkel – saubere Spannung vor Tempo."), list: ids.map((x) => getName(gById(x)!)) });
            spent += rounds * (w + p);
          }
        }
        const left = budget - spent;
        if (stage === 4 && left >= 90) {
          // Mechanischer Drop-Satz: schwerste → leichteste Variante ohne Pause
          const pool = GYM.filter((g) => (CORE_FN[g.id] === "flex" || CORE_FN[g.id] === "hip") && g.unit === "bw" && ok(g)).sort((x, y) => y.lvl - x.lvl);
          const drop: GymEx[] = [];
          for (const lv of [3, 2, 1]) { const g = pool.find((x) => x.lvl === lv && !drop.includes(x)); if (g) drop.push(g); }
          pool.forEach((g) => { if (drop.length < 3 && !drop.includes(g)) drop.push(g); });
          if (drop.length >= 2) items.push({ kind: "timed", title: t("Mechanischer Drop-Satz"), exIds: drop.map((g) => g.id), workSec: 30, restSec: 0, rounds: drop.length, phase: "main",
            note: t("Ohne Pause von der schwersten zur leichtesten Variante – jeweils bis kurz vor dem Muskelversagen."), list: drop.map(getName) });
          why.push(t("Extrem: kurze Pausen, keine Wiederholungen in Reserve und ein mechanischer Drop-Satz – nur 1× pro Woche, danach 48 h Pause für den Bauch."));
        }
        const left2 = budget - spent - (stage === 4 ? 90 : 0);
        if (stage >= 2 && left2 >= 180) {
          const [w, p] = stage >= 3 ? [20, 10] : [30, 30];
          const n = Math.min(stage >= 3 ? 8 : 6, Math.floor(left2 / (w + p)));
          const pulse = i.mat ? ["G-150", "G-63", "G-107"].map((x) => gById(x)).filter((g): g is GymEx => !!g && ok(g)).slice(0, 2) : ergs().slice(0, 1);
          if (pulse.length && n >= 4) items.push({ kind: "timed", title: t("Puls-Finisher"), exIds: pulse.map((g) => g.id), workSec: w, restSec: p, rounds: n, phase: "main",
            note: t("{w} s zügig, {p} s Pause – stärkt die Ausdauer. Fett schmilzt aber vor allem über die Ernährung.", { w, p }), list: pulse.map(getName) });
        }
        why.push(t("Reihenfolge: anspruchsvollste Übungen zuerst (unterer Bauch, Zusatzgewicht), solange du frisch bist – zuerst trainierte Übungen schaffen mehr saubere Wiederholungen."));
        why.push(t("Supersätze aus zwei Funktionen, die sich wenig gegenseitig ermüden: Becken einrollen + Beugen, Rotation + Seite, Stabilität + Beugen."));
        why.push(t("Bauchmuskeln wachsen wie jeder Muskel: 8–15 Wdh. nah am Muskelversagen, dann mit Zusatzgewicht oder schwererer Variante steigern."));
      }
      why.push(t("Sixpack-Programm, Stufe {p} von 3 ({n} Bauch-Workouts in 8 Wochen).", { p: ph, n: six.n8 }));
      if (i.mat) why.push(t("Alles auf einer Matte am Platz – nur mit den Hilfsmitteln, die du ausgewählt hast."));
      why.push(t("Ziel: 2–3 Bauch-Workouts pro Woche mit 48 h Abstand, zusammen etwa 10–16 harte Sätze."));
      if (six.hoursSince != null && six.hoursSince < 44) why.push(t("Letztes Bauch-Workout vor weniger als 48 h – heute lieber locker oder morgen."));
      why.push(t("Ehrlich: Bauchtraining verbrennt kein Bauchfett an genau dieser Stelle. Sichtbar wird das Sixpack über weniger Körperfett – Ernährung und Ganzkörpertraining entscheiden."));
    } else if (variant === "tabata") {
      // Bauch-Tabata: je Funktion ein Block 8 × 20/10
      const fns: CoreFn[] = (["hip", "flex", "rot", "ext", "lat", "hip", "flex", "rot"] as CoreFn[]).slice(0, Math.max(2, Math.min(8, Math.floor(mainBudget / 60 / 4))));
      const ph = i.absLevel ?? six.phase;
      fns.forEach((fn, k) => {
        const ex = absPick(fn, ph); if (!ex) return; absUsed.add(ex.id);
        items.push({ kind: "timed", title: t("Bauch-Tabata {k}: {name}", { k: k + 1, name: getName(ex) }), exIds: [ex.id], workSec: 20, restSec: 10, rounds: 8, phase: "main",
          note: t("8 × 20 s saubere Spannung, 10 s Pause. Einseitige Übungen: Seite nach 4 Runden wechseln.") });
      });
      why.push(t("Bauch-Tabata: jede Bauchfunktion 4 Minuten im 20/10-Takt – kurz, dicht und sehr fordernd."));
    } else if (variant === "saetze") {
      strength("fitness", ["core", "core", "tragen", "core", "core"], "supersatz", mainBudget * 0.75);
    } else {
      const list = carry ? [...core.slice(0, 4), carry] : core.slice(0, 5);
      const per = i.intensity === "locker" ? [30, 30] : i.intensity === "normal" ? [40, 20] : [45, 15];
      const rounds = Math.max(list.length * 2, Math.floor(mainBudget / 60 / list.length) * list.length);
      items.push({ kind: "timed", title: t("Rumpf-Zirkel"), exIds: list.map((e) => e.id), workSec: per[0], restSec: per[1], rounds, phase: "main",
        note: t("Jede Übung einmal pro Runde, saubere Spannung statt Tempo."), list: list.map(getName) });
    }
    if (variant !== "sixpack") why.push(t("Rumpfkraft und Stabilität. Sichtbare Bauchmuskeln hängen vor allem vom Körperfett ab."));
  } else if (i.goal === "mobil") {
    variant = choose(MOB_FORMATS.filter((f) => f !== "faszien" || i.equipment.includes("rolle")), i.variant === "faszien" && !i.equipment.includes("rolle") ? "regeneration" : i.variant);
    items.length = 0;
    const regions: MobRegion[] = variant === "huefte" ? ["huefte", "beine"] : variant === "oberkoerper" ? ["schulter", "wirbelsaeule"] : ["huefte", "wirbelsaeule", "schulter", "beine"];
    const rec = recentMuscles(i.sessions, 72);
    let total = Math.max(8, i.minutes) * 60 - 120;
    if (variant === "faszien") {
      // Faszienrolle zuerst (je Stelle 45 s, langsam), danach dehnen
      const roll = mobPick("roll", regions, 4, rec);
      if (roll.length) {
        items.push(mobBlock(t("Faszienrolle"), roll, 45, 10, 1, "warm", t("Langsam rollen (etwa 2–3 cm pro Sekunde), auf festen Stellen 20 s ruhig atmen. Druck über Arme und Beine dosieren – unangenehm ja, schmerzhaft nein.")));
        total -= roll.reduce((a, g) => a + (MOB[g.id].side ? 2 : 1), 0) * 55;
      }
    }
    const regen = variant === "regeneration" || variant === "faszien" || variant === "stretch";
    const dynB = total * (regen ? 0.25 : 0.45);
    const scale = Math.min(2.2, Math.max(1, i.minutes / 40));
    const dyn = mobPick("dyn", regions, Math.round((regen ? 4 : 6) * scale), rec);
    const dynN = dyn.reduce((a, g) => a + (MOB[g.id].side ? 2 : 1), 0) || 1;
    const dynP = Math.max(1, Math.min(3, Math.floor(dynB / (dynN * 45))));
    if (dyn.length) items.push(mobBlock(t("Dynamisch mobilisieren"), dyn, 40, 5, dynP, "warm",
      t("Fließend in die Endpositionen bewegen, nicht halten. Bereitet Gelenke vor und wärmt auf.")));
    const work = variant === "stretch" ? 75 : regen ? 60 : 45;
    const stat = mobPick("stat", regions, Math.round((regen ? 6 : 5) * scale), rec);
    const statN = stat.reduce((a, g) => a + (MOB[g.id].side ? 2 : 1), 0) || 1;
    if (stat.length) items.push(mobBlock(t("Dehnen"), stat, work, 10, Math.max(1, Math.min(4, Math.round((total - (dyn.length ? dynN * 45 * dynP : 0)) / (statN * (work + 10)) - 0.25))), "main",
      t("Langsam in die Dehnung, bis es deutlich zieht – nicht schmerzt. Halten und ruhig ausatmen, mit jedem Atemzug etwas weiter.")));
    items.push({ kind: "timed", title: t("Atmen & Entspannen"), exIds: [], workSec: 120, restSec: 0, rounds: 1, phase: "cool", mob: true,
      note: t("Bequem liegen, 4 s durch die Nase ein, 6 s langsam aus. Lange Ausatmung beruhigt den Puls und fördert die Erholung.") });
    why.push(variant === "stretch" ? t("Stretching lang: wenige Positionen, dafür je 75 s – so kommt viel Dehnzeit pro Muskel zusammen. Für dauerhaft mehr Beweglichkeit zählt die Dehnzeit pro Woche: mindestens 5 Minuten je Muskel, verteilt auf möglichst viele Tage.")
      : variant === "faszien" ? t("Faszienrolle & Dehnen: Rollen und Dehnen erhöhen die Beweglichkeit kurzfristig ähnlich stark. Erst rollen, dann dehnen – in dieser Reihenfolge blieb die Leistungsfähigkeit in Studien besser erhalten als nach reinem Dehnen.")
        : regen ? t("Regeneration: längere, sanfte Dehnungen – ideal an trainingsfreien Tagen oder nach harten Workouts.") : t("Erst dynamisch mobilisieren, dann statisch dehnen – die empfohlene Reihenfolge."));
    if (rec.size) why.push(t("Schwerpunkt auf den Muskeln, die du in den letzten 3 Tagen trainiert hast."));
    why.push(t("Für mehr Beweglichkeit zählt Regelmäßigkeit: 2–3× pro Woche, je Dehnung insgesamt etwa 60 s. Sichtbare Fortschritte nach 4–6 Wochen."));
    why.push(t("Statisches Dehnen über 60 s direkt vor Maximalkraft oder Sprints kann die Leistung kurz senken – davor besser dynamisch."));
  } else {
    variant = choose(i.variant === "simulation" ? HYROX_MODES : HYROX_MODES.filter((m) => m !== "simulation"), i.variant);
    const main = mainBudget / 60;
    const w = HYROX_WEIGHTS[i.hyroxDiv];
    const loadFor = (exId: string) => exId === "G-57" ? `${w.push} kg` : exId === "G-58" ? `${w.pull} kg` : exId === "G-51" ? `2 × ${w.carry} kg` : exId === "G-60" || exId === "G-114" || exId === "G-101" ? `${w.bag} kg` : exId === "G-61" || exId === "G-103" ? `${w.ball} kg` : undefined;
    const prepFor = (st: number) => { const opts = HYROX_PREP[st].map((x) => gById(x)!).filter(ok); return opts.length ? shuffle(opts).sort((a, b) => (recentCount.get(a.id) ?? 0) - (recentCount.get(b.id) ?? 0))[0] : ergs()[0]; };
    if (variant === "simulation") {
      const full = (i.level === 3 ? 0.3 : i.level === 2 ? 0.36 : 0.42) * 8000 + 2070 + 240;
      const f = [1, 0.75, 0.5, 0.25].find((x) => (full * x) / 60 <= main) ?? 0.25;
      const nSt = Math.max(2, Math.min(8, Math.floor(main / ((full * f) / 60 / 8))));
      HYROX_STATIONS.slice(0, nSt).forEach((st) => {
        let ex = gById(st.ex)!; if (!ok(ex)) ex = ergs()[0] ?? ex;
        const isSled = ex.id === "G-57" || ex.id === "G-58";
        const amt = isSled ? Math.max(12.5, Math.round((st.amount * f) / 12.5) * 12.5) : st.unit === "m" ? Math.max(50, Math.round((st.amount * f) / 10) * 10) : Math.round(st.amount * f);
        const pace = i.level === 3 ? 0.3 : i.level === 2 ? 0.36 : 0.42;
        items.push({ kind: "station", runM: Math.round(1000 * f), exId: ex.id, amount: amt, unit: st.unit, load: loadFor(ex.id), estSec: Math.round(1000 * f * pace + (BASE_SEC[st.ex] ?? 240) * f + 30) });
      });
      why.push(t("Hyrox-Simulation in Originalreihenfolge, skaliert auf {p} % der Wettkampfdistanz.", { p: Math.round(f * 100) }));
      if (nSt < 8) why.push(t("Zeit reicht für die Stationen 1–{n}; die übrigen beim nächsten Mal.", { n: nSt }));
    } else if (variant === "compromised") {
      const runM = i.level === 1 ? 400 : 500;
      const per = Math.round(runM * (i.level === 3 ? 0.3 : i.level === 2 ? 0.36 : 0.42) + 120);
      const n = Math.max(2, Math.min(14, Math.floor(mainBudget / per)));
      const order = [...shuffle([0, 1, 2, 3, 4, 5, 6, 7]), ...shuffle([0, 1, 2, 3, 4, 5, 6, 7])].slice(0, n);
      order.forEach((st) => { const ex = prepFor(st); if (!ex) return; const amt = ex.unit === "m" ? (ex.pattern === "tragen" ? 100 : ex.equip[0] === "schlitten" ? 25 : 250) : ex.unit === "sek" ? 45 : 15;
        items.push({ kind: "station", runM, exId: ex.id, amount: amt, unit: ex.unit === "m" ? "m" : ex.unit === "sek" ? "s" : "Wdh.", load: loadFor(ex.id), estSec: per }); });
      why.push(t("Compromised Running: Laufen direkt nach einer Station – trainiert genau das Gefühl schwerer Beine im Wettkampf."));
    } else if (variant === "engine") {
      const pool = ergs();
      const n = Math.max(3, Math.min(14, Math.floor(main / 4.5)));
      items.push({ kind: "timed", title: t("Ergometer-Wechsel"), exIds: pool.slice(0, 4).map((e) => e.id), workSec: 210, restSec: 60, rounds: n, phase: "main",
        note: t("3:30 Min zügig an der Schwelle (7–8/10), 1 Min locker – Gerät wechselt jede Runde."), list: pool.slice(0, 4).map(getName) });
      why.push(t("Ausdauer-Motor: lange Intervalle an der Schwelle – die Basis für 8 km Laufen plus Stationen."));
    } else if (variant === "kraft") {
      strength("aufbau", ["knie", "huefte", "ausfall", "zug_h", "tragen", "druck_v", "core"], "klassisch", mainBudget * 0.8);
      const ex = prepFor(Math.floor(r() * 8));
      if (ex) items.push({ kind: "timed", title: t("Stations-Finisher"), exIds: [ex.id], workSec: 45, restSec: 45, rounds: 4, phase: "main", note: t("4 × 45 s im Wettkampftempo, 45 s Pause.") });
      why.push(t("Hyrox-Kraft: Beine, hintere Kette, Zug und Griffkraft – macht Schlitten, Tragen und Ausfallschritte leichter."));
    } else {
      // Stationstraining: 4 Stationen in Vorbereitungsvarianten, je mehrere Sätze
      // Kurze Einheiten: 3 statt 4 Sätze und ab 2 Stationen – sonst sprengt das Stationstraining die gewählte Zeit.
      const setsN = main < 27 ? 3 : 4;
      const sts = shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, Math.max(2, Math.min(6, Math.floor(main / (setsN * 2.25)))));
      for (const st of sts) {
        const ex = prepFor(st); if (!ex) continue;
        const isM = ex.unit === "m", isS = ex.unit === "sek";
        const lo = isM ? (ex.pattern === "tragen" ? 50 : ex.equip[0] === "schlitten" ? 20 : 200) : isS ? 30 : 12;
        const hi = isM ? (ex.pattern === "tragen" ? 80 : ex.equip[0] === "schlitten" ? 30 : 300) : isS ? 45 : 20;
        const sug = suggestKg(ex, lo, hi, RIR[i.intensity], i.sessions);
        items.push({ kind: "sets", exId: ex.id, sets: Array.from({ length: setsN }, () => ({ kg: sug.kg, reps: null, rir: null })), lo, hi, rir: RIR[i.intensity], rest: 90, note: loadFor(ex.id) ? `${t("Wettkampfgewicht")}: ${loadFor(ex.id)}` : sug.note, suggestKg: sug.kg });
      }
      why.push(t("Stationstraining: Technik und Kraftausdauer für einzelne Hyrox-Stationen – auch mit Ersatzübungen."));
    }
  }
  if (i.mat) {
    const cool = ["G-176", "G-137", "G-177"].map((x) => gById(x)).filter((g): g is GymEx => !!g && ok(g)).slice(0, i.minutes <= 12 ? 1 : 2);
    if (cool.length) items.push(mobBlock(t("Ausklang: Bauch & Rücken dehnen"), cool, 40, 5, 1, "cool", t("Ruhig atmen, Bauch und unteren Rücken sanft dehnen.")));
    else items.push(cooldown());
  } else if (i.goal !== "mobil") {
    // Ausklang: gezielt die heute trainierten Muskeln dehnen (statisch, nach dem Training)
    const trained = new Set<Muscle>();
    items.forEach((x) => (x.kind === "sets" ? [x.exId] : x.kind === "timed" ? (x.phase === "main" ? x.exIds : []) : [x.exId]).forEach((id) => gById(id)?.muscles.slice(0, 2).forEach((m) => trained.add(m))));
    const st = mobPrep && i.minutes >= 30 ? mobPick("stat", ["huefte", "wirbelsaeule", "schulter", "beine"], 3, trained) : [];
    if (st.length) {
      items.push(mobBlock(t("Ausklang & Dehnen"), st, 30, 5, 1, "cool", t("Puls kommt runter. Jede Dehnung 30 s halten, ruhig atmen – gezielt für die Muskeln von heute.")));
      why.push(t("Vorher dynamisch mobilisieren, nachher statisch dehnen – so bleibt die Kraft erhalten und die Beweglichkeit wächst."));
    } else items.push(cooldown());
  }
  if (i.intensity === "locker") why.push(t("Lockeres Workout: gut für Erholung oder nach stressigen Tagen."));
  const base = i.goal === "hyrox" ? t("Hyrox") : i.goal === "hiit" ? t("HIIT") : i.goal === "core" ? t("Sixpack & Core") : i.goal === "mobil" ? t("Mobility") : t(i.goal === "kraft" ? "Kraft" : i.goal === "aufbau" ? "Muskelaufbau" : "Fitness");
  const title = `${base} · ${(i.goal === "kraft" || i.goal === "aufbau" || i.goal === "fitness") ? t(FOCUS_LABEL[i.focus]) : (i.mat && variant === "sixpack" ? t("Sixpack auf der Matte") : t(VARIANT_LABEL[variant] ?? variant))}`;
  return { id, title, goal: i.goal, focus: i.focus, minutes: i.minutes, intensity: i.intensity, items, why, variant };
}
const getName = (ex: GymEx) => (getLang() === "en" ? ex.en : ex.de);

/** Grobe Stationsdauer bei voller Wettkampfdistanz (Freizeitniveau). */
const BASE_SEC: Record<string, number> = { "G-54": 270, "G-57": 180, "G-58": 240, "G-59": 330, "G-53": 270, "G-51": 120, "G-60": 300, "G-61": 360 };

export const FOCUS_LABEL: Record<GFocus, string> = { ganz: "Ganzkörper", ober: "Oberkörper", unter: "Unterkörper", push: "Drücken", pull: "Ziehen" };
export const GOAL_LABEL: Record<GGoal, string> = { kraft: "Kraft", aufbau: "Muskelaufbau", fitness: "Fitness", hiit: "HIIT", hyrox: "Hyrox", core: "Sixpack & Core", mobil: "Mobility" };

/** Alternativen für „Übung tauschen“ (gleiches Bewegungsmuster). */
export function alternatives(exId: string, i: Pick<GymInput, "equipment" | "exclusions" | "level" | "skip">): GymEx[] {
  const ex = gById(exId); if (!ex) return [];
  return GYM.filter((g) => g.id !== exId && g.pattern === ex.pattern && available(g, i));
}

/** Geschätztes 1RM (Epley) – nur für Bestleistungs-Vergleich. */
export const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + reps / 30));

/** Arbeitssätze pro Muskel in den letzten 7 Tagen (Hauptmuskel 1, Nebenmuskel 0,5). */
export function weeklySets(sessions: GymSession[]): Record<Muscle, number> {
  const out = { brust: 0, ruecken: 0, schultern: 0, bizeps: 0, trizeps: 0, quadrizeps: 0, beinbeuger: 0, gesaess: 0, waden: 0, rumpf: 0, ausdauer: 0 } as Record<Muscle, number>;
  const cut = Date.now() - 7 * 864e5;
  sessions.filter((s) => new Date(s.at).getTime() >= cut).forEach((s) => s.items.forEach((it) => {
    const ex = gById(it.exId); if (!ex) return;
    const n = it.sets.filter((x) => x.done && !x.warm).length;
    ex.muscles.forEach((m, k) => { out[m] += k === 0 ? n : n * 0.5; });
  }));
  return out;
}

/** Kurzes Fokus-Workout für einen Muskel (aus der interaktiven Muskelkarte). */
export function muscleWorkout(muscle: Muscle, i: GymInput): Workout {
  const r = rng(i.seed);
  const rir = RIR[i.intensity];
  const cands = GYM.filter((g) => available(g, i) && g.pattern !== "mobil" && g.muscles.includes(muscle) && (g.unit === "kg" || g.unit === "bw" || g.unit === "sek"))
    .map((g) => ({ g, s: (g.muscles[0] === muscle ? 1 : 0.4) + (g.compound ? 0.3 : 0) + r() * 0.6 })).sort((a, b) => b.s - a.s).slice(0, 3).map((x) => x.g);
  const items: WItem[] = [warmup(() => GYM.find((g) => g.id === "G-53" && available(g, i)), (g) => available(g, i))];
  cands.forEach((ex) => {
    const lo = ex.unit === "sek" ? 30 : 8, hi = ex.unit === "sek" ? 45 : 12;
    const sug = suggestKg(ex, lo, hi, rir, i.sessions);
    items.push({ kind: "sets", exId: ex.id, sets: [0, 1, 2].map(() => ({ kg: sug.kg, reps: null, rir: null })), lo, hi, rir, rest: ex.compound ? 120 : 75, note: sug.note, suggestKg: sug.kg });
  });
  items.push(cooldown());
  return { id: `W-${Date.now().toString(36)}`, title: t("Fokus: {m}", { m: getLang() === "en" ? MUSCLE_LABEL[muscle][1] : MUSCLE_LABEL[muscle][0] }), goal: "aufbau", focus: "ganz", minutes: 30, intensity: i.intensity, items,
    why: [t("Drei Übungen mit Schwerpunkt auf diesem Muskel, 3 Sätze à 8–12 Wiederholungen.")], variant: "fokus" };
}

/** Eigenes Workout aus der Bibliothek: Ziel bestimmt Sätze und Wiederholungen, Ablauf „Satz für Satz“, Supersätze oder Zirkel. */
export type DraftGoal = "kraft" | "aufbau" | "fitness";
export type DraftFormat = "klassisch" | "supersatz" | "zirkel";
export interface DraftOpts { goal: DraftGoal; format: DraftFormat; frame: boolean }

/** Baut aus deiner Auswahl (in deiner Reihenfolge) ein startklares Workout – mit Gewichtsvorschlag aus deinem Verlauf. */
export function customWorkout(ids: string[], i: GymInput, o: DraftOpts): Workout {
  const exs = ids.map((x) => gById(x)).filter((g): g is GymEx => !!g);
  const p = PARAMS[o.goal];
  const rir = RIR[i.intensity];
  const items: WItem[] = [];
  if (o.frame) items.push(warmup(() => GYM.find((g) => g.id === "G-53" && available(g, i)), (g) => available(g, i)));
  const isMob = (g: GymEx) => g.pattern === "mobil";
  const isErg = (g: GymEx) => g.pattern === "kondition" && g.unit === "m" && CARDIO.includes(g.equip[0]);
  const mobItem = (g: GymEx): TimedItem => {
    const side = !!MOB[g.id]?.side;
    const exIds = side ? [g.id, g.id] : [g.id];
    return { kind: "timed", title: getName(g), exIds, workSec: 40, restSec: 10, rounds: exIds.length * 2, phase: "main", mob: true,
      list: [side ? `${getName(g)} (${t("je Seite")})` : getName(g)], note: t("Ruhig atmen und in jeder Position kurz verweilen – nur so weit, wie es angenehm zieht.") };
  };
  const ergItem = (g: GymEx): TimedItem => {
    const fit = o.goal === "fitness";
    return { kind: "timed", title: getName(g), exIds: [g.id], workSec: fit ? 40 : 60, restSec: fit ? 20 : 60, rounds: fit ? 6 : 4, phase: "main",
      note: fit ? t("40 s zügig, 20 s locker – Tempo halten, Technik vor Tempo.") : t("1 Minute zügig, 1 Minute locker – gleichmäßig, nicht ausbrennen.") };
  };
  const setsItem = (g: GymEx): SetsItem => {
    const isM = g.unit === "m", isS = g.unit === "sek";
    const lo = isM ? (g.pattern === "tragen" ? 50 : g.equip[0] === "schlitten" ? 20 : 200) : isS ? 30 : p.lo;
    const hi = isM ? (g.pattern === "tragen" ? 80 : g.equip[0] === "schlitten" ? 30 : 300) : isS ? 45 : p.hi;
    const sug = suggestKg(g, lo, hi, rir, i.sessions);
    const n = g.compound ? p.setsC : p.setsI;
    return { kind: "sets", exId: g.id, sets: Array.from({ length: n }, () => ({ kg: sug.kg, reps: null, rir: null })), lo, hi, rir,
      rest: g.compound ? p.restC : p.restI, note: sug.note, suggestKg: sug.kg };
  };
  if (o.format === "zirkel") {
    const st = exs.filter((g) => !isMob(g));
    if (st.length) {
      const per = i.intensity === "locker" ? [30, 30] : i.intensity === "normal" ? [40, 20] : [45, 15];
      const passes = o.goal === "kraft" ? 3 : st.length <= 4 ? 4 : 3;
      items.push({ kind: "timed", title: t("Eigener Zirkel"), exIds: st.map((g) => g.id), workSec: per[0], restSec: per[1], rounds: st.length * passes, phase: "main",
        note: t("{w} s Übung, {p} s Wechsel – alle Stationen der Reihe nach, {n} Runden. Gewicht so wählen, dass die Technik sauber bleibt.", { w: per[0], p: per[1], n: passes }),
        list: st.map((g) => getName(g)) });
    }
    exs.filter(isMob).forEach((g) => items.push(mobItem(g)));
  } else {
    exs.forEach((g) => items.push(isMob(g) ? mobItem(g) : isErg(g) ? ergItem(g) : setsItem(g)));
    if (o.format === "supersatz") {
      const sets = items.filter((x): x is SetsItem => x.kind === "sets");
      for (let k = 0; k + 1 < sets.length; k += 2) {
        const g = String.fromCharCode(65 + k / 2);
        sets[k].group = `${g}1`; sets[k + 1].group = `${g}2`;
        sets[k].rest = 20; sets[k + 1].rest = Math.max(60, Math.round(sets[k + 1].rest * 0.8));
      }
    }
  }
  if (o.frame) items.push(cooldown());
  const minutes = Math.max(5, Math.round(items.reduce((a, x) => a + estItem(x), 0) / 60));
  const fmtText = o.format === "zirkel" ? t("als Zirkel") : o.format === "supersatz" ? t("als Supersätze") : t("Satz für Satz");
  /* Titel nach den Hauptmuskeln der Auswahl – so bleiben mehrere eigene Favoriten unterscheidbar */
  const cnt = new Map<Muscle, number>();
  exs.forEach((g) => { const m = g.muscles[0]; if (m && m !== "ausdauer") cnt.set(m, (cnt.get(m) ?? 0) + 1); });
  const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([m]) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0]);
  return {
    id: `W-${Date.now().toString(36)}`, title: top.length ? `${t("Eigenes Workout")} · ${top.join(" & ")}` : t("Eigenes Workout"), goal: o.goal, focus: "ganz", minutes, intensity: i.intensity, items, variant: "eigen",
    why: [t("Deine Auswahl aus der Bibliothek – {n} Übungen in deiner Reihenfolge, {f}.", { n: exs.length, f: fmtText }),
      o.format === "zirkel" ? t("Zirkel: kurze Wechsel halten den Puls oben – gut für Kraftausdauer.") : t("{goal}: {lo}–{hi} Wiederholungen, Gewichtsvorschlag aus deinem Verlauf.", { goal: t(GOAL_LABEL[o.goal]), lo: p.lo, hi: p.hi })],
  };
}
