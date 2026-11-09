// Leistungs-Check: sechs Tests über die Fitness-Bereiche nach ACSM (Kraft, Kraftausdauer, Ausdauer, Beweglichkeit).
// Normwerte sind gerundete Orientierungswerte aus ACSM's Guidelines (Liegestütze, Cooper/VO2max) und gängigen
// Kraftstandards (relatives 1RM) – fachlicher Entwurf, keine Diagnose. Ohne Profil grobe Einordnung.
import type { GGoal } from "@/lib/gym-gen";
import { t } from "@/i18n";

export type TestId = "kraft" | "push" | "pull" | "core" | "ausdauer" | "beweglich";
export const TEST_IDS: TestId[] = ["kraft", "push", "pull", "core", "ausdauer", "beweglich"];
export type Sex = "m" | "w";
/** Personenprofil (Profil › Über dich). Größe liegt in GymStore.heightCm, Messwerte in GymStore.body. */
export interface Profile {
  age?: number; sex?: Sex; weight?: number;
  /** Geburtsjahr – daraus wird das Alter jedes Jahr automatisch fortgeschrieben */
  birthYear?: number;
  /** Ruhepuls (Schläge/Min, morgens gemessen) – für Pulszonen nach Karvonen */
  restHr?: number;
  /** Alltagsaktivität außerhalb des Trainings (PAL-Stufe 1–4) */
  activity?: 1 | 2 | 3 | 4;
  /** Optionales Zielgewicht */
  goalKg?: number;
}
export interface TestResult { raw: number; score: number; detail?: string }
export interface Assessment { at: string; results: Partial<Record<TestId, TestResult>>; profile?: Profile }

export const TEST_INFO: Record<TestId, { label: string; short: string; unit: string; how: string[]; tip: string }> = {
  kraft: { label: "Maximalkraft", short: "Kraft", unit: "× KG", tip: "Nicht bis zum Muskelversagen – 1 Wiederholung in Reserve reicht.",
    how: ["Gründlich aufwärmen, dann 2–3 Steigerungssätze.", "Ein Gewicht wählen, das du 3–8 Mal sauber schaffst.", "Gewicht und Wiederholungen eintragen – die App schätzt dein Maximum."] },
  push: { label: "Liegestütze", short: "Drücken", unit: "Wdh.", tip: "Brust bis eine Faust über den Boden, Körper bleibt eine Linie.",
    how: ["Hände schulterbreit, Körper gerade.", "So viele saubere Wiederholungen wie möglich ohne Pause.", "Stopp, sobald die Technik bricht."] },
  pull: { label: "Klimmzüge", short: "Ziehen", unit: "Wdh.", tip: "Aus dem ganzen Hang, Kinn über die Stange, kein Schwung.",
    how: ["Obergriff, schulterbreit, Arme ganz gestreckt.", "Kinn über die Stange ziehen, kontrolliert ablassen.", "Maximale saubere Wiederholungen."] },
  core: { label: "Unterarmstütz", short: "Rumpf", unit: "s", tip: "Körper als Linie – sinkt die Hüfte, ist der Test vorbei.",
    how: ["Ellbogen unter den Schultern, Bauch und Gesäß fest.", "Stoppuhr starten und halten.", "Stoppen, wenn die Linie nicht mehr hält."] },
  ausdauer: { label: "Cooper-Test (12 Min)", short: "Ausdauer", unit: "m", tip: "Gleichmäßiges Tempo – die letzten 2 Minuten darfst du zulegen.",
    how: ["Auf dem Laufband (1 % Steigung) oder draußen.", "12 Minuten so weit wie möglich laufen.", "Gelaufene Meter eintragen – die App schätzt deine VO2max."] },
  beweglich: { label: "Rumpfbeuge im Stand", short: "Beweglichkeit", unit: "", tip: "Knie gestreckt, langsam abrollen, nicht wippen.",
    how: ["Füße zusammen, Knie gestreckt.", "Langsam nach vorn abrollen, 2 s halten.", "Wählen, wie weit du kommst."] },
};
export const FLEX_LEVELS = ["Handflächen flach am Boden", "Fingerspitzen am Boden", "Bis 10 cm über dem Boden", "10–20 cm über dem Boden", "Mehr als 20 cm"] as const;
export const LIFTS: { id: string; name: string }[] = [{ id: "G-01", name: "Kniebeuge" }, { id: "G-18", name: "Bankdrücken" }, { id: "G-07", name: "Kreuzheben" }];

const decade = (age?: number) => (!age ? 1 : age < 30 ? 0 : age < 40 ? 1 : age < 50 ? 2 : age < 60 ? 3 : 4);
const grade = (v: number, th: number[]) => (v >= th[0] ? 5 : v >= th[1] ? 4 : v >= th[2] ? 3 : v >= th[3] ? 2 : 1);
const PUSH: Record<Sex, number[][]> = {
  m: [[36, 29, 22, 17], [30, 22, 17, 12], [25, 17, 13, 10], [21, 13, 10, 7], [18, 11, 8, 5]],
  w: [[20, 14, 9, 5], [17, 12, 8, 4], [14, 10, 6, 3], [11, 7, 4, 2], [9, 5, 3, 1]],
};
const PULL: Record<Sex, number[]> = { m: [15, 10, 6, 3], w: [7, 4, 2, 1] };
const VO2: Record<Sex, number[][]> = {
  m: [[52, 46, 42, 37], [50, 44, 40, 35], [47, 42, 38, 33], [43, 38, 34, 30], [40, 35, 31, 27]],
  w: [[44, 39, 35, 31], [42, 37, 33, 29], [39, 35, 31, 27], [35, 31, 28, 25], [33, 29, 26, 23]],
};
const REL: Record<string, Record<Sex, number[]>> = {
  "G-01": { m: [2.0, 1.5, 1.25, 1.0], w: [1.5, 1.15, 0.9, 0.7] },
  "G-18": { m: [1.5, 1.2, 1.0, 0.75], w: [1.0, 0.75, 0.6, 0.45] },
  "G-07": { m: [2.5, 2.0, 1.5, 1.25], w: [1.9, 1.5, 1.1, 0.9] },
};
const ageF = (age?: number) => Math.max(0.7, 1 - Math.max(0, decade(age) - 1) * 0.08);
const mid = (a: number[], b: number[]) => a.map((x, k) => (x + b[k]) / 2);

export const vo2FromCooper = (m: number) => Math.round(((m - 504.9) / 44.73) * 10) / 10;
export const e1rmOf = (kg: number, reps: number) => (reps <= 1 ? kg : Math.round(kg * (1 + reps / 30) * 10) / 10);

/** Bewertung 1–5. `extra` = Hebe-ID für Kraft. Ohne Geschlecht: Mittelwert der Normen. */
export function scoreTest(id: TestId, raw: number, p: Profile, extra?: string): TestResult {
  const d = decade(p.age);
  const pick = (tab: Record<Sex, number[]>) => (p.sex ? tab[p.sex] : mid(tab.m, tab.w));
  if (id === "push") return { raw, score: grade(raw, p.sex ? PUSH[p.sex][d] : mid(PUSH.m[d], PUSH.w[d])) };
  if (id === "pull") return { raw, score: grade(raw, pick(PULL).map((x) => x * ageF(p.age))) };
  if (id === "core") return { raw, score: grade(raw, [180, 120, 90, 60].map((x) => x * ageF(p.age))) };
  if (id === "ausdauer") { const v = vo2FromCooper(raw); return { raw, score: grade(v, p.sex ? VO2[p.sex][d] : mid(VO2.m[d], VO2.w[d])), detail: t("VO2max ≈ {v} ml/kg/min", { v: String(v).replace(".", ",") }) }; }
  if (id === "beweglich") return { raw, score: 5 - Math.max(0, Math.min(4, raw)), detail: t(FLEX_LEVELS[Math.max(0, Math.min(4, raw))]) };
  // Kraft: relatives Maximum (× Körpergewicht); ohne Gewicht grob über 80 kg Referenz
  const lift = extra && REL[extra] ? extra : "G-01";
  const rel = raw / (p.weight || 80);
  return { raw, score: grade(rel, pick(REL[lift]).map((x) => x * ageF(p.age))), detail: t("{x} × Körpergewicht", { x: (Math.round(rel * 100) / 100).toString().replace(".", ",") }) };
}

export const RETEST_DAYS = 42;
export function testDue(tests: Assessment[] | undefined, now = Date.now()) {
  const last = tests?.length ? tests[tests.length - 1] : null;
  if (!last) return { due: true, days: null as number | null };
  const days = Math.floor((now - new Date(last.at).getTime()) / 864e5);
  return { due: days >= RETEST_DAYS, days };
}

/** Empfehlungen aus den schwächsten Bereichen (max. 3). */
export function testAdvice(a: Assessment): { id: TestId; text: string; goal?: GGoal; variant?: string }[] {
  const map: Record<TestId, { text: string; goal?: GGoal; variant?: string }> = {
    kraft: { text: "Kraft: 2–3× pro Woche schwere Grundübungen (4–6 Wdh.) – das Ziel „Kraft“ setzt genau das um.", goal: "kraft" },
    push: { text: "Drücken: Liegestütze, Bank- und Schulterdrücken 2× pro Woche – Schwerpunkt „Drücken“ im Muskelaufbau.", goal: "aufbau" },
    pull: { text: "Ziehen: Latziehen, Rudern und Klimmzug-Varianten (auch mit Band) 2× pro Woche.", goal: "aufbau" },
    core: { text: "Rumpf: das Sixpack-Programm 2–3× pro Woche oder den Bauch-Finisher anhängen.", goal: "core", variant: "sixpack" },
    ausdauer: { text: "Ausdauer: 1–2× pro Woche HIIT (z. B. 4 × 4 Min) plus lockere Einheiten – verbessert die VO2max am stärksten.", goal: "hiit" },
    beweglich: { text: "Beweglichkeit: Mobility „Hüfte & Beine“ 2–3× pro Woche – nach 4–6 Wochen spürbar.", goal: "mobil", variant: "huefte" },
  };
  return (Object.entries(a.results) as [TestId, TestResult][]).filter(([, r]) => r.score <= 3).sort((x, y) => x[1].score - y[1].score).slice(0, 3)
    .map(([id]) => ({ id, ...map[id], text: t(map[id].text) }));
}
