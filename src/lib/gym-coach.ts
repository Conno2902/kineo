// Coach-Engine: Wochen-Review, begründete Empfehlungen (Was · Warum · Wie · Wann), Wochenplan und Rückblick, ob Empfehlungen umgesetzt wurden.
// Regeln aus der Literatur: 10–20 harte Sätze je Muskel/Woche (Schoenfeld 2017), jede Muskelgruppe ≥ 2× pro Woche (ACSM),
// Deload bei Ermüdung/Leistungsrückgang: 1 Woche mit ~40–50 % weniger Sätzen und mehr Reserve (Bell 2023, Helms/Zourdos RIR),
// Zug:Druck-Balance für die Schultergesundheit, Ausdauer 150 Min moderat bzw. 75 Min intensiv pro Woche (WHO 2020, VO2max-Bezug Kodama 2009),
// Beweglichkeit 2–3× pro Woche (ACSM), Leistungs-Checks alle 6–8 Wochen. Inhalte sind ein fachlicher Entwurf, keine medizinische Beratung.
import { gById, MUSCLE_LABEL, type Muscle } from "@/data/gym";
import { sixpackStatus, type GFocus, type GGoal, type GymSession, type GIntensity } from "@/lib/gym-gen";
import { exHistory, exTrend, flagged, mainMetric, trackedExercises, weekStart, weeks } from "@/lib/gym-analysis";
import { testAdvice, testDue, type Assessment } from "@/lib/gym-tests";
import { blockPhase, readinessEffect, readinessToday } from "@/lib/gym-plan";
import type { GymStore } from "@/lib/gym-store";
import { getLang, t } from "@/i18n";

export type CoachArea = "start" | "frequenz" | "erholung" | "volumen" | "balance" | "fortschritt" | "core" | "mobil" | "ausdauer" | "test";
export type CoachAction =
  | { kind: "train"; goal: GGoal; focus?: GFocus; variant?: string; minutes?: number }
  | { kind: "intensity"; v: GIntensity }
  | { kind: "finisher" }
  | { kind: "test" };
export type CoachCheck =
  | { k: "sessions"; min: number; goals?: GGoal[] }
  | { k: "muscle"; m: Muscle[]; min: number }
  | { k: "easy" }
  | { k: "test" }
  | { k: "ex"; id: string };
export interface CoachRec { id: string; area: CoachArea; prio: 1 | 2 | 3; what: string; why: string; how: string; when: string; src?: string; action?: CoachAction; check?: CoachCheck }
export interface PlanSlot { key: string; label: string; goal: GGoal; focus?: GFocus; variant?: string; minutes?: number; done: boolean; doneAt?: string }
export interface CoachLogEntry { week: string; recs: { id: string; what: string; area: CoachArea; check?: CoachCheck }[] }

const DAY = 864e5;
const STRENGTH: GGoal[] = ["kraft", "aufbau", "fitness"];
const CARDIO: GGoal[] = ["hiit", "hyrox"];
const mu = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];
const list = (ms: Muscle[]) => { const n = ms.map(mu); return n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} & ${n[n.length - 1]}`; };
const r1 = (n: number) => Math.round(n * 10) / 10;
export const weekKey = (d: Date) => { const w = weekStart(d); return `${w.getFullYear()}-${String(w.getMonth() + 1).padStart(2, "0")}-${String(w.getDate()).padStart(2, "0")}`; };
const workSets = (s: GymSession) => s.items.reduce((a, it) => a + it.sets.filter((q) => q.done && !q.warm).length, 0);

/** Zielanzahl Einheiten pro Woche je Hauptziel. */
export const TARGET: Record<GGoal, number> = { kraft: 3, aufbau: 3, fitness: 3, hiit: 3, hyrox: 4, core: 3, mobil: 3 };

/** Wochenplan-Bausteine je Ziel; Kraft-Schwerpunkte werden nach Defiziten sortiert. */
function slotsFor(goal: GGoal, lowerGap: boolean, deload: boolean): Omit<PlanSlot, "done" | "doneAt" | "key">[] {
  const S = (g: GGoal, label: string, focus?: GFocus, variant?: string, minutes?: number) => ({ goal: g, label, focus, variant, minutes });
  const strength = lowerGap ? [S("aufbau", "Unterkörper", "unter"), S("aufbau", "Oberkörper", "ober"), S("aufbau", "Ganzkörper", "ganz")]
    : [S("aufbau", "Oberkörper", "ober"), S("aufbau", "Unterkörper", "unter"), S("aufbau", "Ganzkörper", "ganz")];
  let out: Omit<PlanSlot, "done" | "doneAt" | "key">[];
  switch (goal) {
    case "kraft": out = strength.map((s) => ({ ...s, goal: "kraft" as GGoal })); break;
    case "aufbau": out = strength; break;
    case "fitness": out = [S("fitness", "Ganzkörper", "ganz"), S("hiit", "Intervalle", undefined, undefined, 30), S("fitness", "Ganzkörper", "ganz")]; break;
    case "hiit": out = [S("hiit", "Intervalle"), S("aufbau", "Ganzkörper-Kraft", "ganz", undefined, 45), S("hiit", "Intervalle")]; break;
    case "hyrox": out = [S("hyrox", "Hyrox"), S("kraft", "Kraft Ganzkörper", "ganz", undefined, 45), S("hyrox", "Hyrox"), S("hiit", "Intervalle", undefined, "4x4", 30)]; break;
    case "core": out = [S("core", "Sixpack", undefined, "sixpack", 30), S("aufbau", "Ganzkörper", "ganz"), S("core", "Sixpack", undefined, "sixpack", 30)]; break;
    case "mobil": out = [S("mobil", "Mobility Flow", undefined, "flow", 30), S("aufbau", "Ganzkörper", "ganz", undefined, 45), S("mobil", "Hüfte & Beine", undefined, "huefte", 30)]; break;
  }
  if (goal !== "mobil") out.push(S("mobil", "Mobility (kurz)", undefined, "flow", 20));
  return deload ? out.filter((_, k) => k !== 1) : out;
}
const family = (g: GGoal): GGoal[] => (STRENGTH.includes(g) ? STRENGTH : g === "hiit" ? ["hiit", "hyrox"] : [g]);

export interface CoachInput { gym: GymStore; now?: Date }
export interface CoachResult {
  weekKey: string; target: number; done: number; daysLeft: number;
  thisWeek: { sessions: number; sets: number; volume: number; rpe: number | null };
  lastWeek: { sessions: number; sets: number; volume: number; rpe: number | null };
  recs: CoachRec[]; plan: PlanSlot[]; next: PlanSlot | null; deload: boolean; headline: string;
}

export function coach({ gym, now = new Date() }: CoachInput): CoachResult {
  const S = gym.sessions;
  const goal = gym.prefs.goal;
  const nowMs = now.getTime();
  const ws = weeks(S, 6, now);
  const cur = ws[ws.length - 1], prev = ws[ws.length - 2];
  const last4 = ws.slice(-5, -1);
  const avg = (m: Muscle) => last4.reduce((a, w) => a + w.muscles[m], 0) / 4 * 0.5 + (cur.muscles[m] + prev.muscles[m]) / 2 * 0.5;
  const lastAt = S.length ? new Date(S[S.length - 1].at).getTime() : null;
  const daysSince = lastAt == null ? null : (nowMs - lastAt) / DAY;
  const phase = blockPhase(gym.block, now);
  const ready = readinessEffect(readinessToday(gym.readiness));
  const recs: CoachRec[] = [];
  const target = TARGET[goal];
  const dow = (now.getDay() + 6) % 7; // 0 = Montag
  const daysLeft = 7 - dow;
  const src = { vol: "Schoenfeld 2017; ACSM 2026", deload: "Bell 2023; Helms/Zourdos (RIR)", cardio: "WHO 2020; Milanović 2015", mob: "ACSM; Behm 2016", core: "Vispute 2011; ACSM", test: "ACSM Guidelines" };

  // ── Ermüdung / Deload ──
  const recent = S.filter((s) => nowMs - new Date(s.at).getTime() <= 14 * DAY);
  const rpes = recent.map((s) => s.rpe).filter((x): x is number => x != null);
  const avgRpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null;
  const fl = S.length >= 4 ? flagged(S) : [];
  const declines = fl.filter((f) => f.trend.kind === "rueckgang");
  const base4 = last4.reduce((a, w) => a + w.sets, 0) / 4;
  const spike = base4 >= 20 && prev.sets > base4 * 1.3;
  const streak = (() => { let n = 0; for (let k = ws.length - 2; k >= 0 && ws[k].sessions >= 3; k--) n++; return n; })();
  const deloadReasons: string[] = [];
  if (avgRpe != null && rpes.length >= 3 && avgRpe >= 8.5) deloadReasons.push(t("Ø Anstrengung {r}/10 in 14 Tagen", { r: r1(avgRpe) }));
  if (declines.length >= 2) deloadReasons.push(t("Leistung sinkt bei {n} Übungen", { n: declines.length }));
  if (spike) deloadReasons.push(t("Satzzahl letzte Woche +{p} % über dem Schnitt", { p: Math.round((prev.sets / base4 - 1) * 100) }));
  if (streak >= 5 && !phase) deloadReasons.push(t("{n} harte Wochen am Stück", { n: streak }));
  const deload = !phase?.deload && (deloadReasons.length >= 2 || (deloadReasons.length === 1 && (declines.length >= 2 || (avgRpe ?? 0) >= 9)));

  // ── Start / Wiedereinstieg ──
  if (!S.length) {
    recs.push({ id: "start", area: "start", prio: 1, what: t("Starte mit 2–3 Ganzkörper-Einheiten pro Woche"),
      why: t("Am Anfang bringt die Häufigkeit am meisten: Jede Muskelgruppe 2× pro Woche, saubere Technik, Gewichte, die sich nach 2–3 Wiederholungen Reserve anfühlen."),
      how: t("45–60 Min Ganzkörper mit Grundübungen, 2–3 Sätze je Übung, RIR 2–3. Trage Gewicht und Wiederholungen ein – ab der zweiten Einheit schlägt Kineo dir Gewichte vor."),
      when: t("Diese Woche"), src: src.vol, action: { kind: "train", goal: "aufbau", focus: "ganz", minutes: 45 }, check: { k: "sessions", min: 2 } });
  } else if (daysSince != null && daysSince >= 10) {
    recs.push({ id: "comeback", area: "erholung", prio: 1, what: t("Wiedereinstieg: eine Woche mit weniger Umfang"),
      why: t("Deine letzte Einheit ist {d} Tage her. Kraft bleibt einige Wochen gut erhalten, Sehnen und Gelenke brauchen aber kurz, um sich wieder an Last zu gewöhnen.", { d: Math.round(daysSince) }),
      how: t("2 Einheiten mit etwa 2/3 der Sätze und 1–2 Wiederholungen mehr in Reserve. Danach wieder normal."),
      when: t("Nächste Einheit"), src: src.deload, action: { kind: "train", goal: STRENGTH.includes(goal) ? goal : "aufbau", focus: "ganz", minutes: 45 }, check: { k: "sessions", min: 2 } });
  }

  // ── Tagesform ──
  if (ready?.level === "niedrig") recs.push({ id: "ready-low", area: "erholung", prio: 1, what: t("Heute locker: Mobility oder kurze Einheit"),
    why: t("Du hast deine Tagesform als niedrig eingeschätzt. Schlaf und Erholung sind die Basis für Fortschritt – ein harter Reiz bringt heute wenig."),
    how: t("20–30 Min Mobility oder lockeres Ganzkörpertraining mit RIR 3–4. Hartes Training auf morgen schieben."),
    when: t("Heute"), src: src.deload, action: { kind: "train", goal: "mobil", variant: "regeneration", minutes: 30 } });

  // ── Deload ──
  if (deload) recs.push({ id: "deload", area: "erholung", prio: 1, what: t("Lockere Woche (Deload) einlegen"),
    why: t("Anzeichen für angesammelte Ermüdung: {r}. Eine Entlastungswoche baut sie ab – danach steigt die Leistung meist wieder.", { r: deloadReasons.join(" · ") }),
    how: t("7 Tage: etwa 40–50 % weniger Sätze, Gewichte gleich oder 10 % leichter, 3–4 Wiederholungen in Reserve. Mobility und Spaziergänge sind ausdrücklich erwünscht."),
    when: t("Ab sofort, 1 Woche"), src: src.deload, action: { kind: "intensity", v: "locker" }, check: { k: "easy" } });

  // ── Häufigkeit diese Woche ──
  const curSessions = S.filter((s) => weekKey(new Date(s.at)) === weekKey(now));
  const effTarget = deload ? Math.max(2, target - 1) : target;
  if (S.length && curSessions.length < effTarget) {
    const miss = effTarget - curSessions.length;
    const tight = miss > daysLeft / 1.6;
    const late = miss > daysLeft;
    if (late) recs.push({ id: "freq", area: "frequenz", prio: 3, what: t("Diese Woche fehlen {n} Einheiten – kein Stress", { n: miss }),
      why: t("Für dein Ziel „{g}“ sind {n} Einheiten pro Woche sinnvoll. Entscheidend ist der Schnitt über mehrere Wochen, nicht eine einzelne Woche.", { g: t(GOAL_LABEL_SAFE[goal]), n: effTarget }),
      how: t("Nicht mit Doppel-Einheiten nachholen. Heute höchstens eine Einheit, nächste Woche normal weiter – trag dir die Termine am besten gleich ein."),
      when: daysLeft === 1 ? t("Heute") : t("Bis Sonntag"), src: src.vol, check: { k: "sessions", min: effTarget } });
    else recs.push({ id: "freq", area: "frequenz", prio: tight ? 2 : 3, what: miss === 1 ? t("Noch 1 Einheit bis Sonntag") : t("Noch {n} Einheiten bis Sonntag", { n: miss }),
      why: t("Für dein Ziel „{g}“ sind {n} Einheiten pro Woche sinnvoll – so trainierst du jede Muskelgruppe etwa 2× pro Woche.", { g: t(GOAL_LABEL_SAFE[goal]), n: effTarget }),
      how: tight ? t("Wenig Zeit? Lieber 2 kürzere Einheiten (30 Min) als eine ausfallen lassen – zwischen zwei Einheiten für dieselben Muskeln etwa 48 Std.") : t("Verteile die Einheiten mit einem Ruhetag dazwischen – den Plan unten kannst du direkt starten."),
      when: daysLeft === 1 ? t("Heute") : tight ? t("Heute oder morgen") : t("Diese Woche"), src: src.vol, check: { k: "sessions", min: effTarget } });
  }

  // ── Volumen je Muskel ──
  const strengthy = STRENGTH.includes(goal) || goal === "core" || goal === "hyrox";
  const enough = S.filter((s) => nowMs - new Date(s.at).getTime() <= 28 * DAY).length >= 3;
  const MAJOR: Muscle[] = ["brust", "ruecken", "schultern", "quadrizeps", "beinbeuger", "gesaess"];
  const avgs = Object.fromEntries(MAJOR.map((m) => [m, avg(m)])) as Record<Muscle, number>;
  const low = MAJOR.filter((m) => avgs[m] < (goal === "aufbau" || goal === "kraft" ? 10 : 6)).sort((a, b) => avgs[a] - avgs[b]);
  const lowerSet: Muscle[] = ["quadrizeps", "beinbeuger", "gesaess"];
  const lowLower = low.filter((m) => lowerSet.includes(m)), lowUpper = low.filter((m) => !lowerSet.includes(m));
  const lowerGap = lowLower.length >= lowUpper.length && lowLower.length > 0;
  if (strengthy && enough && !deload) {
    const tgt = goal === "aufbau" || goal === "kraft" ? 10 : 6;
    ([[lowLower, "unter"], [lowUpper, lowUpper.every((m) => m === "ruecken") ? "pull" : lowUpper.includes("ruecken") ? "ober" : "push"]] as [Muscle[], GFocus][]).forEach(([ms, focus]) => {
      if (!ms.length) return;
      const ex = ms.slice(0, 2);
      recs.push({ id: `vol-${focus}`, area: "volumen", prio: 2, what: t("Mehr Sätze für {m}", { m: list(ex) }),
        why: t("Ø {v} harte Sätze pro Woche – Ziel sind mindestens {t}. Unter etwa 10 Sätzen wächst ein Muskel messbar langsamer.", { v: r1(Math.min(...ex.map((m) => avgs[m]))), t: tgt }),
        how: t("+3–4 Sätze pro Woche, verteilt auf 2 Einheiten. Am einfachsten: eine Einheit mit Schwerpunkt „{f}“ einplanen.", { f: t(FOCUS_SAFE[focus]) }),
        when: t("Nächste Einheit"), src: src.vol, action: { kind: "train", goal: goal === "kraft" ? "kraft" : "aufbau", focus }, check: { k: "muscle", m: ex, min: tgt } });
    });
    const high = MAJOR.filter((m) => avgs[m] > 22);
    if (high.length) recs.push({ id: "vol-high", area: "volumen", prio: 3, what: t("Weniger ist hier mehr: {m}", { m: list(high.slice(0, 2)) }),
      why: t("Über etwa 20 harte Sätze pro Woche steigt der Nutzen kaum noch, die Ermüdung aber schon."),
      how: t("Auf 12–18 Sätze reduzieren und dafür jeden Satz konzentriert nah ans Muskelversagen (RIR 1–2)."), when: t("Ab nächster Woche"), src: src.vol });
    // Zug-Druck-Balance
    const push = avgs.brust + avgs.schultern * 0.5, pull = avgs.ruecken;
    if (push >= 6 && pull < push / 1.4) recs.push({ id: "balance", area: "balance", prio: 2, what: t("Mehr ziehen als drücken"),
      why: t("Du machst deutlich mehr Druck- als Zugübungen (≈ {a} zu {b} Sätze). Ein Verhältnis von mindestens 1 : 1 schützt Schultern und Haltung – gerade bei viel Sitzen.", { a: r1(push), b: r1(pull) }),
      how: t("Je Einheit 1–2 Zugübungen ergänzen (Rudern, Latziehen, Face Pulls) oder eine Einheit „Ziehen“."), when: t("Diese Woche"), src: src.vol,
      action: { kind: "train", goal: goal === "kraft" ? "kraft" : "aufbau", focus: "pull" }, check: { k: "muscle", m: ["ruecken"], min: Math.ceil(push) } });
  }

  // ── Fortschritt je Übung ──
  if (!deload) fl.slice(0, 2).forEach((f) => {
    const ex = gById(f.id); if (!ex) return;
    recs.push({ id: `ex-${f.id}`, area: "fortschritt", prio: f.trend.kind === "rueckgang" ? 2 : 3,
      what: t(f.trend.kind === "plateau" ? "{e}: Plateau durchbrechen" : "{e}: Rückgang stoppen", { e: getLang() === "en" ? ex.en : ex.de }),
      why: f.trend.text, how: f.trend.advice ?? "", when: t("Nächste Einheit mit dieser Übung"), src: src.deload, check: { k: "ex", id: f.id } });
  });
  const rising = trackedExercises(S).slice(0, 8).map(({ id }) => ({ id, tr: exTrend(exHistory(id, S), mainMetric(gById(id))) })).filter((x) => x.tr.kind === "steigend" && (x.tr.pct ?? 0) > 0);
  if (rising.length) {
    const top = rising.sort((a, b) => (b.tr.pct ?? 0) - (a.tr.pct ?? 0))[0]; const ex = gById(top.id);
    if (ex) recs.push({ id: "praise", area: "fortschritt", prio: 3, what: t("Weiter so: {e} +{p} %", { e: getLang() === "en" ? ex.en : ex.de, p: Math.round(top.tr.pct ?? 0) }),
      why: t("{n} deiner Hauptübungen werden stärker – dein Training wirkt.", { n: rising.length }),
      how: t("Bleib beim Prinzip: Schaffst du in allen Sätzen das obere Ende des Wiederholungsbereichs, beim nächsten Mal 2,5–5 % mehr Gewicht."), when: t("Laufend"), src: src.vol });
  }

  // ── Core / Sixpack ──
  const six = sixpackStatus(S, nowMs);
  const lastTest: Assessment | undefined = gym.tests?.length ? gym.tests[gym.tests.length - 1] : undefined;
  const coreWeak = (lastTest?.results.core?.score ?? 5) <= 3;
  if (S.length && (goal === "core" || coreWeak) && six.week < 2) recs.push({ id: "core", area: "core", prio: goal === "core" ? 1 : 2,
    what: t("Sixpack-Programm: noch {n}× diese Woche", { n: 2 - six.week }),
    why: t("Bauchmuskeln wachsen wie jeder andere Muskel durch Spannung und Volumen – 2–3 Einheiten pro Woche. Sichtbar werden sie aber erst über einen niedrigen Körperfettanteil; punktuelles Fettverbrennen gibt es nicht."),
    how: t("25–30 Min Sixpack-Supersätze oder den Bauch-Finisher an dein Krafttraining hängen. Taille alle 2 Wochen messen."),
    when: t("Diese Woche"), src: src.core, action: { kind: "train", goal: "core", variant: "sixpack", minutes: 30 }, check: { k: "sessions", min: 2, goals: ["core"] } });
  else if (S.length >= 3 && strengthy && avg("rumpf") < 4 && !gym.prefs.absFinisher) recs.push({ id: "finisher", area: "core", prio: 3, what: t("Bauch-Finisher anhängen"),
    why: t("Dein Rumpf bekommt kaum direkte Arbeit (Ø {v} Sätze pro Woche). Ein starker Rumpf hilft bei Kniebeuge, Kreuzheben und im Alltag.", { v: r1(avg("rumpf")) }),
    how: t("Schalte den Bauch-Finisher ein: 2 Supersätze am Ende, etwa 7 Minuten."), when: t("Nächste Einheit"), src: src.core, action: { kind: "finisher" }, check: { k: "muscle", m: ["rumpf"], min: 4 } });

  // ── Mobility ──
  const mob14 = S.filter((s) => s.goal === "mobil" && nowMs - new Date(s.at).getTime() <= 14 * DAY).length;
  const flexWeak = (lastTest?.results.beweglich?.score ?? 5) <= 3;
  if (S.length >= 3 && goal !== "mobil" && (mob14 === 0 || (flexWeak && mob14 < 3))) recs.push({ id: "mobil", area: "mobil", prio: flexWeak ? 2 : 3,
    what: flexWeak ? t("Beweglichkeit gezielt verbessern: 2–3× Mobility") : t("1× pro Woche Mobility"),
    why: flexWeak ? t("Im Leistungs-Check war die Beweglichkeit eine deiner Schwachstellen. Regelmäßiges Dehnen verbessert sie nach etwa 4–6 Wochen spürbar.") : t("In den letzten 14 Tagen keine Mobility-Einheit. Bewegliche Hüften und Schultern verbessern Technik und Bewegungsumfang bei den Grundübungen."),
    how: t("20–30 Min, gern an trainingsfreien Tagen oder direkt nach dem Krafttraining. Statisch dehnen nach dem Training, vorher nur dynamisch."),
    when: t("An einem trainingsfreien Tag"), src: src.mob, action: { kind: "train", goal: "mobil", variant: flexWeak ? "huefte" : "flow", minutes: 30 }, check: { k: "sessions", min: 1, goals: ["mobil"] } });

  // ── Ausdauer ──
  const cardio14 = S.filter((s) => (CARDIO.includes(s.goal) || s.goal === "fitness") && nowMs - new Date(s.at).getTime() <= 14 * DAY).length;
  const enduWeak = (lastTest?.results.ausdauer?.score ?? 5) <= 3;
  if (S.length >= 3 && !CARDIO.includes(goal) && (cardio14 === 0 || enduWeak) && !deload) recs.push({ id: "cardio", area: "ausdauer", prio: enduWeak ? 2 : 3,
    what: t("1× pro Woche Intervalle (4 × 4 Min)"),
    why: enduWeak ? t("Deine Ausdauer liegt im Leistungs-Check unter dem Schnitt. Die VO2max ist einer der stärksten Marker für Gesundheit – und lässt sich mit Intervallen am schnellsten steigern.") : t("Kein Ausdauerreiz in den letzten 14 Tagen. Empfohlen sind 75 Min intensive oder 150 Min moderate Ausdauer pro Woche – Intervalle sind der effizienteste Weg."),
    how: t("4 × 4 Min bei etwa 85–95 % der max. Herzfrequenz, 3 Min locker dazwischen – auf Rad, Rudergerät oder Laufband. Gern am Ende eines Oberkörpertags."),
    when: t("Diese Woche"), src: src.cardio, action: { kind: "train", goal: "hiit", variant: "4x4", minutes: 30 }, check: { k: "sessions", min: 1, goals: ["hiit", "hyrox"] } });

  // ── Leistungs-Check ──
  const due = testDue(gym.tests, nowMs);
  if (S.length >= 3 && due.due) recs.push({ id: "test", area: "test", prio: gym.tests?.length ? 2 : 3,
    what: gym.tests?.length ? t("Leistungs-Check wiederholen") : t("Ersten Leistungs-Check machen"),
    why: gym.tests?.length ? t("Dein letzter Check ist {d} Tage her. Alle 6–8 Wochen zeigt ein Check, ob dein Training wirkt – und wo der Coach nachsteuern sollte.", { d: due.days ?? 0 }) : t("Ohne Ausgangswert kann der Coach Stärken und Schwächen nur schätzen. Der Check zeigt, wo du stehst."),
    how: t("6 kurze Tests, etwa 25 Min. Ausgeruht, nicht innerhalb von 48 Std. nach schwerem Beintraining."), when: t("Nächster frischer Tag"), src: src.test, action: { kind: "test" }, check: { k: "test" } });
  else if (lastTest) {
    const adv = testAdvice(lastTest).find((a) => !recs.some((r) => r.area === a.id || (a.id === "beweglich" && r.area === "mobil") || (a.id === "ausdauer" && r.area === "ausdauer")));
    if (adv && adv.goal) recs.push({ id: `test-${adv.id}`, area: "test", prio: 3, what: t("Schwachstelle aus dem Leistungs-Check angehen"), why: adv.text,
      how: t("Bis zum nächsten Check (in {d} Tagen) gezielt daran arbeiten.", { d: Math.max(0, 42 - (due.days ?? 0)) }), when: t("Bis zum nächsten Check"), src: src.test,
      action: { kind: "train", goal: adv.goal, variant: adv.variant } });
  }

  // ── Wochenplan ──
  const plan: PlanSlot[] = [];
  const pool = [...curSessions];
  slotsFor(goal, lowerGap, deload).forEach((s, k) => {
    const idx = pool.findIndex((x) => (s.goal === "mobil" ? x.goal === "mobil" : family(s.goal).includes(x.goal) && (!s.focus || s.focus === "ganz" || x.focus === s.focus || x.focus === "ganz")));
    const fallback = idx < 0 && s.goal !== "mobil" ? pool.findIndex((x) => family(s.goal).includes(x.goal)) : idx;
    const m = fallback >= 0 ? pool.splice(fallback, 1)[0] : undefined;
    plan.push({ ...s, key: `${k}-${s.goal}-${s.focus ?? s.variant ?? ""}`, label: t(s.label), done: !!m, doneAt: m?.at });
  });
  // Nächste Einheit: erste offene; nach harter Einheit gestern lieber eine andere Muskelgruppe bzw. Mobility
  const open = plan.filter((p) => !p.done);
  const lastS = S[S.length - 1];
  const recentLoad = lastS && nowMs - new Date(lastS.at).getTime() < 20 * 3600_000;
  const next = ready?.level === "niedrig" ? open.find((p) => p.goal === "mobil") ?? open[0] ?? null
    : recentLoad ? open.find((p) => p.focus && p.focus !== lastS.focus && p.focus !== "ganz") ?? open.find((p) => p.goal === "mobil") ?? open[0] ?? null
    : open.find((p) => p.goal !== "mobil") ?? open[0] ?? null;

  recs.sort((a, b) => a.prio - b.prio);
  const done = plan.filter((p) => p.done && p.goal !== "mobil").length;
  const headline = !S.length ? t("Los geht’s – der Coach lernt mit jeder Einheit dazu.")
    : deload ? t("Diese Woche: Erholung hat Vorrang.")
    : open.length === 0 ? t("Wochenplan erfüllt – stark!")
    : next ? t("Als Nächstes: {l}", { l: next.label }) : t("Weiter so.");
  const sum = (w: typeof cur) => ({ sessions: w.sessions, sets: w.sets, volume: w.volume, rpe: w.rpe });
  return { weekKey: weekKey(now), target: plan.filter((p) => p.goal !== "mobil").length, done, daysLeft, thisWeek: sum(cur), lastWeek: sum(prev), recs: recs.slice(0, 7), plan, next, deload, headline };
}

const GOAL_LABEL_SAFE: Record<GGoal, string> = { kraft: "Kraft", aufbau: "Muskelaufbau", fitness: "Fitness", hiit: "HIIT", hyrox: "Hyrox", core: "Sixpack & Core", mobil: "Mobility" };
const FOCUS_SAFE: Record<GFocus, string> = { ganz: "Ganzkörper", ober: "Oberkörper", unter: "Unterkörper", push: "Drücken", pull: "Ziehen" };

/** Prüft, ob eine Empfehlung in der jeweiligen Woche umgesetzt wurde. */
export function evalCheck(c: CoachCheck | undefined, week: string, gym: GymStore): boolean | null {
  if (!c) return null;
  const S = gym.sessions.filter((s) => weekKey(new Date(s.at)) === week);
  switch (c.k) {
    case "sessions": return S.filter((s) => !c.goals || c.goals.includes(s.goal)).length >= c.min;
    case "muscle": {
      const tot = c.m.map((m) => S.reduce((a, s) => a + s.items.reduce((b, it) => { const ex = gById(it.exId); const n = it.sets.filter((q) => q.done && !q.warm).length; const j = ex?.muscles.indexOf(m) ?? -1; return b + (j < 0 ? 0 : j === 0 ? n : n * 0.5); }, 0), 0));
      return Math.min(...tot) >= c.min * 0.8;
    }
    case "easy": { const r = S.map((s) => s.rpe).filter((x): x is number => x != null); return S.length > 0 && (r.length ? r.reduce((a, b) => a + b, 0) / r.length <= 7.5 : S.reduce((a, s) => a + workSets(s), 0) <= 40); }
    case "test": return (gym.tests ?? []).some((a) => weekKey(new Date(a.at)) === week);
    case "ex": return S.some((s) => s.items.some((it) => it.exId === c.id && it.sets.some((q) => q.done && !q.warm)));
  }
}

/** Rückblick: vergangene Wochen mit Umsetzungsquote. */
export function coachReview(log: CoachLogEntry[] | undefined, gym: GymStore, now = new Date()) {
  const cur = weekKey(now);
  const past = (log ?? []).filter((e) => e.week < cur).slice(-6).reverse();
  const rows = past.map((e) => {
    const items = e.recs.filter((r) => r.check).map((r) => ({ ...r, ok: evalCheck(r.check, e.week, gym) }));
    return { week: e.week, items, ok: items.filter((i) => i.ok).length, total: items.length };
  });
  const tot = rows.reduce((a, r) => a + r.total, 0), ok = rows.reduce((a, r) => a + r.ok, 0);
  return { rows, rate: tot ? Math.round((ok / tot) * 100) : null };
}

/** Speichert die Empfehlungen der laufenden Woche (einmal pro Woche, später ergänzt um neue). */
export function logWeek(log: CoachLogEntry[] | undefined, res: CoachResult): CoachLogEntry[] | null {
  const l = log ?? [];
  const cur = l.find((e) => e.week === res.weekKey);
  const recs = res.recs.filter((r) => r.check).map((r) => ({ id: r.id, what: r.what, area: r.area, check: r.check }));
  if (!recs.length) return null;
  if (!cur) return [...l, { week: res.weekKey, recs }].slice(-12);
  const add = recs.filter((r) => !cur.recs.some((x) => x.id === r.id));
  if (!add.length) return null;
  return l.map((e) => (e.week === res.weekKey ? { ...e, recs: [...e.recs, ...add].slice(0, 10) } : e));
}
