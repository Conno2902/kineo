// Leistungs-Check: sechs Tests über die Fitness-Bereiche nach ACSM (Kraft, Kraftausdauer, Ausdauer, Beweglichkeit).
// Normwerte sind gerundete Orientierungswerte aus ACSM's Guidelines (Liegestütze, Cooper/VO2max) und gängigen
// Kraftstandards (relatives 1RM) – fachlicher Entwurf, keine Diagnose. Ohne Profil grobe Einordnung.
import type { GGoal } from "@/lib/gym-gen";
import { t } from "@/i18n";

export type TestId = "kraft" | "push" | "pull" | "core" | "wandsitz" | "sprung" | "ausdauer" | "step" | "ruhepuls" | "beweglich" | "schulter" | "balance";
export const TEST_IDS: TestId[] = ["kraft", "push", "pull", "core", "wandsitz", "sprung", "ausdauer", "step", "ruhepuls", "beweglich", "schulter", "balance"];
/** Sechs Fähigkeiten – jede aus einem oder mehreren Tests. */
export type Dim = "kraft" | "kraftausdauer" | "schnellkraft" | "ausdauer" | "beweglichkeit" | "gleichgewicht";
export const DIMS: { id: Dim; label: string; tests: TestId[] }[] = [
  { id: "kraft", label: "Maximalkraft", tests: ["kraft"] },
  { id: "kraftausdauer", label: "Kraftausdauer", tests: ["push", "pull", "core", "wandsitz"] },
  { id: "schnellkraft", label: "Schnellkraft", tests: ["sprung"] },
  { id: "ausdauer", label: "Ausdauer", tests: ["ausdauer", "step", "ruhepuls"] },
  { id: "beweglichkeit", label: "Beweglichkeit", tests: ["beweglich", "schulter"] },
  { id: "gleichgewicht", label: "Gleichgewicht", tests: ["balance"] },
];
/** Test-Pakete: schnell ohne Geräte, Herz-Kreislauf, komplett im Studio. */
export const PACKS: { id: "schnell" | "herz" | "studio"; label: string; desc: string; tests: TestId[] }[] = [
  { id: "schnell", label: "Schnell-Check", desc: "Etwa 15 Minuten, ohne Geräte – überall machbar.", tests: ["push", "core", "wandsitz", "sprung", "ruhepuls", "beweglich", "schulter", "balance"] },
  { id: "herz", label: "Herz-Kreislauf", desc: "Ruhepuls, 3-Minuten-Stufentest und Cooper-Test oder VO2max von der Uhr.", tests: ["ruhepuls", "step", "ausdauer"] },
  { id: "studio", label: "Studio-Check komplett", desc: "Alle 12 Tests in etwa 60 Minuten – mit Maximalkraft und Klimmzügen.", tests: [...["kraft", "push", "pull", "core", "wandsitz", "sprung", "ausdauer", "step", "ruhepuls", "beweglich", "schulter", "balance"] as TestId[]] },
];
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
export interface TestResult { raw: number; score: number; detail?: string; vo2?: number; /** Krafttest: Übung (G-01/G-18/G-07), raw = geschätztes 1RM in kg */ lift?: string }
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
  wandsitz: { label: "Wandsitz", short: "Beine", unit: "s", tip: "Oberschenkel waagerecht, Knie über den Fersen – Hände nicht auf die Beine.",
    how: ["Rücken an die Wand, Füße schulterbreit etwa 50 cm vor der Wand.", "Hinunterrutschen, bis Knie und Hüfte 90° haben.", "Stoppuhr starten und halten, bis du hochkommst."] },
  sprung: { label: "Standweitsprung", short: "Sprung", unit: "cm", tip: "Mit beiden Beinen abspringen und landen – gemessen bis zur Ferse, die am nächsten liegt.",
    how: ["Fußspitzen an einer Linie, kurz aufwärmen.", "Mit Armschwung beidbeinig so weit wie möglich springen, sicher landen.", "Bester von 3 Versuchen in Zentimetern."] },
  step: { label: "3-Minuten-Stufentest", short: "Erholung", unit: "Schläge/Min", tip: "Takt halten (96 Schläge/Min = 24 Schritte pro Minute) – die App gibt den Takt vor.",
    how: ["Stufe oder Bank von etwa 30 cm, auf – auf – ab – ab im Takt.", "3 Minuten durchhalten, dann sofort hinsetzen.", "Puls 1 Minute lang zählen (oder Uhr ablesen) und eintragen."] },
  ruhepuls: { label: "Ruhepuls", short: "Ruhepuls", unit: "Schläge/Min", tip: "Morgens nach dem Aufwachen im Liegen messen – vor Kaffee und Training.",
    how: ["5 Minuten ruhig liegen oder sitzen.", "Puls 60 Sekunden zählen oder von der Uhr ablesen.", "Am besten an 3 Tagen messen und den Mittelwert eintragen."] },
  schulter: { label: "Schulter-Griff hinter dem Rücken", short: "Schulter", unit: "", tip: "Nicht ruckeln – langsam annähern, beide Seiten testen und die schlechtere eintragen.",
    how: ["Eine Hand von oben über die Schulter, die andere von unten den Rücken hinauf.", "Die Finger langsam aufeinander zu bewegen.", "Wählen, wie nah sich die Finger kommen."] },
  balance: { label: "Einbeinstand mit geschlossenen Augen", short: "Balance", unit: "s", tip: "Barfuß, Hände an den Hüften – in der Nähe einer Wand stehen.",
    how: ["Auf ein Bein stellen, das andere Knie leicht anheben.", "Augen schließen und Stoppuhr starten.", "Stoppen, sobald du die Augen öffnest, hüpfst oder den Fuß absetzt."] },
};
export const SHOULDER_LEVELS = ["Finger greifen ineinander", "Fingerspitzen berühren sich", "Bis 5 cm Abstand", "5–10 cm Abstand", "Mehr als 10 cm"] as const;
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

/** Kleiner Wert ist besser (Puls): Grenzen aufsteigend. */
const gradeLow = (v: number, th: number[]) => (v <= th[0] ? 5 : v <= th[1] ? 4 : v <= th[2] ? 3 : v <= th[3] ? 2 : 1);
const WALL: Record<Sex, number[]> = { m: [100, 75, 50, 25], w: [60, 45, 35, 20] };
const JUMP: Record<Sex, number[]> = { m: [250, 230, 210, 190], w: [200, 180, 160, 140] };
const STEP: Record<Sex, number[]> = { m: [84, 93, 102, 110], w: [93, 102, 110, 120] };
const REST: Record<Sex, number[]> = { m: [55, 61, 69, 78], w: [60, 65, 73, 82] };
const BAL = [[30, 20, 12, 6], [30, 20, 12, 6], [25, 15, 9, 5], [15, 10, 6, 3], [10, 6, 4, 2]];
export const vo2FromCooper = (m: number) => Math.round(((m - 504.9) / 44.73) * 10) / 10;
export const e1rmOf = (kg: number, reps: number) => (reps <= 1 ? kg : Math.round(kg * (1 + reps / 30) * 10) / 10);

/** Bewertung 1–5. `extra` = Hebe-ID für Kraft. Ohne Geschlecht: Mittelwert der Normen. */
export function scoreTest(id: TestId, raw: number, p: Profile, extra?: string): TestResult {
  const d = decade(p.age);
  const pick = (tab: Record<Sex, number[]>) => (p.sex ? tab[p.sex] : mid(tab.m, tab.w));
  if (id === "push") return { raw, score: grade(raw, p.sex ? PUSH[p.sex][d] : mid(PUSH.m[d], PUSH.w[d])) };
  if (id === "pull") return { raw, score: grade(raw, pick(PULL).map((x) => x * ageF(p.age))) };
  if (id === "core") return { raw, score: grade(raw, [180, 120, 90, 60].map((x) => x * ageF(p.age))) };
  if (id === "ausdauer") { const v = extra === "vo2" ? raw : vo2FromCooper(raw); return { raw, vo2: v, score: grade(v, p.sex ? VO2[p.sex][d] : mid(VO2.m[d], VO2.w[d])), detail: t("VO2max ≈ {v} ml/kg/min", { v: String(v).replace(".", ",") }) }; }
  if (id === "beweglich") return { raw, score: 5 - Math.max(0, Math.min(4, raw)), detail: t(FLEX_LEVELS[Math.max(0, Math.min(4, raw))]) };
  if (id === "schulter") return { raw, score: 5 - Math.max(0, Math.min(4, raw)), detail: t(SHOULDER_LEVELS[Math.max(0, Math.min(4, raw))]) };
  if (id === "wandsitz") return { raw, score: grade(raw, pick(WALL).map((x) => x * ageF(p.age))) };
  if (id === "sprung") return { raw, score: grade(raw, pick(JUMP).map((x) => x * ageF(p.age))) };
  if (id === "balance") return { raw, score: grade(raw, BAL[d]) };
  // Puls: ab 36 Jahren pro Jahrzehnt etwa 3 Schläge Toleranz (Stufentest) bzw. 1 Schlag (Ruhepuls)
  if (id === "step") return { raw, score: gradeLow(raw, pick(STEP).map((x) => x + Math.max(0, d - 1) * 3)) };
  if (id === "ruhepuls") return { raw, score: gradeLow(raw, pick(REST).map((x) => x + Math.max(0, d - 1))) };
  // Kraft: relatives Maximum (× Körpergewicht); ohne Gewicht grob über 80 kg Referenz
  const lift = extra && REL[extra] ? extra : "G-01";
  const rel = raw / (p.weight || 80);
  return { raw, lift, score: grade(rel, pick(REL[lift]).map((x) => x * ageF(p.age))), detail: t("{x} × Körpergewicht", { x: (Math.round(rel * 100) / 100).toString().replace(".", ",") }) };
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
    ausdauer: { text: "Ausdauer: 1–2× pro Woche HIIT (z. B. 4 × 4 Min) plus lockere Workouts – verbessert die VO2max am stärksten.", goal: "hiit" },
    beweglich: { text: "Beweglichkeit: Mobility „Hüfte & Beine“ 2–3× pro Woche – nach 4–6 Wochen spürbar.", goal: "mobil", variant: "huefte" },
    wandsitz: { text: "Beine: Kniebeugen, Ausfallschritte und Wandsitz 2× pro Woche – Schwerpunkt „Unterkörper“ im Muskelaufbau.", goal: "aufbau" },
    sprung: { text: "Schnellkraft: Sprungkniebeugen, Box Jumps und Kettlebell-Swings 1–2× pro Woche, wenige explosive Wiederholungen.", goal: "kraft" },
    step: { text: "Erholungsfähigkeit: 2× pro Woche Intervalle (z. B. 4 × 4 Min) plus ein lockeres längeres Training.", goal: "hiit" },
    ruhepuls: { text: "Ruhepuls: Regelmäßiges Ausdauertraining senkt ihn über Wochen – 3× pro Woche 30 Minuten zügig.", goal: "fitness" },
    schulter: { text: "Schultern: Mobility „Schultern & Rücken“ 2–3× pro Woche, dazu Face Pulls und Band Pull-Aparts.", goal: "mobil", variant: "oberkoerper" },
    balance: { text: "Gleichgewicht: Einbeinstand, Hüft-Flugzeug und einbeinige Übungen 2–3× pro Woche – wird schnell besser.", goal: "mobil", variant: "flow" },
  };
  return (Object.entries(a.results) as [TestId, TestResult][]).filter(([, r]) => r.score <= 3).sort((x, y) => x[1].score - y[1].score).slice(0, 3)
    .map(([id]) => ({ id, ...map[id], text: t(map[id].text) }));
}

/** Fähigkeit 1–5 aus den vorhandenen Tests (Mittelwert). */
export function dimScores(a: Assessment): Partial<Record<Dim, number>> {
  const out: Partial<Record<Dim, number>> = {};
  for (const d of DIMS) { const v = d.tests.map((id) => a.results[id]?.score).filter((x): x is number => x != null); if (v.length) out[d.id] = Math.round((v.reduce((x, y) => x + y, 0) / v.length) * 10) / 10; }
  return out;
}
/** Gesamtwert 0–100 aus den Fähigkeiten. */
export function fitnessScore(a: Assessment): number | null {
  const v = Object.values(dimScores(a)); if (!v.length) return null;
  return Math.round(((v.reduce((x, y) => x + y, 0) / v.length - 1) / 4) * 100);
}
/** Fitnessalter (Schätzung, HUNT-Konzept): das Alter, in dem gesunde Menschen deines Geschlechts im Mittel deine VO2max haben.
 *  Referenz HUNT3 (Loe et al. 2013, PLoS One 8:e64319): 20–29 Jahre Männer 54,4 · Frauen 43,0 ml/kg/min, danach etwa −3,5 je Jahrzehnt. */
export function fitnessAge(a: Assessment, sex?: Sex): number | null {
  const r = a.results.ausdauer; if (!r) return null;
  const vo2 = r.vo2 ?? (r.raw < 100 ? r.raw : vo2FromCooper(r.raw)); if (!Number.isFinite(vo2) || vo2 <= 0) return null;
  const at25 = sex === "m" ? 54.4 : sex === "w" ? 43.0 : (54.4 + 43.0) / 2;
  return Math.max(20, Math.min(90, Math.round(25 + ((at25 - vo2) / 3.5) * 10)));
}
