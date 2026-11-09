// Personenprofil: führt Geschlecht, Alter, Größe, Gewicht, Ruhepuls und Alltagsaktivität aus einer Stelle zusammen.
// Formeln (Orientierung, keine Diagnose):
// • Grundumsatz: Mifflin-St Jeor 1990 (Am J Clin Nutr 51:241–7) – genaueste Schätzformel laut Frankenfield 2005 (J Am Diet Assoc 105:775–89).
// • Tagesbedarf: Grundumsatz × PAL (FAO/WHO/UNU 2004: 1,4 sitzend … 2,0 sehr aktiv).
// • Kalorien je MET-Stunde: Grundumsatz/24 statt pauschal 1 kcal/kg/h („korrigierte METs“, Byrne 2005 J Appl Physiol 99:1112–9;
//   Kozey 2010 J Phys Act Health 7:508–16; empfohlen im Compendium 2024).
// • Maximalpuls: Tanaka 2001 (J Am Coll Cardiol 37:153–6): 208 − 0,7 × Alter. Zonen nach Karvonen (Herzfrequenzreserve).
import type { GymStore } from "@/lib/gym-store";
import type { Profile, Sex } from "@/lib/gym-tests";

export const PAL: Record<1 | 2 | 3 | 4, { pal: number; label: string; hint: string }> = {
  1: { pal: 1.4, label: "Überwiegend sitzend", hint: "Büro, wenig Wege zu Fuß" },
  2: { pal: 1.55, label: "Leicht aktiv", hint: "Büro, aber täglich 30–60 Min zu Fuß oder mit dem Rad" },
  3: { pal: 1.7, label: "Aktiv", hint: "Viel auf den Beinen, z. B. Handel, Pflege, Werkstatt" },
  4: { pal: 1.9, label: "Sehr aktiv", hint: "Körperlich harte Arbeit oder sehr viel Alltagsbewegung" },
};

export interface Person {
  sex?: Sex; age?: number; heightCm?: number; kg?: number; kgAt?: string; waist?: number;
  restHr?: number; activity?: 1 | 2 | 3 | 4; goalKg?: number;
  /** Fehlende Angaben für eine genaue Kalorienrechnung */
  missing: ("sex" | "age" | "height" | "weight")[];
}

const thisYear = () => new Date().getFullYear();
export const ageOf = (p?: Profile) => (p?.birthYear ? thisYear() - p.birthYear : p?.age);

export function personOf(gym?: Partial<GymStore>): Person {
  const p = gym?.profile;
  const lastW = [...(gym?.body ?? [])].reverse().find((b) => b.weight && b.weight > 30);
  const lastWaist = [...(gym?.body ?? [])].reverse().find((b) => b.waist && b.waist > 40);
  const kg = lastW?.weight ?? (p?.weight && p.weight > 30 ? p.weight : undefined);
  const out: Person = {
    sex: p?.sex, age: ageOf(p), heightCm: gym?.heightCm, kg, kgAt: lastW?.d, waist: lastWaist?.waist,
    restHr: p?.restHr, activity: p?.activity, goalKg: p?.goalKg, missing: [],
  };
  if (!out.sex) out.missing.push("sex");
  if (!out.age) out.missing.push("age");
  if (!out.heightCm) out.missing.push("height");
  if (!out.kg) out.missing.push("weight");
  return out;
}

/** Grundumsatz (kcal/Tag) nach Mifflin-St Jeor; ohne Geschlecht der Mittelwert beider Formeln. */
export function bmr(x: Person): number | null {
  if (!x.kg || !x.heightCm || !x.age) return null;
  const s = x.sex === "m" ? 5 : x.sex === "w" ? -161 : -78;
  return Math.round(10 * x.kg + 6.25 * x.heightCm - 5 * x.age + s);
}
export const tdee = (x: Person): number | null => { const b = bmr(x); return b ? Math.round(b * PAL[x.activity ?? 1].pal) : null; };
export const bmi = (x: Person): number | null => (x.kg && x.heightCm ? x.kg / (x.heightCm / 100) ** 2 : null);
export const bmiClass = (v: number) => (v < 18.5 ? "Untergewicht" : v < 25 ? "Normalgewicht" : v < 30 ? "Übergewicht" : "Adipositas");
export const whtr = (x: Person): number | null => (x.waist && x.heightCm ? x.waist / x.heightCm : null);
export const hrMax = (x: Person): number | null => (x.age ? Math.round(208 - 0.7 * x.age) : null);

/** Pulszonen: mit Ruhepuls nach Karvonen (Herzfrequenzreserve), sonst in % des Maximalpulses. */
export function hrZones(x: Person): { z: number; label: string; lo: number; hi: number; use: string }[] | null {
  const max = hrMax(x); if (!max) return null;
  const rest = x.restHr && x.restHr > 30 && x.restHr < 110 ? x.restHr : null;
  const at = (f: number) => Math.round(rest ? rest + f * (max - rest) : f * max);
  const defs: [number, string, number, number, string][] = [[1, "Regeneration", 0.5, 0.6, "Aufwärmen, Abwärmen"], [2, "Grundlage", 0.6, 0.7, "Lange, lockere Workouts"], [3, "Tempo", 0.7, 0.8, "Zügiger Dauerlauf"], [4, "Schwelle", 0.8, 0.9, "Intervalle, Hyrox-Tempo"], [5, "Maximal", 0.9, 1, "Kurze Sprints"]];
  return defs.map(([z, label, a, b, use]) => ({ z, label, lo: at(a), hi: at(b), use }));
}

/** Kalorien je MET-Stunde: mit vollständigem Profil Grundumsatz/24 (korrigierte METs), sonst Körpergewicht (1 kcal/kg/h). */
export function metKcalPerHour(x: Person): { k: number; corrected: boolean } {
  const b = bmr(x);
  if (b) return { k: b / 24, corrected: true };
  return { k: x.kg ?? 75, corrected: false };
}

/** Ergebnis des Leistungs-Checks ins Profil übernehmen, ohne Geburtsjahr, Ruhepuls usw. zu verlieren. */
export function mergeCheckProfile(prev: Profile | undefined, next: Profile): Profile {
  const out: Profile = { ...prev, ...next };
  if (next.age && next.age !== ageOf(prev)) out.birthYear = thisYear() - next.age;
  return out;
}

export type Zones = NonNullable<ReturnType<typeof hrZones>>;
/** Ziel-Pulszonen je Baustein (nur für Ausdauer-/Intervallteile). Kraftsätze bekommen keine Zone. */
export function zoneSpan(it: { kind: string; phase?: string; mob?: boolean; title?: string; exIds?: string[] }, goal: string, isCardio: (id: string) => boolean): [number, number] | null {
  if (it.kind === "station") return [3, 4];
  if (it.kind !== "timed") return null;
  if (it.phase === "cool") return it.mob ? null : [1, 1];
  const cardio = (it.exIds ?? []).some(isCardio);
  if (it.phase === "warm") return cardio ? [1, 2] : null;
  if (it.mob) return null;
  if (goal === "hiit" || goal === "hyrox" || /Puls/i.test(it.title ?? "")) return [4, 5];
  return cardio ? [3, 4] : null;
}
/** „120–144“ für die Zonen a…b, sonst null. */
export function zoneBpm(z: Zones | null | undefined, span: [number, number] | null): { lo: number; hi: number; label: string } | null {
  if (!z || !span) return null;
  const a = z[span[0] - 1], b = z[span[1] - 1];
  return a && b ? { lo: a.lo, hi: b.hi, label: span[0] === span[1] ? `Zone ${span[0]}` : `Zone ${span[0]}–${span[1]}` } : null;
}
